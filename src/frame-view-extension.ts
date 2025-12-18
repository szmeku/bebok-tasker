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
    attributes: { style: 'display: none;' }
  });

  const hideMarkerDecoration = Decoration.line({
    attributes: { style: 'display: none;' }
  });

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.buildDecorations(view);
      }

      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view: EditorView): DecorationSet {
        if (!isFrameMode()) {
          return Decoration.none;
        }

        const frame = getActiveFrame();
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

        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}
