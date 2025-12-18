import { requestUrl } from 'obsidian';
import { AIResponse, PluginSettings, TaskBlock } from './types';

export class AIConnector {
  constructor(private settings: PluginSettings) {}

  /**
   * Request AI suggestions for promoting tasks
   */
  async suggestPromotions(
    currentFrameTasks: TaskBlock[],
    olderFramesTasks: Map<number, TaskBlock[]>
  ): Promise<AIResponse> {
    const prompt = this.buildPrompt(currentFrameTasks, olderFramesTasks);

    if (this.settings.aiProvider === 'ollama') {
      return this.requestOllama(prompt);
    } else if (this.settings.aiProvider === 'openrouter') {
      return this.requestOpenRouter(prompt);
    } else {
      return this.requestOpenAI(prompt);
    }
  }

  private buildPrompt(
    currentFrameTasks: TaskBlock[],
    olderFramesTasks: Map<number, TaskBlock[]>
  ): string {
    let prompt = `You are analyzing task lists across multiple time frames. Frame 0 is the newest, higher frame numbers are older.

Current frame (Frame 0) tasks:
`;

    if (currentFrameTasks.length === 0) {
      prompt += '(no tasks)\n';
    } else {
      currentFrameTasks.forEach(task => {
        prompt += `- Line ${task.startLine}-${task.endLine}: ${task.text}\n`;
      });
    }

    prompt += '\nOlder frames tasks:\n';
    
    olderFramesTasks.forEach((tasks, frameIndex) => {
      prompt += `\nFrame ${frameIndex}:\n`;
      tasks.forEach(task => {
        prompt += `- Line ${task.startLine}-${task.endLine}: ${task.text}\n`;
      });
    });

    prompt += `\n\nAnalyze these tasks and suggest which tasks from older frames should be promoted to Frame 0.

CRITICAL RULES:
1. DUPLICATES: If a task in an older frame is identical or very similar to a task in Frame 0, you MUST suggest promoting it with reason "duplicate". This allows the user to merge/remove the duplicate from the older frame.
2. Related tasks: Promote tasks that are related to current frame tasks
3. Continuations: Promote tasks that continue or depend on current tasks
4. Priority/urgency: Promote any task that seems important
5. Only ignore truly stale/irrelevant/completed tasks that have no relation to Frame 0

DUPLICATES ARE THE MOST IMPORTANT - always promote them so they can be cleaned up!

Respond with ONLY valid JSON in this exact format:
{
  "promote": [
    {
      "source_frame": <frame_number>,
      "source_task_start_line": <line>,
      "source_task_end_line": <line>,
      "target_insert_line_in_active_frame": 0,
      "reason": "duplicate|continuation|dependency|priority",
      "confidence": <0.0-1.0>
    }
  ],
  "ignore": [
    {
      "source_frame": <frame_number>,
      "source_task_start_line": <line>,
      "source_task_end_line": <line>
    }
  ]
}`;

    return prompt;
  }

  private async requestOllama(prompt: string): Promise<AIResponse> {
    const url = `${this.settings.aiBaseUrl}/api/generate`;
    
    try {
      const response = await requestUrl({
        url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.settings.aiModelName,
          prompt,
          stream: false,
          options: {
            temperature: this.settings.aiTemperature,
            num_predict: this.settings.aiMaxTokens,
          },
        }),
      });

      const data = response.json;
      return this.parseAIResponse(data.response);
    } catch (error) {
      console.error('Ollama request failed:', error);
      throw new Error(`AI request failed: ${error.message}`);
    }
  }

  private async requestOpenAI(prompt: string): Promise<AIResponse> {
    const url = `${this.settings.aiBaseUrl}/v1/chat/completions`;
    
    try {
      const response = await requestUrl({
        url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.aiApiKey}`,
        },
        body: JSON.stringify({
          model: this.settings.aiModelName,
          messages: [
            {
              role: 'system',
              content: 'You are a task management assistant. Respond only with valid JSON.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: this.settings.aiTemperature,
          max_tokens: this.settings.aiMaxTokens,
        }),
      });

      const data = response.json;
      return this.parseAIResponse(data.choices[0].message.content);
    } catch (error) {
      console.error('OpenAI request failed:', error);
      throw new Error(`AI request failed: ${error.message}`);
    }
  }

  private async requestOpenRouter(prompt: string): Promise<AIResponse> {
    const url = `${this.settings.aiBaseUrl}/chat/completions`;
    
    const requestBody = {
      model: this.settings.aiModelName,
      messages: [
        {
          role: 'system',
          content: 'You are a task management assistant. Respond only with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: this.settings.aiTemperature,
      max_tokens: this.settings.aiMaxTokens,
    };

    console.log('OpenRouter request:', {
      url,
      model: this.settings.aiModelName,
      hasApiKey: !!this.settings.aiApiKey,
      apiKeyPrefix: this.settings.aiApiKey.substring(0, 15),
      requestBody: JSON.stringify(requestBody).substring(0, 200),
    });
    
    try {
      const response = await requestUrl({
        url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.aiApiKey}`,
          'HTTP-Referer': 'https://github.com/szmeku/bebok-tasker',
          'X-Title': 'Old Tasks Frames',
        },
        body: JSON.stringify(requestBody),
        throw: false, // Don't throw on non-2xx status
      });

      console.log('OpenRouter response:', {
        status: response.status,
        headers: response.headers,
        text: response.text?.substring(0, 500),
      });

      if (response.status !== 200) {
        let errorMsg = `Status ${response.status}`;
        try {
          const errorData = JSON.parse(response.text);
          console.error('OpenRouter error data:', errorData);
          errorMsg = errorData.error?.message || JSON.stringify(errorData);
        } catch (e) {
          errorMsg += `: ${response.text}`;
        }
        throw new Error(`OpenRouter API error: ${errorMsg}`);
      }

      const data = response.json;
      console.log('OpenRouter success, choices:', data.choices?.length);
      const content = data.choices[0].message.content;
      console.log('AI response content:', content);
      return this.parseAIResponse(content);
    } catch (error) {
      console.error('OpenRouter request failed:', error);
      throw error;
    }
  }

  private parseAIResponse(text: string): AIResponse {
    console.log('Parsing AI response, length:', text.length);
    
    // Extract JSON from response (might be wrapped in markdown code blocks)
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      console.error('No JSON match found in text:', text.substring(0, 500));
      throw new Error('No valid JSON found in AI response');
    }

    const jsonText = jsonMatch[1] || jsonMatch[0];
    console.log('Extracted JSON:', jsonText);
    
    try {
      const parsed = JSON.parse(jsonText);
      console.log('Parsed AI response:', parsed);
      
      // Validate structure
      if (!parsed.promote || !Array.isArray(parsed.promote)) {
        parsed.promote = [];
      }
      if (!parsed.ignore || !Array.isArray(parsed.ignore)) {
        parsed.ignore = [];
      }

      return parsed as AIResponse;
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      console.error('JSON text was:', jsonText);
      throw new Error('Invalid JSON in AI response');
    }
  }
}
