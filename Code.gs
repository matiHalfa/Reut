/**
 * משפחת כלפה — Expense Logger Backend
 * Deploy this as a Web App (Apps Script) bound to the target Google Sheet.
 *
 * doGet   -> returns the list of categories (from Data Validation on I7,
 *            falling back to unique existing values in column I)
 * doPost  -> appends a new expense row (Date, Category, Amount) into
 *            columns H:J, starting at the first empty row from row 7
 */

// ==== CONFIG ====
var SHEET_NAME = 'משפחת כלפה כללי';
var HEADER_ROW = 6;      // headers live in row 6
var FIRST_DATA_ROW = 7;  // data starts at row 7
var COL_DATE = 8;        // H
var COL_CATEGORY = 9;    // I
var COL_AMOUNT = 10;     // J

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('Sheet tab not found: ' + SHEET_NAME);
  }
  return sheet;
}

/**
 * Reads the category options for the dropdown.
 * 1) Tries to read the Data Validation rule on cell I7 (list of items or a list from a range).
 * 2) Falls back to the unique, non-empty values already present in column I (from row 7 down).
 */
function getCategories_() {
  var sheet = getSheet_();
  var categories = [];

  try {
    var validationCell = sheet.getRange(FIRST_DATA_ROW, COL_CATEGORY); // I7
    var rule = validationCell.getDataValidation();

    if (rule != null) {
      var criteria = rule.getCriteriaType();
      var args = rule.getCriteriaValues();

      if (criteria === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
        // Criteria values[0] is the literal array of allowed values
        categories = args[0];
      } else if (criteria === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) {
        // Criteria values[0] is a Range object pointing to the source list
        var sourceRange = args[0];
        var values = sourceRange.getValues();
        values.forEach(function (row) {
          row.forEach(function (val) {
            if (val !== '' && val !== null) categories.push(val.toString());
          });
        });
      }
    }
  } catch (e) {
    // ignore, we'll fall back below
  }

  // Fallback / de-dupe from existing column I values if validation gave nothing
  if (!categories || categories.length === 0) {
    var lastRow = sheet.getLastRow();
    if (lastRow >= FIRST_DATA_ROW) {
      var existing = sheet
        .getRange(FIRST_DATA_ROW, COL_CATEGORY, lastRow - FIRST_DATA_ROW + 1, 1)
        .getValues();
      var seen = {};
      existing.forEach(function (row) {
        var val = row[0];
        if (val !== '' && val !== null && !seen[val]) {
          seen[val] = true;
          categories.push(val.toString());
        }
      });
    }
  }

  // Clean, de-dupe, drop blanks
  var cleanSeen = {};
  var clean = [];
  categories.forEach(function (c) {
    var s = (c || '').toString().trim();
    if (s && !cleanSeen[s]) {
      cleanSeen[s] = true;
      clean.push(s);
    }
  });

  return clean;
}

/**
 * Finds the first row (>= FIRST_DATA_ROW) where H, I and J are all empty.
 */
function findFirstEmptyRow_(sheet) {
  var lastRow = Math.max(sheet.getLastRow(), FIRST_DATA_ROW);
  var numRows = lastRow - FIRST_DATA_ROW + 1;

  if (numRows > 0) {
    var range = sheet.getRange(FIRST_DATA_ROW, COL_DATE, numRows, 3); // H:J
    var values = range.getValues();
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var isEmpty = row.every(function (cell) {
        return cell === '' || cell === null;
      });
      if (isEmpty) {
        return FIRST_DATA_ROW + i;
      }
    }
  }
  // Nothing empty found within existing data -> use the row right after the last one
  return lastRow + 1;
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var categories = getCategories_();
    return jsonOutput_({ success: true, categories: categories });
  } catch (err) {
    return jsonOutput_({ success: false, error: err.message });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('No data received');
    }

    var payload = JSON.parse(e.postData.contents);
    var date = payload.date;         // expected 'YYYY-MM-DD'
    var category = payload.category;
    var amount = payload.amount;

    if (!date || !category || amount === undefined || amount === null || amount === '') {
      throw new Error('Missing required fields (date, category, amount)');
    }

    var numericAmount = Number(amount);
    if (isNaN(numericAmount)) {
      throw new Error('Amount must be a number');
    }

    var sheet = getSheet_();
    var targetRow = findFirstEmptyRow_(sheet);

    // Parse date as a real Date object (local, avoids TZ off-by-one issues)
    var parts = date.split('-'); // [YYYY, MM, DD]
    var dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));

    sheet.getRange(targetRow, COL_DATE).setValue(dateObj);
    sheet.getRange(targetRow, COL_CATEGORY).setValue(category);
    sheet.getRange(targetRow, COL_AMOUNT).setValue(numericAmount);

    return jsonOutput_({ success: true, row: targetRow });
  } catch (err) {
    return jsonOutput_({ success: false, error: err.message });
  }
}
