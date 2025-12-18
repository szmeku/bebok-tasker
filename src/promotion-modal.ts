import { App, Modal, Notice } from 'obsidian';
import { PromotionSuggestion } from './types';

export class PromotionModal extends Modal {
  private suggestions: PromotionSuggestion[];
  private onPromote: (suggestion: PromotionSuggestion, removeOriginal: boolean) => void;
  private onIgnore: (suggestion: PromotionSuggestion) => void;

  constructor(
    app: App,
    suggestions: PromotionSuggestion[],
    onPromote: (suggestion: PromotionSuggestion, removeOriginal: boolean) => void,
    onIgnore: (suggestion: PromotionSuggestion) => void
  ) {
    super(app);
    this.suggestions = suggestions;
    this.onPromote = onPromote;
    this.onIgnore = onIgnore;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl('h2', { text: 'AI Task Promotion Suggestions' });

    if (this.suggestions.length === 0) {
      contentEl.createEl('p', { text: 'No suggestions found.' });
      return;
    }

    const listEl = contentEl.createEl('div', { cls: 'promotion-list' });

    this.suggestions.forEach((suggestion, index) => {
      const itemEl = listEl.createEl('div', { cls: 'promotion-item' });

      // Header
      const headerEl = itemEl.createEl('div', { cls: 'promotion-header' });
      headerEl.createEl('strong', {
        text: `From Frame ${suggestion.source_frame}`,
      });

      // Task content
      if (suggestion.taskText) {
        const taskEl = itemEl.createEl('div', { cls: 'promotion-task-content' });
        taskEl.createEl('pre', { text: suggestion.taskText });
      }

      // Reason and confidence
      const metaEl = itemEl.createEl('div', { cls: 'promotion-meta' });
      metaEl.createEl('span', { text: `Reason: ${suggestion.reason}` });
      metaEl.createEl('span', {
        text: ` | Confidence: ${(suggestion.confidence * 100).toFixed(0)}%`,
      });

      // Buttons
      const buttonsEl = itemEl.createEl('div', { cls: 'promotion-buttons' });

      const promoteBtn = buttonsEl.createEl('button', { text: 'Promote' });
      promoteBtn.addEventListener('click', () => {
        this.onPromote(suggestion, false);
        itemEl.remove();
        new Notice('Task promoted');
      });

      const promoteRemoveBtn = buttonsEl.createEl('button', {
        text: 'Promote + Remove Original',
      });
      promoteRemoveBtn.addEventListener('click', () => {
        this.onPromote(suggestion, true);
        itemEl.remove();
        new Notice('Task promoted and original removed');
      });

      const ignoreBtn = buttonsEl.createEl('button', { text: 'Ignore' });
      ignoreBtn.addEventListener('click', () => {
        this.onIgnore(suggestion);
        itemEl.remove();
        new Notice('Suggestion ignored');
      });
    });

    // Close button
    const closeBtn = contentEl.createEl('button', { text: 'Close' });
    closeBtn.addEventListener('click', () => this.close());
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}
