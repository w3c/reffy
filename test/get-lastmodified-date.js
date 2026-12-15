import assert from 'node:assert/strict';
import test from 'node:test';
import getLastModifiedDate from '../src/browserlib/get-lastmodified-date.mjs';

function extract({ time, headings = [], lastModified = '10/04/2026 12:00:00' } = {}) {
  const document = {
    querySelector: () => time === undefined ? null : { textContent: time },
    querySelectorAll: () => headings.map(textContent => ({ textContent })),
    lastModified
  };
  const previous = globalThis.document;
  globalThis.document = document;
  try {
    return getLastModifiedDate();
  }
  finally {
    if (previous === undefined) {
      delete globalThis.document;
    }
    else {
      globalThis.document = previous;
    }
  }
}

test('uses valid time text before a dated heading', () => {
  assert.equal(extract({ time: ' 29 February 2024 ', headings: ['Draft 1 March 2024'] }), '29 February 2024');
  assert.equal(extract({ time: '2024-02-29' }), '2024-02-29');
});

test('uses a dated heading when time text is not a calendar date', () => {
  assert.equal(extract({ time: '29 February 2025', headings: ['Draft 4 October 2026'] }), '4 October 2026');
});

test('skips trailing non-date headings', () => {
  assert.equal(extract({ headings: ['Draft 4 October 2026', 'Table of Contents'] }), '4 October 2026');
});

test('falls back to document modification date for non-date headings', () => {
  for (const heading of ['Notes to correct markup.', 'Table of Contents', 'Draft 31 April 2026']) {
    assert.equal(extract({ headings: [heading] }), '4 October 2026');
  }
});

test('returns null if no valid date is available', () => {
  assert.equal(extract({ time: '2026-04-31', lastModified: 'unknown' }), null);
});
