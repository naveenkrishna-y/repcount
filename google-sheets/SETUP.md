# RepCount — Google Sheets Sync Setup (2 Minutes)

Your phone keeps storing everything locally first (`localStorage`) so logging works offline at the gym, and syncs automatically to your own Google Sheet whenever you're online.

## 1. Create the Google Sheet
1. Go to [sheets.google.com](https://sheets.google.com) and create a **Blank spreadsheet**.
2. Name it something clear, like **RepCount Trainer Log**.

## 2. Add the Apps Script
1. In the sheet menu, click **Extensions → Apps Script**.
2. Delete the placeholder `myFunction` code.
3. Paste the entire contents of [`Code.gs`](./Code.gs).
4. *(Recommended)* Near the top of `Code.gs`, set a secret passphrase on:
   ```js
   const SYNC_TOKEN = 'your-secret-passphrase';
   ```
   This prevents anyone else from reading or modifying your sheet even if they somehow find the Web App URL.

## 3. Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Set:
   - **Description:** `RepCount Sync`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**, authorize the script with your Google account (if Google warns *"unverified app"*, click **Advanced → Go to RepCount Sync (unsafe) → Allow** — it's your own script).
5. Copy the **Web app URL** (it ends in `/exec`).

## 4. Connect it inside RepCount
1. Open **RepCount** on your phone → go to **Packs → Google Sheets Sync**.
2. Paste the **Web app URL** and your **Sync Token** (if you set one).
3. Tap **Connect & Test**.
4. Tap **Push to Sheet** once to populate your `Packs` and `Sessions` tabs.

From then on, every session you log, edit, delete, or renew syncs automatically in the background!

> **Updating `Code.gs` later?**
> Go to **Deploy → Manage deployments → Edit → Version: New version → Deploy** so the same `/exec` URL picks up your edits.

> **Using on a second device (e.g., new phone or laptop)?**
> Paste the same Web App URL & token into RepCount on the new device and tap **Restore from Sheet**.
