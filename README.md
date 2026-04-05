# Gmail SuperSearch

A Chrome extension that replaces Gmail's basic search bar with a powerful query builder — supporting filters, operators, smart templates, search history, saved searches, and a natural language translator.

## Features

- **Query Builder** — Visual interface for `from:`, `to:`, `subject:`, `cc:`, date range, size, labels, attachment types, and boolean toggles (`is:unread`, `has:attachment`, etc.)
- **Sort Control** — Sort results by newest, oldest, or largest
- **Templates** — 16 pre-built searches across Cleanup, Finance, Files, and Inbox Hygiene categories
- **Inbox Analyzer** — One-click diagnostic searches for common inbox problems (storage hogs, unread newsletters, old drafts, etc.)
- **Search History** — Last 30 searches, persisted locally
- **Saved Searches** — Save and name up to 20 custom queries
- **NL → Query** — Describe what you want in plain English; translates to Gmail syntax (uses local rule engine; optional AI upgrade)
- **Quick Overlay** — `Ctrl+Shift+F` / `Cmd+Shift+F` on any Gmail tab for instant search without opening the popup
- **Dark / Light theme** — Persisted across sessions

## Install (development)

```bash
git clone https://github.com/your-username/gmail-supersearch.git
cd gmail-supersearch
npm install
npm run build
```

Then in Chrome:
1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `dist/` folder

## Development

```bash
npm run dev      # watch mode — rebuilds on every save
npm run lint     # ESLint
npm run format   # Prettier
```

## Project Structure

```
gmail-supersearch/
├── src/
│   ├── popup/
│   │   ├── popup.html      # Extension popup UI
│   │   ├── popup.css       # All popup styles
│   │   └── popup.js        # Query builder, history, saved, templates, NL
│   ├── content/
│   │   ├── content.js      # In-page overlay (Ctrl+Shift+F)
│   │   └── content.css     # Overlay styles
│   └── background/
│       └── background.js   # Service worker (install handler)
├── icons/                  # Extension icons (16, 48, 128px)
├── manifest.json           # Chrome MV3 manifest
├── vite.config.js          # Build config (@crxjs/vite-plugin)
├── package.json
├── .eslintrc.json
└── .prettierrc
```

## Tech Stack

- **Vanilla JS** — no framework, fast and lightweight
- **Vite** + **@crxjs/vite-plugin** — modern build tooling with HMR
- **Chrome MV3** — Manifest V3 compliant
- **ESLint + Prettier** — consistent code quality
- **GitHub Actions** — auto-build and zip on every push to `main`

## Privacy

This extension does **not** read, transmit, or store any email content. All data (saved searches, history, theme preference) is stored locally using `chrome.storage.local`. No external requests are made unless you use the AI translation feature with your own API key.

## License

MIT
