import { Editor, EditorPosition } from 'obsidian';
import { Frame } from './types';
import { FrameParser } from './frame-parser';

export type ViewMode = 'regular' | 'frame';

export class FrameManager {
  private currentMode: ViewMode = 'regular';
  private activeFrameIndex: number = 0;
  private frames: Frame[] = [];
  private editor: Editor | null = null;
  private fullText: string = '';
  private isApplyingView: boolean = false;

  setEditor(editor: Editor) {
    this.editor = editor;
    this.refreshFrames();
  }

  refreshFrames() {
    if (!this.editor) return;
    const text = this.editor.getValue();
    this.fullText = text;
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

  /**
   * Update frame content when user edits in frame mode
   */
  updateFrameContent(newFrameText: string) {
    if (this.currentMode !== 'frame' || !this.editor) return;

    const frame = this.frames[this.activeFrameIndex];
    const lines = this.fullText.split('\n');
    
    // Replace the frame's lines with new content
    const newFrameLines = newFrameText.split('\n');
    lines.splice(frame.startLine, frame.endLine - frame.startLine + 1, ...newFrameLines);
    
    // Update full text
    this.fullText = lines.join('\n');
    
    // Recompute frames
    this.frames = FrameParser.computeFrames(this.fullText);
  }

  toggleMode() {
    this.currentMode = this.currentMode === 'regular' ? 'frame' : 'regular';
    this.applyView();
  }

  switchToFrameView(frameIndex?: number) {
    this.currentMode = 'frame';
    if (frameIndex !== undefined) {
      this.setActiveFrame(frameIndex);
    }
    this.applyView();
  }

  switchToRegularView() {
    this.currentMode = 'regular';
    this.applyView();
  }

  /**
   * Apply the current view mode to the editor
   * In frame mode, we need to hide lines outside the active frame
   */
  private applyView() {
    if (!this.editor || this.isApplyingView) return;

    this.isApplyingView = true;

    try {
      if (this.currentMode === 'regular') {
        this.showAllLines();
      } else {
        this.showOnlyFrame(this.activeFrameIndex);
      }
    } finally {
      this.isApplyingView = false;
    }
  }

  private showAllLines() {
    if (!this.editor) return;
    
    // Restore full text
    const currentText = this.editor.getValue();
    if (currentText !== this.fullText) {
      this.editor.setValue(this.fullText);
    }
  }

  private showOnlyFrame(frameIndex: number) {
    if (!this.editor || frameIndex >= this.frames.length) return;

    const frame = this.frames[frameIndex];
    const lines = this.fullText.split('\n');
    
    // Extract only the active frame's lines
    const frameLines = lines.slice(frame.startLine, frame.endLine + 1);
    const frameText = frameLines.join('\n');
    
    // Replace editor content with frame-only view
    this.editor.setValue(frameText);
    
    // Move cursor to start
    this.editor.setCursor({ line: 0, ch: 0 });
  }

  /**
   * Insert a new frame marker at the current cursor position
   */
  insertNewFrame(): boolean {
    if (!this.editor) return false;

    // Make sure we're in regular mode to see full text
    const wasInFrameMode = this.currentMode === 'frame';
    if (wasInFrameMode) {
      this.switchToRegularView();
    }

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

    // Refresh frames with updated text
    this.refreshFrames();

    // Switch to frame 0 view
    this.activeFrameIndex = 0;
    this.switchToFrameView(0);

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
