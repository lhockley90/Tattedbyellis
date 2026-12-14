// Saves a tattoo enquiry and, once email is set up, sends the client an instant copy.
// Email turns on when these Vercel env vars exist: RESEND_API_KEY, MAIL_FROM
// (e.g. "Tatted by Ells <ells@mail.aiengineered.co.uk>") and optionally OWNER_EMAIL
// (Ells's inbox: gets a new-enquiry alert and is used as the reply-to address).

const SB_URL = process.env.SUPABASE_URL || 'https://pgcahzxhuzqzqantvmpg.supabase.co';
const SB_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_g-Qgja1NUQXn1FDRPRYkgA_bX6JWO_s';
const SITE = 'https://tattedbyells.aiengineered.co.uk';
const IG = 'https://www.instagram.com/tatted_byells/';

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOW = { Instagram: 'Instagram DM', WhatsApp: 'WhatsApp', Text: 'text', Email: 'email' };

async function sendEmail(msg) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(msg)
  });
  if (!r.ok) throw new Error('email ' + r.status);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }

  // bots: hidden field filled in, or the whole form "completed" in under 3 seconds
  if (b.company || (typeof b.t === 'number' && b.t < 3000)) return res.status(200).json({ ok: true, emailed: false });

  const photos = Array.isArray(b.photos)
    ? b.photos.filter(p => typeof p === 'string' && p.startsWith('/9j/') && p.length <= 900000).slice(0, 3)
    : [];

  const p = {
    name: str(b.name, 80),
    email: str(b.email, 120).toLowerCase(),
    phone: str(b.phone, 30),
    instagram: str(b.instagram, 40),
    contact_pref: HOW[b.contact_pref] ? b.contact_pref : 'Instagram',
    style: str(b.style, 40),
    placement: str(b.placement, 40),
    size: str(b.size, 40),
    budget: str(b.budget, 40),
    timing: str(b.timing, 60),
    idea: str(b.idea, 2000),
    photos
  };

  let out;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/ells_submit`, {
      method: 'POST',
      headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p })
    });
    out = await r.json().catch(() => ({}));
    if (!r.ok) out = { ok: false, error: 'save' };
  } catch (e) {
    out = { ok: false, error: 'save' };
  }
  if (!out || !out.ok) return res.status(out && out.error === 'save' ? 502 : 400).json({ ok: false, error: (out && out.error) || 'save' });

  let emailed = false;
  const canMail = process.env.RESEND_API_KEY && process.env.MAIL_FROM;
  const owner = process.env.OWNER_EMAIL;
  const first = p.name.split(/\s+/)[0];
  const how = HOW[p.contact_pref];
  const summary = [
    ['Style', p.style], ['Placement', p.placement], ['Size', p.size], ['Budget', p.budget],
    ['When', p.timing], ['Photos', photos.length ? `${photos.length} attached` : '']
  ].filter(x => x[1]);

  if (canMail && p.email) {
    try {
      await sendEmail({
        from: process.env.MAIL_FROM,
        to: [p.email],
        ...(owner ? { reply_to: owner } : {}),
        subject: `Thanks for your tattoo enquiry, ${first}`,
        text: `Hi ${first},\n\nThanks for getting in touch! I've got your idea and I'll look it over and get back to you by ${how} as soon as I can.\n\nYour idea: ${p.idea}\n${summary.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nSee my latest work: ${IG}\n\nElls x\nTatted by Ells · Derby${owner ? '' : `\n\nThis inbox isn't checked. To get in touch, message me on Instagram @tatted_byells.`}`,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1a1618;max-width:520px">
<p>Hi ${esc(first)},</p>
<p>Thanks for getting in touch! I've got your idea and I'll look it over and get back to you by ${esc(how)} as soon as I can.</p>
<table style="border-collapse:collapse;margin:16px 0;font-size:14px">
<tr><td style="padding:4px 16px 4px 0;color:#777;vertical-align:top">Your idea</td><td style="padding:4px 0">${esc(p.idea)}</td></tr>
${summary.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#777">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}
</table>
<p><a href="${IG}" style="color:#b85776">See my latest work on Instagram</a></p>
<p>Ells x<br><span style="color:#777">Tatted by Ells · Derby</span></p>${owner ? '' : `<p style="color:#999;font-size:12px">This inbox isn't checked. To get in touch, message me on Instagram <a href="${IG}" style="color:#999">@tatted_byells</a>.</p>`}</div>`
      });
      emailed = true;
    } catch (e) { /* the enquiry is saved either way */ }
  }

  if (canMail && owner) {
    try {
      await sendEmail({
        from: process.env.MAIL_FROM,
        to: [owner],
        ...(p.email ? { reply_to: p.email } : {}),
        subject: `New tattoo enquiry from ${p.name}`,
        text: `${p.name} wants: ${p.idea}\n${summary.map(([k, v]) => `${k}: ${v}`).join('\n')}\nContact by: ${how}\n\nOpen your dashboard: ${SITE}/dashboard`
      });
    } catch (e) { /* ignore */ }
  }

  return res.status(200).json({ ok: true, emailed });
};
