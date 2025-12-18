import { Editor, EditorPosition } from 'obsidian';
import { Frame } from './types';
import { FrameParser } from './frame-parser';

export type ViewMode = 'regular' | 'frame';

export class FrameManager {
  private currentMode: ViewMode = 'regular';
  private activeFrameIndex: number = 0;
  private frames: Frame[] = [];
  private editor: Editor | null = null;

  setEditor(editor: Editor) {
    this.editor = editor;
    this.refreshFrames();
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
    if (!this.editor) return;

    if (this.currentMode === 'regular') {
      // Show everything - remove any hiding
      this.showAllLines();
    } else {
      // Frame mode - show only active frame
      this.showOnlyFrame(this.activeFrameIndex);
    }
  }

  private showAllLines() {
    // In Obsidian, we can't directly hide lines in the editor
    // Instead, we'll use a different approach: fold/unfold sections
    // For now, this is a placeholder - actual implementation will use CodeMirror extensions
  }

  private showOnlyFrame(frameIndex: number) {
    // Placeholder for frame view implementation
    // Will use CodeMirror 6 decorations/extensions to hide lines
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
