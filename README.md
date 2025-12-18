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

Configure AI settings in plugin settings (Ollama or OpenAI-compatible endpoint).

Run "AI: Suggest Promotions" to get suggestions for promoting tasks from older frames to the current frame.

The AI analyzes:
- Duplicates or continuations
- Dependencies
- Priority/urgency
- Stale/irrelevant tasks

### Line Edit Tracking

The plugin tracks when each line was last edited using diff-match-patch. This metadata persists across sessions.

## Settings

- **AI Provider**: Choose Ollama (local) or OpenAI-compatible
- **AI Base URL**: Endpoint URL (e.g., `http://localhost:11434`)
- **Model Name**: Model to use (e.g., `qwen2.5`)
- **API Key**: If required by provider
- **Max Tokens**: Maximum tokens for AI response
- **Temperature**: AI temperature (0.0-1.0)
- **Auto-suggest on Frame 0**: Automatically run AI suggestions when switching to newest frame
- **Accept * bullets**: Also recognize `* [ ]` as task checkboxes

## Installation

1. Copy plugin files to `.obsidian/plugins/old-tasks-frames/`
2. Enable the plugin in Obsidian settings
3. Configure AI settings if you want to use task promotion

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
