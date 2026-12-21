import assert from 'node:assert/strict';
import { countMentions, deriveAliasAnalysis } from '../../src/domain/mentions.ts';
import { samples } from '../../src/ui/gd03-samples.ts';

const { product, batch } = structuredClone(samples[0]);
const baseline = countMentions(product, batch);
assert.deepEqual(baseline.counts, { model: 1, brand: 2, rival0: 4, rival1: 3 });
assert.deepEqual(baseline.missIds, ['01', '02', '04', '05']);
assert.equal(baseline.hits.find(hit => hit.entity === 'model')?.attemptId, '03');
assert.equal(baseline.hits.filter(hit => hit.attemptId === '02' && hit.entity === 'rival0').length, 2);
assert.equal(countMentions(samples[1].product, samples[1].batch).missIds.length, 3);

const withText = (...texts: string[]) => ({
  ...batch,
  answers: texts.map((text, i) => ({ ...batch.answers[i], text, citations: ['https://example.test/Runner-X'] })),
});
const count = (...texts: string[]) => countMentions(product, withText(...texts));
assert.equal(count('Runner X is not recommended; Runner A may fit.').counts.model, 1);
assert.equal(count('Runner A', 'No option', 'Unsure').missIds.length, 1);
assert.deepEqual(count('[Runner A](https://example.test/Runner-X) example.test/Runner-X Runner X2').counts,
  { model: 0, brand: 0, rival0: 1, rival1: 0 });
assert.equal(count('[Runner B](relative/Runner-X(foo) "Runner X") [more][Runner X]\n[Runner X]: /Runner-X').counts.model, 0);
assert.equal(count('Runner-X.example.org, https://t.test/Runner-X; XRunner X and Runner X2').counts.model, 0);
assert.equal(count('Runner https://example.test X').counts.model, 0);
const unicode = '👟 [ＲＸ—wide](https://example.org) and RUNNER_x';
const spans = count(unicode).hits;
assert.deepEqual(spans.map(hit => hit.text), ['ＲＸ—wide', 'RUNNER_x']);
for (const hit of spans) assert.equal(unicode.slice(hit.start, hit.end), hit.text);
const branded = { ...product, model: { name: 'Brand R Runner X', aliases: ['RX', 'Wide'] } };
const literal = countMentions(branded, { ...withText('Brand R Runner X', 'RX'), question: 'Which shoes under budget?' });
assert.equal(literal.counts.brand, 1);
assert.equal(literal.counts.model, 2);
assert.ok(literal.warnings.some(text => text.includes('Wide')));
assert.ok(literal.warnings.some(text => text.includes('RX')));

const partial = withText('', 'Runner A', 'Runner B', 'Runner X', 'Brand R');
partial.answers[1].status = 'failed';
partial.answers[2].status = 'refused';
partial.answers[3].status = 'truncated';
const result = countMentions(product, partial);
assert.deepEqual(result.validIds, ['05']);
assert.equal(result.skipped.length, 4);
assert.deepEqual(result.counts, { model: 0, brand: 1, rival0: 0, rival1: 0 });

const repeat = withText('Runner A', 'ＲUNNER-a!');
assert.throws(() => countMentions(product, repeat), /confirm/i);
assert.throws(() => countMentions(product, repeat, ['01']), /confirm/i);
assert.equal(countMentions(product, repeat, ['02']).counts.rival0, 2);
assert.equal(countMentions(product, repeat, ['01', '02']).counts.rival0, 2);
repeat.answers.forEach(item => item.sourceObservationId = 'reused');
assert.throws(() => countMentions(product, repeat, ['02']), /ID/);
assert.throws(() => countMentions(product, { ...batch, answers: [batch.answers[0], batch.answers[0]] }), /ID/);
assert.throws(() => countMentions({ ...product, model: { ...product.model, aliases: ['runner-A'] } }, batch), /alias/);

const parent = { runId: 'parent', product, batch, expiresAt: '2027-01-07T00:00:00Z' };
const now = Date.parse('2027-01-01T00:00:00Z');
const updated = { ...product, model: { ...product.model, aliases: ['Runner Y'] } };
const child = deriveAliasAnalysis(parent, updated, now);
assert.equal(child.analysis.counts.model, 2);
assert.equal(child.parentId, parent.runId);
assert.equal(child.expiresAt, parent.expiresAt);
assert.equal(child.review, null);
assert.deepEqual(child.batch, batch);
assert.ok(Object.isFrozen(child.batch.answers[0]));
assert.ok(!Object.isFrozen(batch));
assert.deepEqual(product.model.aliases, ['RX Wide']);
assert.throws(() => deriveAliasAnalysis(parent, { ...updated, market: 'GB' }, now));
assert.throws(() => deriveAliasAnalysis(parent, updated, Date.parse(parent.expiresAt)));
assert.throws(() => deriveAliasAnalysis(parent, { ...product, model: { ...product.model, aliases: ['wide feet'] } }, now), /Remove/);
console.log('GD-05 local counts, exclusions, source offsets, duplicate controls and alias derivation passed.');
