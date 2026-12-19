const DEFAULT_FEED_URL = 'https://raw.githubusercontent.com/thenishantraj/job-sniper-agent/main/jobs_feed.json';
const DEFAULT_HISTORY_URL = 'https://raw.githubusercontent.com/thenishantraj/job-sniper-agent/main/jobs_history.json';
const DEFAULT_FORGE_URL = 'https://ats-resume-forge.onrender.com/api/tailor-resume';
const HISTORY_PAGE_SIZE = 50;

let allJobs = [];
let historyJobs = [];
let historyLoaded = false;
let historyPage = 1;
let currentTab = 'new';
let activeJob = null;

function getSettings() {
  const feedUrl = localStorage.getItem('portal_feed_url') || DEFAULT_FEED_URL;
  const historyUrl = feedUrl.includes('jobs_feed.json')
    ? feedUrl.replace('jobs_feed.json', 'jobs_history.json')
    : DEFAULT_HISTORY_URL;
  return {
    feedUrl,
    historyUrl,
    forgeUrl: localStorage.getItem('portal_forge_url') || DEFAULT_FORGE_URL,
    forgeSecret: localStorage.getItem('portal_forge_secret') || '',
  };
}

function getTracker() {
  try {
    const parsed = JSON.parse(localStorage.getItem('job_tracker_v1') || '{"applied":{},"saved":{},"hidden":{},"snapshots":{}}');
    parsed.applied = parsed.applied || {};
    parsed.saved = parsed.saved || {};
    parsed.hidden = parsed.hidden || {};
    parsed.snapshots = parsed.snapshots || {};
    return parsed;
  } catch {
    return { applied: {}, saved: {}, hidden: {}, snapshots: {} };
  }
}

function saveTracker(tracker) {
  localStorage.setItem('job_tracker_v1', JSON.stringify(tracker));
  updateStats();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getJobTimestamp(job) {
  const raw = job.posted_at || job.discovered_at || '';
  const dt = raw ? new Date(raw) : null;
  return dt && !isNaN(dt.getTime()) ? dt : null;
}

function formatTimeAgo(job) {
  const dt = getJobTimestamp(job);
  if (!dt) return { relative: 'Recently', full: '' };
  const diffMs = Math.max(0, Date.now() - dt.getTime());
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(hours / 24);
  let relative = 'Just now';
  if (days >= 1) relative = `Posted ${days} day${days > 1 ? 's' : ''} ago`;
  else if (hours >= 1) relative = `Posted ${hours} hour${hours > 1 ? 's' : ''} ago`;
  else if (mins >= 1) relative = `Posted ${mins} min${mins > 1 ? 's' : ''} ago`;
  return { relative, full: dt.toLocaleString() };
}

function classifyCategory(job) {
  const txt = `${job.title || ''} ${job.description || ''}`.toLowerCase();
  if (/\b(ai|ml|machine learning|deep learning|generative ai|rag|llm|nlp|data scientist)\b/.test(txt)) return 'aiml';
  if (/\b(qa|tester|testing|automation test|selenium|cypress|quality assurance)\b/.test(txt)) return 'qa';
  if (/\b(technical support|customer support|service desk|it support|helpdesk|support engineer)\b/.test(txt)) return 'support';
  if (/\b(data analyst|business analyst|operations analyst|risk analyst|data engineer|sql developer|database)\b/.test(txt)) return 'data';
  return 'software';
}

function matchesSourceFilter(job, filterVal) {
  if (filterVal === 'all') return true;
  const src = (job.source || '').toLowerCase();
  if (filterVal === 'workday') return src.includes('workday');
  if (filterVal === 'telegram') return src.includes('telegram');
  if (filterVal === 'indeed') return src.includes('indeed');
  if (filterVal === 'ats') {
    return src.includes('greenhouse') || src.includes('lever') || src.includes('ashby') || src.includes('smartrecruiters') || src.includes('darwinbox');
  }
  return true;
}

function getSourceBadgeColor(source) {
  const s = (source || '').toLowerCase();
  if (s.includes('workday')) return 'bg-blue-500/15 text-blue-600 dark:text-blue-300';
  if (s.includes('telegram')) return 'bg-sky-500/15 text-sky-600 dark:text-sky-300';
  if (s.includes('indeed')) return 'bg-violet-500/15 text-violet-600 dark:text-violet-300';
  return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300';
}

async function fetchJobs(bustCache = false) {
  const btn = document.getElementById('refreshBtn');
  const meta = document.getElementById('feedMeta');
  btn.disabled = true;
  meta.textContent = 'Fetching live jobs...';

  const { feedUrl } = getSettings();
  const url = bustCache ? `${feedUrl}${feedUrl.includes('?') ? '&' : '?'}t=${Date.now()}` : feedUrl;

  try {
    let res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allJobs = Array.isArray(data) ? data : [];
    meta.textContent = `Synced ${allJobs.length} jobs • ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    // Local fallback when opened alongside Job_Sniper_Agent
    try {
      const localRes = await fetch('../Job_Sniper_Agent/jobs_feed.json');
      if (!localRes.ok) throw err;
      allJobs = await localRes.json();
      meta.textContent = `Loaded ${allJobs.length} jobs (local fallback)`;
    } catch {
      allJobs = [];
      meta.textContent = 'Could not load jobs_feed.json (check Settings URL)';
    }
  } finally {
    btn.disabled = false;
    if (bustCache) historyLoaded = false;
    updateStats();
    if (currentTab === 'history') {
      await fetchHistory(bustCache);
      renderHistory();
    } else {
      renderJobs();
    }
  }
}

function updateStats() {
  const tracker = getTracker();
  const now = Date.now();
  const newToday = allJobs.filter(j => {
    const dt = getJobTimestamp(j);
    return dt && (now - dt.getTime()) <= 24 * 3600000;
  }).length;

  document.getElementById('statTotal').textContent = allJobs.length;
  const lifeEl = document.getElementById('statLifetime');
  if (lifeEl) {
    lifeEl.textContent = historyLoaded ? `• ${allJobs.length + historyJobs.length} lifetime` : '';
  }
  document.getElementById('statToday').textContent = newToday;
  document.getElementById('statApplied').textContent = Object.keys(tracker.applied).length;
  document.getElementById('statSaved').textContent = Object.keys(tracker.saved).length;
}

async function fetchHistory(force = false) {
  if (historyLoaded && !force) return;
  const tbody = document.getElementById('historyTableBody');
  if (tbody) {
    tbody.innerHTML = '<tr><td colspan="5" class="py-10 text-center text-slate-400">Loading lifetime archive...</td></tr>';
  }
  const { historyUrl } = getSettings();
  const url = force ? `${historyUrl}${historyUrl.includes('?') ? '&' : '?'}t=${Date.now()}` : historyUrl;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    historyJobs = Array.isArray(data) ? data : [];
    historyLoaded = true;
  } catch {
    try {
      const localRes = await fetch('../Job_Sniper_Agent/jobs_history.json');
      if (!localRes.ok) throw new Error('local fail');
      const data = await localRes.json();
      historyJobs = Array.isArray(data) ? data : [];
      historyLoaded = true;
    } catch {
      historyJobs = [];
    }
  }
  updateStats();
}

async function setStatusTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.className = active
      ? 'tab-btn px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white shadow-sm transition'
      : 'tab-btn px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 transition';
  });

  const grid = document.getElementById('jobsGrid');
  const histSec = document.getElementById('historySection');
  if (tab === 'history') {
    grid.classList.add('hidden');
    histSec.classList.remove('hidden');
    historyPage = 1;
    await fetchHistory(false);
    renderHistory();
  } else {
    histSec.classList.add('hidden');
    grid.classList.remove('hidden');
    renderJobs();
  }
}

function onFilterChange() {
  if (currentTab === 'history') {
    historyPage = 1;
    renderHistory();
  } else {
    renderJobs();
  }
}

function getJobsForTab(tracker) {
  if (currentTab !== 'applied' && currentTab !== 'saved') {
    return allJobs;
  }
  const byId = new Map(allJobs.map(j => [j.id, j]));
  const merged = [...allJobs];
  const targetIds = currentTab === 'applied' ? Object.keys(tracker.applied) : Object.keys(tracker.saved);
  for (const id of targetIds) {
    if (!byId.has(id) && tracker.snapshots && tracker.snapshots[id]) {
      merged.push(tracker.snapshots[id]);
    }
  }
  return merged;
}

function renderJobs() {
  const grid = document.getElementById('jobsGrid');
  const tracker = getTracker();
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const timeVal = document.getElementById('timeFilter').value;
  const catVal = document.getElementById('categoryFilter').value;
  const srcVal = document.getElementById('sourceFilter').value;
  const now = Date.now();

  const pool = getJobsForTab(tracker);
  const filtered = pool.filter(job => {
    const id = job.id;
    const isApplied = Boolean(tracker.applied[id]);
    const isSaved = Boolean(tracker.saved[id]);
    const isHidden = Boolean(tracker.hidden[id]);

    if (currentTab === 'new' && isHidden) return false;
    if (currentTab === 'applied' && !isApplied) return false;
    if (currentTab === 'saved' && !isSaved) return false;
    if (currentTab === 'hidden' && !isHidden) return false;

    if (timeVal !== 'all') {
      const dt = getJobTimestamp(job);
      const maxMs = Number(timeVal) * 3600000;
      if (!dt || (now - dt.getTime()) > maxMs) return false;
    }

    if (catVal !== 'all' && classifyCategory(job) !== catVal) return false;
    if (!matchesSourceFilter(job, srcVal)) return false;

    if (q) {
      const hay = `${job.company} ${job.title} ${job.location} ${job.source} ${job.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="col-span-full rounded-2xl p-10 text-center glass-card text-sm text-slate-400">
        No jobs match your current filters. Try widening the Time Filter or switching tabs.
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(job => {
    const t = formatTimeAgo(job);
    const isApplied = Boolean(tracker.applied[job.id]);
    const isSaved = Boolean(tracker.saved[job.id]);
    const scoreColor = job.match_score >= 70 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-600 dark:text-amber-300';

    return `
      <article onclick="openJobModal('${escapeHtml(job.id)}')"
        class="cursor-pointer rounded-2xl p-4 glass-card hover:border-indigo-500/50 hover:shadow-lg transition flex flex-col justify-between gap-3">
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${getSourceBadgeColor(job.source)} truncate max-w-[180px]">
              ${escapeHtml(job.source || 'Job Feed')}
            </span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${scoreColor}">
              ${job.match_score || 0}% Match
            </span>
          </div>

          <div>
            <h3 class="font-bold text-sm leading-snug line-clamp-2">${escapeHtml(job.title)}</h3>
            <p class="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">${escapeHtml(job.company)}</p>
          </div>

          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>📍 ${escapeHtml(job.location || 'India')}</span>
            <span title="${escapeHtml(t.full)}">🕒 ${escapeHtml(t.relative)}</span>
          </div>
        </div>

        <div class="pt-2 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px]">
          <div class="flex items-center gap-1.5">
            ${isApplied ? '<span class="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 font-semibold">Applied</span>' : ''}
            ${isSaved ? '<span class="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-500 font-semibold">Saved</span>' : ''}
          </div>
          <span class="text-indigo-500 font-semibold">View &amp; Tailor →</span>
        </div>
      </article>
    `;
  }).join('');
}

function renderHistory() {
  const tbody = document.getElementById('historyTableBody');
  const badge = document.getElementById('historyCountBadge');
  const pageInfo = document.getElementById('historyPageInfo');
  const prevBtn = document.getElementById('historyPrevBtn');
  const nextBtn = document.getElementById('historyNextBtn');

  const tracker = getTracker();
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const catVal = document.getElementById('categoryFilter').value;
  const srcVal = document.getElementById('sourceFilter').value;
  const unappliedOnly = document.getElementById('historyUnappliedOnly').checked;

  const filtered = historyJobs.filter(job => {
    if (unappliedOnly && tracker.applied[job.id]) return false;
    if (catVal !== 'all' && classifyCategory(job) !== catVal) return false;
    if (!matchesSourceFilter(job, srcVal)) return false;
    if (q) {
      const hay = `${job.company || ''} ${job.title || ''} ${job.location || ''} ${job.source || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  badge.textContent = `${filtered.length} jobs`;
  const totalPages = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE));
  if (historyPage > totalPages) historyPage = totalPages;
  if (historyPage < 1) historyPage = 1;

  const start = (historyPage - 1) * HISTORY_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + HISTORY_PAGE_SIZE);

  pageInfo.textContent = filtered.length
    ? `Showing ${start + 1}–${Math.min(start + HISTORY_PAGE_SIZE, filtered.length)} of ${filtered.length} (Page ${historyPage} of ${totalPages})`
    : 'No archived jobs yet (jobs older than 10 days appear here automatically)';
  prevBtn.disabled = historyPage <= 1;
  nextBtn.disabled = historyPage >= totalPages;

  if (!pageItems.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="py-10 text-center text-slate-400">No history jobs match your filters.</td></tr>';
    return;
  }

  tbody.innerHTML = pageItems.map(job => {
    const dt = getJobTimestamp(job);
    const dateStr = dt ? dt.toLocaleDateString() : 'Archived';
    const isApplied = Boolean(tracker.applied[job.id]);
    const scoreColor = (job.match_score || 0) >= 70
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300';

    return `
      <tr class="hover:bg-slate-100/60 dark:hover:bg-white/5 transition">
        <td class="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">${escapeHtml(dateStr)}</td>
        <td class="py-3 px-4">
          <div class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(job.title)}</div>
          <div class="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">${escapeHtml(job.company)}</div>
        </td>
        <td class="py-3 px-4">
          <div class="text-slate-600 dark:text-slate-300">📍 ${escapeHtml(job.location || 'India')}</div>
          <span class="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${getSourceBadgeColor(job.source)}">${escapeHtml(job.source || 'Archive')}</span>
        </td>
        <td class="py-3 px-4 whitespace-nowrap">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${scoreColor}">${job.match_score || 0}%</span>
        </td>
        <td class="py-3 px-4 whitespace-nowrap text-right">
          <div class="inline-flex items-center gap-1.5">
            <a href="${escapeHtml(job.apply_url || '#')}" target="_blank" rel="noopener noreferrer"
              class="px-2.5 py-1 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition">Apply ↗</a>
            <button onclick="toggleHistoryApplied('${escapeHtml(job.id)}')"
              class="px-2.5 py-1 rounded-lg font-semibold ${isApplied ? 'bg-emerald-500/20 text-emerald-500' : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'} transition">
              ${isApplied ? '✓ Applied' : 'Mark Applied'}
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function changeHistoryPage(delta) {
  historyPage += delta;
  renderHistory();
}

function toggleHistoryApplied(jobId) {
  const job = historyJobs.find(j => j.id === jobId);
  if (!job) return;
  const tracker = getTracker();
  if (tracker.applied[jobId]) {
    delete tracker.applied[jobId];
  } else {
    tracker.applied[jobId] = new Date().toISOString();
    tracker.snapshots[jobId] = {
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      source: job.source,
      match_score: job.match_score,
      posted_at: job.posted_at,
      discovered_at: job.discovered_at,
      apply_url: job.apply_url,
    };
  }
  saveTracker(tracker);
  renderHistory();
}

function openJobModal(jobId) {
  const tracker = getTracker();
  const job = allJobs.find(j => j.id === jobId) || (tracker.snapshots && tracker.snapshots[jobId]);
  if (!job) return;
  activeJob = job;

  const t = formatTimeAgo(job);
  document.getElementById('modalSource').textContent = job.source || 'Job Feed';
  document.getElementById('modalScore').textContent = `${job.match_score || 0}% Match`;
  document.getElementById('modalTime').textContent = `${t.relative}${t.full ? ' • ' + t.full : ''}`;
  document.getElementById('modalTitle').textContent = job.title || '';
  document.getElementById('modalCompanyLoc').textContent = `${job.company || ''} • ${job.location || 'India'}`;
  document.getElementById('modalDesc').textContent = job.description || 'No description available.';
  document.getElementById('modalApplyBtn').href = job.apply_url || '#';
  document.getElementById('pdfStatusMsg').classList.add('hidden');

  refreshModalButtons();
  document.getElementById('jobModal').classList.remove('hidden');
  lucide.createIcons();
}

function closeJobModal() {
  document.getElementById('jobModal').classList.add('hidden');
  activeJob = null;
}

function refreshModalButtons() {
  if (!activeJob) return;
  const tracker = getTracker();
  const appliedAt = tracker.applied[activeJob.id];
  const isSaved = Boolean(tracker.saved[activeJob.id]);
  const isHidden = Boolean(tracker.hidden[activeJob.id]);

  const banner = document.getElementById('modalAppliedBanner');
  if (appliedAt) {
    banner.textContent = `Marked as Applied on ${new Date(appliedAt).toLocaleString()}`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }

  document.getElementById('modalMarkAppliedBtn').textContent = appliedAt ? '✓ Applied (Undo)' : 'Mark as Applied';
  document.getElementById('modalSaveBtn').textContent = isSaved ? '★ Saved (Remove)' : '☆ Save / Bookmark';
  document.getElementById('modalHideBtn').textContent = isHidden ? 'Unhide Job' : 'Hide Job';
}

function toggleJobState(kind) {
  if (!activeJob) return;
  const tracker = getTracker();
  const id = activeJob.id;
  const snapshot = {
    id: activeJob.id,
    title: activeJob.title,
    company: activeJob.company,
    location: activeJob.location,
    source: activeJob.source,
    match_score: activeJob.match_score,
    posted_at: activeJob.posted_at,
    discovered_at: activeJob.discovered_at,
    apply_url: activeJob.apply_url,
    description: activeJob.description || '',
  };
  if (kind === 'applied') {
    if (tracker.applied[id]) delete tracker.applied[id];
    else {
      tracker.applied[id] = new Date().toISOString();
      tracker.snapshots[id] = snapshot;
    }
  } else if (kind === 'saved') {
    if (tracker.saved[id]) delete tracker.saved[id];
    else {
      tracker.saved[id] = true;
      tracker.snapshots[id] = snapshot;
    }
  } else if (kind === 'hidden') {
    if (tracker.hidden[id]) delete tracker.hidden[id];
    else tracker.hidden[id] = true;
  }
  saveTracker(tracker);
  refreshModalButtons();
  renderJobs();
}

async function downloadTailoredPdf() {
  if (!activeJob) return;
  const { forgeUrl, forgeSecret } = getSettings();
  const btn = document.getElementById('modalPdfBtn');
  const statusEl = document.getElementById('pdfStatusMsg');

  btn.disabled = true;
  statusEl.classList.remove('hidden', 'text-rose-500');
  statusEl.classList.add('text-indigo-500');
  statusEl.textContent = 'Tailoring & compiling 1-page PDF (Render free tier may take ~40-50s to wake on first request)...';

  try {
    const res = await fetch(forgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_title: activeJob.title || 'Software Engineer',
        company: activeJob.company || 'Company',
        job_description: activeJob.description || activeJob.title || '',
        api_secret: forgeSecret,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `HTTP ${res.status}`);
    }

    const blob = await res.blob();
    const safeComp = (activeJob.company || 'Company').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 25);
    const safeRole = (activeJob.title || 'Role').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 25);
    const filename = `Nishant_Raj_${safeComp}_${safeRole}.pdf`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    statusEl.classList.remove('text-indigo-500');
    statusEl.classList.add('text-emerald-500');
    statusEl.textContent = `Downloaded ${filename}!`;
  } catch (err) {
    statusEl.classList.remove('text-indigo-500');
    statusEl.classList.add('text-rose-500');
    statusEl.textContent = `PDF Error: ${err.message} (Check FORGE_API_SECRET in API Settings if 401)`;
  } finally {
    btn.disabled = false;
  }
}

function exportBackup() {
  const tracker = getTracker();
  const blob = new Blob([JSON.stringify(tracker, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nishant_job_tracker_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (parsed && typeof parsed === 'object') {
        saveTracker({
          applied: parsed.applied || {},
          saved: parsed.saved || {},
          hidden: parsed.hidden || {},
          snapshots: parsed.snapshots || {},
        });
        renderJobs();
        alert('Backup imported successfully!');
      }
    } catch {
      alert('Invalid backup JSON file.');
    }
  };
  reader.readAsText(file);
}

function openSettings() {
  const s = getSettings();
  document.getElementById('feedUrlInput').value = s.feedUrl;
  document.getElementById('forgeUrlInput').value = s.forgeUrl;
  document.getElementById('forgeSecretInput').value = s.forgeSecret;
  document.getElementById('settingsModal').classList.remove('hidden');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.add('hidden');
}

function saveSettings() {
  localStorage.setItem('portal_feed_url', document.getElementById('feedUrlInput').value.trim() || DEFAULT_FEED_URL);
  localStorage.setItem('portal_forge_url', document.getElementById('forgeUrlInput').value.trim() || DEFAULT_FORGE_URL);
  localStorage.setItem('portal_forge_secret', document.getElementById('forgeSecretInput').value.trim());
  closeSettings();
  fetchJobs(true);
}

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('portal_theme', isDark ? 'dark' : 'light');
}

if (localStorage.getItem('portal_theme') === 'light') {
  document.documentElement.classList.remove('dark');
}
lucide.createIcons();
fetchJobs(false);
