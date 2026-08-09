# יומן הוצאות משתנות — Expense → Google Sheets

A tiny, password-protected web app for logging variable expenses straight into
a Google Sheet, tab **"משתנים"**. Node.js/Express backend, Tailwind (CDN)
frontend, `googleapis` for the Sheets integration.

```
expense-tracker/
├── server.js                  # Express app, routes, session auth
├── lib/
│   ├── auth.js                 # login middleware + basic brute-force guard
│   └── googleSheets.js         # Sheets API client, append + categories
├── public/
│   ├── login.html / login.js
│   ├── index.html / app.js
├── package.json
├── .env.example
├── credentials.example.json    # shape of the service-account key file
└── .gitignore
```

## 0. This is already a git repo

The project you downloaded already has `git init` run and one commit made
(`.env` and `credentials.json` are excluded via `.gitignore`, so your real
secrets never get committed). To push it to your own GitHub repo:

```bash
cd expense-tracker

# 1. Create an empty repo on GitHub first (no README/license), e.g.
#    https://github.com/new → name it "expense-tracker"

# 2. Point this local repo at it and push
git remote add origin https://github.com/<your-username>/expense-tracker.git
git push -u origin main
```

If you'd rather use SSH: `git remote add origin git@github.com:<your-username>/expense-tracker.git`.

From then on, ordinary git workflow applies — `git add`, `git commit`,
`git push` for any changes. **Never commit `.env` or `credentials.json`**;
both are already git-ignored on purpose since they hold your password,
session secret, and Google service-account private key.

## 1. Install & run locally

```bash
npm install
cp .env.example .env      # then edit values (see below)
# put your real service-account key at ./credentials.json
npm start                 # http://localhost:3000
```

Login password by default is `matilovereut13` (set via `APP_PASSWORD` in `.env`).

## 2. Google Cloud service account setup

1. **Create/select a project** at https://console.cloud.google.com.
2. **Enable the API**: go to *APIs & Services → Library*, search for
   **Google Sheets API**, click **Enable**.
3. **Create a service account**: *APIs & Services → Credentials → Create
   Credentials → Service account*. Give it any name (e.g.
   `expense-tracker`). No project-level roles are needed — access is granted
   at the sheet level (step 5).
4. **Create a JSON key**: open the new service account → **Keys** tab →
   **Add key → Create new key → JSON**. This downloads a file — rename it
   `credentials.json` and place it in the project root (next to
   `server.js`). **Never commit this file** (it's already in `.gitignore`).
5. **Share the spreadsheet with the service account**: open the
   `client_email` field inside `credentials.json` (looks like
   `expense-tracker@your-project.iam.gserviceaccount.com`). In Google
   Sheets, click **Share** on your spreadsheet and add that email address
   as an **Editor**.
6. **Get the Spreadsheet ID**: it's the long ID segment in the sheet's URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit`. Put it
   in `.env` as `SPREADSHEET_ID`.
7. Make sure a tab literally named **`משתנים`** exists in the spreadsheet
   (or change `SHEET_NAME` in `.env` to match). New rows are appended as
   `[Date, Category, Amount]` to columns A–C of that tab.

### Optional: dynamic categories from the sheet

By default the category dropdown uses a built-in Hebrew list (see
`DEFAULT_CATEGORIES` in `lib/googleSheets.js`). To pull categories from the
sheet instead, put them in a column (e.g. a `קטגוריות` tab, cells `A2:A`)
and set in `.env`:

```
CATEGORIES_RANGE=קטגוריות!A2:A
```

If that range is unset, empty, or unreadable, the app silently falls back
to the default list — the form never breaks because of this.

## 3. Environment variables (`.env`)

| Variable | Purpose |
|---|---|
| `APP_PASSWORD` | Password required to log in |
| `SESSION_SECRET` | Random string used to sign session cookies |
| `PORT` | Port to listen on (default `3000`) |
| `COOKIE_SECURE` | `true` in production behind HTTPS |
| `SPREADSHEET_ID` | Target Google Spreadsheet ID |
| `SHEET_NAME` | Tab name to append to (default `משתנים`) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to the service-account JSON key |
| `CATEGORIES_RANGE` | Optional range to read categories from |

Generate a strong `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 4. How auth works

- `/login` renders a simple password form → `POST /api/login` checks the
  password against `APP_PASSWORD` and, on success, sets
  `req.session.authenticated = true` (cookie-based session via
  `express-session`, `httpOnly`, `sameSite=lax`, 8h expiry).
- All page routes (`/`) and API routes (`/api/categories`,
  `/api/expenses`) are gated by the `requireAuth` middleware — API calls get
  a `401 JSON` response, page loads redirect to `/login`.
- A small in-memory limiter locks an IP out for 5 minutes after 5 failed
  login attempts in a row.
- `POST /api/logout` destroys the session.

## 5. Deploying

Any Node host works (Render, Railway, Fly.io, a small VM, etc.):

1. Set all variables from the table above as real environment variables
   (or upload `.env`/`credentials.json` as secret files, depending on the
   platform).
2. Set `COOKIE_SECURE=true` once the app is served over HTTPS.
3. `npm install && npm start`.

## 6. Notes / things you may want to change

- The password check is a plain string comparison against `APP_PASSWORD`.
  That's fine for a single-user internal tool behind HTTPS; if you want
  more rigor, hash the password (e.g. with `bcrypt`) and compare hashes
  instead of storing it in plaintext in `.env`.
- Tailwind is loaded via the CDN script (`cdn.tailwindcss.com`) for a
  zero-build setup. For production you may prefer a compiled Tailwind
  build (PostCSS/CLI) instead of the CDN script.
- Amount is stored as a plain number (₪ is implied by the sheet/column,
  not written into the cell) so the sheet can sum/aggregate it directly.
