# Tatted by Ells

Live enquiry site for Tatted by Ells (Derby, Instagram @tatted_byells), built by AiEngineered. Live at https://tattedbyells.aiengineered.co.uk

- `/` enquiry form (idea, style, placement, size, budget, timing, up to 3 photos, contact details) with an instant on-screen reply
- `/dashboard` passcode-protected list of enquiries with status, notes, photos and one-tap contact buttons
- `/api/enquiry` saves the enquiry to Supabase (project `aiengineered-clients`, schema `ells`) and, when `RESEND_API_KEY` + `MAIL_FROM` env vars are set, emails the client a copy (and `OWNER_EMAIL` an alert)
- `/api/keepalive` daily cron that keeps the free database awake and clears photos older than 6 months

Static site plus Vercel functions, no build step.
