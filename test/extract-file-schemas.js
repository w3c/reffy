import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { getSchemaValidationFunction } from '../src/lib/util.js';

const url = 'https://example.org/spec/';
const href = url + '#example';
const spec = { title: 'Example specification', url };
const algorithms = [{
  rationale: 'return',
  steps: [{ html: 'Return an empty value.' }]
}];

// These small fixtures follow the shapes emitted by the extractors.
// CSS fields are stored directly on the envelope, unlike the other extracts.
const fixtures = {
  algorithms: { algorithms },
  css: {
    properties: [],
    atrules: [],
    selectors: [],
    values: [{ name: 'example()', value: 'example()', href, type: 'function' }]
  },
  dfns: {
    dfns: [{
      id: 'example', href, linkingText: ['example'], localLinkingText: [],
      type: 'dfn', for: [], access: 'public', informative: false,
      heading: { href, title: 'Example' }, definedIn: 'prose'
    }]
  },
  elements: { elements: [{ name: 'example', href }] },
  events: { events: [{ type: 'example' }] },
  headings: { headings: [{ id: 'example', href, title: 'Example', level: 2 }] },
  ids: { ids: [href] },
  links: { links: { rawlinks: { [url]: { anchors: ['example'] } }, autolinks: {} } },
  refs: { refs: { normative: [{ name: 'Example Reference', url: href }], informative: [] } }
};

describe('Persisted extract file schemas', () => {
  it('exercises every extract file schema', async () => {
    const names = await readdir(new URL('../schemas/files/extracts/', import.meta.url));
    assert.deepEqual(
      Object.keys(fixtures).map(name => name + '.json').sort(),
      names.filter(name => name.endsWith('.json')).sort());
  });

  for (const [name, extract] of Object.entries(fixtures)) {
    describe(name, async () => {
      const validate = await getSchemaValidationFunction(name);

      it('accepts a persisted extract with spec metadata', () => {
        assert.equal(validate({ spec, ...extract }), null);
      });

      it('requires spec metadata', () => {
        const errors = validate(extract);
        assert.ok(errors?.some(error =>
          error.keyword === 'required' && error.params.missingProperty === 'spec'));
      });

      // Check each required payload field, including every top-level CSS field.
      for (const key of Object.keys(extract)) {
        it(`rejects a misspelled ${key} key`, () => {
          const payload = { spec, ...extract, [key + 'Typo']: extract[key] };
          delete payload[key];
          const errors = validate(payload);
          assert.ok(errors?.some(error =>
            error.keyword === 'required' && error.params.missingProperty === key));
          assert.ok(errors?.some(error =>
            error.keyword === 'additionalProperties' &&
            error.params.additionalProperty === key + 'Typo'));
        });
      }
    });
  }

  it('validates the nested browserlib payload in an algorithms file', async () => {
    const validate = await getSchemaValidationFunction('algorithms');
    const errors = validate({ spec, algorithms: [{ steps: algorithms[0].steps }] });
    assert.ok(errors?.some(error =>
      error.instancePath === '/algorithms/0' &&
      error.keyword === 'required' && error.params.missingProperty === 'rationale'));
  });
});
