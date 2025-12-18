import {
  App,
  Editor,
  MarkdownView,
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
} from 'obsidian';
import { EditorView } from '@codemirror/view';
import { FrameManager } from './frame-manager';
import { FrameParser } from './frame-parser';
import { TaskParser } from './task-parser';
import { AIConnector } from './ai-connector';
import { LineTracker } from './line-tracker';
import { PromotionModal } from './promotion-modal';
import { SettingsTab } from './settings';
import { DEFAULT_SETTINGS, PluginSettings, PromotionSuggestion } from './types';
import { createFrameViewExtension } from './frame-view-extension';

export default class OldTasksFramesPlugin extends Plugin {
  settings: PluginSettings;
  frameManager: FrameManager;
  lineTracker: LineTracker;
  aiConnector: AIConnector;
  private debounceTimer: NodeJS.Timeout | null = null;

  async onload() {
    await this.loadSettings();

    this.frameManager = new FrameManager();
    this.lineTracker = new LineTracker();
    this.aiConnector = new AIConnector(this.settings);

    // Load line tracking metadata
    const metadata = await this.loadData();
    if (metadata?.lineMetadata) {
      this.lineTracker.loadMetadata(metadata.lineMetadata);
    }

    // Register CodeMirror extension for frame view
    this.registerEditorExtension([
      createFrameViewExtension(
        () => {
          const index = this.frameManager.getActiveFrameIndex();
          console.log('Extension getActiveFrameIndex:', index);
          return index;
        },
        () => {
          const mode = this.frameManager.getCurrentMode();
          console.log('Extension isFrameMode:', mode);
          return mode === 'frame';
        }
      ),
    ]);

    // Register commands
    this.registerCommands();

    // Add settings tab
    this.addSettingTab(new SettingsTab(this.app, this));

    // Register editor change handler for line tracking
    this.registerEvent(
      this.app.workspace.on('editor-change', (editor: Editor) => {
        this.onEditorChange(editor);
      })
    );

    console.log('Old Tasks Frames plugin loaded');
  }

  onunload() {
    console.log('Old Tasks Frames plugin unloaded');
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    // Update AI connector with new settings
    this.aiConnector = new AIConnector(this.settings);
  }

  private registerCommands() {
    // Ctrl+Enter: New Frame
    this.addCommand({
      id: 'new-frame',
      name: 'New Frame (clean workspace)',
      editorCallback: (editor: Editor, view: MarkdownView) => {
        this.frameManager.setEditor(editor, view);
        if (this.frameManager.insertNewFrame()) {
          new Notice('New frame created');
          this.refreshEditorView(view);
        }
      },
      hotkeys: [{ modifiers: ['Ctrl', 'Shift'], key: 'Enter' }],
    });

    // Toggle mode
    this.addCommand({
      id: 'toggle-mode',
      name: 'Toggle Regular/Frame View',
      editorCallback: (editor: Editor, view: MarkdownView) => {
        this.frameManager.setEditor(editor, view);
        this.frameManager.toggleMode();
        const mode = this.frameManager.getCurrentMode();
        new Notice(`Switched to ${mode} mode`);
        this.refreshEditorView(view);
      },
    });

    // Switch frame (picker)
    this.addCommand({
      id: 'switch-frame',
      name: 'Switch Frame...',
      editorCallback: (editor: Editor, view: MarkdownView) => {
        this.frameManager.setEditor(editor, view);
        this.showFramePicker(view);
      },
    });

    // Next/newer frame
    this.addCommand({
      id: 'next-frame',
      name: 'Jump to Next/Newer Frame',
      editorCallback: (editor: Editor, view: MarkdownView) => {
        this.frameManager.setEditor(editor, view);
        if (this.frameManager.goToNewerFrame()) {
          const idx = this.frameManager.getActiveFrameIndex();
          new Notice(`Switched to Frame ${idx}`);
          this.refreshEditorView(view);
        } else {
          new Notice('Already at newest frame');
        }
      },
    });

    // Previous/older frame
    this.addCommand({
      id: 'prev-frame',
      name: 'Jump to Previous/Older Frame',
      editorCallback: (editor: Editor, view: MarkdownView) => {
        this.frameManager.setEditor(editor, view);
        if (this.frameManager.goToOlderFrame()) {
          const idx = this.frameManager.getActiveFrameIndex();
          new Notice(`Switched to Frame ${idx}`);
          this.refreshEditorView(view);
        } else {
          new Notice('Already at oldest frame');
        }
      },
    });

    // AI: Suggest promotions
    this.addCommand({
      id: 'ai-suggest',
      name: 'AI: Suggest Promotions',
      editorCallback: async (editor: Editor, view: MarkdownView) => {
        this.frameManager.setEditor(editor, view);
        await this.runAISuggestions(editor);
      },
    });
  }

  private refreshEditorView(view: MarkdownView) {
    const cmEditor = (view as any).editor?.cm as EditorView;
    if (cmEditor) {
      cmEditor.dispatch({});
    }
  }

  private showFramePicker(view: MarkdownView) {
    const frames = this.frameManager.getFrames();
    const items = frames.map((frame, idx) => {
      const info = this.frameManager.getFrameInfo(idx);
      return {
        index: idx,
        title: info.title,
        created: info.created,
      };
    });

    // Create a simple modal for frame selection
    const modal = new FramePickerModal(this.app, items, (index: number) => {
      this.frameManager.switchToFrameView(index);
      new Notice(`Switched to Frame ${index}`);
      this.refreshEditorView(view);
    });
    modal.open();
  }

  private async runAISuggestions(editor: Editor) {
    const text = editor.getValue();
    const frames = this.frameManager.getFrames();
    const activeFrameIndex = this.frameManager.getActiveFrameIndex();

    if (frames.length === 0) {
      new Notice('No frames found');
      return;
    }

    // Get current frame tasks
    const currentFrame = frames[activeFrameIndex];
    const currentTasks = TaskParser.extractFrameTasks(
      text,
      currentFrame.startLine,
      currentFrame.endLine,
      this.settings.acceptAsteriskBullets
    );

    // Get older frames tasks
    const olderFramesTasks = new Map();
    for (let i = activeFrameIndex + 1; i < frames.length; i++) {
      const frame = frames[i];
      const tasks = TaskParser.extractFrameTasks(
        text,
        frame.startLine,
        frame.endLine,
        this.settings.acceptAsteriskBullets
      );
      if (tasks.length > 0) {
        olderFramesTasks.set(i, tasks);
      }
    }

    console.log('AI Suggestions Debug:', {
      frames: frames.map((f, i) => ({
        index: i,
        startLine: f.startLine,
        endLine: f.endLine,
        content: text.split('\n').slice(f.startLine, f.endLine + 1),
      })),
      currentFrameIndex: activeFrameIndex,
      currentTasks: currentTasks.map(t => ({ lines: `${t.startLine}-${t.endLine}`, text: t.text })),
      olderFramesTasks: Array.from(olderFramesTasks.entries()).map(([frameIdx, tasks]) => ({
        frame: frameIdx,
        tasks: tasks.map(t => ({ lines: `${t.startLine}-${t.endLine}`, text: t.text })),
      })),
    });

    if (olderFramesTasks.size === 0) {
      new Notice('No tasks in older frames');
      return;
    }

    try {
      new Notice('Requesting AI suggestions...');
      const response = await this.aiConnector.suggestPromotions(
        currentTasks,
        olderFramesTasks
      );

      if (response.promote.length === 0) {
        new Notice('No promotion suggestions');
        return;
      }

      // Add task text to suggestions
      const lines = text.split('\n');
      const suggestionsWithText = response.promote.map(suggestion => ({
        ...suggestion,
        taskText: lines
          .slice(suggestion.source_task_start_line, suggestion.source_task_end_line + 1)
          .join('\n'),
      }));

      // Show promotion modal
      const modal = new PromotionModal(
        this.app,
        suggestionsWithText,
        (suggestion, removeOriginal) => {
          this.promoteTask(editor, suggestion, removeOriginal);
        },
        (suggestion) => {
          // Ignore - do nothing
        }
      );
      modal.open();
    } catch (error) {
      new Notice(`AI request failed: ${error.message}`);
      console.error(error);
    }
  }

  private promoteTask(
    editor: Editor,
    suggestion: PromotionSuggestion,
    removeOriginal: boolean
  ) {
    const lines = editor.getValue().split('\n');

    // Extract task block
    const taskLines = lines.slice(
      suggestion.source_task_start_line,
      suggestion.source_task_end_line + 1
    );
    const taskText = taskLines.join('\n');

    // Get current frame
    const frames = this.frameManager.getFrames();
    const activeFrame = frames[this.frameManager.getActiveFrameIndex()];

    // Always insert at the START of the active frame (line 0)
    const insertLine = activeFrame.startLine;

    editor.replaceRange(
      taskText + '\n',
      { line: insertLine, ch: 0 },
      { line: insertLine, ch: 0 }
    );

    // Remove original if requested
    if (removeOriginal) {
      // Adjust line numbers after insertion
      const adjustedStart = suggestion.source_task_start_line + taskLines.length;
      const adjustedEnd = suggestion.source_task_end_line + taskLines.length;

      editor.replaceRange(
        '',
        { line: adjustedStart, ch: 0 },
        { line: adjustedEnd + 1, ch: 0 }
      );
    }

    this.frameManager.refreshFrames();
  }

  private onEditorChange(editor: Editor) {
    // Debounce line tracking updates
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.updateLineTracking(editor);
    }, 750);
  }

  private async updateLineTracking(editor: Editor) {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view || !view.file) return;

    const filePath = view.file.path;
    const newText = editor.getValue();

    // Get previous text from cache or file
    const oldText = await this.app.vault.cachedRead(view.file);

    this.lineTracker.updateDocument(filePath, oldText, newText);

    // Save metadata
    await this.saveData({
      ...this.settings,
      lineMetadata: this.lineTracker.exportMetadata(),
    });
  }
}

class FramePickerModal extends Modal {
  private items: Array<{ index: number; title: string; created?: string }>;
  private onSelect: (index: number) => void;

  constructor(
    app: App,
    items: Array<{ index: number; title: string; created?: string }>,
    onSelect: (index: number) => void
  ) {
    super(app);
    this.items = items;
    this.onSelect = onSelect;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl('h2', { text: 'Select Frame' });

    const listEl = contentEl.createEl('div', { cls: 'frame-list' });

    this.items.forEach(item => {
      const itemEl = listEl.createEl('div', { cls: 'frame-item' });
      itemEl.addEventListener('click', () => {
        this.onSelect(item.index);
        this.close();
      });

      const titleEl = itemEl.createEl('div', { cls: 'frame-title' });
      titleEl.createEl('strong', { text: `Frame ${item.index}` });
      titleEl.createEl('span', { text: `: ${item.title}` });

      if (item.created) {
        itemEl.createEl('div', {
          cls: 'frame-created',
          text: new Date(item.created).toLocaleString(),
        });
      }
    });
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}
