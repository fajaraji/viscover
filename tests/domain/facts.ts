import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkPage, parseFactTable, resolvePageId, sampleFact, type FactRow } from '../../src/domain/facts.ts';

const fixture = (name: string) => readFileSync(new URL('../fixtures/' + name, import.meta.url), 'utf8');
const requested = { productKey: 'RX42', topic: 'Wide fit', market: 'ID', pageId: '123' };
const storage = fixture('confluence-product-facts.xml');
const page = { id: '123', version: 3, status: 'current', storage };
const today = '2026-12-17';
const assess = (xml: string) => checkPage(requested, { ...page, storage: xml }, 3, today);
const errors: Record<string, RegExp> = {
  'PARSER-02': /terms/, 'PARSER-04': /one table/, 'PARSER-05': /declarations/,
  'PARSER-07': /Product facts/, 'PARSER-08': /validUntil/
};
for (const input of JSON.parse(fixture('confluence-cases.json'))) {
  const result = assess(fixture(input.fixture));
  if (errors[input.id]) {
    assert.equal(result.status, 'VERIFY_FACT', input.id);
    assert.match(result.reason, errors[input.id]);
  } else if (input.id === 'PARSER-06') assert.equal(result.status, 'CONFLICT');
  else {
    assert.equal(result.status, 'VALID', input.id);
    if (input.id === 'PARSER-03') assert.equal(result.row?.statement, 'Wide & roomy.');
  }
}
for (const test of JSON.parse(fixture('fact-validation-cases.json'))) {
  const rows = test.rows.map((row: FactRow) =>
    '<tr>' + [row.productKey,row.market,row.topic,row.status,row.validUntil,row.statement,'wide']
      .map(value => '<td>' + value + '</td>').join('') + '</tr>').join('');
  const xml = storage.slice(0,storage.indexOf('<tr><td>')) + rows + '</tbody></table>';
  const result = checkPage({ ...test.requested, pageId: page.id }, { ...page, storage: xml },
    test.source === 'changed' ? 2 : 3, test.asOf);
  assert.equal(result.status, test.expected, test.id);
  if (!test.expected.startsWith('VALID')) assert.equal(result.row, undefined);
}
const parsed = parseFactTable(storage);
for (const [index,name] of ['runner-x','desk-eight'].entries()) {
  const sample = JSON.parse(fixture(name + '.json'));
  assert.deepEqual(parsed[index], sample.source.facts[0]);
  assert.deepEqual(sampleFact(parsed[index], today).row, parsed[index]);
}
assert.equal(sampleFact(requested, '2028-01-01').status, 'VERIFY_FACT');
assert.equal(checkPage(requested, null).row, undefined);
for (const changed of [{id:'124'}, {status:'archived'}, {version:0}, {version:4}]) {
  const result = checkPage(requested, {...page, ...changed}, 3, today);
  assert.equal(result.status, 'VERIFY_FACT');
  assert.equal(result.row, undefined);
}
for (const replacement of ['<script>PUBLIC_OK</script>', 'PUBLIC_OK</p>', 'PUBLIC_OK&evil;',
  '<ac:structured-macro ac:name="other">PUBLIC_OK</ac:structured-macro>', 'PUBLIC_OK<td>']) {
  assert.equal(assess(storage.replace('PUBLIC_OK', replacement)).status, 'VERIFY_FACT');
}
assert.equal(assess(storage.replace('Runner X', 'Runner &#88;')).row?.statement, parsed[0].statement);
assert.equal(assess(storage.replace('PUBLIC_OK','<strong>PUBLIC_OK</strong>')).status, 'VALID');
assert.equal(assess(storage + '<div><table/></div>').status, 'VERIFY_FACT');
assert.equal(assess(storage.replace('<td>PUBLIC_OK', '<td hidden="hidden">PUBLIC_OK')).status, 'VERIFY_FACT');
assert.equal(assess(storage.replace('2027-12-31','<time datetime="2027-12-31" />')).status, 'VALID');
const origin = 'https://viscover.atlassian.net';
assert.equal(resolvePageId('123', origin), '123');
assert.equal(resolvePageId(origin + '/wiki/spaces/TEST/pages/123/Fact+sheet', origin), '123');
assert.equal(resolvePageId(origin + '/wiki/pages/viewpage.action?pageId=123', origin), '123');
for (const bad of ['0', '1e5', 'https://evil.example/wiki/spaces/T/pages/123', origin+'.evil/wiki/pages/123',
  'https://user@viscover.atlassian.net/wiki/spaces/T/pages/123',origin+'/wiki/pages/viewpage.action?pageId=1&pageId=2']) {
  assert.throws(() => resolvePageId(bad, origin));
}
console.log('GD-06 local parser (8), facts (7), sample parity, denial, stale versions and page IDs passed. No live Confluence access.');
