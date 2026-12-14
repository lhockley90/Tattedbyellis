(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const IG = 'https://www.instagram.com/tatted_byells/';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- fine-line sprig drawing ---------- */
  function sprig(svg, P, opts) {
    if (!svg) return;
    const o = Object.assign({ leaves: 14, len: 70, wid: 16, start: .1 }, opts);
    const pt = t => { const u = 1 - t; return [0, 1].map(i => u*u*u*P[0][i] + 3*u*u*t*P[1][i] + 3*u*t*t*P[2][i] + t*t*t*P[3][i]); };
    const tan = t => { const u = 1 - t; return [0, 1].map(i => 3*u*u*(P[1][i]-P[0][i]) + 6*u*t*(P[2][i]-P[1][i]) + 3*t*t*(P[3][i]-P[2][i])); };
    const add = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); svg.appendChild(el); };
    add('path', { d: `M${P[0]} C${P[1]} ${P[2]} ${P[3]}` });
    for (let i = 0; i < o.leaves; i++) {
      const t = o.start + (i / o.leaves) * (0.97 - o.start);
      const [x, y] = pt(t), [dx, dy] = tan(t);
      const base = Math.atan2(dy, dx) * 180 / Math.PI, side = i % 2 ? 1 : -1;
      const L = o.len * (1 - t * 0.55), W = o.wid * (1 - t * 0.5);
      add('path', { d: `M0 0 C${L*.3} ${-W} ${L*.72} ${-W} ${L} 0 C${L*.72} ${W} ${L*.3} ${W} 0 0 Z M0 0 L${L*.82} 0`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(base + side * 48).toFixed(1)})` });
    }
    const [tx, ty] = pt(1);
    add('circle', { cx: tx, cy: ty - 6, r: 4 });
  }
  sprig(document.getElementById('sprig'), [[330, 900], [250, 620], [420, 360], [340, 40]], { leaves: 18, len: 110, wid: 24 });

  /* ---------- enquiry form ---------- */
  const W = document.getElementById('wbody');
  const stepper = document.getElementById('stepper');
  if (!W) return;

  const STYLES = ['Fine line', 'Script', 'Floral', 'Ornamental', 'Red / colour', 'Not sure'];
  const PLACES = ['Forearm', 'Upper arm', 'Wrist', 'Hand', 'Back', 'Ribs', 'Leg', 'Ankle', 'Other'];
  const SIZES = [['Small', 'up to 5cm'], ['Medium', '5–10cm'], ['Large', '10–20cm'], ['Big piece', '20cm+']];
  const BUDGETS = ['Not sure yet', 'Under £100', '£100–£200', '£200–£400', '£400+'];
  const TIMING = ['As soon as possible', 'Next month or two', "I'm flexible"];
  const PREFS = [['Instagram', 'Instagram DM'], ['WhatsApp', 'WhatsApp'], ['Text', 'text'], ['Email', 'email']];
  const MAX_PHOTOS = 3;
  const started = Date.now();

  const fresh = () => ({
    step: 0, style: '', idea: '', photos: [],
    place: '', size: '', budget: 'Not sure yet', timing: '',
    name: '', instagram: '', phone: '', email: '', pref: 'Instagram', adult: false, hp: '',
    sending: false, emailed: false
  });
  let s = fresh();

  const LABELS = ['Idea', 'Placement', 'Your details'];
  function drawStepper() {
    const done = s.step >= 3;
    stepper.innerHTML = LABELS.map((l, i) => {
      const cls = done || i < s.step ? 'done' : i === s.step ? 'on' : '';
      const mark = done || i < s.step ? '✓' : i + 1;
      return `${i ? '<b></b>' : ''}<span class="${cls}"><i>${mark}</i>${i === s.step && !done ? l : ''}</span>`;
    }).join('') + (done ? '<b></b><span class="on"><i>✓</i>Sent</span>' : '');
  }

  const chips = (key, list) => `<div class="chips" role="group">${list.map(v =>
    `<button type="button" class="chip" data-k="${key}" data-v="${esc(v)}" aria-pressed="${s[key] === v}">${esc(v)}</button>`).join('')}</div>`;

  const photoStrip = () => `
    <div class="photos">
      ${s.photos.map((p, i) => `<div class="ph"><img src="data:image/jpeg;base64,${p}" alt="Reference photo ${i + 1}"><button type="button" class="ph-x" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join('')}
      ${s.photos.length < MAX_PHOTOS ? `
      <label class="upload">
        <input type="file" id="ref" accept="image/*" multiple>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>
        <span>${s.photos.length ? 'Add another photo' : 'Add reference photos (optional, up to 3)'}</span>
      </label>` : ''}
    </div>
    <p class="note" id="phnote" role="status"></p>`;

  const prefField = () => {
    if (s.pref === 'Instagram') return `<label class="lab" for="instagram">Your Instagram username</label>
      <input type="text" id="instagram" data-f="instagram" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.instagram)}" placeholder="@yourname">`;
    if (s.pref === 'Email') return '';
    return `<label class="lab" for="phone">Mobile number</label>
      <input type="tel" id="phone" data-f="phone" autocomplete="tel" value="${esc(s.phone)}" placeholder="07…">`;
  };

  const views = [
    () => `
      <h3 tabindex="-1">What would you like?</h3>
      <p class="hint">Tell Ells about your idea. The more detail, the better.</p>
      <span class="lab">Style</span>
      ${chips('style', STYLES)}
      <label class="lab" for="idea">Describe your idea</label>
      <textarea id="idea" data-f="idea" maxlength="2000" placeholder="What it is, roughly how big, any meaning behind it…">${esc(s.idea)}</textarea>
      ${photoStrip()}
      <p class="err" id="err" role="alert"></p>
      <div class="acts"><button type="submit" class="btn" data-go="1">Next: placement</button></div>`,

    () => `
      <h3 tabindex="-1">Where, how big and when?</h3>
      <p class="hint">Rough is fine. Ells will go through it with you.</p>
      <span class="lab">Placement</span>
      ${chips('place', PLACES)}
      <span class="lab">Size</span>
      <div class="seg" role="group">${SIZES.map(([v, sub]) =>
        `<button type="button" class="chip" data-k="size" data-v="${v}" aria-pressed="${s.size === v}">${v}<small>${sub}</small></button>`).join('')}</div>
      <label class="lab" for="budget">Rough budget</label>
      <select id="budget" data-f="budget">${BUDGETS.map(b => `<option${s.budget === b ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>
      <span class="lab">When are you hoping to get it done?</span>
      ${chips('timing', TIMING)}
      <div class="acts"><button type="button" class="btn ghost" data-go="0">Back</button><button type="submit" class="btn" data-go="2">Next: your details</button></div>`,

    () => `
      <h3 tabindex="-1">Your details</h3>
      <p class="hint">So Ells can get back to you.</p>
      <label class="lab" for="name">Name</label>
      <input type="text" id="name" data-f="name" autocomplete="name" maxlength="80" value="${esc(s.name)}" placeholder="Your name">
      <span class="lab">How should Ells contact you?</span>
      <div class="chips" role="group">${PREFS.map(([v]) =>
        `<button type="button" class="chip" data-k="pref" data-v="${v}" aria-pressed="${s.pref === v}">${v}</button>`).join('')}</div>
      <div id="prefbox">${prefField()}</div>
      <label class="lab" for="email">Email ${s.pref === 'Email' ? '' : '<span class="opt">optional, for a copy of your enquiry</span>'}</label>
      <input type="email" id="email" data-f="email" autocomplete="email" maxlength="120" value="${esc(s.email)}" placeholder="you@example.com">
      <div class="hp" aria-hidden="true"><label for="company">Company</label><input type="text" id="company" data-f="hp" tabindex="-1" autocomplete="off"></div>
      <label class="check"><input type="checkbox" id="adult" ${s.adult ? 'checked' : ''}> I'm 18 or over</label>
      <p class="err" id="err" role="alert"></p>
      <div class="acts"><button type="button" class="btn ghost" data-go="1">Back</button><button type="submit" class="btn" data-send ${s.sending ? 'disabled' : ''}>${s.sending ? 'Sending…' : 'Send enquiry'}</button></div>`,

    () => {
      const first = s.name.trim().split(/\s+/)[0];
      const what = [s.size && s.size.toLowerCase(), s.style && s.style !== 'Not sure' && s.style.toLowerCase()].filter(Boolean).join(' ');
      const piece = what ? `your idea for a ${what} piece` : 'your idea';
      const where = s.place && s.place !== 'Other' ? ` on your ${s.place.toLowerCase()}` : '';
      const how = (PREFS.find(p => p[0] === s.pref) || PREFS[0])[1];
      return `
      <div class="done-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h3 tabindex="-1">Sent. Here's your reply</h3>
      <div class="bubble">Hi ${esc(first)}, thanks for getting in touch! I've got ${esc(piece)}${esc(where)}${s.photos.length ? (s.photos.length > 1 ? ' and your photos' : ' and your photo') : ''}. I'll look it over and get back to you by ${esc(how)} as soon as I can. Ells x</div>
      ${s.emailed ? `<p class="when">A copy is on its way to ${esc(s.email)}</p>` : ''}
      <ul class="list">
        <li>Ells has your enquiry${s.photos.length ? ` and ${s.photos.length} photo${s.photos.length > 1 ? 's' : ''}` : ''}</li>
        <li>She'll contact you by ${esc(how)}</li>
        <li>In the meantime, have a look at her latest work</li>
      </ul>
      <div class="acts"><a class="btn" href="${IG}" target="_blank" rel="noopener">See her work</a><button type="button" class="btn ghost" data-reset>Send another</button></div>`;
    }
  ];

  function render(focus) {
    W.innerHTML = views[s.step]();
    drawStepper();
    if (focus) W.querySelector('h3')?.focus({ preventScroll: true });
  }
  function go(n) {
    s.step = n;
    render(true);
    const box = document.getElementById('widget');
    if (box.getBoundingClientRect().top < 60) box.scrollIntoView({ block: 'start' });
  }
  const err = msg => { const e = document.getElementById('err'); if (e) e.innerHTML = msg; };

  function validStep(n) {
    if (n >= 1 && s.idea.trim().length < 3) { if (s.step === 0) err('Tell Ells a little about your idea first.'); return false; }
    return true;
  }

  function validDetails() {
    if (!s.name.trim()) return 'Please add your name.';
    const em = s.email.trim();
    if (s.pref === 'Instagram' && !s.instagram.replace(/[@\s]/g, '')) return 'Please add your Instagram username so Ells can message you.';
    if ((s.pref === 'WhatsApp' || s.pref === 'Text') && s.phone.replace(/\D/g, '').length < 10) return 'Please add a mobile number so Ells can reach you.';
    if (s.pref === 'Email' && !em) return 'Please add your email so Ells can reply.';
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return 'That email doesn\'t look quite right.';
    if (!s.adult) return 'You need to be 18 or over to get tattooed in the UK.';
    return '';
  }

  async function send() {
    const problem = validDetails();
    if (problem) { err(problem); return; }
    s.sending = true; render();
    let res, data = {};
    try {
      res = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: s.name.trim(), email: s.email.trim(), phone: s.phone.trim(), instagram: s.instagram.trim(),
          contact_pref: s.pref, style: s.style, placement: s.place, size: s.size, budget: s.budget,
          timing: s.timing, idea: s.idea.trim(), photos: s.photos, company: s.hp, t: Date.now() - started
        })
      });
      data = await res.json().catch(() => ({}));
    } catch (e) { res = null; }
    s.sending = false;
    if (res && res.ok && data.ok) { s.emailed = !!data.emailed; go(3); return; }
    render();
    err(`Sorry, that didn't send${res ? '' : ' (check your connection)'}. Please try again, or message Ells on <a href="${IG}" target="_blank" rel="noopener">Instagram</a>.`);
  }

  /* photos: shrink on the phone before sending */
  async function toJpeg(file, max, q) {
    let src, w, h, revoke;
    try {
      src = await createImageBitmap(file);
      w = src.width; h = src.height;
    } catch (e) {
      const url = URL.createObjectURL(file); revoke = url;
      src = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });
      w = src.naturalWidth; h = src.naturalHeight;
    }
    const k = Math.min(1, max / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    if (revoke) URL.revokeObjectURL(revoke);
    if (src.close) src.close();
    return c.toDataURL('image/jpeg', q).split(',')[1];
  }
  async function addPhotos(files) {
    const note = document.getElementById('phnote');
    let skipped = 0;
    for (const f of files) {
      if (s.photos.length >= MAX_PHOTOS) { skipped++; continue; }
      try {
        let b = await toJpeg(f, 1400, .74);
        if (b.length > 850000) b = await toJpeg(f, 1000, .66);
        if (b.length > 850000) { skipped++; continue; }
        s.photos.push(b);
      } catch (e) { skipped++; }
    }
    render();
    const n2 = document.getElementById('phnote');
    if (skipped && n2) n2.textContent = s.photos.length >= MAX_PHOTOS ? 'Up to 3 photos, so some weren\'t added.' : 'One photo couldn\'t be read. Try a JPG or PNG.';
  }

  W.addEventListener('click', e => {
    const c = e.target.closest('[data-k]');
    if (c) {
      s[c.dataset.k] = c.dataset.v;
      c.parentElement.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b === c));
      if (c.dataset.k === 'pref') {
        document.getElementById('prefbox').innerHTML = prefField();
        const lab = W.querySelector('label[for=email]');
        if (lab) lab.innerHTML = 'Email ' + (s.pref === 'Email' ? '' : '<span class="opt">optional, for a copy of your enquiry</span>');
      }
      return;
    }
    const rm = e.target.closest('[data-rm]');
    if (rm) { s.photos.splice(+rm.dataset.rm, 1); render(); return; }
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); const n = +g.dataset.go; if (n < s.step || validStep(n)) go(n); return; }
    if (e.target.closest('[data-send]')) { e.preventDefault(); if (!s.sending) send(); return; }
    if (e.target.closest('[data-reset]')) { s = fresh(); go(0); }
  });

  W.addEventListener('submit', e => {
    e.preventDefault();
    if (s.step === 2) { if (!s.sending) send(); }
    else if (s.step < 2 && validStep(s.step + 1)) go(s.step + 1);
  });

  const sync = e => {
    const f = e.target.dataset.f;
    if (f) s[f] = e.target.value;
    if (e.target.id === 'adult') s.adult = e.target.checked;
  };
  W.addEventListener('input', sync);
  W.addEventListener('change', e => {
    sync(e);
    if (e.target.id === 'ref' && e.target.files.length) addPhotos([...e.target.files]);
  });

  render();
})();
