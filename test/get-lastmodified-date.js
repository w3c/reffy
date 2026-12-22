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

test('normalizes valid time text before considering headings', () => {
  assert.equal(extract({ time: ' 29 February 2024 ', headings: ['Draft 1 March 2024'] }), '2024-02-29');
  assert.equal(extract({ time: '2024-02-29' }), '2024-02-29');
  assert.equal(extract({ time: '2024-03-01T00:30:00+02:00' }), '2024-02-29');
});

test('uses the last dated heading when time text is invalid', () => {
  assert.equal(extract({ time: 'unknown', headings: [
    'Draft 3 October 2026', 'Draft 4 October 2026', 'Table of Contents', 'Level 3'
  ] }), '2026-10-04');
});

test('extracts an ISO calendar date from the end of a heading', () => {
  assert.equal(extract({ headings: ['W3C Working Draft 2024-02-29'] }), '2024-02-29');
});

test('uses document modification time when no heading provides a date', () => {
  const lastModified = '10/04/2026 00:30:00';
  assert.equal(extract({ headings: ['Notes to correct markup.', 'CSS Level 2'], lastModified }),
    new Date(lastModified).toISOString().slice(0, 10));
});

test('returns the current UTC date when no candidate can be parsed', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 2, 0, 30) });
  assert.equal(extract({ time: '', lastModified: 'unknown' }), '2026-01-02');
});
