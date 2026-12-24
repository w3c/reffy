import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { getInterfaceTreeInfo, parseIdl, postProcessor } from '../index.js';

// A node:test timeout cannot interrupt a synchronous infinite loop.
function withTimeout(fn) {
  return runInNewContext('fn()', { fn }, { timeout: 1000 });
}

describe('getInterfaceTreeInfo', () => {
  it('returns null for an interface that inherits from itself', () => {
    const interfaces = [{ name: 'Self', inheritance: 'Self' }];
    assert.equal(withTimeout(() => getInterfaceTreeInfo('Self', interfaces)), null);
  });

  it('returns null for a cycle further up the inheritance chain', () => {
    const interfaces = [
      { name: 'Child', inheritance: 'First' },
      { name: 'First', inheritance: 'Second' },
      { name: 'Second', inheritance: 'First' }
    ];
    assert.equal(withTimeout(() => getInterfaceTreeInfo('Child', interfaces)), null);
  });

  it('finds the bubbling path inherited through multiple interfaces', () => {
    const interfaces = [
      { name: 'HTMLElement', inheritance: 'Element' },
      { name: 'Element', inheritance: 'Node' }
    ];
    assert.deepEqual(getInterfaceTreeInfo('HTMLElement', interfaces), {
      tree: 'dom',
      interface: 'Node',
      depth: 3,
      bubblingPath: ['Node', 'Document', 'Window']
    });
  });
});

describe('Post-processing cyclic Web IDL', () => {
  async function makeCrawl() {
    const idlparsed = await parseIdl(`
      interface Child : First {};
      interface First : Second {};
      interface Second : First {};
      interface Base : EventTarget {};
      interface Derived : Base {};
    `);
    const spec = {
      shortname: 'example',
      series: { currentSpecification: 'example' },
      idlparsed,
      events: [{
        type: 'update',
        interface: 'Event',
        targets: ['Base', 'Derived', 'First', 'Second']
      }]
    };
    return { results: [spec] };
  }

  it('breaks the cycle in IDL names even when a descendant comes first', async () => {
    const crawl = await makeCrawl();
    const names = await withTimeout(() =>
      postProcessor.run('idlnames', crawl, { quiet: true }));
    assert.equal(names.Child.inheritance?.name, 'First');
    assert.equal(names.First.inheritance, null);
    assert.equal(names.Second.inheritance?.name, 'First');
  });

  it('keeps cyclic event targets while removing redundant targets', async () => {
    const crawl = await makeCrawl();
    const [event] = await withTimeout(() => postProcessor.run('events', crawl));
    assert.deepEqual(event.targets, [
      { target: 'Base' }, { target: 'First' }, { target: 'Second' }
    ]);
  });
});
