// Run with: node --test tests/
// Loads the Comu parser straight out of index.html, so the tests check the
// code the page actually runs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = /<script id="comu">([\s\S]*?)<\/script>/.exec(html)[1];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src.replace('typeof window', 'typeof undefinedWindow'), ctx);
const Comu = ctx.Comu;

const ROOT = '01 Comu/';

test('keeps only notes inside a YYYY-MM month folder', () => {
  assert.ok(Comu.wanted(ROOT + '2026-12/Board prep.md'));
  assert.ok(Comu.wanted('PFAS-Vault/My Day/01 Inputs/01 Comu/2026-11/a.txt'));
  assert.ok(!Comu.wanted(ROOT + 'README.md'));
  assert.ok(!Comu.wanted(ROOT + '2026-12/audio.m4a'));
  assert.ok(!Comu.wanted('My Day/01 Inputs/02 Email/2026-12/x.md'));
  assert.ok(Comu.wanted('2026-12/picked month.md'));
});

test('reads title, date and action items from a markdown note', () => {
  const note = [
    '# MC Roads escrow review',
    '',
    '**Date:** 2026-12-18',
    '',
    '## Summary',
    '- Escrow agent fees discussed',
    '',
    '## Action Items',
    '- [ ] Azmat to tighten the bank replacement clause',
    '- [x] Send both escrow points to legal',
    '1. Ask P4A for written confirmation',
    '',
    '## Notes',
    '- Not an action',
  ].join('\n');
  const m = Comu.parse(ROOT + '2026-12/escrow.md', note, 0);
  assert.strictEqual(m.title, 'MC Roads escrow review');
  assert.strictEqual(m.date, '2026-12-18');
  assert.strictEqual(m.month, '2026-12');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(m.actions)), [
    { t: 'Azmat to tighten the bank replacement clause', done: false },
    { t: 'Send both escrow points to legal', done: true },
    { t: 'Ask P4A for written confirmation', done: false },
  ]);
});

test('uses front matter and file name when there is no heading', () => {
  const note = '---\ntitle: "GM interview panel"\n---\nNext steps:\n- Share CVs\n- Share CVs\n';
  const m = Comu.parse(ROOT + '2026-12/2026-12-03 panel.md', note, 0);
  assert.strictEqual(m.title, 'GM interview panel');
  assert.strictEqual(m.date, '2026-12-03');
  assert.strictEqual(m.actions.length, 1, 'duplicates are dropped');
});

test('falls back to the month folder when no date is written', () => {
  const m = Comu.parse(ROOT + '2026-11/weekly_catch-up.txt', 'Talked.', Date.UTC(2026, 11, 20));
  assert.strictEqual(m.title, 'weekly catch up');
  assert.strictEqual(m.date, '2026-11-01');
  assert.strictEqual(m.actions.length, 0);
});

test('sorts newest first', () => {
  const list = [
    { path: 'a', date: '2026-11-02' },
    { path: 'b', date: '2026-12-10' },
    { path: 'c', date: '2026-12-01' },
  ];
  assert.deepStrictEqual(Array.from(Comu.sort(list), (m) => m.path), ['b', 'c', 'a']);
});
