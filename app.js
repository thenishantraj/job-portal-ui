const DEFAULT_FEED_URL = 'https://raw.githubusercontent.com/thenishantraj/job-sniper-agent/main/jobs_feed.json';
const DEFAULT_FORGE_URL = 'https://ats-resume-forge.onrender.com/api/tailor-resume';

let allJobs = [];
let currentTab = 'new';
let activeJob = null;

function getSettings() {
  return {
    feedUrl: localStorage.getItem('portal_feed_url') || DEFAULT_FEED_URL,
    forgeUrl: localStorage.getItem('portal_forge_url') || DEFAULT_FORGE_URL,
    forgeSecret: localStorage.getItem('portal_forge_secret') || '',
  };
}

function getTracker() {
  try {
    return JSON.parse(localStorage.getItem('job_tracker_v1') || '{"applied":{},"saved":{},"hidden":{}}');
  } catch {
    return { applied: {}, saved: {}, hidden: {} };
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
    updateStats();
    renderJobs();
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
  document.getElementById('statToday').textContent = newToday;
  document.getElementById('statApplied').textContent = Object.keys(tracker.applied).length;
  document.getElementById('statSaved').textContent = Object.keys(tracker.saved).length;
}

function setStatusTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.className = active
      ? 'tab-btn px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white shadow-sm transition'
      : 'tab-btn px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 transition';
  });
  renderJobs();
}

function renderJobs() {
  const grid = document.getElementById('jobsGrid');
  const tracker = getTracker();
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const timeVal = document.getElementById('timeFilter').value;
  const catVal = document.getElementById('categoryFilter').value;
  const srcVal = document.getElementById('sourceFilter').value;
  const now = Date.now();

  const filtered = allJobs.filter(job => {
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
      <div class="col-span-full rounded-2xl p-10 text-center glass-light dark:glass-dark text-sm text-slate-400">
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
        class="cursor-pointer rounded-2xl p-4 glass-light dark:glass-dark hover:border-indigo-500/50 hover:shadow-lg transition flex flex-col justify-between gap-3">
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

function openJobModal(jobId) {
  const job = allJobs.find(j => j.id === jobId);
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
  if (kind === 'applied') {
    if (tracker.applied[id]) delete tracker.applied[id];
    else tracker.applied[id] = new Date().toISOString();
  } else if (kind === 'saved') {
    if (tracker.saved[id]) delete tracker.saved[id];
    else tracker.saved[id] = true;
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
