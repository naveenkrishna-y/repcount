/**
 * RepCount — Google Sheets Sync Backend (Google Apps Script)
 *
 * How to deploy (2 minutes):
 * 1. Create a new Google Sheet (e.g. "RepCount Trainer Log").
 * 2. Open Extensions → Apps Script.
 * 3. Delete any code in Code.gs and paste this entire file.
 * 4. (Recommended) Set SYNC_TOKEN below to any secret passphrase of your choice
 *    so only you can read/write your sheet. Leave empty "" if you prefer no token.
 * 5. Click Deploy → New deployment → Select type: Web app
 *    - Description: RepCount Sync
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Authorize access, then copy the Web App URL (ends in /exec).
 * 7. Open RepCount → Packs → Google Sheets Sync, paste the URL (and token), tap Test & Save!
 */

const SYNC_TOKEN = ''; // Optional: set a passphrase, e.g. 'my-gym-secret-2026'

const SESSIONS_SHEET = 'Sessions';
const PACKS_SHEET = 'Packs';

const SESSIONS_HEADERS = [
  'Log ID', 'Date', 'Time', 'Type', 'Deducts Session',
  'Pack ID', 'Pack Name', 'Focus', 'Notes', 'Updated At'
];

const PACKS_HEADERS = [
  'Pack ID', 'Name', 'Trainer', 'Total Sessions', 'Used', 'Remaining',
  'Start Date', 'Expiry Date', 'Price', 'Currency', 'Low Alert', 'Weekly Goal', 'Status'
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isAuthorized(token) {
  if (!SYNC_TOKEN) return true;
  return String(token || '') === String(SYNC_TOKEN);
}

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0f766e');
    headerRange.setFontColor('#ffffff');
  }
  return sheet;
}

function computeUsedMap(logs) {
  const map = {};
  (logs || []).forEach(function (l) {
    if (l.type === 'trainer' || l.type === 'late_cancel') {
      map[l.packId] = (map[l.packId] || 0) + 1;
    }
  });
  return map;
}

function writeSnapshot(ss, data) {
  const nowIso = new Date().toISOString();
  const packs = Array.isArray(data.packs) ? data.packs : [];
  const logs = Array.isArray(data.logs) ? data.logs : [];
  const activePackId = data.activePackId || (packs[0] ? packs[0].id : '');

  const packNameMap = {};
  packs.forEach(function (p) { packNameMap[p.id] = p.name || ''; });
  const usedMap = computeUsedMap(logs);

  // 1. Replace Packs tab
  const packsSheet = getOrCreateSheet(ss, PACKS_SHEET, PACKS_HEADERS);
  packsSheet.clearContents();
  const packRows = [PACKS_HEADERS];
  packs.forEach(function (p) {
    const total = Number(p.totalSessions) || 0;
    const used = usedMap[p.id] || 0;
    const remaining = Math.max(0, total - used);
    packRows.push([
      p.id || '',
      p.name || '',
      p.trainer || '',
      total,
      used,
      remaining,
      p.startDate || '',
      p.expiryDate || '',
      p.price ? Number(p.price) : '',
      p.currency || '₹',
      p.lowAlert != null ? Number(p.lowAlert) : 3,
      p.weeklyGoal != null ? Number(p.weeklyGoal) : 4,
      p.id === activePackId ? 'Active' : 'Archived'
    ]);
  });
  packsSheet.getRange(1, 1, packRows.length, PACKS_HEADERS.length).setValues(packRows);
  packsSheet.setFrozenRows(1);
  packsSheet.getRange(1, 1, 1, PACKS_HEADERS.length)
    .setFontWeight('bold')
    .setBackground('#0f766e')
    .setFontColor('#ffffff');

  // 2. Replace Sessions tab (sorted newest first for easy viewing)
  const sessionsSheet = getOrCreateSheet(ss, SESSIONS_SHEET, SESSIONS_HEADERS);
  sessionsSheet.clearContents();
  const sortedLogs = logs.slice().sort(function (a, b) {
    return ((b.date || '') + (b.time || '')).localeCompare((a.date || '') + (a.time || ''));
  });
  const logRows = [SESSIONS_HEADERS];
  sortedLogs.forEach(function (l) {
    const deducts = (l.type === 'trainer' || l.type === 'late_cancel') ? 'Yes' : 'No';
    const focus = Array.isArray(l.focus) ? l.focus.join(', ') : '';
    logRows.push([
      l.id || '',
      l.date || '',
      l.time || '',
      l.type || 'trainer',
      deducts,
      l.packId || '',
      packNameMap[l.packId] || '',
      focus,
      l.note || '',
      nowIso
    ]);
  });
  sessionsSheet.getRange(1, 1, logRows.length, SESSIONS_HEADERS.length).setValues(logRows);
  sessionsSheet.setFrozenRows(1);
  sessionsSheet.getRange(1, 1, 1, SESSIONS_HEADERS.length)
    .setFontWeight('bold')
    .setBackground('#0f766e')
    .setFontColor('#ffffff');

  // Force date/time columns to plain text so Sheets won't reformat YYYY-MM-DD / HH:MM
  if (sortedLogs.length > 0) {
    sessionsSheet.getRange(2, 2, sortedLogs.length, 2).setNumberFormat('@');
  }
  if (packs.length > 0) {
    packsSheet.getRange(2, 7, packs.length, 2).setNumberFormat('@');
  }

  return {
    packsCount: packs.length,
    logsCount: logs.length,
    syncedAt: nowIso
  };
}

function readSnapshot(ss) {
  const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'UTC';
  const packsSheet = getOrCreateSheet(ss, PACKS_SHEET, PACKS_HEADERS);
  const sessionsSheet = getOrCreateSheet(ss, SESSIONS_SHEET, SESSIONS_HEADERS);

  function fmtDate(val) {
    if (!val) return '';
    if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
      return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
    }
    return String(val).trim();
  }

  function fmtTime(val) {
    if (!val) return '';
    if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
      return Utilities.formatDate(val, tz, 'HH:mm');
    }
    return String(val).trim();
  }

  const packValues = packsSheet.getDataRange().getValues();
  const packs = [];
  let activePackId = '';
  for (let i = 1; i < packValues.length; i++) {
    const r = packValues[i];
    if (!r[0] && !r[1]) continue;
    const id = String(r[0] || ('pack_' + i));
    const isActive = String(r[12] || '').toLowerCase() === 'active';
    if (isActive && !activePackId) activePackId = id;
    packs.push({
      id: id,
      name: String(r[1] || 'Session Pack'),
      trainer: String(r[2] || ''),
      totalSessions: Number(r[3]) || 12,
      startDate: fmtDate(r[6]),
      expiryDate: fmtDate(r[7]),
      price: r[8] !== '' && r[8] != null ? Number(r[8]) : 0,
      currency: String(r[9] || '₹'),
      lowAlert: r[10] !== '' && r[10] != null ? Number(r[10]) : 3,
      weeklyGoal: r[11] !== '' && r[11] != null ? Number(r[11]) : 4,
      archived: !isActive
    });
  }
  if (!activePackId && packs.length > 0) {
    activePackId = packs[0].id;
    packs[0].archived = false;
  }

  const logValues = sessionsSheet.getDataRange().getValues();
  const logs = [];
  const validTypes = { trainer: true, solo: true, late_cancel: true, bonus: true };
  for (let i = 1; i < logValues.length; i++) {
    const r = logValues[i];
    if (!r[0] && !r[1]) continue;
    const rawType = String(r[3] || 'trainer').trim().toLowerCase();
    const type = validTypes[rawType] ? rawType : 'trainer';
    const focusRaw = String(r[7] || '').trim();
    const focus = focusRaw ? focusRaw.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [];
    logs.push({
      id: String(r[0] || ('log_' + i)),
      date: fmtDate(r[1]),
      time: fmtTime(r[2]),
      type: type,
      packId: String(r[5] || activePackId),
      focus: focus,
      note: String(r[8] || '')
    });
  }

  return {
    isDemo: false,
    activePackId: activePackId,
    packs: packs,
    logs: logs
  };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!isAuthorized(params.token)) {
      return jsonResponse({ ok: false, error: 'Unauthorized: invalid sync token' });
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = params.action || 'ping';

    if (action === 'pull') {
      return jsonResponse({ ok: true, data: readSnapshot(ss), syncedAt: new Date().toISOString() });
    }

    const packsSheet = getOrCreateSheet(ss, PACKS_SHEET, PACKS_HEADERS);
    const sessionsSheet = getOrCreateSheet(ss, SESSIONS_SHEET, SESSIONS_HEADERS);
    return jsonResponse({
      ok: true,
      sheetName: ss.getName(),
      packsCount: Math.max(0, packsSheet.getLastRow() - 1),
      logsCount: Math.max(0, sessionsSheet.getLastRow() - 1)
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);

    if (!isAuthorized(payload.token)) {
      return jsonResponse({ ok: false, error: 'Unauthorized: invalid sync token' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = payload.action || 'ping';

    if (action === 'push') {
      const result = writeSnapshot(ss, payload.data || {});
      return jsonResponse({
        ok: true,
        sheetName: ss.getName(),
        packsCount: result.packsCount,
        logsCount: result.logsCount,
        syncedAt: result.syncedAt
      });
    }

    if (action === 'pull') {
      return jsonResponse({
        ok: true,
        sheetName: ss.getName(),
        data: readSnapshot(ss),
        syncedAt: new Date().toISOString()
      });
    }

    const packsSheet = getOrCreateSheet(ss, PACKS_SHEET, PACKS_HEADERS);
    const sessionsSheet = getOrCreateSheet(ss, SESSIONS_SHEET, SESSIONS_HEADERS);
    return jsonResponse({
      ok: true,
      sheetName: ss.getName(),
      packsCount: Math.max(0, packsSheet.getLastRow() - 1),
      logsCount: Math.max(0, sessionsSheet.getLastRow() - 1)
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
