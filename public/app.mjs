import { StepCoordinator, STEPS } from "./engine.mjs";
import { EmailVault, UsernameVault } from "./vaults.mjs";

const content = document.querySelector("#mock-content");
const stepList = document.querySelector("#step-list");
const buttons = Object.fromEntries(["start", "takeover", "resume", "cancel", "restart"].map((id) => [id, document.querySelector(`#${id}`)]));
const mock = { index: 0, manual: false, values: ["", "", "", ""] };
let coordinator;
let emailVault = null;
let usernameVault = null;
let selection = { email: "demo@example.test", username: "demo_user" };
const vaultForm = document.querySelector("#vault-form");
const vaultStatus = document.querySelector("#vault-status");
const input = (id) => document.querySelector(`#${id}`);

for (const [fileId, textId] of [["email-file", "email-list"], ["username-file", "username-list"]]) {
  input(fileId).addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 100000) { vaultStatus.textContent = "File is too large. Use a text file under 100 KB."; event.target.value = ""; return; }
    try { input(textId).value = await file.text(); vaultStatus.textContent = "Text file loaded locally. Apply vaults to validate."; }
    catch { vaultStatus.textContent = "Could not read the file."; }
  });
}
vaultForm.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const email = new EmailVault(input("base-email").value, input("email-list").value, input("alias-mode").value);
    const username = new UsernameVault(input("base-username").value, input("username-list").value);
    emailVault = email; usernameVault = username;
    for (const element of vaultForm.querySelectorAll("input, textarea, select, button")) element.disabled = true;
    vaultStatus.textContent = "Vaults applied in memory. Reload to clear and reconfigure.";
  } catch (error) { vaultStatus.textContent = error.message; }
});

const demoSteps = [
  { title: "Create your profile", description: "Use the selected email in this local demo.", label: "Email address", placeholder: "demo@example.test", button: "Next step" },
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
    mock.values[index] ||= [selection.email, "", selection.username, "DEMO"][index];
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
  const lockVaultForm = Boolean(emailVault) || !["idle", "done", "cancelled"].includes(state.mode);
  for (const element of vaultForm.querySelectorAll("input, textarea, select, button")) element.disabled = lockVaultForm;
  buttons.start.hidden = state.mode !== "idle";
  buttons.start.disabled = state.mode !== "idle";
  buttons.takeover.hidden = !["running", "blocked"].includes(state.mode);
  buttons.resume.hidden = state.mode !== "manual";
  buttons.cancel.hidden = ["idle", "done", "cancelled"].includes(state.mode);
  buttons.restart.hidden = !["done", "cancelled"].includes(state.mode);
}

coordinator = new StepCoordinator(adapter, render);
renderMock();
buttons.start.addEventListener("click", () => {
  if (buttons.start.disabled) return;
  buttons.start.disabled = true;
  if (emailVault && usernameVault) {
    const emailState = emailVault.snapshot();
    const usernameState = usernameVault.snapshot();
    try { selection = { email: emailVault.next(), username: usernameVault.next() }; }
    catch (error) {
      emailVault.restore(emailState); usernameVault.restore(usernameState);
      vaultStatus.textContent = error.message; document.querySelector(".vault-panel").open = true;
      buttons.start.disabled = false; return;
    }
  }
  mock.values[0] = selection.email;
  mock.values[2] = selection.username;
  renderMock();
  coordinator.start();
});
buttons.takeover.addEventListener("click", () => coordinator.takeover());
buttons.resume.addEventListener("click", () => coordinator.resume());
buttons.cancel.addEventListener("click", () => coordinator.cancel());
buttons.restart.addEventListener("click", () => {
  mock.index = 0; mock.manual = false; mock.values = ["", "", "", ""];
  coordinator = new StepCoordinator(adapter, render);
  renderMock();
});
