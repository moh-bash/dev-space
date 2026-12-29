# Installing & Updating DevSpace as a Chrome Start Page

DevSpace works as a Chrome New Tab or Start Page **without publishing to the Chrome Web Store**. Choose the option that best fits your workflow.

---

## Option 1 — Startup Page URL (Fastest)

1. Open `chrome://settings/onStartup`.
2. Select **Open a specific page or set of pages**.
3. Add `https://dev-space-hazel.vercel.app/`.

Updates arrive automatically whenever you refresh or open a new session.

---

## Option 2 — 2-File Local New Tab Extension (No Web Store Needed)

1. Open DevSpace → **Settings → Chrome Start Page**.
2. Download both files into a dedicated local folder (e.g., `devspace-newtab/`):
   - `manifest.json` (Manifest V3 redirect config)
   - `newtab.html` (CSP-safe meta-refresh redirect — zero inline scripts)
3. Open `chrome://extensions`.
4. Enable **Developer mode** (top-right toggle).
5. Click **Load unpacked** and select your `devspace-newtab/` folder.
6. Every new tab will now open DevSpace directly.

> **Why your data stays safe:** Because this extension redirects to the hosted URL (`https://dev-space-hazel.vercel.app/`), all IndexedDB data stays scoped to that origin and persists across browser updates.

---

## Option 3 — Full Self-Hosted Offline Extension (`dist/`)

1. Clone or download the repository and run:
   ```bash
   npm install
   npm run build
   ```
2. Copy `public/chrome-extension-manifest.json` into `dist/manifest.json` (or download it from **Settings → Chrome Start Page**).
3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the `dist/` folder.

---

## How to Update Your Installed Extension

1. Inside DevSpace, go to **Settings → Chrome Start Page** (or **About & PWA**).
2. Click **Check for Updates**. DevSpace checks `/version.json` and displays the latest release notes in Arabic or English.
3. If using **Option 1** or **Option 2**:
   - The web app updates automatically when you click **Reload Now** (or open a new tab).
   - If `manifest.json` version changed, click **Download Updated Manifest**, replace `manifest.json` in your extension folder, then click the **Reload (↻)** icon on the DevSpace card in `chrome://extensions`.
4. If using **Option 3 (Offline `dist/`)**:
   - Export a JSON backup first from **Settings → Backup & Restore** as a precaution.
   - Pull the latest code, run `npm run build`, replace the contents of your unpacked folder (keeping the exact same folder path so IndexedDB origin stays intact!), and click **Reload (↻)** in `chrome://extensions`.
