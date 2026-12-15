# Webstride Studios — Next.js + Silicon (Bootstrap)

Your company website as a Next.js app, built on the licensed Silicon
Bootstrap template design: Silicon agency landing structure and components
(navbar with light/dark mode switch, hero, cards, accordion FAQ, footer),
using Silicon's own theme CSS (`public/assets/css/theme.min.css`) and
Boxicons, with Webstride brand overrides in `app/globals.css`.
Bootstrap 5 is installed as an npm dependency (`bootstrap` in
`package.json`) and its CSS is imported in `app/layout.tsx` before the
brand overrides; Silicon's theme CSS loads after it, so Silicon
components win where they overlap.
Interactions (theme toggle, example tabs, FAQ, plan picker, form) are
React state in `app/page.tsx` — no jQuery/template JS needed.

Brand: purple `#7570f5`, near-black `#010101`, no green. Logo in
`public/assets/img/logo.svg`; photos in `public/assets/img/photos/`.
Hero preview switches Trades / Salon & barber / Clinic & care examples,
each with its own logo lockup and photo.
Pricing: Starter $49/month, Growth $99/month (most popular), Pro
$149/month, or $499 flat fee — edit in `app/page.tsx` if prices change.
Contact form posts to `/api/contact`, which saves the lead in Supabase
and emails an alert to webstridestudios@gmail.com via Resend (plus an
auto-reply to the client). There is no email-app fallback: on error
the form asks the visitor to retry or email info@webstridestudios.ca.
See "Contact form backend" below for
the one-time setup. Phone shown: 437-685-5676. Light/dark choice
persists in localStorage; dark mode is a softer deep purple.

## Run it on your computer
1. Install Node.js 18+ from nodejs.org
2. In this folder: `npm install`
3. `npm run dev`, then open http://localhost:3000

## Put it live on Vercel (free), via GitHub
Your GitHub username: **ayomide2604**. Suggested repo name: **webstride-studios**.

1. On github.com, create a new repository named `webstride-studios`
   (public or private, no README/.gitignore template needed).
2. Push this folder to it:
   ```
   git init
   git add .
   git commit -m "Webstride Studios website"
   git branch -M main
   git remote add origin https://github.com/ayomide2604/webstride-studios.git
   git push -u origin main
   ```
   (A `.gitignore` is included so `node_modules` and `.next` are not pushed.)
3. Go to vercel.com, sign in with GitHub, and click **Add New → Project**.
4. Import the `webstride-studios` repo. Vercel auto-detects the framework
   preset **Next.js** — leave the build settings as they are.
   Add the environment variables from "Contact form backend" below
   (the site deploys without them, but the form needs them to save
   leads and send email alerts).
5. Click **Deploy**. In about a minute your site is live at a
   `*.vercel.app` address.
6. Later, add your own domain in Vercel → Project → Settings → Domains
   when you buy one (about $15/year).
7. After that, every `git push` to `main` redeploys the site automatically.

## Edit it
- Words, prices, sections, examples: `app/page.tsx`
- Colours: `app/globals.css` (brand overrides on the Silicon theme)
- Animations: `app/globals.css`
- Logo: replace `public/assets/img/logo.svg`
- Silicon theme CSS: `public/assets/css/theme.min.css` (licensed template)
- Page title/description: `app/layout.tsx`

## Contact form backend (Supabase + Resend, free tiers)

The form saves every enquiry to a Supabase `leads` table and emails you
an alert via Resend, with an auto-reply to the client. Both services
have free tiers that are plenty for a new studio (Supabase free:
500 MB database; Resend free: 3,000 emails/month, 100/day).

One-time setup:

1. **Supabase** — go to supabase.com, sign up (GitHub login works),
   create a new project (free plan, pick a region near Edmonton, e.g.
   Canada Central if offered). Save the database password somewhere safe.
2. In the Supabase dashboard open **SQL Editor → New query**, paste the
   contents of `supabase/leads.sql` from this repo, and click **Run**.
   This creates the `leads` table with Row Level Security on and no
   public access — only the server can write to it.
3. In Supabase go to **Project Settings → API** and copy:
   - **Project URL** → this is `SUPABASE_URL`
   - **service_role key** (under Project API keys) → this is
     `SUPABASE_SERVICE_ROLE_KEY`. This key is secret: server only,
     never put it in browser code or commit it to GitHub.
4. **Resend** — go to resend.com, sign up with
   webstridestudios@gmail.com, then **API Keys → Create API Key**
   (sending access is enough). Copy the key → `RESEND_API_KEY`.
   Note: until you verify your own domain in Resend, emails send from
   `onboarding@resend.dev` and Resend only delivers them to the Resend
   account owner's email — so sign up with webstridestudios@gmail.com
   and your alerts will arrive. Client auto-replies start working once
   a domain is verified (Resend → Domains → Add domain, add the DNS
   records it shows, then set `RESEND_FROM` — see `.env.example`).
5. **Vercel env vars** — Vercel dashboard → your project → **Settings →
   Environment Variables**. Add each of these for Production (and
   Preview if you like):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `CONTACT_EMAIL` = `webstridestudios@gmail.com` (server-side lead-alert
     recipient only — not shown on the site)
   - `RESEND_FROM` = `Webstride Studios <info@webstridestudios.ca>`
6. **Redeploy** — Vercel → Deployments → ⋯ on the latest → Redeploy
   (env vars only apply to new deployments), or just push any commit.
7. **Test** — open the live site, submit the contact form with your
   own details. You should get: a success message on the form, an
   alert email at webstridestudios@gmail.com, and a new row in
   Supabase → Table Editor → `leads` with status `new`.

Local development: copy `.env.example` to `.env.local`, fill in the
same values, and restart `npm run dev`. `.env.local` is gitignored —
never commit real keys.

Spam protection built in: a hidden honeypot field plus a basic
per-IP rate limit (5 submissions / 10 minutes) in
`app/api/contact/route.ts`. If spam ever becomes a problem, add
Cloudflare Turnstile or Upstash rate limiting later.

## Blog

The blog lives at `/blog`, with each article at `/blog/<slug>`. Posts are
stored as local data in `app/lib/posts.ts` — no CMS or database needed yet.

To add a post:

1. Open `app/lib/posts.ts` and copy one of the existing post objects.
2. Give it a unique `slug` (lowercase, hyphens — this becomes the URL),
   a title, excerpt, category, Boxicons `icon` name, ISO `date`,
   `readTime`, author ("Michael"), and a photo path under
   `public/assets/img/photos/`.
3. Write the article in `sections` — each section can have a `heading`,
   `paragraphs`, and/or `bullets`.
4. Save, commit, and push. The post automatically appears on `/blog`,
   gets its own page with SEO metadata, and shows under "Keep reading"
   on the other articles. No other files need editing.

Later, the posts can move to Supabase or a headless CMS (e.g. Sanity)
without changing the page design — the components in `app/blog/` only
depend on the `Post` shape exported from `app/lib/posts.ts`.

Public-facing name: the site uses just **Michael**
(founder) everywhere. Contact email everywhere:
**info@webstridestudios.ca**.

## Branded emails + admin dashboard

Contact-form emails are modern branded React Email templates
(`app/emails/LeadAlertEmail.tsx`, `ClientAutoReplyEmail.tsx`), sent via
Resend from `info@webstridestudios.ca`. Logo URL lives in
`app/emails/theme.ts` — update it to `https://www.webstridestudios.ca/logo.svg`
once the domain move is live.

### Admin dashboard (secret path — do not link publicly)

- Login: **https://www.webstridestudios.ca/v1/login**
- Dashboard: **https://www.webstridestudios.ca/v1**
- No public nav/footer login link. A subtle "Dashboard" link appears in
  header/footer only when signed in as the admin. `/v1` is noindex +
  robots-disallowed. Real security is Supabase Auth + server allowlist
  (`ADMIN_EMAIL`, default webstridestudios@gmail.com); the secret path is
  obscurity only.

Setup:
1. Supabase → SQL Editor → run `supabase/admin.sql` (notes/updated_at +
   email_log table).
2. Supabase → Project Settings → API Keys → copy the **anon/public** key.
   Add to Vercel env vars: `NEXT_PUBLIC_SUPABASE_URL` (same project URL),
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_EMAIL=webstridestudios@gmail.com`.
   Redeploy.
3. Supabase → Authentication → Users → **Add user**: create
   webstridestudios@gmail.com with a strong password (this is the
   dashboard login). Then Authentication → Providers/Settings: **disable
   public sign-ups** so nobody else can register.
4. Go to /v1/login, sign in, manage leads and send templated emails
   (follow-up, quote, welcome, payment reminder) from info@.
5. Lead archive/delete: run `supabase/leads-archive.sql` once in the
   SQL Editor (adds `leads.archived_at`). Dashboard leads can then be
   archived/unarchived (Active / Archived tabs) or permanently deleted
   (with confirmation; sent-email history is kept).
6. Bookkeeping tab: run `supabase/bookkeeping.sql` once in the SQL
   Editor (creates the `transactions` table, RLS on, no public access).
   The 🧾 Bookkeeping tab then tracks payments received and expenses:
   summary cards (income/expenses/net this month, all-time net), monthly
   income-vs-expenses chart, add/edit/delete transactions in CAD, month
   + type filters and search. Income categories: Website plan, Flat fee,
   Hosting, Other. Expense categories: Software, Domain, Hosting, Ads,
   Transport, Other. Transactions can optionally link to a lead.
   API: `/api/admin/transactions` (same admin auth as leads).
7. Email composer: **✏️ Write your own** = blank freeform email (own
   subject + body, send to any address); **↩️ Reply by email** on a lead
   prefills To + `Re:` subject. Templates: follow-up, quote, welcome,
   payment reminder, **📣 Outbound prospect (local business)** and
   **🔁 Outbound follow-up (bump)** — cold outreach with manual
   name/business/trade/city/mockup-link fields (no lead needed; the
   mockup line drops out if left blank) and a CASL footer (sender ID,
   Edmonton address line, reply-"unsubscribe"). Every composer email —
   freeform or template — sends inside the branded white-logo-on-purple
   wrapper; there is no plain/no-wrapper mode. Variables
   `{{name}} {{business}} {{trade}} {{city}} {{mockup_link}}` can also
   be typed into a freeform email and filled with the Fill variables
   button. CASL footer address: 113-14009 28 Ave SW, Edmonton,
   AB T6W 5J1 (in `app/lib/adminTemplates.ts`).
8. Invoices, receipts + recurring payments: run `supabase/invoices.sql`
   once in the SQL Editor (creates `invoices` + `recurring_payments`,
   RLS on, no public access). In the 🧾 Bookkeeping tab:
   - **Recurring monthly payments**: add a client on a plan
     ($49 Starter / $99 Growth / $149 Pro presets, or any amount),
     next due date, optional GST. Overdue ones highlight red.
     **✅ Mark paid + send receipt** (once payment is confirmed, e.g.
     Interac e-Transfer received) auto-creates that cycle's invoice,
     logs the income transaction, **emails the client a branded
     receipt automatically**, and rolls the next due date +1 month.
   - **Invoices**: create with line items, due date, GST 0% (default)
     or 5% preset; numbers auto-generate as `WS-YYYY-001`.
     **Create + email invoice** sends the branded invoice (payment
     instructions: Interac e-Transfer to info@webstridestudios.ca).
     Statuses: draft → sent → paid (overdue auto-shows past due date),
     or void/delete (paid invoices are kept for records).
     **Mark paid** logs income + auto-sends the receipt; receipts can
     be resent. Summary cards show unpaid/overdue totals and
     recurring revenue per month.
   - APIs: `/api/admin/invoices`, `/api/admin/recurring` (same admin
     auth). Payment confirmation is manual — no Stripe yet; a client
     email is required for invoice/receipt delivery.

9. Unsubscribe / suppression (do-not-email) list: run
   `supabase/suppression.sql` once in the SQL Editor **before**
   deploying (creates `suppression_list`, RLS on, unique lowercase
   email). When someone replies "unsubscribe" (or an address bounces /
   complains), add them in the dashboard **🚫 Do-not-email list**
   section or via **🚫 Mark unsubscribed** on their lead (also marks
   the lead lost) — same day, well inside CASL's 10 business days.
   The composer then warns live ("⛔ This email unsubscribed on
   [date] — do not email again"), disables Send, and
   `/api/admin/send-email` hard-blocks the address server-side with
   no override (fail-closed if the table is missing). Leads on the
   list show a 🚫 Unsubscribed badge. Removing an entry asks for
   confirmation — only do it if they explicitly asked to hear from
   you again. API: `/api/admin/suppression` (list / `?email=` check /
   add / edit / remove, same admin auth). Note: invoice/receipt
   (transactional) emails are not blocked by this list.
10. Manual leads + editing + source: run `supabase/leads-source.sql`
    once in the SQL Editor **before** deploying (adds `source` +
    `business_type` to `leads`; existing rows backfill to
    `contact_form`). Lead source distinguishes origin:
    **🌐 Contact form** (`contact_form`, website submissions — set
    automatically) vs **📣 Outbound email** (`outbound_email`,
    cold-outreach prospects), plus `manual` / `other`. In the
    dashboard: **+ Add lead** adds a prospect manually (business +
    email required, contact name optional — edit it later once
    verified; duplicate active email is rejected with 409 unless
    `force`), **✏️ Edit lead** on a lead's detail edits
    name/business/email/phone/business type/plan/estimate/message/
    status/notes/source, leads show a source badge, and the list
    filters by source. API: `POST /api/admin/leads` (create),
    `PATCH /api/admin/leads` (edit fields + status/notes/archive),
    same admin auth. If the SQL has not run yet, saves still work
    but source/business type are dropped with a warning.
11. Email history: run `supabase/email-log-body.sql` once in the SQL
    Editor (adds `body` to `email_log`). Dashboard gets a
    **📬 Email history** tab (all sent, search business/email/
    subject/body, click to expand full subject/body/date/to) and
    each lead's detail shows **Emails sent to this lead** matching
    lead_id OR email, chronological. API:
    `GET /api/admin/email-log?lead_id=&email=&q=&limit=&order=`
    (same admin auth). Composer + invoice/receipt sends store the
    body text; older rows show subject/recipient/date with a
    "body not stored" note. Fail-soft before the SQL runs.
12. Editing payments: no SQL needed. **✏️ Edit** on a recurring
    payment edits client/email/description/amount/GST/next due/
    active-paused/notes/lead (future cycles only). Bookkeeping
    transactions edit type/category/amount/date/client/method/
    recurring/notes/lead. Invoices: draft/sent (incl. overdue) edit
    client/email/description/line items/GST/issue+due dates/notes/
    lead — resend after editing a sent invoice; **paid invoices are
    locked** except notes + payment method (method syncs to the
    linked transaction), void invoices notes only. APIs validate
    server-side (`PATCH /api/admin/recurring|invoices|transactions`).
13. Stripe pause/resume sync (**sandbox/test first**, live not yet
    verified): run `supabase/recurring-stripe.sql` once (adds
    `stripe_subscription_id`, `stripe_customer_id`,
    `status` active/paused/cancelled to `recurring_payments`; legacy
    `active` flag stays in sync). In Vercel env set
    `STRIPE_SECRET_KEY=sk_test_…` and `STRIPE_WEBHOOK_SECRET=whsec_…`
    (test-mode values; no keys in code). The dashboard then shows a
    **🧪 Stripe Sandbox** banner. **Test flow:** in Stripe test mode
    create a customer + subscription (e.g. $49/mo test price, card
    `4242 4242 4242 4242`), copy its `sub_…`/`cus_…` into the
    recurring payment via **✏️ Edit**, add the webhook endpoint
    `https://www.webstridestudios.ca/api/stripe/webhook` in Stripe
    test mode (events `customer.subscription.updated/deleted/
    paused/resumed`), redeploy, then **⏸ Pause / ▶️ Resume** in the
    dashboard — it calls Stripe server-side (`pause_collection`
    void / clear) and the webhook syncs status back if changed in
    Stripe directly. Without a linked subscription or key, Pause/
    Resume is local-only and says "not linked to Stripe yet".
    Webhook signatures are verified and events whose livemode
    doesn't match the key (test vs live) are ignored — **never mix
    test and live keys/ids**; switching to live later means
    replacing both keys and every `sub_`/`cus_` id together.
14. Bookkeeping integrity: run `supabase/bookkeeping-integrity.sql`
    once (unique invoice↔transaction link + atomic cascade RPCs;
    API falls back to sequential steps until then). A paid invoice
    and its income transaction are one record: deleting the
    transaction reverts the invoice to sent/overdue (paid date,
    method and receipt record cleared, recurring cycle rolled
    back); deleting/voiding a paid invoice deletes the linked
    income. Confirm dialogs warn first. Editing a linked
    transaction's amount, or a paid invoice's corrected total,
    syncs the other side. Recurring delete keeps and unlinks past
    invoices/transactions; lead delete keeps client names and
    nulls lead links. `email_log` history is never deleted. The
    Bookkeeping tab shows a reconciliation banner (paid total vs
    linked income, orphan paid invoices, amount mismatches,
    orphan invoice income) with one-click repairs — recreate
    transaction, revert invoice, sync amount, link/unlink/delete.
    Income summaries come from transactions only.
15. Dashboard persistence: no SQL/env needed. The active tab
    (Leads / Email history / Bookkeeping), Bookkeeping subtab
    (Transactions / Invoices & recurring), leads
    view/search/status/plan/source filters, sort, page,
    per-page and email-history search are saved to the URL query
    (e.g. `/v1?tab=bookkeeping&book=invoices`,
    `/v1?tab=emails`, `/v1?page=2&per=20&source=outbound_email`)
    and to `localStorage` (`webstride-dashboard-v1`). Refresh
    restores them (URL wins over localStorage); tab, subtab,
    view and page changes push browser history so Back/Forward
    work, while search/filter typing replaces the current entry.
    The **📬 Email history** tab now switches to its own
    all-sent panel (previously it fell through to the Leads view).
