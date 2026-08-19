# Deploy BFD-app to Vercel (FREE)

This runbook assumes the `force-dynamic` fix is already applied (storefront +
sitemap pages render on-demand instead of connecting to MongoDB at build time).
Verified: `npm run build` passes with NO database attached.

You need TWO free services:
  1. MongoDB Atlas — free M0 cluster (the database)
  2. Vercel — free hobby plan (runs the Next.js app)

Razorpay + Cloudinary are OPTIONAL for a first launch (they only power
payments and image uploads). Add them later.

────────────────────────────────────────────────────────
PART 1 — FREE MONGODB (MongoDB Atlas M0)
────────────────────────────────────────────────────────
1. Go to https://www.mongodb.com/atlas and sign up (free).
2. Create a cluster → choose "M0 Sandbox" (always free, 512 MB).
   Region: pick the one closest to your Vercel region (e.g. Mumbai / ap-south-1
   if you deploy to Vercel's Mumbai region).
3. Under Security → Database Access → Add a database user:
   - username: bfd-app
   - password: click "Autogenerate" and SAVE it somewhere
   (This is NOT your Atlas login — it's the app's DB credentials.)
4. Under Security → Network Access → Add IP Address → "Allow Access from
   Anywhere" (0.0.0.0/0). Vercel functions have rotating IPs, so you must
   allow all. (Acceptable for a free hobby project.)
5. Go to Database → Connect → "Connect your application" → copy the
   connection string. It looks like:
   mongodb+srv://bfd-app:<password>@cluster0.xxxxx.mongodb.net/bfd_app?retryWrites=true&w=majority
   Replace <password> with the password you generated in step 3.

Keep this connection string — you'll paste it into Vercel next.

────────────────────────────────────────────────────────
PART 2 — PUSH CODE TO GITHUB (Vercel reads from Git)
────────────────────────────────────────────────────────
Vercel deploys from a Git repo. If BFD-app isn't on GitHub yet:
  cd /home/varun/Documents/funk/BFD-app
  git add -A && git commit -m "chore: mark storefront pages force-dynamic for Vercel build"
  # create a repo on github.com, then:
  git remote add origin https://github.com/<you>/bfd-app.git
  git push -u origin main

(The force-dynamic change is committed so Vercel builds it the same way.)

────────────────────────────────────────────────────────
PART 3 — DEPLOY ON VERCEL
────────────────────────────────────────────────────────
Option A — Web (easiest):
  1. Go to https://vercel.com and sign up with GitHub.
  2. Click "Add New → Project" → import the bfd-app repo.
  3. Framework Preset: Next.js (auto-detected).
  4. Build Command: next build (default, leave as-is).
  5. Click "Deploy". It will run `next build` in the cloud (no DB needed now).

Option B — CLI (run from this machine):
  npm i -g vercel
  cd /home/varun/Documents/funk/BFD-app
  vercel login          # opens browser
  vercel                # first deploy (preview)
  vercel --prod         # promote to production

────────────────────────────────────────────────────────
PART 4 — ENVIRONMENT VARIABLES (REQUIRED)
────────────────────────────────────────────────────────
In Vercel: Project → Settings → Environment Variables. Add these
(use "Production" + "Preview" + "Development" scopes):

  MONGODB_URI        = mongodb+srv://bfd-app:<pw>@cluster0.xxxxx.mongodb.net/bfd_app?retryWrites=true&w=majority
  NEXTAUTH_SECRET    = (generate: `openssl rand -base64 32`)
  NEXTAUTH_URL       = https://<your-vercel-domain>.vercel.app
                       (update this after you know the domain)

OPTIONAL (add when ready):
  RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET   — payments
  CLOUDINARY_CLOUD_NAME / API_KEY / SECRET — image uploads
  ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME — for seed-admin

IMPORTANT: after adding env vars, go to Deployments → Redeploy (or click
"Redeploy" on the latest) so the new vars are picked up. Changing env vars
does NOT auto-redeploy.

────────────────────────────────────────────────────────
PART 5 — SEED THE DATABASE (first time only)
────────────────────────────────────────────────────────
Run these from your local machine with the PROD env pulled from Vercel:
  vercel env pull .env.local.prod      # downloads Vercel's env into a file
  # then run seed scripts using that file:
  node --env-file=.env.local.prod scripts/seed-occasions.js
  node --env-file=.env.local.prod scripts/seed-admin.js   # if ADMIN_* set
  # (see package.json: npm run seed / seed-admin / seed-occasions)

Without seed data the storefront pages render but show "no products yet".

────────────────────────────────────────────────────────
PART 6 — VERIFY
────────────────────────────────────────────────────────
1. Open the Vercel URL. Home page should load (DB now reachable at runtime).
2. Visit /admin → should redirect to /login (admin gate works).
3. Log in with the seeded admin account → dashboard appears.
4. Check Vercel → Functions / Logs for any runtime DB errors.

────────────────────────────────────────────────────────
FREE-TIER NOTES / CAVEATS
────────────────────────────────────────────────────────
- Vercel Hobby: free, but serverless functions "sleep" → first request after
  idle can be slow (~1s). Fine for a demo/store.
- Atlas M0: 512 MB storage, shared RAM, no backups. Enough to start.
- "Allow from Anywhere" on Atlas is required for Vercel's rotating IPs.
- Node 22 is used locally; Vercel defaults to Node 22.x — compatible.
- If you later add Razorpay LIVE keys, that's a paid/compliance step — keep
  TEST keys until you're ready to go live.

ROLLBACK:
  git revert <commit-hash-of-force-dynamic>   # if you ever want the old behavior
