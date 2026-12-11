(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ---------- fine-line sprig drawings ---------- */
  function sprig(svg, P, opts) {
    if (!svg) return;
    const o = Object.assign({ leaves: 14, len: 70, wid: 16, start: .1 }, opts);
    const pt = t => {
      const u = 1 - t;
      return [0, 1].map(i => u*u*u*P[0][i] + 3*u*u*t*P[1][i] + 3*u*t*t*P[2][i] + t*t*t*P[3][i]);
    };
    const tan = t => {
      const u = 1 - t;
      return [0, 1].map(i => 3*u*u*(P[1][i]-P[0][i]) + 6*u*t*(P[2][i]-P[1][i]) + 3*t*t*(P[3][i]-P[2][i]));
    };
    let d = `M${P[0]} C${P[1]} ${P[2]} ${P[3]}`;
    const add = (tag, attrs) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
    };
    add('path', { d });
    for (let i = 0; i < o.leaves; i++) {
      const t = o.start + (i / o.leaves) * (0.97 - o.start);
      const [x, y] = pt(t);
      const [dx, dy] = tan(t);
      const base = Math.atan2(dy, dx) * 180 / Math.PI;
      const side = i % 2 ? 1 : -1;
      const L = o.len * (1 - t * 0.55);
      const W = o.wid * (1 - t * 0.5);
      const leaf = `M0 0 C${L*.3} ${-W} ${L*.72} ${-W} ${L} 0 C${L*.72} ${W} ${L*.3} ${W} 0 0 Z M0 0 L${L*.82} 0`;
      add('path', { d: leaf, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(base + side * 48).toFixed(1)})` });
    }
    const [tx, ty] = pt(1);
    add('circle', { cx: tx, cy: ty - 6, r: 4 });
  }
  sprig(document.getElementById('sprig'), [[330, 900], [250, 620], [420, 360], [340, 40]], { leaves: 18, len: 110, wid: 24 });
  sprig(document.getElementById('g-fern'), [[96, 214], [80, 160], [124, 100], [104, 30]], { leaves: 14, len: 42, wid: 10, start: .08 });

  /* ---------- booking widget ---------- */
  const W = document.getElementById('wbody');
  const stepper = document.getElementById('stepper');
  if (!W) return;

  const STYLES = ['Fine line', 'Blackwork', 'Script', 'Floral', 'Realism', 'Something else'];
  const PLACES = ['Forearm', 'Upper arm', 'Wrist', 'Hand', 'Back', 'Ribs', 'Leg', 'Ankle', 'Other'];
  const SIZES = [['Small', 'up to 5cm'], ['Medium', '5–10cm'], ['Large', '10–20cm'], ['Big piece', '20cm+']];
  const BUDGETS = ['Under £100', '£100–£200', '£200–£400', '£400+', 'Not sure yet'];
  const DEPOSIT = 50;

  const fresh = () => ({
    step: 0,
    style: 'Fine line',
    desc: 'A small fine line wildflower stem on my inner forearm, about 8cm.',
    files: [], thumb: '',
    place: 'Forearm', size: 'Medium', budget: '£100–£200',
    name: '', email: '', phone: '', adult: false,
    date: '', time: ''
  });
  let s = fresh();

  // upcoming dates: Tue–Sat from 5 days out
  const dates = [];
  {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 5);
    while (dates.length < 8) {
      const wd = d.getDay();
      const md = (d.getMonth() + 1) * 100 + d.getDate();
      if (wd >= 2 && wd <= 6 && ![1224, 1225, 1226, 1231, 101].includes(md)) dates.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
  }
  const FULL = [1, 4];
  const fmtLong = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  const LABELS = ['Idea', 'Placement', 'Details', 'Sent'];
  function drawStepper() {
    const cur = s.step >= 4 ? 3 : s.step;
    stepper.innerHTML = LABELS.map((l, i) => {
      const cls = i < cur || s.step >= 4 ? 'done' : i === cur ? 'on' : '';
      const mark = i < cur || s.step >= 4 ? '✓' : i + 1;
      return `${i ? '<b></b>' : ''}<span class="${cls}"><i>${mark}</i>${i === cur && s.step < 4 ? l : ''}</span>`;
    }).join('') + (s.step >= 4 ? '<b></b><span class="on"><i>5</i>Book</span>' : '');
  }

  const chips = (key, list) => `<div class="chips">${list.map(v =>
    `<button type="button" class="chip" data-k="${key}" data-v="${esc(v)}" aria-pressed="${s[key] === v}">${esc(v)}</button>`).join('')}</div>`;

  const views = [
    () => `
      <h3>What would you like?</h3>
      <p class="hint">Tell Ellis about your idea. The more detail, the better the quote.</p>
      <span class="lab">Style</span>
      ${chips('style', STYLES)}
      <label class="lab" for="desc">Describe your idea</label>
      <textarea id="desc" data-f="desc" placeholder="What, how big, any meaning behind it…">${esc(s.desc)}</textarea>
      <label class="upload">
        <input type="file" id="ref" accept="image/*" multiple>
        ${s.thumb ? `<img src="${s.thumb}" alt="">` : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>'}
        <span>${s.files.length ? esc(s.files.length + ' reference photo' + (s.files.length > 1 ? 's' : '') + ' added') : 'Add reference photos (optional)'}</span>
      </label>
      <div class="acts"><button class="btn" data-go="1">Next: placement</button></div>`,

    () => `
      <h3>Where and how big?</h3>
      <p class="hint">Rough is fine. Ellis will confirm sizing with you.</p>
      <span class="lab">Placement</span>
      ${chips('place', PLACES)}
      <span class="lab">Size</span>
      <div class="seg">${SIZES.map(([v, sub]) =>
        `<button type="button" class="chip" data-k="size" data-v="${v}" aria-pressed="${s.size === v}">${v}<small>${sub}</small></button>`).join('')}</div>
      <label class="lab" for="budget">Budget</label>
      <select id="budget" data-f="budget">${BUDGETS.map(b => `<option${s.budget === b ? ' selected' : ''}>${b}</option>`).join('')}</select>
      <div class="acts"><button class="btn ghost" data-go="0">Back</button><button class="btn" data-go="2">Next: your details</button></div>`,

    () => `
      <h3>Your details</h3>
      <p class="hint">So Ellis can send your quote and booking link.</p>
      <div class="two">
        <div><label class="lab" for="name">Name</label><input type="text" id="name" data-f="name" autocomplete="name" value="${esc(s.name)}" placeholder="Your name"></div>
        <div><label class="lab" for="phone">Mobile</label><input type="tel" id="phone" data-f="phone" autocomplete="tel" value="${esc(s.phone)}" placeholder="07…"></div>
      </div>
      <label class="lab" for="email">Email</label>
      <input type="email" id="email" data-f="email" autocomplete="email" value="${esc(s.email)}" placeholder="you@example.com">
      <label class="check"><input type="checkbox" id="adult" ${s.adult ? 'checked' : ''}> I'm 18 or over and will bring photo ID</label>
      <p class="err" id="err" role="alert"></p>
      <div class="acts"><button class="btn ghost" data-go="1">Back</button><button class="btn" data-send>Send enquiry</button></div>`,

    () => {
      const first = s.name.trim().split(/\s+/)[0];
      return `
      <div class="views">
        <div class="pane">
          <h4>What ${esc(first)} sees, instantly</h4>
          <div class="bubble">Hi ${esc(first)}, thanks for your enquiry! I've got your idea for a ${esc(s.size.toLowerCase())} ${esc(s.style.toLowerCase())} piece on your ${esc(s.place.toLowerCase())}. I'll look it over and send your quote with a link to pick your date. Ellis</div>
          <p class="when">Sent automatically, the moment they hit send</p>
        </div>
        <div class="pane">
          <h4>What Ellis gets <span class="newtag">New enquiry</span></h4>
          <dl class="enq">
            <dt>Client</dt><dd>${esc(s.name)}</dd>
            <dt>Style</dt><dd>${esc(s.style)}</dd>
            <dt>Placement</dt><dd>${esc(s.place)}, ${esc(s.size)}</dd>
            <dt>Budget</dt><dd>${esc(s.budget)}</dd>
            <dt>Idea</dt><dd>${esc(s.desc || '—')}</dd>
            <dt>Photos</dt><dd>${s.files.length ? s.files.length + ' attached' : 'None'}</dd>
          </dl>
          <div class="acts"><button class="btn" data-go="4">Approve &amp; send booking link</button></div>
        </div>
        <p class="follow">If ${esc(first)} goes quiet, a friendly follow-up goes out automatically after 2 days, so the enquiry doesn't just disappear.</p>
      </div>`;
    },

    () => `
      <h3>Pick your date</h3>
      <p class="hint">Ellis approved your design. Choose a day and secure it with a deposit.</p>
      <div class="dates">${dates.map((d, i) => {
        const id = d.toDateString();
        return `<button type="button" class="date" data-date="${id}" aria-pressed="${s.date === id}" ${FULL.includes(i) ? 'disabled aria-label="Full"' : ''}>${d.toLocaleDateString('en-GB', { weekday: 'short' })}<b>${d.getDate()}</b>${d.toLocaleDateString('en-GB', { month: 'short' })}</button>`;
      }).join('')}</div>
      <span class="lab">Start time</span>
      <div class="chips">${['10:00', '13:30'].map(t => `<button type="button" class="chip" data-k="time" data-v="${t}" aria-pressed="${s.time === t}">${t}</button>`).join('')}</div>
      <div class="sum"><span>Deposit to secure your date<br><span class="note">Comes off the final price</span></span><strong>£${DEPOSIT}</strong></div>
      <p class="err" id="err" role="alert"></p>
      <div class="acts"><button class="btn" data-pay ${s.date && s.time ? '' : 'disabled'}>Pay £${DEPOSIT} deposit</button></div>
      <p class="note" style="margin-top:10px">Demo only. No payment is taken. Dates, times and deposit are samples.</p>`,

    () => {
      const d = dates.find(x => x.toDateString() === s.date);
      return `
      <div class="done-ic"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h3>You're booked in</h3>
      <p class="hint" style="margin-top:6px">${d ? esc(fmtLong(d)) : ''} at ${esc(s.time)}</p>
      <ul class="list">
        <li>£${DEPOSIT} deposit paid and confirmation sent to ${esc(s.email)}</li>
        <li>Added to Ellis's diary automatically</li>
        <li>Reminder scheduled for 48 hours before</li>
        <li>Aftercare sent straight after the session</li>
      </ul>
      <div class="acts"><button class="btn ghost" data-reset>Try it again</button></div>`;
    }
  ];

  function render() {
    W.innerHTML = views[s.step]();
    drawStepper();
  }
  function go(n) {
    s.step = n;
    render();
    const top = document.getElementById('widget').getBoundingClientRect().top;
    if (top < 60) document.getElementById('widget').scrollIntoView({ block: 'start' });
  }

  W.addEventListener('click', e => {
    const c = e.target.closest('[data-k]');
    if (c) {
      s[c.dataset.k] = c.dataset.v;
      c.parentElement.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b === c));
      if (s.step === 4) W.querySelector('[data-pay]').disabled = !(s.date && s.time);
      return;
    }
    const dt = e.target.closest('[data-date]');
    if (dt) {
      s.date = dt.dataset.date;
      W.querySelectorAll('[data-date]').forEach(b => b.setAttribute('aria-pressed', b === dt));
      W.querySelector('[data-pay]').disabled = !(s.date && s.time);
      return;
    }
    const g = e.target.closest('[data-go]');
    if (g) { go(+g.dataset.go); return; }
    if (e.target.closest('[data-send]')) {
      const err = document.getElementById('err');
      if (!s.name.trim()) { err.textContent = 'Please add your name.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())) { err.textContent = 'Please add a valid email so Ellis can reply.'; return; }
      if (!s.adult) { err.textContent = 'You need to be 18 or over to book a tattoo in the UK.'; return; }
      go(3);
      return;
    }
    if (e.target.closest('[data-pay]')) { go(5); return; }
    if (e.target.closest('[data-reset]')) { s = fresh(); go(0); }
  });

  W.addEventListener('input', e => {
    const f = e.target.dataset.f;
    if (f) s[f] = e.target.value;
    if (e.target.id === 'adult') s.adult = e.target.checked;
  });
  W.addEventListener('change', e => {
    if (e.target.id === 'adult') s.adult = e.target.checked;
    if (e.target.dataset.f) s[e.target.dataset.f] = e.target.value;
    if (e.target.id === 'ref') {
      s.files = [...e.target.files];
      if (s.thumb) URL.revokeObjectURL(s.thumb);
      s.thumb = s.files[0] ? URL.createObjectURL(s.files[0]) : '';
      render();
    }
  });

  render();
})();
