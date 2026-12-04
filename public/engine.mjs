/** A provider-independent step coordinator. It never infers remote success. */
export const STEPS = ["Profile", "Verification", "Username", "Review"];

export class StepCoordinator {
  constructor(adapter, onChange = () => {}, timeoutMs = 15000) {
    this.adapter = adapter;
    this.timeoutMs = timeoutMs;
    this.onChange = onChange;
    this.index = 0;
    this.mode = "idle";
    this.message = "Ready to start the local demo.";
    this.generation = 0;
    this.abort = null;
    this.emit();
  }
  emit() { this.onChange({ index: this.index, mode: this.mode, message: this.message, steps: STEPS }); }
  transition(mode, message) { this.mode = mode; this.message = message; this.emit(); }
  async start() {
    if (this.mode !== "idle") return;
    const observed = await this.safeInspect();
    if (this.mode !== "idle") return;
    if (observed !== 0) return this.transition("blocked", "Unexpected demo state. Cancel and start again.");
    this.run();
  }
  takeover() {
    if (!["running", "blocked"].includes(this.mode)) return;
    ++this.generation;
    this.abort?.abort();
    this.adapter.setManual(true);
    this.transition("manual", "Automation paused. Complete this step in the demo, then continue.");
  }
  async resume() {
    if (this.mode !== "manual") return;
    // Lock the UI while inspecting; no automatic action may race the user.
    this.adapter.setManual(false);
    this.transition("checking", "Checking the demo state before continuing…");
    const generation = ++this.generation;
    const observed = await this.safeInspect();
    if (this.generation !== generation || this.mode !== "checking") return;
    if (!Number.isInteger(observed) || observed < this.index || observed > this.index + 1 || observed > STEPS.length) {
      return this.transition("blocked", "The demo moved to an unexpected step. Take over to inspect it, or cancel.");
    }
    if (observed === this.index + 1) this.index = observed;
    if (this.index === STEPS.length) return this.transition("done", "Demo complete. No real account was created.");
    this.run();
  }
  cancel() {
    if (["done", "cancelled"].includes(this.mode)) return;
    ++this.generation;
    this.abort?.abort();
    this.adapter.setManual(false);
    this.transition("cancelled", "Demo cancelled. No account was created.");
  }
  async safeInspect() {
    let timer;
    try {
      return await Promise.race([
        this.adapter.inspect(),
        new Promise((resolve) => { timer = setTimeout(() => resolve(null), this.timeoutMs); }),
      ]);
    } catch { return null; }
    finally { clearTimeout(timer); }
  }
  async run() {
    const generation = ++this.generation;
    this.abort = new AbortController();
    const signal = this.abort.signal;
    this.adapter.setManual(false);
    this.transition("running", `Running ${STEPS[this.index]}…`);
    while (this.index < STEPS.length && this.generation === generation) {
      let result;
      let timer;
      let timedOut = false;
      try {
        result = await Promise.race([
          this.adapter.execute(this.index, signal),
          new Promise((_, reject) => {
            timer = setTimeout(() => { timedOut = true; this.abort.abort(); reject(new Error("timeout")); }, this.timeoutMs);
          }),
        ]);
      } catch {
        if (this.generation !== generation || (signal.aborted && !timedOut)) return;
        return this.transition("blocked", "The step failed or timed out. Take over or cancel.");
      } finally { clearTimeout(timer); }
      if (signal.aborted || this.generation !== generation) return;
      if (result === "blocked") return this.transition("blocked", "This demo step needs your input. Take over to continue.");
      const observed = await this.safeInspect();
      if (signal.aborted || this.generation !== generation) return;
      if (result !== "submitted" || observed !== this.index + 1) {
        return this.transition("blocked", "Could not confirm the next step. Take over to inspect it, or cancel.");
      }
      this.index = observed;
      if (this.index === STEPS.length) return this.transition("done", "Demo complete. No real account was created.");
      this.transition("running", `Running ${STEPS[this.index]}…`);
    }
  }
}
