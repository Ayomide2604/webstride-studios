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
Contact form opens a pre-filled email to webstridestudios@gmail.com (or copies
the details). Phone shown: 437-685-5676. Light/dark choice persists in
localStorage; dark mode is a softer deep purple.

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
   **No environment variables are needed.**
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
