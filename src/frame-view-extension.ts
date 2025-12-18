import { EditorView, Decoration, DecorationSet, ViewPlugin, ViewUpdate } from '@codemirror/view';
import { RangeSetBuilder } from '@codemirror/state';
import { Frame } from './types';

const MARKER_REGEX = /^<!--\s*old_tasks\s+id=([^\s]+)\s+created=([^\s]+)\s*-->$/;

/**
 * CodeMirror 6 extension to hide lines outside the active frame
 * Detects frames dynamically by finding markers in the document
 */
export function createFrameViewExtension(
  getActiveFrameIndex: () => number,
  isFrameMode: () => boolean
) {
  const hideLineDecoration = Decoration.line({
    attributes: { class: 'old-tasks-hidden-line' }
  });

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        console.log('FrameViewExtension: constructor');
        this.decorations = this.buildDecorations(view);
      }

      update(update: ViewUpdate) {
        // Always rebuild decorations on any update to catch mode changes
        this.decorations = this.buildDecorations(update.view);
      }

      buildDecorations(view: EditorView): DecorationSet {
        const frameMode = isFrameMode();
        const activeFrameIndex = getActiveFrameIndex();
        
        console.log('FrameViewExtension: buildDecorations', { 
          frameMode, 
          activeFrameIndex,
          lines: view.state.doc.lines 
        });

        if (!frameMode) {
          return Decoration.none;
        }

        // Find all markers in the current document
        const doc = view.state.doc;
        const markerLines: number[] = [];
        
        for (let lineNum = 1; lineNum <= doc.lines; lineNum++) {
          const line = doc.line(lineNum);
          const lineText = doc.sliceString(line.from, line.to);
          
          if (MARKER_REGEX.test(lineText)) {
            markerLines.push(lineNum - 1); // Store 0-based index
          }
        }

        console.log('Found markers at lines:', markerLines);

        // Compute frame boundaries based on markers
        // Frame 0: [0, marker[0])
        // Frame i: (marker[i-1], marker[i])
        // Frame last: (marker[last], EOF)
        
        let frameStartLine = 0;
        let frameEndLine = doc.lines - 1;

        if (markerLines.length === 0) {
          // No markers - entire document is frame 0
          if (activeFrameIndex !== 0) {
            // Hide everything if trying to view non-existent frame
            const builder = new RangeSetBuilder<Decoration>();
            for (let lineNum = 1; lineNum <= doc.lines; lineNum++) {
              const line = doc.line(lineNum);
              builder.add(line.from, line.from, hideLineDecoration);
            }
            return builder.finish();
          }
          // Show everything for frame 0
          return Decoration.none;
        }

        // Compute active frame boundaries
        if (activeFrameIndex === 0) {
          // Frame 0: [0, marker[0])
          frameStartLine = 0;
          frameEndLine = markerLines[0] - 1;
        } else if (activeFrameIndex <= markerLines.length) {
          // Frame i: (marker[i-1], marker[i]) or (marker[i-1], EOF)
          frameStartLine = markerLines[activeFrameIndex - 1] + 1;
          
          if (activeFrameIndex < markerLines.length) {
            frameEndLine = markerLines[activeFrameIndex] - 1;
          } else {
            frameEndLine = doc.lines - 1;
          }
        } else {
          // Invalid frame index - hide everything
          const builder = new RangeSetBuilder<Decoration>();
          for (let lineNum = 1; lineNum <= doc.lines; lineNum++) {
            const line = doc.line(lineNum);
            builder.add(line.from, line.from, hideLineDecoration);
          }
          return builder.finish();
        }

        console.log('Active frame boundaries:', { frameStartLine, frameEndLine });

        // Build decorations to hide lines outside the frame
        const builder = new RangeSetBuilder<Decoration>();
        
        for (let lineNum = 1; lineNum <= doc.lines; lineNum++) {
          const line = doc.line(lineNum);
          const lineIndex = lineNum - 1;

          // Hide if outside frame range OR if it's a marker line
          const isMarker = markerLines.includes(lineIndex);
          const outsideFrame = lineIndex < frameStartLine || lineIndex > frameEndLine;
          
          if (outsideFrame || isMarker) {
            builder.add(line.from, line.from, hideLineDecoration);
          }
        }

        const result = builder.finish();
        console.log('FrameViewExtension: built decorations');
        return result;
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}
