export interface FrameMarker {
  lineIndex: number;
  id: string;
  created: string;
}

export interface Frame {
  index: number;
  startLine: number;
  endLine: number;
  marker?: FrameMarker;
  title?: string;
}

export interface TaskBlock {
  startLine: number;
  endLine: number;
  text: string;
}

export interface PromotionSuggestion {
  source_frame: number;
  source_task_start_line: number;
  source_task_end_line: number;
  target_insert_line_in_active_frame: number;
  reason: string;
  confidence: number;
  taskText?: string; // Added by plugin, not from AI
}

export interface AIResponse {
  promote: PromotionSuggestion[];
  ignore: Array<{
    source_frame: number;
    source_task_start_line: number;
    source_task_end_line: number;
  }>;
}

export interface LineMetadata {
  lineId: string;
  lastEdited: string;
  editCount: number;
}

export interface FileMetadata {
  lastSnapshotTextHash: string;
  lines: Record<string, LineMetadata>;
}

export interface PluginSettings {
  aiProvider: 'ollama' | 'openai' | 'openrouter';
  aiBaseUrl: string;
  aiModelName: string;
  aiApiKey: string;
  aiMaxTokens: number;
  aiTemperature: number;
  autoSuggestOnFrame0: boolean;
  acceptAsteriskBullets: boolean;
}

export const DEFAULT_SETTINGS: PluginSettings = {
  aiProvider: 'openrouter',
  aiBaseUrl: 'https://openrouter.ai/api/v1',
  aiModelName: 'anthropic/claude-3.5-sonnet',
  aiApiKey: '',
  aiMaxTokens: 2000,
  aiTemperature: 0.3,
  autoSuggestOnFrame0: false,
  acceptAsteriskBullets: false,
};
