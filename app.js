(() => {
  'use strict';

  const STORAGE_KEY = 'repcount_pwa_v1';
  const THEME_KEY = 'repcount_theme';
  const SYNC_KEY = 'repcount_sync_v1';

  const SESSION_TYPES = {
    trainer: { label: 'Trainer Session', short: 'Trainer', deducts: true, color: 'var(--primary)', pillClass: 'pill-primary', badge: '-1 session' },
    solo: { label: 'Solo Gym', short: 'Solo', deducts: false, color: 'var(--success)', pillClass: 'pill-success', badge: '0 used' },
    late_cancel: { label: 'Late Cancel', short: 'Cancel', deducts: true, color: 'var(--warning)', pillClass: 'pill-warning', badge: '-1 session' },
    bonus: { label: 'Bonus / Comp', short: 'Bonus', deducts: false, color: 'var(--bonus)', pillClass: 'pill-bonus', badge: '0 used' }
  };

  const FOCUS_TAGS = ['Full Body', 'Upper', 'Lower', 'Push', 'Pull', 'Legs', 'Cardio', 'Core', 'Mobility', 'Strength'];

  // Theme setup
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f2f5f8' : '#0e141a');
    const icon = document.getElementById('themeIcon');
    if (icon) {
      icon.innerHTML = theme === 'light'
        ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
        : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch {}
    if (saved === 'light' || saved === 'dark') {
      applyTheme(saved);
    } else {
      const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      applyTheme(prefersLight ? 'light' : 'dark');
    }
  }

  // Date helpers (local timezone safe)
  function toDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function toTimeStr(d) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  function parseDateStr(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(dateStr, delta) {
    const d = parseDateStr(dateStr);
    d.setDate(d.getDate() + delta);
    return toDateStr(d);
  }
  function formatDisplayDate(dateStr, short = false) {
    const today = toDateStr(new Date());
    if (dateStr === today) return 'Today';
    if (dateStr === addDays(today, -1)) return 'Yesterday';
    return parseDateStr(dateStr).toLocaleDateString('en-US', short
      ? { month: 'short', day: 'numeric' }
      : { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function formatTime12(timeStr) {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  }
  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const today = parseDateStr(toDateStr(new Date()));
    return Math.round((parseDateStr(dateStr) - today) / 86400000);
  }
  function startOfWeek(dateStr) {
    const d = parseDateStr(dateStr);
    const day = d.getDay();
    d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
    return toDateStr(d);
  }
  function formatRelativeTime(iso) {
    if (!iso) return 'Never';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 15) return 'Just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildDemoState() {
    const today = toDateStr(new Date());
    const packId = 'pack_demo_1';
    return {
      isDemo: true,
      activePackId: packId,
      packs: [{
        id: packId,
        name: '12-Session PT Pack',
        trainer: 'Coach Arjun',
        totalSessions: 12,
        startDate: addDays(today, -18),
        expiryDate: addDays(today, 34),
        price: 12000,
        currency: '₹',
        lowAlert: 3,
        weeklyGoal: 4,
        archived: false
      }],
      logs: [
        { id: 'log_d1', packId, type: 'trainer', date: addDays(today, -16), time: '07:30', focus: ['Full Body'], note: 'Baseline mobility + goblet squats & rows' },
        { id: 'log_d2', packId, type: 'solo', date: addDays(today, -14), time: '18:15', focus: ['Cardio', 'Core'], note: '30m incline walk + planks' },
        { id: 'log_d3', packId, type: 'trainer', date: addDays(today, -12), time: '07:30', focus: ['Upper'], note: 'Overhead press form work, 3×8' },
        { id: 'log_d4', packId, type: 'trainer', date: addDays(today, -10), time: '07:30', focus: ['Lower'], note: 'RDL progression & split squats' },
        { id: 'log_d5', packId, type: 'solo', date: addDays(today, -8), time: '19:00', focus: ['Cardio'], note: 'Treadmill intervals 25m' },
        { id: 'log_d6', packId, type: 'late_cancel', date: addDays(today, -6), time: '07:30', focus: [], note: 'Missed morning alarm (<4h notice)' },
        { id: 'log_d7', packId, type: 'trainer', date: addDays(today, -4), time: '07:30', focus: ['Push'], note: 'Incline DB press PR + cable flyes' },
        { id: 'log_d8', packId, type: 'trainer', date: addDays(today, -2), time: '07:30', focus: ['Pull'], note: 'Assisted pull-ups & face pulls' },
        { id: 'log_d9', packId, type: 'solo', date: addDays(today, -1), time: '18:00', focus: ['Mobility', 'Core'], note: 'Hip openers + deadbugs' },
        { id: 'log_d10', packId, type: 'trainer', date: addDays(today, -1), time: '07:30', focus: ['Legs'], note: 'Back squat tempo reps' }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildDemoState();
      const parsed = JSON.parse(raw);
      return (parsed && Array.isArray(parsed.packs) && Array.isArray(parsed.logs)) ? parsed : buildDemoState();
    } catch {
      return buildDemoState();
    }
  }

  function defaultSyncConfig() {
    return {
      url: '',
      token: '',
      autoSync: true,
      sheetName: '',
      lastSyncedAt: '',
      dirty: false,
      lastError: ''
    };
  }

  function loadSyncConfig() {
    try {
      const raw = localStorage.getItem(SYNC_KEY);
      if (!raw) return defaultSyncConfig();
      const parsed = JSON.parse(raw);
      return { ...defaultSyncConfig(), ...(parsed || {}) };
    } catch {
      return defaultSyncConfig();
    }
  }

  function saveSyncConfig() {
    try { localStorage.setItem(SYNC_KEY, JSON.stringify(syncConfig)); } catch {}
  }

  let state = loadState();
  let syncConfig = loadSyncConfig();
  let isSyncing = false;
  let syncTimer = null;
  let currentTab = 'today';
  let calCursor = new Date();
  calCursor.setDate(1);
  let selectedCalDate = toDateStr(new Date());
  let historyFilter = 'all';
  let historyQuery = '';
  let toastTimer = null;
  let lastUndoAction = null;

  function saveState(opts = {}) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    if (!opts.skipSync && syncConfig.url) {
      syncConfig.dirty = true;
      saveSyncConfig();
      updateSyncUI();
      if (syncConfig.autoSync) scheduleAutoSync();
    }
  }

  function getSyncStatus() {
    if (!syncConfig.url) return { state: 'off', label: 'Not connected', chip: '' };
    if (isSyncing) return { state: 'syncing', label: 'Syncing…', chip: 'Syncing…' };
    if (syncConfig.lastError) return { state: 'error', label: 'Sync error', chip: 'Sync err' };
    if (!navigator.onLine) return { state: 'pending', label: syncConfig.dirty ? 'Offline · pending' : 'Offline', chip: 'Offline' };
    if (syncConfig.dirty) return { state: 'pending', label: 'Pending sync', chip: 'Pending' };
    if (syncConfig.lastSyncedAt) return { state: 'synced', label: `Synced ${formatRelativeTime(syncConfig.lastSyncedAt)}`, chip: 'Synced' };
    return { state: 'pending', label: 'Connected · not pushed yet', chip: 'Unsynced' };
  }

  function updateSyncUI() {
    const chip = document.getElementById('headerSyncChip');
    if (chip) {
      const info = getSyncStatus();
      if (info.state === 'off') {
        chip.classList.add('hidden');
      } else {
        chip.classList.remove('hidden');
        chip.className = `sync-chip ${info.state}`;
        chip.innerHTML = `<span class="sync-dot"></span><span>${esc(info.chip)}</span>`;
      }
    }
    if (currentTab === 'packs') renderPacksSyncCard();
  }

  function scheduleAutoSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      if (navigator.onLine && syncConfig.url && syncConfig.autoSync && syncConfig.dirty) {
        pushToSheet({ silent: true });
      }
    }, 1200);
  }

  async function callSyncEndpoint(payload, urlOverride = null, tokenOverride = null) {
    const url = (urlOverride !== null ? urlOverride : syncConfig.url).trim();
    if (!url) throw new Error('Web App URL is required.');
    if (!/^https?:\/\//i.test(url)) throw new Error('URL must start with https://');
    const token = tokenOverride !== null ? tokenOverride : syncConfig.token;
    // text/plain avoids CORS preflight OPTIONS requests, which Apps Script does not support.
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, token: token || '' }),
      redirect: 'follow'
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error('Unexpected response. Check that deployment access is set to "Anyone" and the URL ends in /exec.');
    }
    if (!json.ok) {
      throw new Error(json.error || 'Google Sheets sync failed.');
    }
    return json;
  }

  async function pushToSheet({ silent = false } = {}) {
    if (!syncConfig.url) {
      if (!silent) openSyncModal();
      return false;
    }
    if (isSyncing) return false;
    if (!navigator.onLine) {
      syncConfig.dirty = true;
      saveSyncConfig();
      updateSyncUI();
      if (!silent) showToast('Offline — will sync when back online');
      return false;
    }
    isSyncing = true;
    syncConfig.lastError = '';
    updateSyncUI();
    try {
      const result = await callSyncEndpoint({
        action: 'push',
        data: {
          activePackId: state.activePackId,
          packs: state.packs,
          logs: state.logs
        }
      });
      syncConfig.dirty = false;
      syncConfig.lastSyncedAt = result.syncedAt || new Date().toISOString();
      syncConfig.sheetName = result.sheetName || syncConfig.sheetName;
      syncConfig.lastError = '';
      saveSyncConfig();
      if (!silent) showToast(`Synced ${result.logsCount} session${result.logsCount === 1 ? '' : 's'} to Google Sheets`);
      return true;
    } catch (err) {
      syncConfig.dirty = true;
      syncConfig.lastError = err.message || 'Could not reach Google Sheets.';
      saveSyncConfig();
      if (!silent) showToast('Sync failed — check Packs → Cloud Sync');
      return false;
    } finally {
      isSyncing = false;
      updateSyncUI();
    }
  }

  async function pullFromSheet() {
    if (!syncConfig.url || isSyncing) return false;
    if (!navigator.onLine) {
      showToast('Offline — connect to restore from Google Sheets');
      return false;
    }
    isSyncing = true;
    syncConfig.lastError = '';
    updateSyncUI();
    try {
      const result = await callSyncEndpoint({ action: 'pull' });
      const data = result.data;
      if (!data || !Array.isArray(data.packs) || !Array.isArray(data.logs)) {
        throw new Error('Sheet returned invalid data format.');
      }
      if (data.packs.length === 0 && data.logs.length === 0) {
        syncConfig.lastSyncedAt = result.syncedAt || new Date().toISOString();
        syncConfig.sheetName = result.sheetName || syncConfig.sheetName;
        saveSyncConfig();
        showToast('Google Sheet is empty — tap Push to Sheet first');
        return false;
      }
      state = {
        isDemo: false,
        activePackId: data.activePackId || (data.packs[0] && data.packs[0].id) || '',
        packs: data.packs,
        logs: data.logs
      };
      syncConfig.dirty = false;
      syncConfig.lastSyncedAt = result.syncedAt || new Date().toISOString();
      syncConfig.sheetName = result.sheetName || syncConfig.sheetName;
      syncConfig.lastError = '';
      saveState({ skipSync: true });
      saveSyncConfig();
      renderAll();
      showToast(`Restored ${data.logs.length} session${data.logs.length === 1 ? '' : 's'} from Sheets`);
      return true;
    } catch (err) {
      syncConfig.lastError = err.message || 'Could not restore from Google Sheets.';
      saveSyncConfig();
      showToast('Restore failed — check sync settings');
      return false;
    } finally {
      isSyncing = false;
      updateSyncUI();
    }
  }

  function getActivePack() {
    return state.packs.find((p) => p.id === state.activePackId) || state.packs.find((p) => !p.archived) || state.packs[0] || null;
  }

  function getPackStats(pack) {
    if (!pack) return { total: 0, used: 0, remaining: 0, trainerCount: 0, cancelCount: 0, soloCount: 0, bonusCount: 0, overage: 0 };
    const pLogs = state.logs.filter((l) => l.packId === pack.id);
    let trainerCount = 0, cancelCount = 0, soloCount = 0, bonusCount = 0;
    for (const l of pLogs) {
      if (l.type === 'trainer') trainerCount++;
      else if (l.type === 'late_cancel') cancelCount++;
      else if (l.type === 'solo') soloCount++;
      else if (l.type === 'bonus') bonusCount++;
    }
    const used = trainerCount + cancelCount;
    const rawRemaining = pack.totalSessions - used;
    return {
      total: pack.totalSessions,
      used,
      remaining: Math.max(0, rawRemaining),
      overage: rawRemaining < 0 ? Math.abs(rawRemaining) : 0,
      trainerCount, cancelCount, soloCount, bonusCount
    };
  }

  function getWeeklyStats(weeklyGoal = 4) {
    const today = toDateStr(new Date());
    const wkStart = startOfWeek(today);
    const wkEnd = addDays(wkStart, 6);
    const weekLogs = state.logs.filter((l) => l.date >= wkStart && l.date <= wkEnd && l.type !== 'late_cancel');
    const activeDays = new Set(weekLogs.map((l) => l.date)).size;
    const days = [];
    for (let i = 0; i < 7; i++) {
      const ds = addDays(wkStart, i);
      const dayLogs = state.logs.filter((l) => l.date === ds);
      const dObj = parseDateStr(ds);
      days.push({
        date: ds,
        label: dObj.toLocaleDateString('en-US', { weekday: 'narrow' }),
        dayNum: dObj.getDate(),
        isToday: ds === today,
        hasTrainer: dayLogs.some((l) => l.type === 'trainer'),
        hasSolo: dayLogs.some((l) => l.type === 'solo' || l.type === 'bonus'),
        hasCancel: dayLogs.some((l) => l.type === 'late_cancel')
      });
    }
    return { activeDays, goal: weeklyGoal, days };
  }

  function getCurrentStreak() {
    const dates = new Set(state.logs.filter((l) => l.type !== 'late_cancel').map((l) => l.date));
    if (!dates.size) return 0;
    const today = toDateStr(new Date());
    let cursor = dates.has(today) ? today : addDays(today, -1);
    let streak = 0;
    while (dates.has(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function showToast(msg, undoFn = null) {
    const el = document.getElementById('toast');
    const msgEl = document.getElementById('toastMessage');
    const undoBtn = document.getElementById('toastUndoBtn');
    msgEl.textContent = msg;
    lastUndoAction = undoFn;
    undoBtn.classList.toggle('hidden', !undoFn);
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
      lastUndoAction = null;
    }, 4800);
  }

  function openSheet(title, html, onBind) {
    document.getElementById('sheetTitle').textContent = title;
    document.getElementById('sheetBody').innerHTML = html;
    document.getElementById('sheetBackdrop').classList.remove('hidden');
    if (onBind) onBind(document.getElementById('sheetBody'));
  }

  function closeSheet() {
    document.getElementById('sheetBackdrop').classList.add('hidden');
  }

  function quickLog(type) {
    const pack = getActivePack();
    if (!pack) return openPackModal({ isNew: true, clearDemo: state.isDemo });
    const now = new Date();
    const entry = { id: uid('log'), packId: pack.id, type, date: toDateStr(now), time: toTimeStr(now), focus: [], note: '' };
    state.logs.unshift(entry);
    saveState();
    renderAll();
    const meta = SESSION_TYPES[type];
    const st = getPackStats(pack);
    const text = meta.deducts
      ? (st.overage > 0 ? `${meta.short} logged · ${st.overage} over pack` : `${meta.short} logged · ${st.remaining} left`)
      : `${meta.label} logged · balance unchanged`;
    showToast(text, () => {
      state.logs = state.logs.filter((l) => l.id !== entry.id);
      saveState();
      renderAll();
      showToast('Undone');
    });
  }

  function openLogSheet({ existing = null, defaultType = 'trainer', defaultDate = null } = {}) {
    const pack = getActivePack();
    if (!pack && !existing) return openPackModal({ isNew: true, clearDemo: state.isDemo });
    const now = new Date();
    const selectedType = existing ? existing.type : defaultType;
    const selectedDate = existing ? existing.date : (defaultDate || toDateStr(now));
    const selectedTime = existing ? (existing.time || '') : toTimeStr(now);
    const selectedFocus = existing && Array.isArray(existing.focus) ? [...existing.focus] : [];
    const noteVal = existing ? (existing.note || '') : '';
    const logPackId = existing ? existing.packId : pack.id;

    const typeButtons = Object.entries(SESSION_TYPES).map(([k, v]) => `
      <button type="button" data-type="${k}" class="type-btn ${k === selectedType ? 'active' : ''}">
        <div class="type-btn-title">${v.label}</div>
        <div class="type-btn-sub">${v.badge}</div>
      </button>
    `).join('');

    const focusChips = FOCUS_TAGS.map((t) =>
      `<button type="button" data-tag="${esc(t)}" class="focus-chip ${selectedFocus.includes(t) ? 'active' : ''}">${esc(t)}</button>`
    ).join('');

    const packOptions = state.packs.map((p) =>
      `<option value="${esc(p.id)}" ${p.id === logPackId ? 'selected' : ''}>${esc(p.name)}${p.archived ? ' (Archived)' : ''}</option>`
    ).join('');

    openSheet(existing ? 'Edit Session' : 'Log Session', `
      <form id="logForm" class="form-stack">
        <div class="field">
          <label>Session type</label>
          <div class="type-grid">${typeButtons}</div>
        </div>
        <div class="field-row-2">
          <div class="field">
            <label for="logDate">Date</label>
            <input id="logDate" class="input" type="date" required value="${esc(selectedDate)}" />
          </div>
          <div class="field">
            <label for="logTime">Time</label>
            <input id="logTime" class="input" type="time" value="${esc(selectedTime)}" />
          </div>
        </div>
        ${state.packs.length > 1 ? `
          <div class="field">
            <label for="logPack">Pack</label>
            <select id="logPack" class="select">${packOptions}</select>
          </div>
        ` : ''}
        <div class="field">
          <label>Workout focus (optional)</label>
          <div class="chip-wrap">${focusChips}</div>
        </div>
        <div class="field">
          <label for="logNote">Notes (optional)</label>
          <textarea id="logNote" class="textarea" rows="2" placeholder="PRs, exercises, energy level, or reason for cancel...">${esc(noteVal)}</textarea>
        </div>
        <div class="form-actions">
          ${existing ? '<button id="deleteLogBtn" type="button" class="btn btn-danger" data-armed="false">Delete</button>' : ''}
          <button type="submit" class="btn btn-primary btn-submit">${existing ? 'Save Changes' : 'Save Session'}</button>
        </div>
      </form>
    `, (root) => {
      let activeType = selectedType;
      const focusSet = new Set(selectedFocus);

      root.querySelectorAll('.type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeType = btn.dataset.type;
          root.querySelectorAll('.type-btn').forEach((b) => b.classList.toggle('active', b.dataset.type === activeType));
        });
      });
      root.querySelectorAll('.focus-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const t = chip.dataset.tag;
          if (focusSet.has(t)) focusSet.delete(t); else focusSet.add(t);
          chip.classList.toggle('active', focusSet.has(t));
        });
      });

      const delBtn = root.querySelector('#deleteLogBtn');
      if (delBtn && existing) {
        delBtn.addEventListener('click', () => {
          if (delBtn.dataset.armed !== 'true') {
            delBtn.dataset.armed = 'true';
            delBtn.textContent = 'Confirm?';
            return;
          }
          const removed = { ...existing };
          state.logs = state.logs.filter((l) => l.id !== existing.id);
          saveState();
          closeSheet();
          renderAll();
          showToast('Session removed · balance updated', () => {
            state.logs.push(removed);
            saveState();
            renderAll();
          });
        });
      }

      root.querySelector('#logForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const date = root.querySelector('#logDate').value;
        const time = root.querySelector('#logTime').value;
        const note = root.querySelector('#logNote').value.trim();
        const packSel = root.querySelector('#logPack');
        const chosenPackId = packSel ? packSel.value : logPackId;
        const focus = Array.from(focusSet);

        if (existing) {
          const idx = state.logs.findIndex((l) => l.id === existing.id);
          if (idx !== -1) state.logs[idx] = { ...state.logs[idx], packId: chosenPackId, type: activeType, date, time, focus, note };
          saveState();
          closeSheet();
          renderAll();
          showToast('Session updated');
        } else {
          const entry = { id: uid('log'), packId: chosenPackId, type: activeType, date, time, focus, note };
          state.logs.unshift(entry);
          selectedCalDate = date;
          saveState();
          closeSheet();
          renderAll();
          const p = state.packs.find((x) => x.id === chosenPackId);
          const st = getPackStats(p);
          showToast(SESSION_TYPES[activeType].deducts ? `${SESSION_TYPES[activeType].short} saved · ${st.remaining} left` : `${SESSION_TYPES[activeType].label} saved`, () => {
            state.logs = state.logs.filter((l) => l.id !== entry.id);
            saveState();
            renderAll();
          });
        }
      });
    });
  }

  function openPackModal({ pack = null, isNew = false, clearDemo = false } = {}) {
    const current = getActivePack();
    const currentRem = current && !clearDemo ? getPackStats(current).remaining : 0;
    const today = toDateStr(new Date());
    const d = pack ? { ...pack } : {
      name: '12-Session PT Pack', trainer: '', totalSessions: 12, startDate: today, expiryDate: '',
      price: '', currency: '₹', lowAlert: 3, weeklyGoal: 4
    };

    openSheet(clearDemo ? 'Set Up Your Pack' : (isNew ? 'Start New Session Pack' : 'Edit Pack'), `
      <form id="packForm" class="form-stack">
        ${clearDemo ? '<div class="info-banner">Enter your trainer pack details below. Sample data will be cleared so you start fresh.</div>' : ''}
        <div class="field">
          <label for="packName">Pack name</label>
          <input id="packName" class="input" type="text" required value="${esc(d.name)}" />
        </div>
        <div class="field-row-2">
          <div class="field">
            <label for="packTrainer">Trainer name</label>
            <input id="packTrainer" class="input" type="text" value="${esc(d.trainer)}" placeholder="Optional" />
          </div>
          <div class="field">
            <label for="packTotal">Total sessions</label>
            <input id="packTotal" class="input tabular" type="number" min="1" max="500" required value="${esc(d.totalSessions)}" />
          </div>
        </div>
        ${clearDemo ? `
          <div class="field">
            <label for="packUsedBefore">Sessions already used before today (optional)</label>
            <input id="packUsedBefore" class="input tabular" type="number" min="0" max="500" value="0" />
          </div>
        ` : ''}
        ${isNew && !clearDemo && currentRem > 0 ? `
          <label class="checkbox-row">
            <input id="carryOverChk" type="checkbox" />
            <span>Carry over <strong>${currentRem}</strong> unused session${currentRem === 1 ? '' : 's'} from current pack</span>
          </label>
        ` : ''}
        <div class="field-row-2">
          <div class="field">
            <label for="packStart">Start date</label>
            <input id="packStart" class="input" type="date" value="${esc(d.startDate || today)}" />
          </div>
          <div class="field">
            <label for="packExpiry">Expiry date (optional)</label>
            <input id="packExpiry" class="input" type="date" value="${esc(d.expiryDate || '')}" />
          </div>
        </div>
        <div class="field-row-3">
          <div class="field">
            <label for="packCurrency">Currency</label>
            <select id="packCurrency" class="select">
              ${['₹', '$', '€', '£', 'AED'].map((c) => `<option value="${c}" ${d.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="packPrice">Pack price (optional)</label>
            <input id="packPrice" class="input tabular" type="number" min="0" step="any" value="${esc(d.price || '')}" placeholder="Shows cost / session" />
          </div>
        </div>
        <div class="field-row-2">
          <div class="field">
            <label for="packAlert">Low-balance alert at</label>
            <input id="packAlert" class="input tabular" type="number" min="0" max="50" value="${esc(d.lowAlert ?? 3)}" />
          </div>
          <div class="field">
            <label for="packGoal">Weekly gym goal (days)</label>
            <input id="packGoal" class="input tabular" type="number" min="1" max="7" value="${esc(d.weeklyGoal ?? 4)}" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">${clearDemo ? 'Start Tracking' : (isNew ? 'Create & Activate Pack' : 'Save Pack')}</button>
      </form>
    `, (root) => {
      root.querySelector('#packForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = root.querySelector('#packName').value.trim() || 'Session Pack';
        const trainer = root.querySelector('#packTrainer').value.trim();
        let totalSessions = Math.max(1, parseInt(root.querySelector('#packTotal').value, 10) || 12);
        const startDate = root.querySelector('#packStart').value || today;
        const expiryDate = root.querySelector('#packExpiry').value || '';
        const currency = root.querySelector('#packCurrency').value;
        const price = root.querySelector('#packPrice').value ? Number(root.querySelector('#packPrice').value) : 0;
        const lowAlert = Math.max(0, parseInt(root.querySelector('#packAlert').value, 10) || 0);
        const weeklyGoal = Math.min(7, Math.max(1, parseInt(root.querySelector('#packGoal').value, 10) || 4));

        if (clearDemo) {
          const newId = uid('pack');
          const usedBefore = Math.max(0, parseInt(root.querySelector('#packUsedBefore')?.value || '0', 10) || 0);
          const seeded = [];
          for (let i = 0; i < Math.min(usedBefore, 100); i++) {
            seeded.push({ id: uid('log'), packId: newId, type: 'trainer', date: startDate, time: '', focus: [], note: 'Prior session (before app setup)' });
          }
          state = {
            isDemo: false, activePackId: newId,
            packs: [{ id: newId, name, trainer, totalSessions, startDate, expiryDate, price, currency, lowAlert, weeklyGoal, archived: false }],
            logs: seeded
          };
          saveState(); closeSheet(); renderAll(); showToast('Ready! Your pack is set up');
          return;
        }
        if (isNew) {
          if (root.querySelector('#carryOverChk')?.checked && currentRem > 0) totalSessions += currentRem;
          state.packs.forEach((p) => { if (p.id === state.activePackId) p.archived = true; });
          const newId = uid('pack');
          state.packs.unshift({ id: newId, name, trainer, totalSessions, startDate, expiryDate, price, currency, lowAlert, weeklyGoal, archived: false });
          state.activePackId = newId;
          state.isDemo = false;
          saveState(); closeSheet(); renderAll(); showToast(`Activated "${name}" (${totalSessions} sessions)`);
        } else if (pack) {
          const idx = state.packs.findIndex((p) => p.id === pack.id);
          if (idx !== -1) state.packs[idx] = { ...state.packs[idx], name, trainer, totalSessions, startDate, expiryDate, price, currency, lowAlert, weeklyGoal };
          saveState(); closeSheet(); renderAll(); showToast('Pack updated');
        }
      });
    });
  }

  function renderLogRow(log) {
    const m = SESSION_TYPES[log.type] || SESSION_TYPES.trainer;
    const tags = (log.focus || []).slice(0, 3).map((t) => `<span class="mini-tag">${esc(t)}</span>`).join('');
    return `
      <button type="button" class="log-row edit-log-row" data-log-id="${esc(log.id)}">
        <div class="log-left">
          <span class="log-dot" style="background:${m.color}"></span>
          <div class="log-body">
            <div class="log-top-row">
              <span class="log-title">${m.label}</span>
              <span class="log-date tabular">${formatDisplayDate(log.date, true)}${log.time ? ` · ${formatTime12(log.time)}` : ''}</span>
            </div>
            ${log.note ? `<p class="log-note">${esc(log.note)}</p>` : ''}
            ${tags ? `<div class="tag-list">${tags}</div>` : ''}
          </div>
        </div>
        <span class="pill ${m.pillClass} tabular">${m.deducts ? '-1' : '0'}</span>
      </button>
    `;
  }

  function bindLogRowClicks(container) {
    container.querySelectorAll('.edit-log-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const log = state.logs.find((l) => l.id === btn.dataset.logId);
        if (log) openLogSheet({ existing: log });
      });
    });
  }

  function renderToday() {
    const el = document.getElementById('view-today');
    const pack = getActivePack();
    if (!pack) {
      el.innerHTML = `<div class="card" style="text-align:center"><h2>Set up your trainer pack</h2><p class="header-sub">Add your session count to start tracking.</p><button id="emptyPackBtn" class="btn btn-primary" type="button">Create Pack</button></div>`;
      el.querySelector('#emptyPackBtn')?.addEventListener('click', () => openPackModal({ isNew: true }));
      return;
    }

    const st = getPackStats(pack);
    const pctLeft = st.total > 0 ? Math.max(0, Math.min(1, st.remaining / st.total)) : 0;
    const r = 62;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - pctLeft);
    const isOut = st.remaining === 0;
    const isLow = !isOut && st.remaining <= (pack.lowAlert ?? 3);
    const ringColor = isOut ? 'var(--error)' : (isLow ? 'var(--warning)' : 'var(--primary)');

    const expDays = daysUntil(pack.expiryDate);
    let expBadge = '';
    if (pack.expiryDate && expDays !== null) {
      if (expDays < 0) expBadge = `<span class="pill pill-error">Expired ${Math.abs(expDays)}d ago</span>`;
      else if (expDays <= 7) expBadge = `<span class="pill pill-warning">${expDays}d left</span>`;
      else expBadge = `<span class="pill pill-neutral tabular">Exp ${formatDisplayDate(pack.expiryDate, true)}</span>`;
    }

    const costStr = pack.price > 0 && pack.totalSessions > 0
      ? `${pack.currency || '₹'}${Math.round(pack.price / pack.totalSessions).toLocaleString()}` : null;
    const week = getWeeklyStats(pack.weeklyGoal || 4);
    const todayStr = toDateStr(new Date());
    const todayLogs = state.logs.filter((l) => l.date === todayStr).sort((a, b) => (b.time || '').localeCompare(a.time || ''));
    const recentLogs = state.logs.filter((l) => l.date !== todayStr).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || ''))).slice(0, 3);

    el.innerHTML = `
      <div class="card">
        <div class="hero-top">
          <div>
            <h2 class="hero-title">${esc(pack.name)}</h2>
            <p class="hero-sub">${pack.trainer ? esc(pack.trainer) : 'Personal Training'}</p>
          </div>
          ${expBadge}
        </div>

        <div class="ring-layout">
          <div class="ring-box">
            <svg class="ring-svg" viewBox="0 0 150 150" aria-hidden="true">
              <circle cx="75" cy="75" r="${r}" fill="none" stroke="var(--ring-track)" stroke-width="11" />
              <circle class="ring-progress" cx="75" cy="75" r="${r}" fill="none" stroke="${ringColor}" stroke-width="11" stroke-linecap="round"
                stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
            </svg>
            <div class="ring-center">
              <span class="ring-count tabular">${st.remaining}</span>
              <span class="ring-caption">${st.overage > 0 ? `${st.overage} over pack` : `of ${st.total} left`}</span>
            </div>
          </div>

          <div class="hero-metrics">
            <div><div class="metric-label">Used</div><div class="metric-value tabular">${st.used}</div></div>
            <div><div class="metric-label">Solo visits</div><div class="metric-value tabular text-success">${st.soloCount}</div></div>
            ${costStr ? `<div><div class="metric-label">Per session</div><div class="metric-value-sm tabular">${costStr}</div></div>` : ''}
          </div>
        </div>

        ${(isLow || isOut) ? `
          <div class="alert-strip ${isOut ? 'pill-error' : 'pill-warning'}">
            <span>${isOut ? 'Pack complete! Time to renew.' : `Running low — only ${st.remaining} session${st.remaining === 1 ? '' : 's'} left.`}</span>
            <button id="renewPackBtn" type="button">Renew</button>
          </div>
        ` : ''}

        <div class="action-grid">
          <button id="quickTrainerBtn" type="button" class="action-card-btn action-primary">
            <span class="act-title">Trainer Session</span>
            <span class="act-sub">−1 from pack</span>
          </button>
          <button id="quickSoloBtn" type="button" class="action-card-btn action-secondary">
            <span class="act-title">Solo Gym</span>
            <span class="act-sub">Track day (0 used)</span>
          </button>
        </div>

        <div class="action-links">
          <button id="openDetailLogBtn" type="button" class="link-btn">+ Add note, focus or past date</button>
          <span class="dot-sep">·</span>
          <button id="quickCancelBtn" type="button" class="link-btn link-btn-muted">Late cancel (−1)</button>
        </div>
      </div>

      <div class="card card-compact">
        <div class="section-head">
          <h3 class="section-label">This week</h3>
          <span class="log-title tabular" style="font-size:12px">${week.activeDays} / ${week.goal} gym days</span>
        </div>
        <div class="week-grid">
          ${week.days.map((wd) => {
            const cls = wd.hasTrainer ? 'trainer' : (wd.hasSolo ? 'solo' : (wd.hasCancel ? 'cancel' : ''));
            return `<div class="week-day"><span class="week-day-lbl ${wd.isToday ? 'today' : ''}">${wd.label}</span><span class="week-circle tabular ${cls} ${wd.isToday ? 'is-today' : ''}">${wd.dayNum}</span></div>`;
          }).join('')}
        </div>
        <div class="legend-row">
          <span class="legend-item"><span class="dot" style="background:var(--primary)"></span>Trainer</span>
          <span class="legend-item"><span class="dot" style="background:var(--success)"></span>Solo</span>
          <span class="legend-item"><span class="dot" style="background:var(--warning)"></span>Cancel</span>
        </div>
      </div>

      <div class="list-block">
        <div class="section-head">
          <h3 class="section-label">Today (${todayLogs.length})</h3>
          ${todayLogs.length ? '<button id="logAnotherBtn" type="button" class="link-btn">+ Another session</button>' : ''}
        </div>
        ${todayLogs.length ? todayLogs.map(renderLogRow).join('') : '<div class="empty-box">Nothing logged today yet. Tap a button above when you train.</div>'}
      </div>

      ${recentLogs.length ? `
        <div class="list-block">
          <div class="section-head">
            <h3 class="section-label">Recent</h3>
            <button id="seeAllBtn" type="button" class="link-btn">See all</button>
          </div>
          ${recentLogs.map(renderLogRow).join('')}
        </div>
      ` : ''}
    `;

    el.querySelector('#quickTrainerBtn')?.addEventListener('click', () => quickLog('trainer'));
    el.querySelector('#quickSoloBtn')?.addEventListener('click', () => quickLog('solo'));
    el.querySelector('#quickCancelBtn')?.addEventListener('click', () => openLogSheet({ defaultType: 'late_cancel' }));
    el.querySelector('#openDetailLogBtn')?.addEventListener('click', () => openLogSheet({ defaultType: 'trainer' }));
    el.querySelector('#logAnotherBtn')?.addEventListener('click', () => openLogSheet({ defaultType: 'solo', defaultDate: todayStr }));
    el.querySelector('#renewPackBtn')?.addEventListener('click', () => openPackModal({ isNew: true }));
    el.querySelector('#seeAllBtn')?.addEventListener('click', () => switchTab('history'));
    bindLogRowClicks(el);
  }

  function renderCalendar() {
    const el = document.getElementById('view-calendar');
    const y = calCursor.getFullYear();
    const m = calCursor.getMonth();
    const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
    const monthName = calCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const monthLogs = state.logs.filter((l) => l.date.startsWith(prefix));
    const mTrainer = monthLogs.filter((l) => l.type === 'trainer').length;
    const mSolo = monthLogs.filter((l) => l.type === 'solo' || l.type === 'bonus').length;
    const mDays = new Set(monthLogs.filter((l) => l.type !== 'late_cancel').map((l) => l.date)).size;

    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const totalDays = new Date(y, m + 1, 0).getDate();
    const todayStr = toDateStr(new Date());

    const byDate = {};
    monthLogs.forEach((l) => { (byDate[l.date] ||= []).push(l); });

    let cells = '<div class="cal-cell-empty"></div>'.repeat(offset);
    for (let day = 1; day <= totalDays; day++) {
      const ds = `${prefix}-${String(day).padStart(2, '0')}`;
      const list = byDate[ds] || [];
      const cls = ds === selectedCalDate ? 'selected' : (ds === todayStr ? 'today' : '');
      cells += `
        <button type="button" class="cal-day tabular ${cls}" data-date="${ds}">
          <span>${day}</span>
          <span class="cal-dots">
            ${list.some((l) => l.type === 'trainer') ? '<span class="cal-dot" style="background:var(--primary)"></span>' : ''}
            ${list.some((l) => l.type === 'solo' || l.type === 'bonus') ? '<span class="cal-dot" style="background:var(--success)"></span>' : ''}
            ${list.some((l) => l.type === 'late_cancel') ? '<span class="cal-dot" style="background:var(--warning)"></span>' : ''}
          </span>
        </button>
      `;
    }

    const selLogs = state.logs.filter((l) => l.date === selectedCalDate).sort((a, b) => (b.time || '').localeCompare(a.time || ''));

    el.innerHTML = `
      <div class="stat-trio">
        <div class="stat-mini"><div class="stat-mini-val tabular text-primary">${mTrainer}</div><div class="stat-mini-lbl">Trainer</div></div>
        <div class="stat-mini"><div class="stat-mini-val tabular text-success">${mSolo}</div><div class="stat-mini-lbl">Solo</div></div>
        <div class="stat-mini"><div class="stat-mini-val tabular">${mDays}</div><div class="stat-mini-lbl">Active days</div></div>
      </div>

      <div class="card card-compact">
        <div class="cal-head">
          <button id="prevMonthBtn" type="button" class="icon-btn" aria-label="Previous month">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <h2>${monthName}</h2>
          <button id="nextMonthBtn" type="button" class="icon-btn" aria-label="Next month">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
        <div class="cal-weekdays"><div>M</div><div>T</div><div>W</div><div>T</div><div>F</div><div>S</div><div>S</div></div>
        <div class="cal-grid">${cells}</div>
        <div class="legend-row centered">
          <span class="legend-item"><span class="dot" style="background:var(--primary)"></span>Trainer</span>
          <span class="legend-item"><span class="dot" style="background:var(--success)"></span>Solo</span>
          <span class="legend-item"><span class="dot" style="background:var(--warning)"></span>Cancel</span>
        </div>
      </div>

      <div class="list-block">
        <div class="section-head">
          <h3 class="section-label">${formatDisplayDate(selectedCalDate)} · ${selLogs.length} session${selLogs.length === 1 ? '' : 's'}</h3>
          <button id="addForDayBtn" type="button" class="link-btn">+ Log on day</button>
        </div>
        ${selLogs.length ? selLogs.map(renderLogRow).join('') : `<div class="empty-box">No workout logged on ${formatDisplayDate(selectedCalDate, true)}.</div>`}
      </div>
    `;

    el.querySelector('#prevMonthBtn').addEventListener('click', () => { calCursor.setMonth(calCursor.getMonth() - 1); renderCalendar(); });
    el.querySelector('#nextMonthBtn').addEventListener('click', () => { calCursor.setMonth(calCursor.getMonth() + 1); renderCalendar(); });
    el.querySelectorAll('.cal-day').forEach((b) => b.addEventListener('click', () => { selectedCalDate = b.dataset.date; renderCalendar(); }));
    el.querySelector('#addForDayBtn').addEventListener('click', () => openLogSheet({ defaultType: 'trainer', defaultDate: selectedCalDate }));
    bindLogRowClicks(el);
  }

  function renderHistory() {
    const el = document.getElementById('view-history');
    const filters = [
      ['all', 'All'], ['trainer', 'Trainer'], ['solo', 'Solo'], ['late_cancel', 'Cancel'], ['bonus', 'Bonus']
    ];

    if (!el.querySelector('#historySearch')) {
      el.innerHTML = `
        <input id="historySearch" class="input search-input" type="search" value="${esc(historyQuery)}" placeholder="Search notes, focus tags, or dates..." />
        <div class="filter-strip">
          ${filters.map(([k, lbl]) => `<button type="button" data-filter="${k}" class="filter-chip ${historyFilter === k ? 'active' : ''}">${lbl}</button>`).join('')}
        </div>
        <div id="historyResults" class="list-block" style="gap:14px"></div>
      `;
      el.querySelector('#historySearch').addEventListener('input', (e) => {
        historyQuery = e.target.value;
        renderHistoryResults();
      });
      el.querySelectorAll('.filter-chip').forEach((b) => b.addEventListener('click', () => {
        historyFilter = b.dataset.filter;
        el.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c.dataset.filter === historyFilter));
        renderHistoryResults();
      }));
    } else {
      el.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c.dataset.filter === historyFilter));
    }

    renderHistoryResults();
  }

  function renderHistoryResults() {
    const resultsEl = document.getElementById('historyResults');
    if (!resultsEl) return;
    const q = historyQuery.trim().toLowerCase();
    const list = state.logs
      .filter((l) => historyFilter === 'all' || l.type === historyFilter)
      .filter((l) => !q || `${l.note || ''} ${(l.focus || []).join(' ')} ${SESSION_TYPES[l.type]?.label || ''} ${l.date}`.toLowerCase().includes(q))
      .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));

    const groups = {};
    list.forEach((l) => {
      const k = parseDateStr(l.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      (groups[k] ||= []).push(l);
    });

    resultsEl.innerHTML = list.length ? Object.entries(groups).map(([label, items]) => `
      <div class="list-block">
        <div class="section-head"><h3 class="section-label">${label}</h3><span class="header-sub tabular">${items.length}</span></div>
        ${items.map(renderLogRow).join('')}
      </div>
    `).join('') : '<div class="empty-box">No matching sessions found.</div>';

    bindLogRowClicks(resultsEl);
  }

  function renderPacks() {
    const el = document.getElementById('view-packs');
    const active = getActivePack();
    const archived = state.packs.filter((p) => !active || p.id !== active.id);
    const streak = getCurrentStreak();

    const cardHtml = (p, isActive) => {
      const st = getPackStats(p);
      const pct = st.total > 0 ? Math.min(100, Math.round((st.used / st.total) * 100)) : 0;
      const cost = p.price > 0 && p.totalSessions > 0 ? `${p.currency || '₹'}${Math.round(p.price / p.totalSessions).toLocaleString()} / session` : null;
      return `
        <div class="card">
          <div class="hero-top">
            <div>
              <div class="log-top-row">
                <h3 class="hero-title">${esc(p.name)}</h3>
                ${isActive ? '<span class="pill pill-primary">Active</span>' : ''}
              </div>
              <p class="hero-sub">${p.trainer ? `${esc(p.trainer)} · ` : ''}Started ${formatDisplayDate(p.startDate, true)}${p.expiryDate ? ` · Exp ${formatDisplayDate(p.expiryDate, true)}` : ''}</p>
            </div>
            <button type="button" class="btn btn-secondary btn-xs edit-pack-btn" data-pack-id="${esc(p.id)}">Edit</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <div class="section-head tabular" style="font-size:12px">
              <strong>${st.remaining} left of ${st.total}</strong>
              <span style="color:var(--text-muted)">${st.used} used (${pct}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%;background:${st.remaining === 0 ? 'var(--error)' : 'var(--primary)'}"></div>
            </div>
          </div>
          <div class="pack-meta tabular">
            <span>${st.trainerCount} trainer</span>
            <span>· ${st.cancelCount} cancel</span>
            <span>· ${st.soloCount} solo</span>
            ${cost ? `<span>· ${cost}</span>` : ''}
          </div>
          ${!isActive ? `<button type="button" class="btn btn-secondary btn-full activate-pack-btn" data-activate-id="${esc(p.id)}">Set as active pack</button>` : ''}
        </div>
      `;
    };

    el.innerHTML = `
      <div class="section-head">
        <div>
          <h2 class="hero-title">Session Packs</h2>
          <p class="hero-sub">${state.logs.length} total logs · ${streak > 0 ? `${streak}d streak` : 'No active streak'}</p>
        </div>
        <button id="newPackBtn" type="button" class="btn btn-primary btn-sm">+ New Pack</button>
      </div>

      ${active ? cardHtml(active, true) : ''}
      ${archived.length ? `<div class="list-block"><h3 class="section-label">Previous packs</h3>${archived.map((p) => cardHtml(p, false)).join('')}</div>` : ''}

      <div id="syncCardMount"></div>

      <div class="card">
        <div>
          <h3 class="hero-title">Data &amp; Backup</h3>
          <p class="hero-sub">Saved offline on this device. Export a backup before switching phones.</p>
        </div>
        <div class="btn-grid-2">
          <button id="exportJsonBtn" type="button" class="btn btn-secondary btn-sm">Export JSON</button>
          <button id="exportCsvBtn" type="button" class="btn btn-secondary btn-sm">Export CSV</button>
        </div>
        <div class="btn-grid-2">
          <label class="btn btn-secondary btn-sm file-label">
            Import JSON
            <input id="importJsonInput" type="file" accept=".json,application/json" class="hidden" />
          </label>
          <button id="resetAllBtn" type="button" class="btn btn-danger btn-sm" data-armed="false">Reset &amp; Start Fresh</button>
        </div>
      </div>
    `;

    renderPacksSyncCard();

    el.querySelector('#newPackBtn').addEventListener('click', () => openPackModal({ isNew: true }));
    el.querySelectorAll('.edit-pack-btn').forEach((b) => b.addEventListener('click', () => {
      const p = state.packs.find((x) => x.id === b.dataset.packId);
      if (p) openPackModal({ pack: p });
    }));
    el.querySelectorAll('.activate-pack-btn').forEach((b) => b.addEventListener('click', () => {
      state.packs.forEach((p) => { p.archived = (p.id !== b.dataset.activateId); });
      state.activePackId = b.dataset.activateId;
      saveState(); renderAll(); showToast('Active pack switched');
    }));
    el.querySelector('#exportJsonBtn').addEventListener('click', () => {
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), `repcount-backup-${toDateStr(new Date())}.json`);
      showToast('JSON backup downloaded');
    });
    el.querySelector('#exportCsvBtn').addEventListener('click', () => {
      const header = ['Date', 'Time', 'Type', 'Deducts Session', 'Pack', 'Focus', 'Notes'];
      const rows = state.logs.slice().sort((a, b) => a.date.localeCompare(b.date)).map((l) => {
        const pName = state.packs.find((p) => p.id === l.packId)?.name || '';
        const meta = SESSION_TYPES[l.type] || SESSION_TYPES.trainer;
        return [l.date, l.time || '', meta.label, meta.deducts ? 'Yes' : 'No', pName, (l.focus || []).join('; '), l.note || '']
          .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
      });
      downloadBlob(new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' }), `repcount-sessions-${toDateStr(new Date())}.csv`);
      showToast('CSV exported');
    });
    el.querySelector('#importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (!Array.isArray(data.packs) || !Array.isArray(data.logs)) return showToast('Invalid backup file');
          state = data; saveState(); renderAll(); showToast(`Imported ${data.logs.length} logs`);
        } catch { showToast('Could not read JSON file'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    const resetBtn = el.querySelector('#resetAllBtn');
    resetBtn.addEventListener('click', () => {
      if (resetBtn.dataset.armed !== 'true') {
        resetBtn.dataset.armed = 'true';
        resetBtn.textContent = 'Tap again to clear';
        setTimeout(() => { if (resetBtn.isConnected) { resetBtn.dataset.armed = 'false'; resetBtn.textContent = 'Reset & Start Fresh'; } }, 3500);
        return;
      }
      openPackModal({ isNew: true, clearDemo: true });
    });
  }

  function renderPacksSyncCard() {
    const mount = document.getElementById('syncCardMount');
    if (!mount) return;
    const info = getSyncStatus();
    const isConfigured = Boolean(syncConfig.url);

    mount.innerHTML = `
      <div class="card" id="googleSheetsSyncCard">
        <div class="hero-top">
          <div>
            <h3 class="hero-title">Google Sheets Sync</h3>
            <p class="hero-sub">${isConfigured && syncConfig.sheetName ? esc(syncConfig.sheetName) : 'Auto-backup to your own Google Drive'}</p>
          </div>
          <button id="openSyncSettingsBtn" type="button" class="btn ${isConfigured ? 'btn-secondary' : 'btn-primary'} btn-xs">
            ${isConfigured ? 'Settings' : 'Connect'}
          </button>
        </div>

        <div class="sync-status-row">
          <span class="sync-dot ${info.state}"></span>
          <span>${esc(info.label)}</span>
          ${isConfigured && syncConfig.autoSync ? '<span class="pill pill-neutral" style="margin-left:auto">Auto-sync on</span>' : ''}
        </div>

        ${syncConfig.lastError ? `<div class="sync-error-box">${esc(syncConfig.lastError)}</div>` : ''}

        ${isConfigured ? `
          <div class="btn-grid-2">
            <button id="pushSheetBtn" type="button" class="btn btn-primary btn-sm" ${isSyncing ? 'disabled' : ''}>
              ${isSyncing ? 'Syncing…' : 'Push to Sheet'}
            </button>
            <button id="pullSheetBtn" type="button" class="btn btn-secondary btn-sm" data-armed="false" ${isSyncing ? 'disabled' : ''}>
              Restore from Sheet
            </button>
          </div>
        ` : `
          <p class="sync-hint">
            Logs save offline first and push to your sheet when online. Deploy <code>google-sheets/Code.gs</code> as a Web App and paste its URL here.
          </p>
          <button id="copyScriptBtn" type="button" class="btn btn-secondary btn-sm btn-full">Copy Apps Script (Code.gs)</button>
        `}
      </div>
    `;

    mount.querySelector('#openSyncSettingsBtn')?.addEventListener('click', openSyncModal);
    mount.querySelector('#pushSheetBtn')?.addEventListener('click', () => pushToSheet({ silent: false }));
    mount.querySelector('#copyScriptBtn')?.addEventListener('click', copyAppsScript);

    const pullBtn = mount.querySelector('#pullSheetBtn');
    if (pullBtn) {
      pullBtn.addEventListener('click', () => {
        if (pullBtn.dataset.armed !== 'true') {
          pullBtn.dataset.armed = 'true';
          pullBtn.textContent = 'Replace local? Tap again';
          setTimeout(() => {
            if (pullBtn.isConnected && !isSyncing) {
              pullBtn.dataset.armed = 'false';
              pullBtn.textContent = 'Restore from Sheet';
            }
          }, 4000);
          return;
        }
        pullBtn.dataset.armed = 'false';
        pullFromSheet();
      });
    }
  }

  async function copyAppsScript() {
    try {
      const res = await fetch('./google-sheets/Code.gs');
      if (!res.ok) throw new Error('File unavailable');
      const code = await res.text();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        showToast('Code.gs copied — paste into Extensions → Apps Script');
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      showToast('Open google-sheets/Code.gs in the repo to copy');
    }
  }

  function openSyncModal() {
    const isConnected = Boolean(syncConfig.url);
    openSheet(isConnected ? 'Google Sheets Sync Settings' : 'Connect Google Sheets', `
      <form id="syncForm" class="form-stack">
        <p class="sync-hint">
          In your Google Sheet: <strong>Extensions → Apps Script</strong>, paste <code>Code.gs</code>, then <strong>Deploy → Web app</strong> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>).
        </p>

        <div class="field">
          <label for="syncUrlInput">Apps Script Web App URL</label>
          <input id="syncUrlInput" class="input" type="url" required placeholder="https://script.google.com/macros/s/.../exec" value="${esc(syncConfig.url)}" />
        </div>

        <div class="field">
          <label for="syncTokenInput">Sync token (optional, must match SYNC_TOKEN in Code.gs)</label>
          <input id="syncTokenInput" class="input" type="password" autocomplete="off" placeholder="Leave blank if unset" value="${esc(syncConfig.token)}" />
        </div>

        <label class="checkbox-row">
          <input id="syncAutoChk" type="checkbox" ${syncConfig.autoSync ? 'checked' : ''} />
          <span>Automatically push changes after logging or editing</span>
        </label>

        <div id="syncModalFeedback" class="hidden"></div>

        <div class="btn-grid-2">
          <button id="modalCopyScriptBtn" type="button" class="btn btn-secondary btn-sm">Copy Code.gs</button>
          <button id="syncSaveTestBtn" type="submit" class="btn btn-primary btn-sm">Test &amp; Save</button>
        </div>

        ${isConnected ? `
          <button id="syncDisconnectBtn" type="button" class="btn btn-danger btn-sm btn-full" data-armed="false">
            Disconnect Google Sheets
          </button>
        ` : ''}
      </form>
    `, (root) => {
      const feedback = root.querySelector('#syncModalFeedback');
      const saveBtn = root.querySelector('#syncSaveTestBtn');
      const showFeedback = (text, isErr = false) => {
        feedback.className = isErr ? 'sync-error-box' : 'info-banner';
        feedback.textContent = text;
        feedback.classList.remove('hidden');
      };

      root.querySelector('#modalCopyScriptBtn').addEventListener('click', copyAppsScript);

      root.querySelector('#syncForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = root.querySelector('#syncUrlInput').value.trim();
        const token = root.querySelector('#syncTokenInput').value;
        const autoSync = root.querySelector('#syncAutoChk').checked;

        if (!url.includes('/exec')) {
          showFeedback('Make sure you copied the deployed Web App URL ending in /exec (not the editor URL).', true);
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Testing…';
        try {
          const ping = await callSyncEndpoint({ action: 'ping' }, url, token);
          syncConfig.url = url;
          syncConfig.token = token;
          syncConfig.autoSync = autoSync;
          syncConfig.sheetName = ping.sheetName || 'Google Sheet';
          syncConfig.lastError = '';
          syncConfig.dirty = true;
          saveSyncConfig();
          closeSheet();
          updateSyncUI();
          showToast(`Connected to "${syncConfig.sheetName}"`);
          if (state.logs.length > 0 && !state.isDemo) {
            pushToSheet({ silent: true });
          }
        } catch (err) {
          showFeedback(err.message || 'Could not connect. Check the URL, access setting, and token.', true);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Test & Save';
        }
      });

      const discBtn = root.querySelector('#syncDisconnectBtn');
      if (discBtn) {
        discBtn.addEventListener('click', () => {
          if (discBtn.dataset.armed !== 'true') {
            discBtn.dataset.armed = 'true';
            discBtn.textContent = 'Tap again to disconnect';
            return;
          }
          clearTimeout(syncTimer);
          syncConfig = defaultSyncConfig();
          saveSyncConfig();
          closeSheet();
          updateSyncUI();
          showToast('Disconnected — local data is kept');
        });
      }
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderHeader() {
    const pack = getActivePack();
    document.getElementById('headerSubtitle').textContent = pack
      ? `${getPackStats(pack).remaining} of ${pack.totalSessions} trainer session${pack.totalSessions === 1 ? '' : 's'} left`
      : 'No active pack';
    document.getElementById('demoBanner').classList.toggle('hidden', !(state.isDemo && currentTab === 'today'));
    const chip = document.getElementById('headerSyncChip');
    if (chip) {
      const info = getSyncStatus();
      if (info.state === 'off') {
        chip.classList.add('hidden');
      } else {
        chip.classList.remove('hidden');
        chip.className = `sync-chip ${info.state}`;
        chip.innerHTML = `<span class="sync-dot"></span><span>${esc(info.chip)}</span>`;
      }
    }
  }

  function renderAll() {
    renderHeader();
    if (currentTab === 'today') renderToday();
    else if (currentTab === 'calendar') renderCalendar();
    else if (currentTab === 'history') renderHistory();
    else if (currentTab === 'packs') renderPacks();
  }

  function switchTab(tab) {
    currentTab = tab;
    ['today', 'calendar', 'history', 'packs'].forEach((t) => document.getElementById(`view-${t}`).classList.toggle('hidden', t !== tab));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    renderAll();
  }

  // Event wiring
  document.getElementById('headerQuickLogBtn').addEventListener('click', () => openLogSheet({ defaultType: 'trainer' }));
  document.getElementById('headerSyncChip').addEventListener('click', () => {
    switchTab('packs');
    setTimeout(() => {
      document.getElementById('googleSheetsSyncCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  });
  document.getElementById('startFreshBtn').addEventListener('click', () => openPackModal({ isNew: true, clearDemo: true }));
  document.getElementById('sheetCloseBtn').addEventListener('click', closeSheet);
  document.getElementById('sheetBackdrop').addEventListener('click', (e) => { if (e.target.id === 'sheetBackdrop') closeSheet(); });
  document.getElementById('toastUndoBtn').addEventListener('click', () => {
    if (typeof lastUndoAction === 'function') { lastUndoAction(); lastUndoAction = null; document.getElementById('toast').classList.add('hidden'); clearTimeout(toastTimer); }
  });
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.getElementById('sheetBackdrop').classList.contains('hidden')) closeSheet();
  });
  document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  window.addEventListener('online', () => {
    updateSyncUI();
    if (syncConfig.url && syncConfig.autoSync && syncConfig.dirty) {
      pushToSheet({ silent: true });
    }
  });
  window.addEventListener('offline', updateSyncUI);

  // Handle home-screen shortcut URL (?quick=trainer or ?quick=solo)
  const params = new URLSearchParams(window.location.search);
  const quickAction = params.get('quick');

  initTheme();
  switchTab('today');

  // Flush any pending unsynced changes on startup when online
  if (syncConfig.url && syncConfig.autoSync && syncConfig.dirty && navigator.onLine) {
    scheduleAutoSync();
  }

  if (quickAction === 'trainer' || quickAction === 'solo') {
    history.replaceState({}, '', window.location.pathname);
    openLogSheet({ defaultType: quickAction });
  }

  // Register offline service worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
