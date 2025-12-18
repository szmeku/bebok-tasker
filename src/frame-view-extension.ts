import { EditorView, Decoration, DecorationSet, ViewPlugin, ViewUpdate } from '@codemirror/view';
import { RangeSetBuilder } from '@codemirror/state';
import { Frame } from './types';

/**
 * CodeMirror 6 extension to hide lines outside the active frame
 */
export function createFrameViewExtension(
  getActiveFrame: () => Frame | null,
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
        const frame = getActiveFrame();
        
        console.log('FrameViewExtension: buildDecorations', { 
          frameMode, 
          frame,
          lines: view.state.doc.lines 
        });

        if (!frameMode) {
          return Decoration.none;
        }

        if (!frame) {
          return Decoration.none;
        }

        const builder = new RangeSetBuilder<Decoration>();
        const doc = view.state.doc;

        // Hide all lines outside the active frame
        for (let lineNum = 1; lineNum <= doc.lines; lineNum++) {
          const line = doc.line(lineNum);
          const lineIndex = lineNum - 1; // Convert to 0-based

          // Hide if outside frame range
          if (lineIndex < frame.startLine || lineIndex > frame.endLine) {
            builder.add(line.from, line.from, hideLineDecoration);
          }
        }

        const result = builder.finish();
        console.log('FrameViewExtension: built decorations', result);
        return result;
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}
