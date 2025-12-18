# Old Tasks Frames - Obsidian Plugin

Work in a single `.md` file, but slice it into multiple "frames" using `old_tasks` markers so you can switch views and only see (and edit) one frame at a time.

## Features

- **Frame-based editing**: Split your document into multiple frames using HTML comment markers
- **Clean workspace**: `Ctrl+Enter` creates a new frame, giving you a fresh workspace
- **Frame navigation**: Switch between frames, jump to newer/older frames
- **AI task promotion**: Use Qwen/Ollama to suggest promoting tasks from older frames to current frame
- **Line edit tracking**: Track when each line was last edited using diff-match-patch

## Usage

### Creating Frames

Press `Ctrl+Enter` to insert a new frame marker. This creates a clean workspace above the marker, pushing older content below.

Markers look like:
```html
<!-- old_tasks id=<uuid> created=<ISO8601> -->
```

### Switching Views

- **Regular Mode**: See the entire file normally
- **Frame Mode**: See only one frame at a time

Use the command palette:
- "Toggle Regular/Frame View"
- "Switch Frame..." - opens a picker
- "Jump to Next/Newer Frame"
- "Jump to Previous/Older Frame"

### AI Task Promotion

Configure AI settings in plugin settings:
- **OpenRouter** (recommended): Access to Claude, GPT-4, Gemini, etc.
- **Ollama** (local): Run models locally
- **OpenAI-compatible**: Any OpenAI API compatible endpoint

Run "AI: Suggest Promotions" to get suggestions for promoting tasks from older frames to the current frame.

The AI analyzes:
- Duplicates or continuations
- Dependencies
- Priority/urgency
- Stale/irrelevant tasks

**OpenRouter Setup:**
1. Get API key from [openrouter.ai/keys](https://openrouter.ai/keys)
2. Go to Settings → Old Tasks Frames
3. Set Provider: OpenRouter
4. Base URL: `https://openrouter.ai/api/v1`
5. Model: `anthropic/claude-3.5-sonnet` (or `google/gemini-2.0-flash-exp` for free)
6. Paste your API key

### Line Edit Tracking

The plugin tracks when each line was last edited using diff-match-patch. This metadata persists across sessions.

## Settings

- **AI Provider**: OpenRouter (recommended), Ollama (local), or OpenAI-compatible
- **AI Base URL**: 
  - OpenRouter: `https://openrouter.ai/api/v1`
  - Ollama: `http://localhost:11434`
- **Model Name**: 
  - OpenRouter: `anthropic/claude-3.5-sonnet`, `google/gemini-2.0-flash-exp`, etc.
  - Ollama: `qwen2.5`, `llama3`, etc.
- **API Key**: Required for OpenRouter/OpenAI (get from openrouter.ai/keys)
- **Max Tokens**: Maximum tokens for AI response
- **Temperature**: AI temperature (0.0-1.0, lower = more deterministic)
- **Auto-suggest on Frame 0**: Automatically run AI suggestions when switching to newest frame
- **Accept * bullets**: Also recognize `* [ ]` as task checkboxes

## Installation & Testing

### Method 1: Manual Installation (for testing)

1. **Build the plugin:**
   ```bash
   npm install
   npm run build
   ```

2. **Locate your Obsidian vault's plugin directory:**
   - Navigate to your vault folder
   - Find or create: `.obsidian/plugins/`

3. **Copy plugin files:**
   ```bash
   # Create plugin directory
   mkdir -p /path/to/your/vault/.obsidian/plugins/old-tasks-frames
   
   # Copy required files
   cp main.js /path/to/your/vault/.obsidian/plugins/old-tasks-frames/
   cp manifest.json /path/to/your/vault/.obsidian/plugins/old-tasks-frames/
   cp src/styles.css /path/to/your/vault/.obsidian/plugins/old-tasks-frames/styles.css
   ```

4. **Enable the plugin:**
   - Open Obsidian
   - Go to Settings → Community plugins
   - Disable "Safe mode" if enabled
   - Find "Old Tasks Frames" in the list
   - Toggle it on

5. **Configure AI settings (optional):**
   - Go to Settings → Old Tasks Frames
   - Set AI provider (Ollama or OpenAI-compatible)
   - Configure base URL (e.g., `http://localhost:11434` for Ollama)
   - Set model name (e.g., `qwen2.5`)

### Method 2: Development Setup (hot reload)

1. **Clone/symlink to plugins directory:**
   ```bash
   cd /path/to/your/vault/.obsidian/plugins/
   ln -s /path/to/bebok-tasker old-tasks-frames
   ```

2. **Build in watch mode:**
   ```bash
   npm run dev
   ```

3. **Reload plugin in Obsidian:**
   - Use Ctrl+R (or Cmd+R on Mac) to reload Obsidian
   - Or toggle plugin off/on in settings

### Testing Checklist

- [ ] Create a new markdown file in your vault
- [ ] Press `Ctrl+Enter` to create first frame marker
- [ ] Add some tasks: `- [ ] Task 1`, `- [ ] Task 2`
- [ ] Press `Ctrl+Enter` again to create second frame
- [ ] Open command palette (Ctrl+P) and try:
  - "Toggle Regular/Frame View"
  - "Switch Frame..."
  - "Jump to Next/Newer Frame"
  - "Jump to Previous/Older Frame"
- [ ] If you have Ollama running:
  - Run "AI: Suggest Promotions"
  - Check promotion suggestions modal
- [ ] Verify markers are visible in source mode:
  ```html
  <!-- old_tasks id=... created=... -->
  ```

## Building

```bash
npm install
npm run build
```

For development:
```bash
npm run dev
```

## License

ISC
