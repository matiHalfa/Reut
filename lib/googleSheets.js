const path = require('path');
const { google } = require('googleapis');

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
// SHEET_NAME must be the actual TAB name (bottom of the screen) that the
// "משתנים" table lives inside — not the table's own name, if it's a
// Google Sheets "Table" object rather than a plain tab.
const SHEET_NAME = process.env.SHEET_NAME || 'משתנים';
// APPEND_RANGE is the column range, within that tab, where the table's
// Date/Category/Amount columns actually sit. Defaults to A:C (table starts
// at column A). If the table starts elsewhere (e.g. it starts at column B
// because there's a row-number or other column before it), set this to
// match, e.g. APPEND_RANGE=B:D.
const APPEND_RANGE = process.env.APPEND_RANGE || 'A:C';
const CATEGORIES_RANGE = process.env.CATEGORIES_RANGE || '';
const CREDENTIALS_PATH = path.resolve(
  process.cwd(),
  process.env.GOOGLE_APPLICATION_CREDENTIALS || './credentials.json'
);

// Wraps a sheet/tab name in single quotes for A1 notation, which Google
// requires whenever the name contains spaces or other special characters
// (e.g. "משפחת כלפה- כללי"). Safe to apply even when not strictly needed.
function quoteSheetName(name) {
  return `'${String(name).replace(/'/g, "''")}'`;
}

// Fallback categories used when CATEGORIES_RANGE is not set / not readable.
const DEFAULT_CATEGORIES = [
  'מזון',
  'תחבורה',
  'דיור',
  'בילויים',
  'קניות',
  'בריאות',
  'חשבונות',
  'חינוך',
  'אחר'
];

let sheetsClientPromise = null;

/**
 * Lazily creates (and caches) an authenticated Sheets API client using a
 * Google service-account key file.
 */
function getSheetsClient() {
  if (!sheetsClientPromise) {
    sheetsClientPromise = (async () => {
      const auth = new google.auth.GoogleAuth({
        keyFile: CREDENTIALS_PATH,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });
      const authClient = await auth.getClient();
      return google.sheets({ version: 'v4', auth: authClient });
    })();
  }
  return sheetsClientPromise;
}

/**
 * Appends one expense row [Date, Category, Amount] to the target sheet tab.
 */
async function appendExpense({ date, category, amount }) {
  if (!SPREADSHEET_ID) {
    throw new Error('SPREADSHEET_ID is not configured');
  }

  const sheets = await getSheetsClient();

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${quoteSheetName(SHEET_NAME)}!${APPEND_RANGE}`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: [[date, category, amount]]
    }
  });
}

/**
 * Returns the list of categories for the dropdown. Tries to read them
 * dynamically from CATEGORIES_RANGE; falls back to a static list on any
 * failure (range not configured, tab missing, no permissions, etc.).
 */
async function getCategories() {
  if (!CATEGORIES_RANGE || !SPREADSHEET_ID) {
    return DEFAULT_CATEGORIES;
  }

  try {
    const sheets = await getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: CATEGORIES_RANGE
    });

    const values = (res.data.values || [])
      .map((row) => (row[0] || '').toString().trim())
      .filter(Boolean);

    // De-duplicate while preserving order
    const unique = [...new Set(values)];

    return unique.length > 0 ? unique : DEFAULT_CATEGORIES;
  } catch (err) {
    console.warn(
      'Could not read categories dynamically, falling back to defaults:',
      err.message
    );
    return DEFAULT_CATEGORIES;
  }
}

module.exports = { appendExpense, getCategories, DEFAULT_CATEGORIES };
      });
      const authClient = await auth.getClient();
      return google.sheets({ version: 'v4', auth: authClient });
    })();
  }
  return sheetsClientPromise;
}

/**
 * Appends one expense row [Date, Category, Amount] to the target sheet tab.
 */
async function appendExpense({ date, category, amount }) {
  if (!SPREADSHEET_ID) {
    throw new Error('SPREADSHEET_ID is not configured');
  }

  const sheets = await getSheetsClient();

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A:C`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: [[date, category, amount]]
    }
  });
}

/**
 * Returns the list of categories for the dropdown. Tries to read them
 * dynamically from CATEGORIES_RANGE; falls back to a static list on any
 * failure (range not configured, tab missing, no permissions, etc.).
 */
async function getCategories() {
  if (!CATEGORIES_RANGE || !SPREADSHEET_ID) {
    return DEFAULT_CATEGORIES;
  }

  try {
    const sheets = await getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: CATEGORIES_RANGE
    });

    const values = (res.data.values || [])
      .map((row) => (row[0] || '').toString().trim())
      .filter(Boolean);

    // De-duplicate while preserving order
    const unique = [...new Set(values)];

    return unique.length > 0 ? unique : DEFAULT_CATEGORIES;
  } catch (err) {
    console.warn(
      'Could not read categories dynamically, falling back to defaults:',
      err.message
    );
    return DEFAULT_CATEGORIES;
  }
}

module.exports = { appendExpense, getCategories, DEFAULT_CATEGORIES };
