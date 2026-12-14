(() => {
  const SB_URL = 'https://pgcahzxhuzqzqantvmpg.supabase.co';
  const SB_KEY = 'sb_publishable_g-Qgja1NUQXn1FDRPRYkgA_bX6JWO_s';
  const STORE = 'ells-dash-code';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STATUSES = [['new', 'New'], ['replied', 'Replied'], ['booked', 'Booked'], ['closed', 'Closed']];
  let code = '';
  let items = [];
  let filter = 'new';
  let openId = null;
  const photoCache = {};

  const store = {
    get() { try { return localStorage.getItem(STORE) || sessionStorage.getItem(STORE) || ''; } catch (e) { return ''; } },
    set(v, keep) { try { (keep ? localStorage : sessionStorage).setItem(STORE, v); } catch (e) { /* private mode */ } },
    clear() { try { localStorage.removeItem(STORE); sessionStorage.removeItem(STORE); } catch (e) { /* ignore */ } }
  };

  async function rpc(fn, args) {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
    if (!r.ok) throw new Error('net ' + r.status);
    return r.json();
  }

  /* ---------- sign in ---------- */
  function showLogin(msg) {
    $('app').hidden = true; $('sheet').hidden = true; $('login').hidden = false;
    $('loginErr').textContent = msg || '';
    setTimeout(() => $('code').focus(), 50);
  }
  const authMsg = e => e === 'locked' ? 'Too many wrong tries. Wait 15 minutes, then try again.' : 'That passcode didn\'t work.';

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const c = $('code').value.trim();
    if (!c) return;
    $('loginBtn').disabled = true; $('loginErr').textContent = '';
    try {
      const out = await rpc('ells_list', { code: c });
      if (!out.ok) { $('loginErr').textContent = authMsg(out.error); return; }
      code = c; store.set(c, $('remember').checked);
      items = out.enquiries; $('code').value = '';
      $('login').hidden = true; $('app').hidden = false;
      draw();
    } catch (err) {
      $('loginErr').textContent = 'Couldn\'t connect. Check your signal and try again.';
    } finally { $('loginBtn').disabled = false; }
  });

  $('signout').addEventListener('click', () => { store.clear(); code = ''; items = []; showLogin(); });

  /* ---------- list ---------- */
  function ago(iso) {
    const d = new Date(iso), m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    const h = Math.round(m / 60);
    if (h < 24) return h + 'h ago';
    const days = Math.round(h / 24);
    if (days < 7) return days + 'd ago';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }
  const metaLine = e => [e.style, e.placement, e.size].filter(Boolean).join(' · ');

  function draw() {
    const counts = Object.fromEntries(STATUSES.map(([k]) => [k, 0]));
    items.forEach(e => counts[e.status]++);
    const tabs = [...STATUSES, ['all', 'All']];
    $('tabs').innerHTML = tabs.map(([k, l]) =>
      `<button type="button" class="tab" data-f="${k}" aria-pressed="${filter === k}">${l}<b>${k === 'all' ? items.length : counts[k]}</b></button>`).join('');
    document.title = (counts.new ? `(${counts.new}) ` : '') + 'Enquiries · Tatted by Ells';

    const list = filter === 'all' ? items : items.filter(e => e.status === filter);
    $('cards').innerHTML = list.length ? list.map(e => `
      <li><button type="button" class="card-btn${e.status === 'new' ? ' is-new' : ''}" data-id="${e.id}">
        <span class="c-row"><span class="c-name">${esc(e.name)}</span><span class="c-time">${ago(e.created_at)}</span></span>
        ${metaLine(e) ? `<span class="c-meta">${esc(metaLine(e))}</span>` : ''}
        <span class="c-idea">${esc(e.idea)}</span>
        <span class="c-tags"><span class="pill ${e.status}">${esc(STATUSES.find(s => s[0] === e.status)[1])}</span>
          ${e.budget && e.budget !== 'Not sure yet' ? `<span>${esc(e.budget)}</span>` : ''}
          ${e.photo_count ? `<span>· ${e.photo_count} photo${e.photo_count > 1 ? 's' : ''}</span>` : ''}
          <span>· via ${esc(e.contact_pref || 'Instagram')}</span></span>
      </button></li>`).join('')
      : `<li class="empty">${filter === 'new' ? 'No new enquiries right now. New ones show up here.' : 'Nothing here yet.'}</li>`;
  }

  $('tabs').addEventListener('click', e => {
    const t = e.target.closest('[data-f]');
    if (!t) return;
    filter = t.dataset.f; draw();
  });
  $('cards').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (b) openSheet(b.dataset.id);
  });

  async function reload(quiet) {
    if (!code) return;
    const btn = $('refresh');
    btn.classList.add('spin');
    try {
      const out = await rpc('ells_list', { code });
      if (!out.ok) { store.clear(); code = ''; showLogin(authMsg(out.error)); return; }
      items = out.enquiries; draw();
      $('dStatus').textContent = '';
      if (openId && !$('sheet').hidden) fillSheet(openId, true);
    } catch (err) {
      if (!quiet) $('dStatus').textContent = 'Couldn\'t refresh. Check your signal.';
    } finally { btn.classList.remove('spin'); }
  }
  $('refresh').addEventListener('click', () => reload());
  setInterval(() => { if (!document.hidden) reload(true); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reload(true); });

  /* ---------- detail ---------- */
  function phoneIntl(p) {
    const d = (p || '').replace(/\D/g, '');
    if (!d) return '';
    if (p.trim().startsWith('+') || d.startsWith('44')) return d;
    if (d.startsWith('0')) return '44' + d.slice(1);
    return d;
  }

  function contactLinks(e) {
    const out = [];
    const ig = (e.instagram || '').replace(/^@/, '').trim();
    const ph = (e.phone || '').trim();
    const pref = e.contact_pref || 'Instagram';
    if (ig) out.push(['Instagram', `https://ig.me/m/${encodeURIComponent(ig)}`, 'Message on Instagram']);
    if (ph) {
      out.push(['WhatsApp', `https://wa.me/${phoneIntl(ph)}`, 'WhatsApp']);
      out.push(['Text', `sms:${ph.replace(/\s/g, '')}`, 'Text']);
      out.push(['Call', `tel:${ph.replace(/\s/g, '')}`, 'Call']);
    }
    if (e.email) out.push(['Email', `mailto:${e.email}?subject=${encodeURIComponent('Your tattoo enquiry')}`, 'Email']);
    out.sort((a, b) => (b[0] === pref) - (a[0] === pref));
    return out.map(([k, href, label]) =>
      `<a class="${k === pref ? 'main' : ''}" href="${esc(href)}" ${href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${esc(label)}</a>`).join('');
  }

  function fillSheet(id, keepNotes) {
    const e = items.find(x => x.id === id);
    if (!e) { closeSheet(); return; }
    const d = new Date(e.created_at);
    $('sWhen').textContent = 'Received ' + d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const notesNow = keepNotes && $('notes') ? $('notes').value : e.notes;
    const rows = [
      ['Style', e.style], ['Placement', e.placement], ['Size', e.size], ['Budget', e.budget], ['When', e.timing],
      ['Instagram', e.instagram ? '@' + e.instagram.replace(/^@/, '') : ''], ['Mobile', e.phone], ['Email', e.email],
      ['Prefers', e.contact_pref]
    ].filter(r => r[1]);
    $('sBody').innerHTML = `
      <h1 class="s-name" id="sName">${esc(e.name)}</h1>
      <p class="s-meta">${esc(metaLine(e) || 'Tattoo enquiry')}</p>
      <div class="contact">${contactLinks(e) || '<span class="note">No contact details given.</span>'}</div>
      <div class="s-sec"><h2>Their idea</h2><div class="s-idea">${esc(e.idea)}</div></div>
      ${e.photo_count ? `<div class="s-sec"><h2>Reference photos</h2><div class="s-photos" id="sPhotos">${'<button type="button" disabled></button>'.repeat(e.photo_count)}</div></div>` : ''}
      <div class="s-sec"><h2>Details</h2><dl class="s-dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
      <div class="s-sec"><h2>Status</h2><div class="statuses" role="group">${STATUSES.map(([k, l]) =>
        `<button type="button" class="chip" data-st="${k}" aria-pressed="${e.status === k}">${l}</button>`).join('')}</div></div>
      <div class="s-sec"><h2>Your notes</h2>
        <textarea class="notes" id="notes" maxlength="4000" placeholder="Quote sent, date pencilled in, design changes…">${esc(notesNow)}</textarea>
        <div class="notes-row"><span class="note" id="saveNote" role="status"></span><button type="button" class="btn sm" id="saveNotes">Save notes</button></div>
      </div>`;
    if (e.photo_count) loadPhotos(e.id);
  }

  async function loadPhotos(id) {
    const put = list => {
      const box = $('sPhotos');
      if (box && openId === id) box.innerHTML = list.map((b, i) =>
        `<button type="button" data-ph="${i}" aria-label="Open photo ${i + 1}"><img src="data:image/jpeg;base64,${b}" alt=""></button>`).join('');
    };
    if (photoCache[id]) return put(photoCache[id]);
    try {
      const out = await rpc('ells_photos', { code, eid: id });
      if (out.ok) { photoCache[id] = out.photos; put(out.photos); }
    } catch (err) { /* leave placeholders */ }
  }

  function openSheet(id) {
    openId = id;
    fillSheet(id);
    $('sheet').hidden = false;
    $('sheet').querySelector('.sheet-in').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    $('close').focus({ preventScroll: true });
  }
  function closeSheet() {
    openId = null; $('sheet').hidden = true; document.body.style.overflow = '';
  }
  $('close').addEventListener('click', closeSheet);
  $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('lightbox').hidden) $('lightbox').hidden = true; else if (!$('sheet').hidden) closeSheet();
  });

  async function update(id, status, notes) {
    const out = await rpc('ells_update', { code, eid: id, new_status: status, new_notes: notes });
    if (!out.ok) throw new Error(out.error);
    const e = items.find(x => x.id === id);
    if (e) { if (status) e.status = status; if (notes !== null) e.notes = notes; }
    draw();
  }

  $('sBody').addEventListener('click', async ev => {
    const st = ev.target.closest('[data-st]');
    if (st && openId) {
      const prev = items.find(x => x.id === openId)?.status;
      $('sBody').querySelectorAll('[data-st]').forEach(b => b.setAttribute('aria-pressed', b === st));
      try { await update(openId, st.dataset.st, null); }
      catch (err) {
        $('sBody').querySelectorAll('[data-st]').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === prev));
        $('saveNote').textContent = 'Couldn\'t save. Try again.';
      }
      return;
    }
    if (ev.target.closest('#saveNotes') && openId) {
      const n = $('notes').value;
      $('saveNote').textContent = 'Saving…';
      try { await update(openId, null, n); $('saveNote').textContent = 'Saved'; }
      catch (err) { $('saveNote').textContent = 'Couldn\'t save. Try again.'; }
      return;
    }
    const ph = ev.target.closest('[data-ph]');
    if (ph && photoCache[openId]) {
      $('lbImg').src = 'data:image/jpeg;base64,' + photoCache[openId][+ph.dataset.ph];
      $('lightbox').hidden = false;
    }
  });
  $('lightbox').addEventListener('click', () => { $('lightbox').hidden = true; });

  /* ---------- start ---------- */
  (async () => {
    const saved = store.get();
    if (!saved) return showLogin();
    try {
      const out = await rpc('ells_list', { code: saved });
      if (!out.ok) { store.clear(); return showLogin(out.error === 'locked' ? authMsg('locked') : ''); }
      code = saved; items = out.enquiries;
      $('app').hidden = false; draw();
    } catch (err) {
      code = saved; $('app').hidden = false; draw();
      $('dStatus').textContent = 'Couldn\'t connect. Tap ↻ when you have signal.';
    }
  })();
})();
