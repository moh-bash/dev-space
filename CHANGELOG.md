# Changelog

All notable changes to **DevSpace** are documented in this file.

## [1.1.0] — 2026-12-29

### Added
- **Gapless Quran Audio Player**: Dual-deck `<audio>` engine preloads the next ayah (`N+1`) before the current finishes, caches upcoming ayahs in the background, prefetches the next Page/Juz queue automatically, and adds playback speed (`0.75×`–`1.5×`), repeat, and a centered **Focus Listening Mode** modal.
- **Pomodoro Focus Mode & Offline Ambient Sounds**: Added a centered Focus Mode modal with circular progress ring and persisted focus goal note, plus a built-in procedural Web Audio API soundscape generator (`Rain`, `Night Calm`, `White Noise`).
- **Read Later Widget (`read-later`)**: New quick reading list (bringing total widgets to **24**) with categories (`Article`, `Docs`, `Video`, `Tool`, `Research`), live search, unread/read filters, optional notes, and strict URL validation.
- **Collapsible Prayer Times Bar**: Toggle between displaying all daily prayers or a compact next-prayer-only row.
- **IndexedDB Schema v7**: Added the `readLater` object store with full `v1–v6 → v7` backup migration support and transactional export/restore/clear coverage.
- **Storage Persistence & Backup Tracking**: Settings now displays browser storage usage/quota (`navigator.storage.estimate()`), a button to request persistent storage (`navigator.storage.persist()`), and the last JSON backup export timestamp.
- **Extension Update Checker**: Added `public/version.json`, semver comparison, live "Check for Updates" UI with Arabic/English release notes in Settings (`Chrome` and `About` tabs), and updated Chrome extension manifests.
- **Documentation**: Rewrote `README.md` and added `docs/CHROME_EXTENSION.md` and `CHANGELOG.md`.

### Fixed
- **Bottom Dock Overlap**: Increased main viewport bottom padding, added a soft bottom safe-zone gradient scrim, added `scroll-padding-bottom`, and made the floating bottom dock horizontally scrollable on narrow viewports so scrolled Quick Access shortcuts are never obscured.
- **Icon Mapping**: Registered `BookMarked` icon in `IconResolver`.

## [1.0.0] — Initial Release

- Local-first developer browser start page and Personal OS with **23** widgets, AR/EN RTL & LTR support, 4 themes, 8 UI surface styles, Prayer Times & real Makkah/Madinah Adhan with offline IndexedDB saving, Startup Sound, GitHub Profile widget, local/remote wallpapers, Developer Hub, offline Developer Tools, API Explorer, and versioned JSON backups.
