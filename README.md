# YT Board

Minimalistic drawing overlay Chrome/Edge extension for YouTube with fullscreen middle-click toggle, undo/redo, saved pages, and multi-page PDF export.

## Features

- **Fullscreen Middle-Click Toggle**: Middle-click anywhere on the video in fullscreen to activate/deactivate the drawing overlay (suppresses browser autoscroll).
- **Drawing Tools**: Pen, Highlighter, Vector Eraser, Line, Arrow, Rectangle, 6 color presets, and adjustable stroke size.
- **Undo / Redo / Clear**: Instant vector stroke history (`Ctrl+Z` / `Ctrl+Y`).
- **Pages & Timestamps**: Save snapshots (video frame + ink, or dark/light whiteboard) with timestamp badges; click any saved page thumbnail to jump back to that moment.
- **Multi-Page PDF Export**: Offline, zero-dependency PDF 1.4 generator (`Fit 16:9` or `A4 Landscape`) plus individual image download.
- **Settings Popup**: Toggle auto-pause while drawing, auto-remove inks on exit, middle-click scope, board mode, and PDF layout.

## Installation (Unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this repository folder.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Middle Click` | Toggle draw mode (fullscreen) |
| `Alt+D` | Toggle draw mode anytime |
| `P` / `H` / `E` | Pen / Highlighter / Eraser |
| `L` / `A` / `R` | Line / Arrow / Rectangle |
| `1` – `6` | Switch color |
| `[` / `]` | Decrease / increase brush size |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Ctrl+S` | Save current view as a page |
