import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';

// Worker threads are independent; the parent is a deterministic local mock of
// a remote conditional store. No Forge connection or live write is made.
const source = `
  const { parentPort, threadId } = require('node:worker_threads');
  parentPort.postMessage({ kind: 'ready', threadId });
  parentPort.on('message', message => {
    if (message.kind === 'run') parentPort.postMessage({ kind: 'operation', op: message.op, expected: message.expected, next: message.next });
    if (message.kind === 'result') parentPort.postMessage({ kind: 'done', result: message.result });
  });
`;
function spawn() {
  const worker = new Worker(source, { eval: true });
  const events = [];
  const waiting = [];
  worker.on('message', message => { const resolve = waiting.shift(); if (resolve) resolve(message); else events.push(message); });
  const next = () => events.length ? Promise.resolve(events.shift()) : new Promise(resolve => waiting.push(resolve));
  return { worker, next };
}
let record;
function execute(operation) {
  const same = (a, b) => !!a && !!b && a.revision === b.revision && a.state === b.state && a.owner === b.owner;
  if (operation.op === 'create') { if (record) return false; record = operation.next; return true; }
  if (operation.op === 'transition') { if (!same(record, operation.expected)) return false; record = operation.next; return true; }
  if (operation.op === 'delete') { if (!same(record, operation.expected)) return false; record = undefined; return true; }
  throw new Error('UNKNOWN_TEST_OPERATION');
}
async function issue(handle, operation) { handle.worker.postMessage({ kind: 'run', ...operation }); const result = await handle.next(); assert.equal(result.kind, 'operation'); return result; }
async function complete(handle, operation) { const result = execute(operation); handle.worker.postMessage({ kind: 'result', result }); const reply = await handle.next(); assert.equal(reply.kind, 'done'); return reply.result; }
const a = spawn();
const b = spawn();
try {
  const readyA = await a.next(); const readyB = await b.next();
  assert.notEqual(readyA.threadId, readyB.threadId);
  const heldA = { revision: 1, state: 'HELD', owner: 'a' };
  const heldB = { revision: 1, state: 'HELD', owner: 'b' };
  const [claimA, claimB] = await Promise.all([issue(a, { op: 'create', next: heldA }), issue(b, { op: 'create', next: heldB })]);
  assert.equal(await complete(a, claimA), true);
  assert.equal(await complete(b, claimB), false);
  const unknown = { revision: 2, state: 'UNKNOWN', owner: 'a' };
  assert.equal(await complete(a, await issue(a, { op: 'transition', expected: heldA, next: unknown })), true);
  const doneA = { revision: 3, state: 'RECONCILED', owner: 'a' };
  const doneB = { revision: 3, state: 'RECONCILED', owner: 'b' };
  const [recA, recB] = await Promise.all([issue(a, { op: 'transition', expected: unknown, next: doneA }), issue(b, { op: 'transition', expected: unknown, next: doneB })]);
  assert.equal(await complete(a, recA), true);
  assert.equal(await complete(b, recB), false);
  // A request is sent and held by the mock service; its worker is then killed.
  const late = await issue(b, { op: 'transition', expected: doneA, next: { ...doneA, revision: 4 } });
  await b.worker.terminate();
  assert.equal(await complete(a, await issue(a, { op: 'delete', expected: doneA })), true);
  assert.equal(execute(late), false, 'late request must not recreate deleted record');
  assert.equal(record, undefined);
  const c = spawn();
  try {
    const readyC = await c.next();
    assert.notEqual(readyA.threadId, readyC.threadId);
    assert.equal(await complete(a, await issue(a, { op: 'create', next: heldA })), true);
    assert.equal(await complete(a, await issue(a, { op: 'transition', expected: heldA, next: unknown })), true);
    const delayed = await issue(c, { op: 'transition', expected: unknown, next: { revision: 3, state: 'RECONCILED', owner: 'c' } });
    await c.worker.terminate();
    assert.equal(await complete(a, await issue(a, { op: 'transition', expected: unknown, next: doneA })), true);
    assert.equal(execute(delayed), false, 'late interrupted worker must not overwrite reconciliation');
    assert.deepEqual(record, doneA);
    assert.equal(await complete(a, await issue(a, { op: 'delete', expected: doneA })), true);
  } finally { await c.worker.terminate(); }
  console.log('GD-02 independent worker-thread interruption and late completion passed against a local mock service; no Forge atomicity proven.');
} finally {
  await Promise.all([a.worker.terminate(), b.worker.terminate()]);
}
