import test from "node:test";
import assert from "node:assert/strict";
import { StepCoordinator, STEPS } from "../public/engine.mjs";

function fixture() {
  const adapter = {
    index: 0, manual: false, calls: [], pending: null,
    async inspect() { return this.index; },
    setManual(value) { this.manual = value; },
    execute(index, signal) {
      this.calls.push(index);
      return new Promise((resolve, reject) => {
        this.pending = { resolve, reject, signal };
        signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
      });
    },
    finish() { this.index++; this.pending.resolve("submitted"); },
    block() { this.pending.resolve("blocked"); },
  };
  const engine = new StepCoordinator(adapter);
  return { adapter, engine };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

async function start(f) { await f.engine.start(); await tick(); }

test("takeover cancels pending work and resume detects a manually completed step", async () => {
  const f = fixture(); await start(f);
  assert.equal(f.engine.mode, "running");
  f.engine.takeover();
  assert.equal(f.adapter.pending.signal.aborted, true);
  assert.equal(f.engine.mode, "manual"); assert.equal(f.adapter.manual, true);
  f.adapter.index = 1; await f.engine.resume(); await tick();
  assert.equal(f.engine.index, 1); assert.equal(f.engine.mode, "running");
  assert.deepEqual(f.adapter.calls, [0, 1]);
  f.engine.cancel(); await tick();
});

test("resume same step continues without claiming it completed", async () => {
  const f = fixture(); await start(f); f.engine.takeover();
  await f.engine.resume(); await tick();
  assert.equal(f.engine.index, 0); assert.deepEqual(f.adapter.calls, [0, 0]);
  f.engine.cancel(); await tick();
});

test("blocked step allows takeover and completion", async () => {
  const f = fixture(); await start(f); f.adapter.block(); await tick();
  assert.equal(f.engine.mode, "blocked");
  f.engine.takeover(); f.adapter.index = 1; await f.engine.resume(); await tick();
  assert.equal(f.engine.index, 1); assert.equal(f.engine.mode, "running");
  f.engine.cancel(); await tick();
});

test("unexpected jump or backward navigation blocks rather than retrying", async () => {
  const f = fixture(); await start(f); f.engine.takeover(); f.adapter.index = 2;
  await f.engine.resume(); assert.equal(f.engine.mode, "blocked"); assert.deepEqual(f.adapter.calls, [0]);
  f.engine.takeover(); f.adapter.index = -1; await f.engine.resume();
  assert.equal(f.engine.mode, "blocked"); f.engine.cancel();
});

test("unconfirmed automatic transition blocks without duplicate execution", async () => {
  const f = fixture(); await start(f); f.adapter.pending.resolve("submitted"); await tick();
  assert.equal(f.engine.mode, "blocked"); assert.equal(f.engine.index, 0); assert.deepEqual(f.adapter.calls, [0]);
});

test("all confirmed steps finish; cancellation stops in-flight work", async () => {
  const f = fixture(); await start(f);
  for (let i = 0; i < STEPS.length; i++) { f.adapter.finish(); await tick(); }
  assert.equal(f.engine.mode, "done"); assert.equal(f.engine.index, STEPS.length);
  const g = fixture(); await start(g); g.engine.cancel(); await tick();
  assert.equal(g.engine.mode, "cancelled"); assert.equal(g.adapter.pending.signal.aborted, true);
});

test("inspection error and execution failure block safely", async () => {
  const f = fixture(); f.adapter.inspect = async () => { throw Error("offline"); };
  await f.engine.start(); assert.equal(f.engine.mode, "blocked");
  const g = fixture(); await start(g); g.adapter.pending.reject(Error("timeout")); await tick();
  assert.equal(g.engine.mode, "blocked");
});

test("late inspection cannot resume after cancellation", async () => {
  const f = fixture(); await start(f); f.engine.takeover();
  let resolve; f.adapter.inspect = () => new Promise((r) => { resolve = r; });
  const resume = f.engine.resume(); f.engine.cancel(); resolve(1); await resume;
  assert.equal(f.engine.mode, "cancelled"); assert.deepEqual(f.adapter.calls, [0]);
});

 test("a hung step times out and aborts before becoming blocked", async () => {
  const f = fixture(); f.engine.timeoutMs = 15; await start(f);
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(f.engine.mode, "blocked"); assert.equal(f.adapter.pending.signal.aborted, true);
  assert.equal(f.engine.index, 0);
});

test('hung inspections block safely during start, resume and post-step confirmation', async () => {
  const a = fixture(); a.engine.timeoutMs = 15; a.adapter.inspect = () => new Promise(() => {});
  await a.engine.start(); assert.equal(a.engine.mode, 'blocked'); assert.deepEqual(a.adapter.calls, []);
  const b = fixture(); b.engine.timeoutMs = 15; await start(b); b.engine.takeover();
  b.adapter.inspect = () => new Promise(() => {}); await b.engine.resume();
  assert.equal(b.engine.mode, 'blocked'); assert.deepEqual(b.adapter.calls, [0]);
  const c = fixture(); c.engine.timeoutMs = 25; await start(c);
  c.adapter.inspect = () => new Promise(() => {}); c.adapter.finish();
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(c.engine.mode, 'blocked'); assert.equal(c.engine.index, 0); assert.deepEqual(c.adapter.calls, [0]);
});
