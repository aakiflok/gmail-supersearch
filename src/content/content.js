// Gmail SuperSearch v3.0 — Content Script
// Keyboard shortcut: Ctrl+Shift+F / Cmd+Shift+F → quick overlay

(function () {
  'use strict';

  let overlay = null;

  function createOverlay() {
    if (overlay) { overlay.remove(); overlay = null; return; }

    overlay = document.createElement('div');
    overlay.id = 'ss2-overlay';
    overlay.innerHTML = `
      <div id="ss2-panel">
        <div id="ss2-header">
          <span id="ss2-logo">S²</span>
          <span id="ss2-title">SuperSearch</span>
          <kbd id="ss2-close">ESC</kbd>
        </div>

        <div id="ss2-main-row">
          <input type="text" id="ss2-main" placeholder="Search query…" autofocus />
        </div>

        <div id="ss2-modes">
          <label class="ss2-toggle"><input type="checkbox" id="ss2-exact" /> ❝ exact match</label>
          <label class="ss2-toggle"><input type="checkbox" id="ss2-all" /> ⊕ all mail</label>
        </div>

        <div id="ss2-fields">
          <input type="text" class="ss2-field" id="ss2-from" placeholder="from:" />
          <input type="text" class="ss2-field" id="ss2-to" placeholder="to:" />
          <input type="text" class="ss2-field" id="ss2-subject" placeholder="subject:" />
          <input type="text" class="ss2-field" id="ss2-cc" placeholder="cc:" />
          <input type="text" class="ss2-field" id="ss2-exclude" placeholder="-exclude terms" style="color:#ff8899;" />
        </div>

        <div id="ss2-selects">
          <select class="ss2-select" id="ss2-date">
            <option value="">Any time</option>
            <option value="newer_than:1d">Last 24h</option>
            <option value="newer_than:7d">Last 7 days</option>
            <option value="newer_than:1m">Last month</option>
            <option value="newer_than:3m">Last 3 months</option>
            <option value="newer_than:6m">Last 6 months</option>
            <option value="newer_than:1y">Last year</option>
            <option value="older_than:1y">Older than 1y</option>
          </select>
          <select class="ss2-select" id="ss2-size">
            <option value="">Any size</option>
            <option value="larger:1M">&gt;1MB</option>
            <option value="larger:5M">&gt;5MB</option>
            <option value="larger:10M">&gt;10MB</option>
            <option value="smaller:100K">&lt;100KB</option>
          </select>
        </div>

        <div id="ss2-chips">
          <button class="ss2-chip" data-op="is:unread">unread</button>
          <button class="ss2-chip" data-op="is:starred">starred</button>
          <button class="ss2-chip" data-op="has:attachment">attachment</button>
          <button class="ss2-chip" data-op="is:important">important</button>
          <button class="ss2-chip" data-op="has:drive">drive</button>
          <button class="ss2-chip" data-op="in:inbox">inbox</button>
          <button class="ss2-chip" data-op="in:sent">sent</button>
          <button class="ss2-chip" data-op="in:spam">spam</button>
          <button class="ss2-chip" data-op="in:drafts">drafts</button>
          <button class="ss2-chip" data-op="filename:pdf">pdf</button>
          <button class="ss2-chip" data-op="filename:xls">excel</button>
          <button class="ss2-chip" data-op="filename:zip">zip</button>
        </div>

        <div id="ss2-preview"></div>
        <button id="ss2-go">Search →</button>
      </div>
    `;

    document.body.appendChild(overlay);

    function ssQuery() {
      const parts = [];
      let main = document.getElementById('ss2-main').value.trim();
      const exact = document.getElementById('ss2-exact').checked;
      const all = document.getElementById('ss2-all').checked;
      if (main) parts.push(exact ? `"${main}"` : main);

      const from = document.getElementById('ss2-from').value.trim();
      if (from) parts.push(`from:${from}`);
      const to = document.getElementById('ss2-to').value.trim();
      if (to) parts.push(`to:${to}`);
      const subj = document.getElementById('ss2-subject').value.trim();
      if (subj) parts.push(exact ? `subject:"${subj}"` : `subject:(${subj})`);
      const cc = document.getElementById('ss2-cc').value.trim();
      if (cc) parts.push(`cc:${cc}`);
      const excl = document.getElementById('ss2-exclude').value.trim();
      if (excl) excl.split(',').map(t => t.trim()).filter(Boolean).forEach(t => parts.push(`-${t}`));

      const date = document.getElementById('ss2-date').value;
      if (date) parts.push(date);
      const size = document.getElementById('ss2-size').value;
      if (size) parts.push(size);

      if (all) parts.push('in:anywhere');

      // active chips (skip chips already covered above to avoid duplicates)
      overlay.querySelectorAll('.ss2-chip.active').forEach(chip => {
        parts.push(chip.dataset.op);
      });

      return parts.join(' ');
    }

    function updatePreview() {
      document.getElementById('ss2-preview').textContent = ssQuery() || '—';
    }

    overlay.querySelectorAll('input, select').forEach(i => i.addEventListener('input', updatePreview));
    overlay.querySelectorAll('input, select').forEach(i => i.addEventListener('change', updatePreview));

    overlay.querySelectorAll('.ss2-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('active');
        updatePreview();
      });
    });

    function doSearch() {
      const q = ssQuery();
      if (!q) return;
      chrome.runtime.sendMessage({ type: 'SAVE_HISTORY', query: q });
      window.location.href = `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(q)}`;
      closeOverlay();
    }

    document.getElementById('ss2-go').addEventListener('click', doSearch);
    document.getElementById('ss2-close').addEventListener('click', closeOverlay);
    document.getElementById('ss2-main').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
    overlay.addEventListener('click', e => { if (e.target === overlay) closeOverlay(); });
    document.getElementById('ss2-main').focus();
  }

  function closeOverlay() {
    if (overlay) { overlay.remove(); overlay = null; }
  }

  // Triggered by the registered manifest command (remappable by user in chrome://extensions/shortcuts)
  window.addEventListener('ss2-toggle', createOverlay);

  // ESC to close
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && overlay) closeOverlay();
  });
})();
