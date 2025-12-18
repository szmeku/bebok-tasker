# Hotkey Setup

The plugin suggests `Ctrl+Enter` (or `Cmd+Enter` on Mac) for creating new frames, but Obsidian requires manual hotkey configuration.

## Setting up Ctrl+Enter

1. Open Obsidian Settings
2. Go to **Hotkeys** section
3. Search for "New Frame (clean workspace)"
4. Click the "+" button next to it
5. Press `Ctrl+Enter` (or `Cmd+Enter` on Mac)
6. Click outside to save

## Alternative: Use Command Palette

If the hotkey doesn't work or conflicts with another plugin:

1. Press `Ctrl+P` (or `Cmd+P` on Mac) to open command palette
2. Type "New Frame"
3. Select "New Frame (clean workspace)"

## Troubleshooting

**Hotkey not working?**
- Check if another plugin is using `Ctrl+Enter`
- Try a different key combination (e.g., `Ctrl+Shift+Enter`)
- Make sure the plugin is enabled
- Reload Obsidian (`Ctrl+R` or `Cmd+R`)

**Still not working?**
- Check browser console (Ctrl+Shift+I) for errors
- Verify `main.js` is in `.obsidian/plugins/old-tasks-frames/`
- Check that plugin shows as enabled in Community Plugins settings
