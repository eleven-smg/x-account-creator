import { StepCoordinator, STEPS } from "./engine.mjs";

const content = document.querySelector("#mock-content");
const stepList = document.querySelector("#step-list");
const buttons = Object.fromEntries(["start", "takeover", "resume", "cancel", "restart"].map((id) => [id, document.querySelector(`#${id}`)]));
const mock = { index: 0, manual: false, values: ["", "", "", ""] };
let coordinator;

const demoSteps = [
  { title: "Create your profile", description: "Enter a display name to start this demo.", label: "Display name", placeholder: "e.g. Alex", button: "Next step" },
  { title: "Verify your email", description: "For this simulation, enter the demo code 123456.", label: "Demo verification code", placeholder: "123456", button: "Verify" },
  { title: "Choose a username", description: "Pick any name for the local simulation.", label: "Username", placeholder: "e.g. alex_demo", button: "Next step" },
  { title: "Review your details", description: "Confirm this is a demo. No real account will be created.", label: "Type DEMO to confirm", placeholder: "DEMO", button: "Finish demo" },
];

function renderMock() {
  if (mock.index === STEPS.length) {
    content.innerHTML = '<h3>Demo complete</h3><p>All steps were simulated locally. No account was created.</p>';
    return;
  }
  const step = demoSteps[mock.index];
  const editable = mock.manual && coordinator && coordinator.index === mock.index;
  content.innerHTML = `<h3>${step.title}</h3><p>${step.description}</p><form id="mock-form"><label class="field-label" for="mock-input">${step.label}</label><input id="mock-input" autocomplete="off" placeholder="${step.placeholder}" ${editable ? "" : "disabled"}><p id="field-error" role="alert" hidden></p><button class="primary" type="submit" ${editable ? "" : "disabled"}>${step.button}</button></form>`;
  const input = content.querySelector("#mock-input");
  input.value = mock.values[mock.index];
  input.addEventListener("input", () => { mock.values[mock.index] = input.value; });
  content.querySelector("#mock-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!mock.manual || coordinator.index !== mock.index) return;
    const value = input.value.trim();
    const valid = mock.index === 1 ? value === "123456" : mock.index === 3 ? value === "DEMO" : value.length > 0;
    if (!valid) {
      const error = content.querySelector("#field-error");
      error.textContent = mock.index === 1 ? "Use the demo code shown above." : mock.index === 3 ? "Type DEMO to confirm." : "Enter a value to continue.";
      error.hidden = false;
      return;
    }
    mock.values[mock.index] = value;
    mock.index += 1;
    renderMock();
  });
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const timer = setTimeout(() => { signal.removeEventListener("abort", stop); resolve(); }, ms);
    function stop() { clearTimeout(timer); reject(new DOMException("Aborted", "AbortError")); }
    signal.addEventListener("abort", stop, { once: true });
  });
}

const adapter = {
  async inspect() { return mock.index; },
  setManual(enabled) { mock.manual = enabled; renderMock(); },
  async execute(index, signal) {
    // The adapter only drives this local mock; it never touches an external website.
    await wait(1800, signal);
    if (index !== mock.index) throw new Error("Unexpected mock state");
    if (index === 1) return "blocked"; // Demonstrate a human-required step.
    mock.values[index] ||= ["Demo user", "", "demo_user", "DEMO"][index];
    mock.index += 1;
    renderMock();
    return "submitted";
  },
};

function render(state) {
  document.querySelector("#message").textContent = state.message;
  const label = { idle: "Ready", running: "Running", manual: "Manual control", checking: "Checking", blocked: "Needs attention", done: "Complete", cancelled: "Cancelled" };
  document.querySelector("#mode-label").textContent = label[state.mode];
  document.querySelector("#progress-count").textContent = `${state.index} / ${STEPS.length}`;
  stepList.replaceChildren(...STEPS.map((name, index) => {
    const li = document.createElement("li");
    const done = index < state.index;
    const active = index === state.index && !["done", "cancelled"].includes(state.mode);
    li.className = `step ${done ? "completed" : active ? "active" : ""}`;
    const icon = document.createElement("span");
    icon.className = "step-icon"; icon.textContent = done ? "✓" : String(index + 1); icon.setAttribute("aria-hidden", "true");
    const text = document.createElement("div");
    const title = document.createElement("strong"); title.textContent = name;
    const status = document.createElement("small"); status.textContent = done ? "Completed" : active ? state.mode === "blocked" ? "Needs attention" : state.mode === "manual" ? "Your turn" : state.mode === "idle" ? "Ready" : "In progress" : "Upcoming";
    text.append(title, status); li.append(icon, text);
    if (active) li.setAttribute("aria-current", "step");
    return li;
  }));
  buttons.start.hidden = state.mode !== "idle";
  buttons.takeover.hidden = !["running", "blocked"].includes(state.mode);
  buttons.resume.hidden = state.mode !== "manual";
  buttons.cancel.hidden = ["idle", "done", "cancelled"].includes(state.mode);
  buttons.restart.hidden = !["done", "cancelled"].includes(state.mode);
}

coordinator = new StepCoordinator(adapter, render);
renderMock();
buttons.start.addEventListener("click", () => coordinator.start());
buttons.takeover.addEventListener("click", () => coordinator.takeover());
buttons.resume.addEventListener("click", () => coordinator.resume());
buttons.cancel.addEventListener("click", () => coordinator.cancel());
buttons.restart.addEventListener("click", () => location.reload());
