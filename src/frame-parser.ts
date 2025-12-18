import { Frame, FrameMarker } from './types';

const MARKER_REGEX = /^<!--\s*old_tasks\s+id=([^\s]+)\s+created=([^\s]+)\s*-->$/;

export class FrameParser {
  /**
   * Parse markers from document text
   */
  static parseMarkers(text: string): FrameMarker[] {
    const lines = text.split('\n');
    const markers: FrameMarker[] = [];

    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(MARKER_REGEX);
      if (match) {
        markers.push({
          lineIndex: i,
          id: match[1],
          created: match[2],
        });
      }
    }

    return markers;
  }

  /**
   * Compute frame boundaries from markers
   * Frame 0 (newest): [0, m_1)
   * Frame i (1..k-1): (m_i, m_{i+1})
   * Frame k (oldest): (m_k, EOF)
   */
  static computeFrames(text: string): Frame[] {
    const lines = text.split('\n');
    const markers = this.parseMarkers(text);
    const frames: Frame[] = [];

    if (markers.length === 0) {
      // No markers: entire file is one frame
      return [{
        index: 0,
        startLine: 0,
        endLine: lines.length - 1,
      }];
    }

    // Frame 0: [0, m_1)
    frames.push({
      index: 0,
      startLine: 0,
      endLine: markers[0].lineIndex - 1,
    });

    // Frames 1..k-1: (m_i, m_{i+1})
    for (let i = 0; i < markers.length - 1; i++) {
      frames.push({
        index: i + 1,
        startLine: markers[i].lineIndex + 1,
        endLine: markers[i + 1].lineIndex - 1,
        marker: markers[i],
      });
    }

    // Frame k: (m_k, EOF)
    const lastMarker = markers[markers.length - 1];
    frames.push({
      index: markers.length,
      startLine: lastMarker.lineIndex + 1,
      endLine: lines.length - 1,
      marker: lastMarker,
    });

    return frames;
  }

  /**
   * Extract frame title from first heading or first non-empty line
   */
  static extractFrameTitle(text: string, frame: Frame): string {
    const lines = text.split('\n');
    
    for (let i = frame.startLine; i <= frame.endLine && i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Check for heading
      const headingMatch = line.match(/^#+\s+(.+)$/);
      if (headingMatch) {
        return headingMatch[1];
      }

      // Return first non-empty line snippet
      return line.substring(0, 50) + (line.length > 50 ? '...' : '');
    }

    return '(empty)';
  }

  /**
   * Generate a new marker line
   */
  static generateMarker(): string {
    const id = this.generateUUID();
    const created = new Date().toISOString();
    return `<!-- old_tasks id=${id} created=${created} -->`;
  }

  private static generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
