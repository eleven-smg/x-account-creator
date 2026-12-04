// A user-directed checklist only; no provider actions, status checks or storage.
const choices = [...document.querySelectorAll('.onboarding-choice')];
const status = document.querySelector('#onboarding-status');
function render() {
  const count = value => choices.filter(choice => choice.value === value).length;
  status.textContent = `${count('done')} done · ${count('skipped')} skipped · ${count('not-started')} not started`;
}
for (const choice of choices) choice.addEventListener('change', render);
document.querySelector('#onboarding-reset').addEventListener('click', () => {
  for (const choice of choices) choice.value = 'not-started';
  render();
});
render();
