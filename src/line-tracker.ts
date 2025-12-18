import { diff_match_patch } from 'diff-match-patch';
import { FileMetadata, LineMetadata } from './types';

export class LineTracker {
  private dmp: diff_match_patch;
  private metadata: Map<string, FileMetadata> = new Map();

  constructor() {
    this.dmp = new diff_match_patch();
  }

  /**
   * Update line metadata after document change
   */
  updateDocument(filePath: string, oldText: string, newText: string) {
    const oldLines = oldText.split('\n');
    const newLines = newText.split('\n');

    // Get or create metadata for this file
    let fileMetadata = this.metadata.get(filePath);
    if (!fileMetadata) {
      fileMetadata = {
        lastSnapshotTextHash: this.hashText(oldText),
        lines: {},
      };
      this.metadata.set(filePath, fileMetadata);
    }

    // Compute diff
    const diffs = this.dmp.diff_main(oldText, newText);
    this.dmp.diff_cleanupSemantic(diffs);

    // Build new line mapping
    const newLineMetadata: Record<string, LineMetadata> = {};
    const timestamp = new Date().toISOString();

    let oldLineIdx = 0;
    let newLineIdx = 0;
    let charIdx = 0;

    for (const [op, text] of diffs) {
      const lines = text.split('\n');
      const lineCount = lines.length - 1;

      if (op === 0) {
        // Unchanged - preserve line IDs
        for (let i = 0; i <= lineCount; i++) {
          const oldLineId = this.getLineId(filePath, oldLineIdx);
          const existing = fileMetadata.lines[oldLineId];

          newLineMetadata[oldLineId] = existing || {
            lineId: oldLineId,
            lastEdited: timestamp,
            editCount: 0,
          };

          oldLineIdx++;
          newLineIdx++;
        }
      } else if (op === -1) {
        // Deleted - skip old lines
        oldLineIdx += lineCount + 1;
      } else if (op === 1) {
        // Inserted - create new line IDs
        for (let i = 0; i <= lineCount; i++) {
          const newLineId = this.generateLineId();
          newLineMetadata[newLineId] = {
            lineId: newLineId,
            lastEdited: timestamp,
            editCount: 1,
          };
          newLineIdx++;
        }
      }

      charIdx += text.length;
    }

    // Update metadata
    fileMetadata.lines = newLineMetadata;
    fileMetadata.lastSnapshotTextHash = this.hashText(newText);
  }

  /**
   * Get line metadata for a specific line in a file
   */
  getLineMetadata(filePath: string, lineIndex: number): LineMetadata | null {
    const fileMetadata = this.metadata.get(filePath);
    if (!fileMetadata) return null;

    const lineId = this.getLineId(filePath, lineIndex);
    return fileMetadata.lines[lineId] || null;
  }

  /**
   * Get all line metadata for a file
   */
  getFileMetadata(filePath: string): FileMetadata | null {
    return this.metadata.get(filePath) || null;
  }

  /**
   * Load metadata from storage
   */
  loadMetadata(data: Record<string, FileMetadata>) {
    this.metadata = new Map(Object.entries(data));
  }

  /**
   * Export metadata for storage
   */
  exportMetadata(): Record<string, FileMetadata> {
    return Object.fromEntries(this.metadata);
  }

  private getLineId(filePath: string, lineIndex: number): string {
    const fileMetadata = this.metadata.get(filePath);
    if (!fileMetadata) return this.generateLineId();

    // Find line ID by index in current mapping
    const entries = Object.entries(fileMetadata.lines);
    if (lineIndex < entries.length) {
      return entries[lineIndex][0];
    }

    return this.generateLineId();
  }

  private generateLineId(): string {
    return `line_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private hashText(text: string): string {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }
}
