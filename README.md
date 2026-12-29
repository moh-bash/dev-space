# DevSpace — Local-First Developer Browser Start Page

**DevSpace** is a privacy-first, offline-capable browser Start Page and personal developer workspace built with React, TypeScript, Tailwind CSS, Zustand, Dexie.js (IndexedDB), and Vite PWA. Everything runs locally inside your browser — no backend servers, no accounts, no tracking.

Fully bilingual (**Arabic RTL & English LTR**) with 8 customizable UI surface styles, 4 themes, automatic local wallpaper caching, a custom Tech News RSS Reader, local **ActivityWatch** time-tracking integration, **Prayer Times & offline Makkah/Madinah Adhan**, a **gapless Quran Audio Player** with Focus Mode, and **26 modular drag-and-drop widgets**.

---

## Key Features

### Start Page & Browser Experience
- **Zero-Navbar Start Page Layout**: Clean hero greeting/clock, multi-engine central search bar (with custom HTTPS engines), floating bottom navigation dock, and live-customizable homepage section order.
- **Automatic Local Wallpaper Caching**: Upload local images (up to 8 MB), pick from curated free galleries, or paste an HTTPS image URL. Remote wallpapers are automatically downloaded and cached in IndexedDB (when CORS permits) for instant, offline loading.
- **Bilingual Arabic (RTL) & English (LTR)**: Full interface localization synced directly to `<html lang dir>`.
- **8 UI Surface Styles & 4 Themes**: Glass, Blur, Paper, OneUI/Neumorphic, Candy, Minimal, Soft, and Neo-Brutal, plus Dark Premium, Midnight Blue, Graphite, and Light themes with custom accent colors, blur slider, border radius, and text scale.
- **Chrome Start Page & New Tab Ready**: Works as a standard website, Chrome Startup Page, PWA, or 2-file Manifest V3 New Tab extension (no Chrome Web Store required). See [`docs/CHROME_EXTENSION.md`](docs/CHROME_EXTENSION.md).

### Productivity & Developer Integrations
- **ActivityWatch Integration (`activity-watch` widget)**: Connects directly to your local [ActivityWatch](https://activitywatch.net/) server (`http://localhost:5600`) to display today's active time, coding focus ratio, 24-hour activity chart, top apps, visited websites (`aw-watcher-web`), and category breakdowns.
  - Download ActivityWatch: [activitywatch.net](https://activitywatch.net/) · [GitHub](https://github.com/ActivityWatch/activitywatch)
  - Syncs completed **Pomodoro** focus sessions to `aw-watcher-devspace-pomodoro` and displays today's active time inside Pomodoro Focus Mode.
  - When hosted on HTTPS, add `cors_origins` to `aw-server.toml` (copyable snippet provided inside the widget and Settings).
- **Tech News RSS Reader (`rss-reader` widget)**: Follow curated English & Arabic developer blogs or add custom RSS/Atom feeds with safe XML parsing, 15-minute local caching, search/filtering, and **one-click Save to Read Later**.
- **Pomodoro Timer + Focus Mode + Ambient Soundscapes**: Fullscreen sanctuary timer with offline Web Audio ambient sounds (Rain, Night Calm, White Noise) and optional ActivityWatch session sync.
- **Read Later (`read-later` widget)**: Categorized reading list with fast search and read/unread toggles saved in IndexedDB.
- **Developer Tools Suite**: JSON Formatter, Regex Tester, Base64, UUID Generator, JWT Decoder, and built-in API Explorer.

### Islamic & Spiritual Tools
- **Prayer Times & Offline Adhan**: Powered by AlAdhan API with daily local cache, country/city or GPS detection, collapsible next-prayer countdown bar, granular visibility toggles, real **Makkah & Madinah Adhan** audio stored locally in IndexedDB, plus custom audio uploads.
- **Startup Sound**: Optional gentle chime, verse, or disabled when opening a new tab.
- **Gapless Quran Audio Player (`quran-player` widget)**: Dual-deck audio preloading for zero gap between ayahs, Surah/Page/Juz selection, 12 reciters, and centered Focus Mode listener.
- **Daily Quran Verse / Dhikr Card**: Configurable rotation (Quran, Adhkar, both, or custom text).

---

## Widget Catalog (26 Widgets)

| Category | Widgets |
| --- | --- |
| **Productivity (6)** | Todo List, Quick Notes, Bookmarks, Digital Clock, Pomodoro Timer, **ActivityWatch** |
| **Developer (6)** | GitHub Trending, GitHub Releases, npm Package Watcher, PyPI Package Explorer, GitHub Repository Search, GitHub Profile |
| **News (3)** | Hacker News, DEV Articles, **Tech News RSS Reader** |
| **Information (3)** | Weather (Open-Meteo), World Clock, Prayer Times |
| **Resources (3)** | Documentation Links, Learning Roadmaps, Cheat Sheets |
| **Personal (5)** | Daily Goals, Quick Links, Saved Snippets, Quran Audio Player, Read Later |

---

## Local Storage & Privacy (IndexedDB Schema v8)

DevSpace stores all data exclusively inside your browser's IndexedDB database (`DevSpaceDB`, schema v8). No personal data is sent to any DevSpace backend.

| Data Category | Stored Locally | Purpose |
| --- | --- | --- |
| Workspaces, Widgets & Preferences | Yes | Preserves layouts, themes, language, and settings across sessions |
| Selected & Local Wallpapers | Yes (up to 8 MB/image) | Instant startup and offline display without re-downloading |
| Adhan Audio Files | Yes | Reliable offline Makkah/Madinah and custom Adhan playback |
| Prayer Times & Location | Yes | Fast countdown updates and reduced external API calls |
| RSS Feeds & External API Cache | Yes (TTL cached) | Faster loads and lower quota usage (GitHub, HN, npm, PyPI, RSS, Weather) |
| Read Later | Yes | Saved articles and links stay strictly on your device |
| ActivityWatch Preferences | Yes | Stores local server URL & Pomodoro sync toggle; connects directly to `localhost` |

Manage quota usage, enable browser persistent storage, clear API caches, or export/import full JSON backups anytime inside **Settings → Data & Storage / Backup & Restore**.

### Client-Side Safety Safeguards
- **Safe XML Parsing**: RSS/Atom feeds are parsed locally with `DOMParser` (never injected via `innerHTML`).
- **Strict URL Validation**: Rejects unsafe schemes (`javascript:`, `data:` links, etc.) across shortcuts, bookmarks, Read Later, RSS items, and backups; ActivityWatch connections only allow `localhost`, `127.0.0.1`, or `https://`.
- **Zero Hardcoded Secrets**: Only public unauthenticated endpoints and user-configured local services are called.

---

## Getting Started

```bash
# Install dependencies
npm install

# Run development server (port 3000)
npm run dev

# Type-check
npm run lint

# Run unit & migration tests
npm test -- --run

# Production build
npm run build
```

See [`CHANGELOG.md`](CHANGELOG.md) for release history and [`docs/CHROME_EXTENSION.md`](docs/CHROME_EXTENSION.md) for browser installation steps.

---

## License

MIT — built for developers who want a fast, calm, private start page.
