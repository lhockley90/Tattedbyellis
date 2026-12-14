// Daily cron (see vercel.json). Keeps the free database awake and clears photos older than 6 months.
const SB_URL = process.env.SUPABASE_URL || 'https://pgcahzxhuzqzqantvmpg.supabase.co';
const SB_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_g-Qgja1NUQXn1FDRPRYkgA_bX6JWO_s';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/ells_ping`, {
      method: 'POST',
      headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
      body: '{}'
    });
    const out = await r.json().catch(() => ({}));
    return res.status(r.ok ? 200 : 502).json(out);
  } catch (e) {
    return res.status(502).json({ ok: false });
  }
};
