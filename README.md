# DevSpace — Personal Developer Operating System

> "Your Workspace. Your Workflow. Your DevSpace."

DevSpace is a local-first, privacy-focused developer workspace built with React, TypeScript, Vite, Tailwind CSS, Dexie.js (IndexedDB), Zustand, TanStack Query, dnd-kit, CodeMirror, and Vite PWA.

## Key Capabilities

- **My Space & Visual Workspace Editor**: Create multiple independent workspaces (`Development`, `Learning`, `Personal`, or custom), switch between Grid, Column, and Section layouts, drag-and-drop reorder widgets, resize (`1×1`, `2×1`, `1×2`, `2×2`), lock positions, hide/restore, and configure settings.
- **Extensible Widget Engine (20 Widgets)**:
  - **Productivity**: Todo List, Quick Notes, Bookmarks, Digital Clock, Pomodoro Timer
  - **Developer**: GitHub Trending, GitHub Releases, npm Package Watcher, PyPI Package Explorer, GitHub Repository Search
  - **News**: Hacker News, DEV Articles
  - **Information**: Weather (Open-Meteo), World Clock
  - **Resources**: Documentation Links, Learning Roadmaps, Cheat Sheets
  - **Personal**: Daily Goals, Quick Links, Saved Snippets
- **Developer Hub**: Filterable public feed for GitHub Trending, Releases, Repo Search, Hacker News, DEV Articles, npm, and PyPI with direct Save-to-Library actions.
- **Offline Developer Tools**: JSON Formatter/Validator, Markdown Editor with safe preview, Regex Tester, Text Diff, Base64/URL/HTML Entity encoders, UUID/Random String/Lorem Ipsum/Timestamp generators, CSS Gradient/Shadow/Radius/Unit tools, and Color Palette & WCAG Contrast Checker.
- **API Explorer**: Browser-based HTTP/HTTPS client with query params, headers, JSON body editor, timing/size telemetry, CORS error guidance, local saved requests, and URL safety restrictions blocking loopback/private network targets.
- **Personal Library & Backup**: IndexedDB storage via Dexie.js with collections, tags, search, Zod-validated JSON export/restore, and full local reset.
- **PWA & Offline Support**: Installable Web App Manifest, Workbox service worker precaching + network-first API fallback, offline indicator, and update prompt.

## Scripts

```bash
npm run dev      # Start local dev server on port 3000
npm run lint     # Strict TypeScript type-checking
npm run test     # Run Vitest unit and integration suite
npm run build    # Production build + PWA service worker generation
```
