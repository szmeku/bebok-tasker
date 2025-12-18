import { Editor, EditorPosition, MarkdownView } from 'obsidian';
import { Frame } from './types';
import { FrameParser } from './frame-parser';
import { EditorView } from '@codemirror/view';
import { createFrameViewExtension } from './frame-view-extension';

export type ViewMode = 'regular' | 'frame';

export class FrameManager {
  private currentMode: ViewMode = 'regular';
  private activeFrameIndex: number = 0;
  private frames: Frame[] = [];
  private editor: Editor | null = null;
  private view: MarkdownView | null = null;
  private extensionCompartment: any = null;

  setEditor(editor: Editor, view?: MarkdownView) {
    this.editor = editor;
    if (view) {
      this.view = view;
      this.setupExtension();
    }
    this.refreshFrames();
  }

  private setupExtension() {
    if (!this.view) return;

    const cmEditor = (this.view as any).editor?.cm as EditorView;
    if (!cmEditor) return;

    // Create extension that checks our state
    const extension = createFrameViewExtension(
      () => this.getActiveFrame(),
      () => this.currentMode === 'frame'
    );

    // Store extension compartment for updates
    this.extensionCompartment = extension;
  }

  private getActiveFrame(): Frame | null {
    if (this.activeFrameIndex >= 0 && this.activeFrameIndex < this.frames.length) {
      return this.frames[this.activeFrameIndex];
    }
    return null;
  }

  private refreshView() {
    if (!this.view) return;
    
    const cmEditor = (this.view as any).editor?.cm as EditorView;
    if (!cmEditor) return;

    // Force view update by dispatching empty transaction
    cmEditor.dispatch({});
  }

  refreshFrames() {
    if (!this.editor) return;
    const text = this.editor.getValue();
    this.frames = FrameParser.computeFrames(text);
  }

  getFrames(): Frame[] {
    return this.frames;
  }

  getCurrentMode(): ViewMode {
    return this.currentMode;
  }

  getActiveFrameIndex(): number {
    return this.activeFrameIndex;
  }

  setActiveFrame(index: number) {
    if (index >= 0 && index < this.frames.length) {
      this.activeFrameIndex = index;
    }
  }

  toggleMode() {
    this.currentMode = this.currentMode === 'regular' ? 'frame' : 'regular';
    console.log('FrameManager: toggleMode ->', this.currentMode);
    this.applyView();
  }

  switchToFrameView(frameIndex?: number) {
    this.currentMode = 'frame';
    if (frameIndex !== undefined) {
      this.setActiveFrame(frameIndex);
    }
    console.log('FrameManager: switchToFrameView', { mode: this.currentMode, frameIndex: this.activeFrameIndex });
    this.applyView();
  }

  switchToRegularView() {
    this.currentMode = 'regular';
    console.log('FrameManager: switchToRegularView');
    this.applyView();
  }

  /**
   * Apply the current view mode to the editor
   * In frame mode, we need to hide lines outside the active frame
   */
  private applyView() {
    if (!this.editor) return;
    
    // Trigger view refresh to apply/remove decorations
    this.refreshView();
  }

  /**
   * Insert a new frame marker at the current cursor position
   */
  insertNewFrame(): boolean {
    if (!this.editor) return false;

    const cursor = this.editor.getCursor();
    const currentLine = cursor.line;
    
    // Insert marker on the line below current cursor
    const marker = FrameParser.generateMarker();
    const insertLine = currentLine + 1;
    
    // Get current line content to determine if we need a newline
    const lineContent = this.editor.getLine(currentLine);
    const needsNewlineBefore = lineContent.trim().length > 0;
    
    // Insert the marker
    const pos: EditorPosition = { line: insertLine, ch: 0 };
    this.editor.replaceRange(
      (needsNewlineBefore ? '\n' : '') + marker + '\n',
      pos
    );

    // Refresh frames
    this.refreshFrames();

    // Switch to frame 0 view
    this.activeFrameIndex = 0;
    this.switchToFrameView(0);

    // Move cursor to top of file
    this.editor.setCursor({ line: 0, ch: 0 });

    return true;
  }

  /**
   * Navigate to next (newer) frame
   */
  goToNewerFrame(): boolean {
    if (this.activeFrameIndex > 0) {
      this.activeFrameIndex--;
      this.applyView();
      return true;
    }
    return false;
  }

  /**
   * Navigate to previous (older) frame
   */
  goToOlderFrame(): boolean {
    if (this.activeFrameIndex < this.frames.length - 1) {
      this.activeFrameIndex++;
      this.applyView();
      return true;
    }
    return false;
  }

  /**
   * Get frame info for display (title, timestamp)
   */
  getFrameInfo(frameIndex: number): { title: string; created?: string } {
    if (!this.editor || frameIndex >= this.frames.length) {
      return { title: '(invalid)' };
    }

    const frame = this.frames[frameIndex];
    const text = this.editor.getValue();
    const title = FrameParser.extractFrameTitle(text, frame);

    return {
      title,
      created: frame.marker?.created,
    };
  }
}
