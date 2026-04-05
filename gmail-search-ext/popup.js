// ═══════════════════════════════════════════
//  Gmail SuperSearch v3.0 — popup.js
// ═══════════════════════════════════════════

// ── THEME TOGGLE ────────────────────────────
const html = document.documentElement;
chrome.storage.local.get('theme', d => {
  const t = d.theme || 'dark';
  html.setAttribute('data-theme', t);
});
document.getElementById('themeToggle').addEventListener('click', () => {
  const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  chrome.storage.local.set({ theme: next });
});

// ── TAB SWITCHING ────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// ── SORT STATE ────────────────────────────
let activeSort = '';
document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeSort = btn.dataset.sort;
    updatePreview();
  });
});

// ── LABEL PRESET BUTTONS ─────────────────────
let activeLabel = '';
document.querySelectorAll('.label-preset').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.classList.contains('active')) {
      btn.classList.remove('active');
      activeLabel = '';
    } else {
      document.querySelectorAll('.label-preset').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeLabel = btn.dataset.label;
      document.getElementById('customLabel').value = '';
    }
    updatePreview();
  });
});
document.getElementById('customLabel').addEventListener('input', () => {
  document.querySelectorAll('.label-preset').forEach(b => b.classList.remove('active'));
  activeLabel = '';
  updatePreview();
});

// ── BUILD QUERY ──────────────────────────────
function buildQuery() {
  const parts = [];
  const exact = document.getElementById('exactMatch').checked;

  let main = document.getElementById('mainSearch').value.trim();
  if (main) parts.push(exact ? `"${main}"` : main);

  const from = document.getElementById('fromField').value.trim();
  if (from) parts.push(`from:${from}`);

  const to = document.getElementById('toField').value.trim();
  if (to) parts.push(`to:${to}`);

  const subject = document.getElementById('subjectField').value.trim();
  if (subject) parts.push(exact ? `subject:"${subject}"` : `subject:(${subject})`);

  const cc = document.getElementById('ccField').value.trim();
  if (cc) parts.push(`cc:${cc}`);

  const dateRange = document.getElementById('dateRange').value;
  if (dateRange) parts.push(dateRange);

  const size = document.getElementById('sizeFilter').value;
  if (size) parts.push(size);

  const customLabel = document.getElementById('customLabel').value.trim();
  const labelVal = customLabel || activeLabel;
  if (labelVal) parts.push(`in:${labelVal}`);

  if (document.getElementById('searchAll').checked && !labelVal) parts.push('in:anywhere');

  // Exclude terms
  const excl = document.getElementById('excludeField').value.trim();
  if (excl) {
    excl.split(',').map(t => t.trim()).filter(Boolean).forEach(t => {
      parts.push(`-${t.includes(' ') ? `"${t}"` : t}`);
    });
  }

  // Attachment types
  const types = [...document.querySelectorAll('.attach-chip input:checked')].map(i => i.value);
  if (types.length === 1) parts.push(`filename:${types[0]}`);
  else if (types.length > 1) parts.push(`(${types.map(t => `filename:${t}`).join(' OR ')})`);

  // Boolean toggles
  if (document.getElementById('hasAttachment').checked) parts.push('has:attachment');
  if (document.getElementById('isUnread').checked) parts.push('is:unread');
  if (document.getElementById('isStarred').checked) parts.push('is:starred');
  if (document.getElementById('isImportant').checked) parts.push('is:important');
  if (document.getElementById('inSpam').checked) parts.push('in:spam');
  if (document.getElementById('inTrash').checked) parts.push('in:trash');
  if (document.getElementById('hasDrive').checked) parts.push('has:drive');
  if (document.getElementById('hasMeet').checked) parts.push('has:meet');

  if (activeSort === 'older_than:50y') parts.push('older_than:50y');
  else if (activeSort === 'larger:0') parts.push('larger:0');

  return parts.join(' ');
}

function updatePreview() {
  const q = buildQuery();
  document.getElementById('queryPreview').textContent = q || '—';
}

document.querySelectorAll('#builderPanel input, #builderPanel select').forEach(el => {
  el.addEventListener('input', updatePreview);
  el.addEventListener('change', updatePreview);
});

// ── RUN SEARCH ───────────────────────────────
function runSearch(query) {
  query = query || buildQuery();
  if (!query) return;
  const clean = query;
  saveToHistory(clean);
  const url = `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(clean)}`;
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tab = tabs[0];
    if (tab && tab.url && tab.url.includes('mail.google.com')) {
      chrome.tabs.update(tab.id, { url });
    } else {
      chrome.tabs.create({ url });
    }
    window.close();
  });
}

document.getElementById('runSearch').addEventListener('click', () => runSearch());
document.getElementById('quickSearch').addEventListener('click', () => runSearch());
document.getElementById('mainSearch').addEventListener('keydown', e => { if (e.key === 'Enter') runSearch(); });

// ── COPY ─────────────────────────────────────
document.getElementById('copyQuery').addEventListener('click', () => {
  const q = buildQuery();
  if (!q) return;
  navigator.clipboard.writeText(q).then(() => {
    const btn = document.getElementById('copyQuery');
    const orig = btn.textContent;
    btn.textContent = '✓ Copied';
    btn.style.color = 'var(--green)';
    setTimeout(() => { btn.textContent = orig; btn.style.color = ''; }, 1500);
  });
});

// ── SAVE SEARCH ──────────────────────────────
document.getElementById('saveSearch').addEventListener('click', () => {
  const q = buildQuery();
  if (!q) return;
  const name = prompt('Name this search:');
  if (!name) return;
  chrome.storage.local.get('savedSearches', data => {
    const searches = data.savedSearches || [];
    searches.unshift({ name, query: q, id: Date.now() });
    chrome.storage.local.set({ savedSearches: searches.slice(0, 20) }, renderSaved);
  });
});

function renderSaved() {
  chrome.storage.local.get('savedSearches', data => {
    const searches = data.savedSearches || [];
    const list = document.getElementById('savedList');
    if (!searches.length) { list.innerHTML = '<div class="empty-msg">No saved searches yet</div>'; return; }
    list.innerHTML = searches.map(s => `
      <div class="saved-item" data-query="${encodeURIComponent(s.query)}" data-id="${s.id}">
        <span class="saved-name">${esc(s.name)}</span>
        <span class="saved-query">${esc(s.query)}</span>
        <span class="del-btn" data-del="${s.id}">×</span>
      </div>`).join('');
    list.querySelectorAll('.saved-item').forEach(item => {
      item.addEventListener('click', e => {
        if (e.target.classList.contains('del-btn')) return;
        parseQueryIntoBuilder(decodeURIComponent(item.dataset.query));
        switchTab('builderPanel');
      });
    });
    list.querySelectorAll('.del-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.del);
        chrome.storage.local.get('savedSearches', d => {
          chrome.storage.local.set({ savedSearches: (d.savedSearches||[]).filter(s => s.id !== id) }, renderSaved);
        });
      });
    });
  });
}

// ── HISTORY ──────────────────────────────────
function saveToHistory(query) {
  chrome.storage.local.get('searchHistory', data => {
    let h = (data.searchHistory || []).filter(x => x.query !== query);
    h.unshift({ query, ts: Date.now() });
    chrome.storage.local.set({ searchHistory: h.slice(0, 30) });
  });
}

function timeAgo(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function renderHistory() {
  chrome.storage.local.get('searchHistory', data => {
    const history = data.searchHistory || [];
    const list = document.getElementById('historyList');
    if (!history.length) { list.innerHTML = '<div class="empty-msg">No search history yet</div>'; return; }
    list.innerHTML = history.map((h, i) => `
      <div class="history-item" data-query="${encodeURIComponent(h.query)}" data-i="${i}">
        <span class="h-icon">⏱</span>
        <span class="h-query">${esc(h.query)}</span>
        <span class="h-time">${timeAgo(h.ts)}</span>
        <span class="h-del" data-hi="${i}">×</span>
      </div>`).join('');
    list.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', e => {
        if (e.target.classList.contains('h-del')) return;
        parseQueryIntoBuilder(decodeURIComponent(item.dataset.query));
        switchTab('builderPanel');
      });
    });
    list.querySelectorAll('.h-del').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const i = parseInt(btn.dataset.hi);
        chrome.storage.local.get('searchHistory', d => {
          const h = d.searchHistory || [];
          h.splice(i, 1);
          chrome.storage.local.set({ searchHistory: h }, renderHistory);
        });
      });
    });
  });
}

document.getElementById('clearHistory').addEventListener('click', () => {
  if (confirm('Clear all search history?')) {
    chrome.storage.local.set({ searchHistory: [] }, renderHistory);
  }
});

// ── SEARCH TEMPLATES ─────────────────────────
const TEMPLATES = [
  {
    category: '🧹 Cleanup',
    items: [
      { icon: '📦', name: 'Large old emails', desc: 'Emails over 5MB older than 1 year — safe to delete', query: 'larger:5M older_than:1y' },
      { icon: '📰', name: 'Newsletter purge', desc: 'Promotional and newsletter emails to mass-unsubscribe', query: 'category:promotions OR (unsubscribe in:inbox)' },
      { icon: '🔕', name: 'No-reply senders', desc: 'Automated emails you never responded to', query: 'from:noreply OR from:no-reply OR from:donotreply' },
      { icon: '🗑', name: 'Social noise', desc: 'Social media notification emails', query: 'category:social older_than:3m' },
    ]
  },
  {
    category: '💰 Finance',
    items: [
      { icon: '🧾', name: 'All receipts', desc: 'Purchase receipts and order confirmations', query: 'subject:(receipt OR order OR confirmation OR invoice) newer_than:1y' },
      { icon: '💳', name: 'Bank statements', desc: 'Bank and credit card statement emails', query: 'subject:(statement OR transaction OR payment) (bank OR credit OR account)' },
      { icon: '🧾', name: 'Old invoices', desc: 'Invoices from over a year ago', query: 'subject:invoice older_than:1y has:attachment' },
    ]
  },
  {
    category: '📁 Files',
    items: [
      { icon: '📄', name: 'All PDFs', desc: 'Every email with a PDF attached', query: 'filename:pdf has:attachment' },
      { icon: '📊', name: 'Spreadsheets', desc: 'Excel and CSV files', query: '(filename:xls OR filename:xlsx OR filename:csv) has:attachment' },
      { icon: '📸', name: 'Photos & images', desc: 'Emails with image attachments', query: '(filename:jpg OR filename:png OR filename:gif) has:attachment' },
      { icon: '📦', name: 'Archives & ZIPs', desc: 'Compressed file attachments', query: '(filename:zip OR filename:rar OR filename:7z) has:attachment' },
    ]
  },
  {
    category: '📬 Inbox Hygiene',
    items: [
      { icon: '😴', name: 'Unread & old', desc: 'Unread emails older than 3 months — inbox debt', query: 'is:unread older_than:3m in:inbox' },
      { icon: '🌐', name: 'Mailing lists', desc: 'Emails sent to many people (lists/newsletters)', query: 'list: in:inbox' },
      { icon: '💬', name: 'Long threads', desc: 'Conversations with many replies', query: 'in:inbox is:important older_than:6m' },
      { icon: '⚠️', name: 'Spam that got through', desc: 'Suspicious emails that avoided spam filter', query: 'in:inbox (click here OR verify your account OR act now OR limited time) -from:me' },
    ]
  }
];

function renderTemplates() {
  const container = document.getElementById('templatesList');
  container.innerHTML = TEMPLATES.map(cat => `
    <div class="tmpl-category">
      <div class="tmpl-category-label">${cat.category}</div>
      <div class="tmpl-grid">
        ${cat.items.map(t => `
          <div class="tmpl-card" data-query="${encodeURIComponent(t.query)}">
            <span class="tmpl-icon">${t.icon}</span>
            <div class="tmpl-info">
              <div class="tmpl-name">${t.name}</div>
              <div class="tmpl-desc">${t.desc}</div>
              <div class="tmpl-query">${t.query}</div>
            </div>
            <button class="tmpl-run" data-query="${encodeURIComponent(t.query)}">Search →</button>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.tmpl-run').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      runSearch(decodeURIComponent(btn.dataset.query));
    });
  });

  container.querySelectorAll('.tmpl-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.classList.contains('tmpl-run')) return;
      parseQueryIntoBuilder(decodeURIComponent(card.dataset.query));
      switchTab('builderPanel');
    });
  });
}

// ── INBOX ANALYZER ───────────────────────────
const INSIGHTS = [
  {
    icon: '📰',
    title: 'Unread newsletters',
    detail: 'Newsletters you\'ve never opened sitting in your inbox',
    query: 'category:promotions is:unread',
    badge: 'PROMO',
    badgeClass: '',
    action: '→ Find & mass-delete'
  },
  {
    icon: '📦',
    title: 'Inbox storage hogs',
    detail: 'Large emails (5MB+) taking up your 15GB Google quota',
    query: 'larger:5M',
    badge: '5MB+',
    badgeClass: 'red',
    action: '→ Find large emails'
  },
  {
    icon: '😴',
    title: 'Old unread emails',
    detail: 'Emails you never opened from 3+ months ago',
    query: 'is:unread older_than:3m in:inbox',
    badge: '3m+',
    badgeClass: 'blue',
    action: '→ Mark all as read'
  },
  {
    icon: '🔕',
    title: 'No-reply flood',
    detail: 'Automated emails from noreply addresses',
    query: 'from:noreply OR from:no-reply OR from:donotreply',
    badge: 'AUTO',
    badgeClass: '',
    action: '→ Bulk delete'
  },
  {
    icon: '🗂',
    title: 'Unlabeled inbox',
    detail: 'Emails sitting in inbox with no label applied',
    query: 'in:inbox -has:userlabels -is:starred -is:important',
    badge: 'UNSORTED',
    badgeClass: 'purple',
    action: '→ Label or archive'
  },
  {
    icon: '💸',
    title: 'Receipts to file',
    detail: 'Purchase receipts from last 6 months',
    query: 'subject:(receipt OR order confirmed) newer_than:6m',
    badge: '$$',
    badgeClass: '',
    action: '→ Review & file'
  },
  {
    icon: '📎',
    title: 'Attachment archive',
    detail: 'All emails with file attachments sent to you',
    query: 'has:attachment -from:me',
    badge: 'FILES',
    badgeClass: 'blue',
    action: '→ Browse files'
  },
  {
    icon: '👻',
    title: 'Draft ghosts',
    detail: 'Unsent drafts — old emails you started but never sent',
    query: 'in:drafts older_than:7d',
    badge: 'DRAFTS',
    badgeClass: 'purple',
    action: '→ Review drafts'
  },
];

document.getElementById('runAnalyzer').addEventListener('click', async () => {
  const btn = document.getElementById('runAnalyzer');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>Analyzing…';

  // Simulate a short analysis delay for UX
  await new Promise(r => setTimeout(r, 1200));

  const resultsEl = document.getElementById('analyzerResults');
  resultsEl.innerHTML = INSIGHTS.map(ins => `
    <div class="insight-card" data-query="${encodeURIComponent(ins.query)}">
      <span class="insight-icon">${ins.icon}</span>
      <div class="insight-body">
        <div class="insight-title">${ins.title}</div>
        <div class="insight-detail">${ins.detail}</div>
        <span class="insight-action">${ins.action}</span>
      </div>
      <span class="insight-badge ${ins.badgeClass}">${ins.badge}</span>
    </div>
  `).join('');

  resultsEl.querySelectorAll('.insight-card').forEach(card => {
    card.addEventListener('click', () => {
      runSearch(decodeURIComponent(card.dataset.query));
    });
  });

  resultsEl.classList.add('show');
  document.getElementById('analyzerDisclaimer').style.display = 'block';

  btn.textContent = '🔄 Re-analyze';
  btn.disabled = false;
});

// ── NL / AI PANEL ────────────────────────────
document.querySelectorAll('.nl-example').forEach(ex => {
  ex.addEventListener('click', () => {
    document.getElementById('nlInput').value = ex.dataset.ex;
  });
});

document.getElementById('nlTranslate').addEventListener('click', async () => {
  const input = document.getElementById('nlInput').value.trim();
  if (!input) return;
  const btn = document.getElementById('nlTranslate');
  btn.innerHTML = '<span class="spinner"></span>Translating…';
  btn.disabled = true;

  const sys = `You are a Gmail search expert. Convert natural language descriptions into precise Gmail search query strings.
Rules: use from:, to:, subject:, has:attachment, filename:, in:, is:, newer_than:, older_than:, larger:, smaller:, cc:, label:, category:, OR (uppercase), - to exclude, quotes for exact phrases.
Respond ONLY with the raw Gmail query string. No markdown, no explanation, nothing else.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 200,
        system: sys,
        messages: [{ role: 'user', content: input }]
      })
    });
    const data = await res.json();
    const query = data.content?.[0]?.text?.trim();
    if (query) showNLResult(query);
    else alert('Could not translate. Try rephrasing.');
  } catch {
    showNLResult(basicNLTranslate(input));
  }

  btn.textContent = '✦ Translate to Gmail Query';
  btn.disabled = false;
});

function showNLResult(query) {
  document.getElementById('nlQueryText').textContent = query;
  document.getElementById('nlResult').classList.add('show');
  document.getElementById('nlCopy').onclick = () => navigator.clipboard.writeText(query).then(() => {
    document.getElementById('nlCopy').textContent = '✓ Copied';
    setTimeout(() => { document.getElementById('nlCopy').textContent = '⎘ Copy'; }, 1500);
  });
  document.getElementById('nlRun').onclick = () => runSearch(query);
}

function basicNLTranslate(text) {
  const parts = [], t = text.toLowerCase();
  if (t.includes('unread')) parts.push('is:unread');
  if (t.includes('starred')) parts.push('is:starred');
  if (t.includes('important')) parts.push('is:important');
  if (t.match(/attachment|attached/)) parts.push('has:attachment');
  if (t.includes('pdf')) parts.push('filename:pdf');
  if (t.match(/spreadsheet|excel/)) parts.push('(filename:xls OR filename:xlsx)');
  if (t.match(/word|document/)) parts.push('(filename:doc OR filename:docx)');
  if (t.includes('invoice')) parts.push('subject:invoice');
  if (t.includes('receipt')) parts.push('subject:receipt');
  if (t.match(/last week|past week/)) parts.push('newer_than:7d');
  if (t.match(/last month|past month/)) parts.push('newer_than:1m');
  if (t.match(/last quarter|past quarter/)) parts.push('newer_than:3m');
  if (t.match(/last year|past year/)) parts.push('newer_than:1y');
  if (t.match(/older than.?1 year/)) parts.push('older_than:1y');
  if (t.match(/\bi sent\b|\bfrom me\b/)) parts.push('from:me');
  if (t.includes('inbox')) parts.push('in:inbox');
  return parts.join(' ') || text;
}

// ── PARSE QUERY INTO BUILDER ─────────────────
function parseQueryIntoBuilder(query) {
  // Reset all fields first
  document.getElementById('mainSearch').value = '';
  document.getElementById('fromField').value = '';
  document.getElementById('toField').value = '';
  document.getElementById('subjectField').value = '';
  document.getElementById('ccField').value = '';
  document.getElementById('excludeField').value = '';
  document.getElementById('dateRange').value = '';
  document.getElementById('sizeFilter').value = '';
  document.getElementById('customLabel').value = '';
  document.getElementById('exactMatch').checked = false;
  document.getElementById('searchAll').checked = false;
  document.getElementById('hasAttachment').checked = false;
  document.getElementById('isUnread').checked = false;
  document.getElementById('isStarred').checked = false;
  document.getElementById('isImportant').checked = false;
  document.getElementById('inSpam').checked = false;
  document.getElementById('inTrash').checked = false;
  document.getElementById('hasDrive').checked = false;
  document.getElementById('hasMeet').checked = false;
  document.querySelectorAll('.attach-chip input').forEach(i => { i.checked = false; });
  document.querySelectorAll('.label-preset').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.sort-btn[data-sort=""]').classList.add('active');
  activeSort = '';
  activeLabel = '';

  let remaining = query;

  function extract(pattern) {
    const m = remaining.match(pattern);
    if (m) { remaining = remaining.replace(m[0], '').trim(); }
    return m;
  }

  // from:
  const fromM = extract(/\bfrom:(\S+)/);
  if (fromM) document.getElementById('fromField').value = fromM[1];

  // to:
  const toM = extract(/\bto:(\S+)/);
  if (toM) document.getElementById('toField').value = toM[1];

  // cc:
  const ccM = extract(/\bcc:(\S+)/);
  if (ccM) document.getElementById('ccField').value = ccM[1];

  // subject: (quoted or paren)
  const subjQ = extract(/\bsubject:"([^"]+)"/);
  if (subjQ) { document.getElementById('subjectField').value = subjQ[1]; document.getElementById('exactMatch').checked = true; }
  else { const subjP = extract(/\bsubject:\(([^)]+)\)/); if (subjP) document.getElementById('subjectField').value = subjP[1]; }

  // date range — match known values
  const dateOpts = ['newer_than:1d','newer_than:7d','newer_than:1m','newer_than:3m','newer_than:6m','newer_than:1y','older_than:1y'];
  for (const opt of dateOpts) {
    if (remaining.includes(opt)) { document.getElementById('dateRange').value = opt; remaining = remaining.replace(opt, '').trim(); break; }
  }

  // sort (older_than:50y used as sort proxy)
  if (remaining.includes('older_than:50y')) {
    activeSort = 'older_than:50y';
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.toggle('active', b.dataset.sort === 'older_than:50y'));
    remaining = remaining.replace('older_than:50y', '').trim();
  } else if (remaining.includes('larger:0')) {
    activeSort = 'larger:0';
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.toggle('active', b.dataset.sort === 'larger:0'));
    remaining = remaining.replace('larger:0', '').trim();
  }

  // size filter
  const sizeOpts = ['larger:1M','larger:5M','larger:10M','smaller:100K'];
  for (const opt of sizeOpts) {
    if (remaining.includes(opt)) { document.getElementById('sizeFilter').value = opt; remaining = remaining.replace(opt, '').trim(); break; }
  }

  // labels / in:
  const labelMap = { inbox: true, sent: true, drafts: true, starred: true, important: true, chats: true, anywhere: true, spam: true, trash: true };
  const inM = remaining.match(/\bin:(\S+)/g);
  if (inM) {
    inM.forEach(tok => {
      const val = tok.slice(3);
      remaining = remaining.replace(tok, '').trim();
      if (val === 'anywhere') { document.getElementById('searchAll').checked = true; }
      else if (val === 'spam') { document.getElementById('inSpam').checked = true; }
      else if (val === 'trash') { document.getElementById('inTrash').checked = true; }
      else {
        const preset = document.querySelector(`.label-preset[data-label="${val}"]`);
        if (preset) { preset.classList.add('active'); activeLabel = val; }
        else { document.getElementById('customLabel').value = val; }
      }
    });
  }

  // boolean toggles
  if (extract(/\bhas:attachment\b/)) document.getElementById('hasAttachment').checked = true;
  if (extract(/\bis:unread\b/)) document.getElementById('isUnread').checked = true;
  if (extract(/\bis:starred\b/)) document.getElementById('isStarred').checked = true;
  if (extract(/\bis:important\b/)) document.getElementById('isImportant').checked = true;
  if (extract(/\bhas:drive\b/)) document.getElementById('hasDrive').checked = true;
  if (extract(/\bhas:meet\b/)) document.getElementById('hasMeet').checked = true;

  // attachment filenames
  const attachChips = { pdf:'pdf', doc:'doc', xls:'xls', ppt:'ppt', zip:'zip', mp4:'mp4', jpg:'jpg', csv:'csv' };
  const fnMatches = [...remaining.matchAll(/\bfilename:(\w+)/g)];
  fnMatches.forEach(m => {
    const chip = document.querySelector(`.attach-chip input[value="${m[1]}"]`);
    if (chip) { chip.checked = true; remaining = remaining.replace(m[0], '').trim(); }
  });

  // exclude terms (-word or -"phrase")
  const excludes = [];
  const exclM = remaining.match(/-"[^"]+"|-\S+/g);
  if (exclM) {
    exclM.forEach(e => {
      excludes.push(e.replace(/^-"?|"?$/g, ''));
      remaining = remaining.replace(e, '').trim();
    });
    document.getElementById('excludeField').value = excludes.join(', ');
  }

  // exact match detection: main term in quotes
  const exactM = remaining.match(/^"([^"]+)"$/);
  if (exactM) { document.getElementById('mainSearch').value = exactM[1]; document.getElementById('exactMatch').checked = true; }
  else { document.getElementById('mainSearch').value = remaining.trim(); }

  updatePreview();
}

// ── HELPERS ──────────────────────────────────
function esc(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function switchTab(id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === id));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === id));
}

// ── INIT ─────────────────────────────────────
renderTemplates();
renderSaved();
renderHistory();
updatePreview();
document.getElementById('mainSearch').focus();
