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
Consider:
- Duplicates or continuations
- Dependencies
- Priority/urgency
- Stale/irrelevant tasks to ignore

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
      apiKeyPrefix: this.settings.aiApiKey.substring(0, 10),
    });
    
    try {
      const response = await requestUrl({
        url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.aiApiKey}`,
          'HTTP-Referer': 'https://github.com/yourusername/bebok-tasker',
          'X-Title': 'Old Tasks Frames',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('OpenRouter response status:', response.status);
      const data = response.json;
      console.log('OpenRouter response data:', data);
      return this.parseAIResponse(data.choices[0].message.content);
    } catch (error) {
      console.error('OpenRouter request failed:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        response: error.response,
      });
      
      // Try to parse error response
      try {
        const errorData = JSON.parse(error.response);
        console.error('OpenRouter error response:', errorData);
        throw new Error(`OpenRouter API error: ${errorData.error?.message || JSON.stringify(errorData)}`);
      } catch (parseError) {
        throw new Error(`AI request failed: ${error.message}`);
      }
    }
  }

  private parseAIResponse(text: string): AIResponse {
    // Extract JSON from response (might be wrapped in markdown code blocks)
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('No valid JSON found in AI response');
    }

    const jsonText = jsonMatch[1] || jsonMatch[0];
    
    try {
      const parsed = JSON.parse(jsonText);
      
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
      throw new Error('Invalid JSON in AI response');
    }
  }
}
