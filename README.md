# DevSpace — Personal Developer Operating System

> "Your Workspace. Your Workflow. Your DevSpace."

DevSpace is a 100% frontend, local-first developer workspace built with React, TypeScript, Vite, Tailwind CSS, Dexie.js (IndexedDB), Zustand, dnd-kit, CodeMirror, Zod, and Vite PWA. No backend server, user account, or private API keys are required.

## Key Capabilities

- **My Space & Visual Workspace Editor**: Create, rename, and delete independent workspaces (`Development`, `Learning`, `Personal`, or custom), switch between Grid, Column, and Section layouts, drag-and-drop or keyboard-reorder widgets, resize (`1×1`, `2×1`, `1×2`, `2×2`), lock positions, hide/restore, and configure validated per-widget settings.
- **Extensible Widget Engine (20 Widgets)**:
  - **Productivity**: Todo List, Quick Notes (debounced local auto-save), Bookmarks, Digital Clock, Pomodoro Timer (persisted across navigation and page reloads via wall-clock timestamps)
  - **Developer**: GitHub Trending, GitHub Releases, npm Package Watcher, PyPI Package Explorer, GitHub Repository Search
  - **News**: Hacker News, DEV Articles
  - **Information**: Weather (Open-Meteo), World Clock
  - **Resources**: Documentation Links, Learning Roadmaps, Cheat Sheets
  - **Personal**: Daily Goals, Quick Links, Saved Snippets
- **Developer Hub**: Filterable public feed for GitHub Trending, Releases, Repo Search, Hacker News, DEV Articles, npm, and PyPI with stale-response race protection and Save-to-Library actions.
- **Offline Developer Tools**: JSON Formatter/Validator, Markdown Editor with XSS-safe preview, Regex Tester, Text Diff, Base64/URL/HTML Entity encoders, UUID/Random String/Lorem Ipsum/Timestamp generators, CSS Gradient/Shadow/Radius/Unit tools, and Color Palette & WCAG Contrast Checker.
- **API Explorer**: Browser-based HTTP/HTTPS client with query params, headers, JSON body editor, abortable requests (`Cancel` + timeout), timing/size telemetry, CORS error guidance, local saved requests, and strict URL safety checks.
- **Personal Library & Versioned Backup**: IndexedDB storage via Dexie.js (schema v3) with collections, tags, search, strict Zod-validated JSON export/restore, v1/v2 → v3 backup migration, transactional deletion cleanup, and recovery controls.
- **PWA & Offline Support**: Installable Web App Manifest, Workbox service worker precaching + network-first API fallback, offline indicator, and update prompt.

## Security & Privacy Model

- **Zero Telemetry / Local-First Storage**: Personal data remains strictly inside your browser's IndexedDB (`devspace-local-db`) and `localStorage` timer/workspace state.
- **API Explorer Safeguards**: Restricts requests to `http:` / `https:`, blocks embedded URL credentials, and rejects `localhost`, trailing-dot local hostnames, IPv4/IPv6 loopback (`127.0.0.0/8`, `::1`, `::ffff:127.0.0.1`, expanded/hex mapped variants), RFC 1918/6598 private networks, link-local metadata (`169.254.0.0/16`, `fe80::`), and numeric/octal/hex obfuscated IPs.
- **Safe Rendering**: Markdown preview escapes HTML entities and validates external URLs via `sanitizeExternalUrl` (`http:` / `https:` only).

## Development & Static Deployment

```bash
npm install        # Install dependencies
npm run dev        # Start local dev server on port 3000
npm run lint       # Strict TypeScript type-checking (tsc --noEmit)
npm run test       # Run Vitest unit & integration test suite
npm run build      # Build static production bundle into dist/
```

The `dist/` output is a static single-page application ready for deployment on Vercel, Netlify, GitHub Pages, or any static host.

## License

MIT — see [LICENSE](./LICENSE).
