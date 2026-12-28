import { describe, it } from 'node:test';
import assert from 'node:assert';
import { parse } from '../../src/cli/parse-webidl.js';

describe('The WebIDL parser understands includes statements', () => {
  it('does not choke on includes statements', async () => {
    const data = await parse(`
interface Base {};
interface Extended {};
Extended includes Base;
    `);
    assert(data?.idlNames?.Extended, 'idlNames.Extended is not set');
  });

  it('lists an external mixin once even when multiple interfaces include it', async () => {
    const data = await parse(`
interface CompressionStream {};
interface DecompressionStream {};
CompressionStream includes GenericTransformStream;
DecompressionStream includes GenericTransformStream;
    `);
    assert.deepStrictEqual(data.externalDependencies, ['GenericTransformStream']);
    assert.deepStrictEqual(data.dependencies.CompressionStream, ['GenericTransformStream']);
    assert.deepStrictEqual(data.dependencies.DecompressionStream, ['GenericTransformStream']);
  });

  it('lists external targets but excludes a mixin defined later in the same spec', async () => {
    const data = await parse(`
Navigator includes NavigatorBadge;
WorkerNavigator includes NavigatorBadge;
interface mixin NavigatorBadge {};
    `);
    assert.deepStrictEqual(data.externalDependencies, ['Navigator', 'WorkerNavigator']);
  });
});
