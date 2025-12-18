# Plan: Old Tasks Frames Plugin Implementation

## Progress

### Step 1: Project Setup ✓
- [x] Initialize npm project
- [x] Install dependencies (obsidian, typescript, esbuild, diff-match-patch)
- [x] Create tsconfig.json
- [x] Create manifest.json
- [x] Create build configuration (esbuild)
- [x] Create .gitignore

### Step 2: Core Frame Logic ✓
- [x] Frame parser (detect markers, compute boundaries)
- [x] Frame manager (state management)
- [x] Frame view mode (hide/show logic)

### Step 3: Commands & UI ✓
- [x] Ctrl+Enter: new frame command
- [x] Toggle mode command
- [x] Frame picker (switch frame)
- [x] Navigation commands (next/prev frame)

### Step 4: Task Parsing ✓
- [x] Task line detection
- [x] Subtask handling
- [x] Task block extraction

### Step 5: AI Integration ✓
- [x] Settings for AI provider
- [x] Ollama/OpenAI connector
- [x] AI promotion logic
- [x] Promotion UI panel

### Step 6: Line Edit Tracking ✓
- [x] diff-match-patch integration
- [x] Line ID mapping
- [x] Metadata persistence
- [x] UI decorations (gutter/hover)

---

## Current Status
Implementation complete. Plugin built successfully.
