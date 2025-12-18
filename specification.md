# Spec: Obsidian plugin “old_tasks frames”

## Goal

Work in a single `.md` file, but slice it into multiple “frames” using `old_tasks` markers so you can switch views and only see (and edit) one frame at a time. `Ctrl+Enter` creates a new clean frame. Optional AI proposes promoting tasks from older frames into the current one. Track “when which line was edited” using an existing diff framework.

---

## File format

### Marker line (frame boundary)

Use an invisible marker that survives Markdown and other editors:

* Default marker (HTML comment):

```md
<!-- old_tasks id=<uuid> created=<ISO8601> -->
```

Notes:

* Marker splits the file into frames.
* Everything *above* the first marker is the newest frame.
* Each marker begins an older frame region (content after marker until next marker or EOF).

### Frames definition

Given markers at line indices (m_1 < m_2 < ... < m_k):

* Frame 0 (newest): lines `[0, m_1)`
* Frame i (1..k-1): lines `(m_i, m_{i+1})`
* Frame k (oldest): lines `(m_k, EOF)`

Legend:

* (m_i): 0-based line index of marker i
* `[a,b)`: includes a, excludes b
* `(a,b)`: excludes markers themselves

Markers are not part of any frame content.

---

## Views / modes

### Mode A: Regular Markdown

* Show and edit the full file normally.
* No hiding/folding applied.

### Mode B: Frame View

* User selects one frame index `activeFrame`.
* Editor shows only that frame’s lines (markers and other frames hidden).
* Edits apply to the underlying file (the plugin maps visible lines to real document lines).

Minimum UI:

* Command palette: “Switch Frame…” opens a quick picker listing frames (newest first) with:

  * created timestamp from marker (if present)
  * optional inferred title: first heading in that frame or first non-empty line snippet

---

## Keyboard + commands

### `Ctrl+Enter`: “New Frame (clean workspace)”

Behavior:

1. Insert a new marker line at current cursor line **boundary** (default: insert marker on its own line immediately **below** the current line).
2. After insertion:

   * Set `activeFrame = 0` (newest).
   * Switch to Frame View.
   * Move cursor to top of file (line 0) or keep cursor position if already above newly inserted marker (implementation choice, but must be deterministic).

Result:

* You keep writing above the newest marker.
* Older frames accumulate below as more markers get inserted over time.

### Other required commands

* Toggle Mode: Regular ↔ Frame View
* Switch Frame… (picker)
* Jump to Next/Newer Frame
* Jump to Previous/Older Frame

---

## Task parsing (for AI + optional UI helpers)

### What counts as a task line

A task is a single Markdown task checkbox line:

* `- [ ] ...`
* `- [x] ...` (case-insensitive)

Optional: also accept `* [ ]` bullets if enabled by setting.

Subtasks:

* Indented checkbox lines belong to the parent task when moving/promoting (preserve indentation block until next non-indented sibling).

---

## AI feature (Qwen): “promote from older frames”

### When it runs

* Manually via command: “AI: Suggest Promotions”
* (Optional setting) Auto-run on switching into Frame 0, debounced (e.g., 1.5s after last edit)

### Input

* Current frame tasks (Frame 0 by default, or `activeFrame` if user wants)
* Older frames tasks (all frames with index > activeFrame, or a selectable range)

### Output (must be strict JSON)

The model must return:

```json
{
  "promote": [
    {
      "source_frame": 3,
      "source_task_start_line": 120,
      "source_task_end_line": 124,
      "target_insert_line_in_active_frame": 0,
      "reason": "duplicate/continuation/dependency/priority",
      "confidence": 0.0
    }
  ],
  "ignore": [
    { "source_frame": 2, "source_task_start_line": 88, "source_task_end_line": 88 }
  ]
}
```

Constraints:

* `confidence` in `[0,1]`
* Line numbers are **absolute document line indices** (not frame-relative), so actions remain valid even if UI is filtered.

### UI for AI suggestions

* Panel listing suggestions with:

  * task text preview
  * reason + confidence
  * buttons: Promote, Promote+RemoveOriginal, Ignore
* Promote operation must be transactional:

  * Copy/move the exact line block `[start_line, end_line]` into the active frame at requested position.
  * Preserve indentation and blank lines around task blocks.

### Qwen connector requirement

Plugin must support at least one of:

* Ollama-compatible endpoint (local): `POST /api/generate` or `POST /v1/chat/completions` (configurable)
* Generic OpenAI-style compatible endpoint (base URL + API key)

Settings:

* provider type
* base URL
* model name (default “qwen2.5” or user-specified)
* API key (if needed)
* max tokens, temperature

---

## Line edit tracking (“when which line was edited”)

### Requirement: use an existing framework

Use the npm library **diff-match-patch** (or equivalent mature diff lib) to map edits across versions.

### What to store

Per file:

* `lastSnapshotTextHash`
* Per-line metadata keyed by a stable `lineId`:

  * `lineId`: stable ID that survives edits via diff mapping
  * `lastEdited`: ISO8601 timestamp
  * `editCount`: integer

### How to implement (minimum viable)

On each document change (debounced, e.g. 750ms):

1. Compute diff between previous text and new text using diff-match-patch.
2. Update a line mapping:

   * unchanged lines preserve `lineId`
   * inserted lines get new `lineId`
   * modified lines keep `lineId` but update `lastEdited`
3. Persist metadata in plugin data store (JSON) keyed by vault path + file path.

### Exposing edit info in UI (minimum)

In Frame View, add a lightweight gutter/decoration:

* show relative age (e.g., “2d”, “5h”) or a dot intensity
* on hover: exact timestamp

Optional: command “Show edit heatmap” (only if easy).

---

## Non-goals (explicitly out of scope for v1)

* Syncing edit metadata across devices without conflicts (store locally; later can add merge strategy)
* Full Git blame integration (can be an optional v2; not required for line timestamps)
* Parsing arbitrary todo formats beyond checkbox tasks

---

## Acceptance criteria

1. Multiple markers create multiple frames; switching frames shows only that frame in Frame View.
2. `Ctrl+Enter` always creates a new marker and yields an empty/clean workspace above it (Frame 0).
3. Regular mode shows the raw file unchanged and fully readable in any Markdown editor.
4. AI suggestions (when configured) can promote/move task blocks from older frames into the active frame with one click.
5. Per-line last-edited timestamps update correctly across edits, with stable IDs surviving insertions/deletions via diff-match-patch mapping.

