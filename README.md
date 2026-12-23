# RepCount — Trainer & Gym Session Tracker

A lightweight, offline-first mobile Progressive Web App (PWA) to track fixed personal trainer session packs and daily gym workouts, with optional two-way **Google Sheets** sync.

## Features
- **Live session balance ring** with low-balance alerts, expiry tracking, and cost per session
- **One-tap logging + Undo** for `Trainer Session (−1)`, `Solo Gym (0)`, `Late Cancel (−1)`, and `Bonus / Comp (0)`
- **Multiple sessions per day** with timestamps, focus tags, and notes
- **Monthly calendar** with color-coded session dots and day drill-down
- **Searchable history** with type filter chips
- **Pack management & renewals** with optional carryover of unused sessions and archived pack history
- **Local-first + JSON/CSV backup**, works offline at the gym via Service Worker
- **Optional Google Sheets sync** via Apps Script — see [`google-sheets/SETUP.md`](./google-sheets/SETUP.md)

## Install on your phone
1. Open the GitHub Pages URL on your phone.
2. **Android (Chrome):** Menu → **Add to Home screen** / **Install app**.
3. **iPhone (Safari):** **Share** → **Add to Home Screen**.

## Optional: Enable Google Sheets Sync
Follow the 2-minute guide in [`google-sheets/SETUP.md`](./google-sheets/SETUP.md) using [`google-sheets/Code.gs`](./google-sheets/Code.gs).
