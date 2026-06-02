const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const popupHtml = fs.readFileSync(path.join(root, 'popup/popup.html'), 'utf8');
const popupJs = fs.readFileSync(path.join(root, 'popup/popup.js'), 'utf8');

test('keeps title and company visible while the editable description is collapsed by default', () => {
  assert.match(popupHtml, /<input[^>]+id="jdTitle"/);
  assert.match(popupHtml, /<input[^>]+id="jdCompany"/);

  const detailsMatch = popupHtml.match(/<details([^>]*)>([\s\S]*?)<\/details>/);
  assert.ok(detailsMatch, 'expected a details control for the full job description');
  assert.doesNotMatch(detailsMatch[1], /\bopen\b/, 'description details should start collapsed');
  assert.match(detailsMatch[2], /<textarea[^>]+id="jdDesc"/);
});

test('keeps autosave listeners for all editable extracted job fields', () => {
  assert.match(popupJs, /\['jdTitle', 'jdCompany', 'jdDesc'\]\.forEach/);
});
