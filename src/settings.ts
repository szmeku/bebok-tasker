import { App, PluginSettingTab, Setting } from 'obsidian';
import OldTasksFramesPlugin from './main';

export class SettingsTab extends PluginSettingTab {
  plugin: OldTasksFramesPlugin;

  constructor(app: App, plugin: OldTasksFramesPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Old Tasks Frames Settings' });

    // AI Provider
    new Setting(containerEl)
      .setName('AI Provider')
      .setDesc('Choose AI provider: OpenRouter (recommended), Ollama (local), or OpenAI-compatible')
      .addDropdown(dropdown =>
        dropdown
          .addOption('openrouter', 'OpenRouter')
          .addOption('ollama', 'Ollama (local)')
          .addOption('openai', 'OpenAI-compatible')
          .setValue(this.plugin.settings.aiProvider)
          .onChange(async value => {
            this.plugin.settings.aiProvider = value as 'ollama' | 'openai' | 'openrouter';
            await this.plugin.saveSettings();
          })
      );

    // Base URL
    new Setting(containerEl)
      .setName('AI Base URL')
      .setDesc('Base URL for AI API (OpenRouter: https://openrouter.ai/api/v1, Ollama: http://localhost:11434)')
      .addText(text =>
        text
          .setPlaceholder('https://openrouter.ai/api/v1')
          .setValue(this.plugin.settings.aiBaseUrl)
          .onChange(async value => {
            this.plugin.settings.aiBaseUrl = value;
            await this.plugin.saveSettings();
          })
      );

    // Model Name
    new Setting(containerEl)
      .setName('Model Name')
      .setDesc('AI model to use (OpenRouter: anthropic/claude-3.5-sonnet, google/gemini-2.0-flash-exp, etc.)')
      .addText(text =>
        text
          .setPlaceholder('anthropic/claude-3.5-sonnet')
          .setValue(this.plugin.settings.aiModelName)
          .onChange(async value => {
            this.plugin.settings.aiModelName = value;
            await this.plugin.saveSettings();
          })
      );

    // API Key
    new Setting(containerEl)
      .setName('API Key')
      .setDesc('API key (required for OpenRouter and OpenAI, get from openrouter.ai/keys)')
      .addText(text =>
        text
          .setPlaceholder('sk-or-v1-...')
          .setValue(this.plugin.settings.aiApiKey)
          .onChange(async value => {
            this.plugin.settings.aiApiKey = value;
            await this.plugin.saveSettings();
          })
      );

    // Max Tokens
    new Setting(containerEl)
      .setName('Max Tokens')
      .setDesc('Maximum tokens for AI response')
      .addText(text =>
        text
          .setPlaceholder('2000')
          .setValue(String(this.plugin.settings.aiMaxTokens))
          .onChange(async value => {
            const num = parseInt(value);
            if (!isNaN(num)) {
              this.plugin.settings.aiMaxTokens = num;
              await this.plugin.saveSettings();
            }
          })
      );

    // Temperature
    new Setting(containerEl)
      .setName('Temperature')
      .setDesc('AI temperature (0.0-1.0, lower = more deterministic)')
      .addText(text =>
        text
          .setPlaceholder('0.3')
          .setValue(String(this.plugin.settings.aiTemperature))
          .onChange(async value => {
            const num = parseFloat(value);
            if (!isNaN(num)) {
              this.plugin.settings.aiTemperature = num;
              await this.plugin.saveSettings();
            }
          })
      );

    // Auto-suggest
    new Setting(containerEl)
      .setName('Auto-suggest on Frame 0')
      .setDesc('Automatically run AI suggestions when switching to Frame 0')
      .addToggle(toggle =>
        toggle
          .setValue(this.plugin.settings.autoSuggestOnFrame0)
          .onChange(async value => {
            this.plugin.settings.autoSuggestOnFrame0 = value;
            await this.plugin.saveSettings();
          })
      );

    // Accept asterisk bullets
    new Setting(containerEl)
      .setName('Accept * bullets')
      .setDesc('Also recognize * [ ] as task checkboxes (in addition to - [ ])')
      .addToggle(toggle =>
        toggle
          .setValue(this.plugin.settings.acceptAsteriskBullets)
          .onChange(async value => {
            this.plugin.settings.acceptAsteriskBullets = value;
            await this.plugin.saveSettings();
          })
      );
  }
}
