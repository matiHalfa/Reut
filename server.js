require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');

const { requireAuth, isLocked, registerFailure, registerSuccess } = require('./lib/auth');
const { appendExpense, getCategories } = require('./lib/googleSheets');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_PASSWORD = process.env.APP_PASSWORD;
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';

if (!APP_PASSWORD) {
  console.warn('WARNING: APP_PASSWORD is not set in .env — login will always fail.');
}
if (!process.env.SESSION_SECRET) {
  console.warn('WARNING: SESSION_SECRET is not set in .env — using an insecure default.');
}

app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: false // relaxed so the Tailwind CDN script/CSS can load
  })
);
app.use(express.json());

app.use(
  session({
    name: 'expenses.sid',
    secret: process.env.SESSION_SECRET || 'insecure-dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: COOKIE_SECURE,
      maxAge: 8 * 60 * 60 * 1000 // 8 hours
    }
  })
);

// Static assets (css/js/images) are always servable; the HTML pages
// themselves are gated by explicit routes below, so `index: false` stops
// express.static from auto-serving index.html without auth.
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// ---------- Page routes ----------

app.get('/login', (req, res) => {
  if (req.session && req.session.authenticated) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- Auth API ----------

app.post('/api/login', (req, res) => {
  const ip = req.ip;

  if (isLocked(ip)) {
    return res.status(429).json({ error: 'יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.' });
  }

  const { password } = req.body || {};

  if (!APP_PASSWORD || password !== APP_PASSWORD) {
    registerFailure(ip);
    return res.status(401).json({ error: 'סיסמה שגויה' });
  }

  registerSuccess(ip);
  req.session.authenticated = true;
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('expenses.sid');
    res.json({ ok: true });
  });
});

app.get('/api/session', (req, res) => {
  res.json({ authenticated: Boolean(req.session && req.session.authenticated) });
});

// ---------- Expense API (protected) ----------

app.get('/api/categories', requireAuth, async (req, res) => {
  try {
    const categories = await getCategories();
    res.json({ categories });
  } catch (err) {
    console.error('Failed to load categories:', err);
    res.status(500).json({ error: 'שגיאה בטעינת הקטגוריות' });
  }
});

app.post('/api/expenses', requireAuth, async (req, res) => {
  const { date, category, amount } = req.body || {};

  if (!date || !category || amount === undefined || amount === null || amount === '') {
    return res.status(400).json({ error: 'יש למלא תאריך, קטגוריה וסכום' });
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'סכום לא תקין' });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'תאריך לא תקין' });
  }

  try {
    await appendExpense({
      date,
      category: String(category).trim(),
      amount: numericAmount
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to append expense to Google Sheet:', err);
    res.status(500).json({ error: 'שגיאה בשמירה לגיליון Google' });
  }
});

// ---------- Fallback ----------

app.use((req, res) => {
  res.status(404).send('לא נמצא');
});

app.listen(PORT, () => {
  console.log(`Expense tracker running on http://localhost:${PORT}`);
});
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: COOKIE_SECURE,
      maxAge: 8 * 60 * 60 * 1000 // 8 hours
    }
  })
);

// Static assets (css/js/images) are always servable; the HTML pages
// themselves are gated by explicit routes below, so `index: false` stops
// express.static from auto-serving index.html without auth.
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// ---------- Page routes ----------

app.get('/login', (req, res) => {
  if (req.session && req.session.authenticated) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- Auth API ----------

app.post('/api/login', (req, res) => {
  const ip = req.ip;

  if (isLocked(ip)) {
    return res.status(429).json({ error: 'יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.' });
  }

  const { password } = req.body || {};

  if (!APP_PASSWORD || password !== APP_PASSWORD) {
    registerFailure(ip);
    return res.status(401).json({ error: 'סיסמה שגויה' });
  }

  registerSuccess(ip);
  req.session.authenticated = true;
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('expenses.sid');
    res.json({ ok: true });
  });
});

app.get('/api/session', (req, res) => {
  res.json({ authenticated: Boolean(req.session && req.session.authenticated) });
});

// ---------- Expense API (protected) ----------

app.get('/api/categories', requireAuth, async (req, res) => {
  try {
    const categories = await getCategories();
    res.json({ categories });
  } catch (err) {
    console.error('Failed to load categories:', err);
    res.status(500).json({ error: 'שגיאה בטעינת הקטגוריות' });
  }
});

app.post('/api/expenses', requireAuth, async (req, res) => {
  const { date, category, amount } = req.body || {};

  if (!date || !category || amount === undefined || amount === null || amount === '') {
    return res.status(400).json({ error: 'יש למלא תאריך, קטגוריה וסכום' });
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'סכום לא תקין' });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'תאריך לא תקין' });
  }

  try {
    await appendExpense({
      date,
      category: String(category).trim(),
      amount: numericAmount
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to append expense to Google Sheet:', err);
    res.status(500).json({ error: 'שגיאה בשמירה לגיליון Google' });
  }
});

// ---------- Fallback ----------

app.use((req, res) => {
  res.status(404).send('לא נמצא');
});

app.listen(PORT, () => {
  console.log(`Expense tracker running on http://localhost:${PORT}`);
});
