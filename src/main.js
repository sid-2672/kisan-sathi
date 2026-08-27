import './style.css'; import './overrides.css'; import './lite.css'; import './resilience.css'; import './mobile-qa.css'; import './demo-mode.css';
import { demoFarmers, potentialBenefits, runWorkflow } from './orchestrator.js';
import { auditEvent, createLocalRateLimiter } from './security.js';
import { t, SUPPORTED_LANGUAGES } from './i18n.js';

const $ = selector => document.querySelector(selector);
let farmer = demoFarmers.ramesh, degraded = false, language = localStorage.getItem('kisan-sathi-language') || 'en', currentWorkflow = null;
const rateLimit = createLocalRateLimiter();
// Demo-only mock accounts: no real SMS is sent, so the OTP is shown on screen
// rather than delivered — see .env.example / SECURITY.md for why this app has
// no real backend to authenticate against.
const DEMO_ACCOUNTS = { '9876543210': 'ramesh', '9123456780': 'kavita' };
const DEMO_OTP = '2468';
const toast = message => { const node = $('#toast'); node.textContent = message; node.classList.add('show'); setTimeout(() => node.classList.remove('show'), 3300); };
const tr = key => t(language, key);
function localizePage() {
  document.documentElement.lang = language === 'hinglish' ? 'hi-Latn' : language;
  document.querySelectorAll('[data-i18n]').forEach(node => node.textContent = tr(node.dataset.i18n));
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node => node.placeholder = tr(node.dataset.i18nPlaceholder));
  $('#question').placeholder = tr('placeholder'); $('#language-select').value = language;
  $('#persona-button').setAttribute('aria-label', tr('logout'));
  if ($('#journey-dialog').open && currentWorkflow) renderWorkflow(currentWorkflow);
}
const STAGE_LABEL_KEYS = { Registration: 'stageRegistration', 'e-KYC': 'stageEkyc', 'Land verification': 'stageLand', 'Bank verification': 'stageBank', Payment: 'stagePayment' };
const STAGE_STATE_KEYS = { complete: 'stageComplete', current: 'stageCurrent', upcoming: 'stageUpcoming' };
function paymentMarkup(workflow) {
  const { status, routing } = workflow; const stages = status.stages.map(([name, state]) => `<li class="${state}"><span>${state === 'complete' ? '✓' : state === 'current' ? '!' : '○'}</span><b>${tr(STAGE_LABEL_KEYS[name] || name)}</b><small>${tr(STAGE_STATE_KEYS[state])}</small></li>`).join('');
  return `<p class="kicker">${workflow.degraded ? `${tr('outageLabel')} · ` : ''}${status.service} · ${status.applicationId}</p>${workflow.degraded ? `<div class="outage"><b>${tr('outageTitle')}</b><span>${tr('outageBody')}</span></div>` : ''}<h2>${tr('paymentPending')}</h2><p class="lead">${tr('foundReason')}</p><section class="four"><div><span>01</span><h3>${tr('happened')}</h3><p>${tr('statusIssue')}.</p></div><div><span>02</span><h3>${tr('why')}</h3><p>${tr('statusReason')}</p></div><div><span>03</span><h3>${tr('action')}</h3><p><b>🟢 ${tr('statusActionNote')}.</b> ${tr('nextMoveBelongs')}</p></div><div><span>04</span><h3>${tr('whatNext')}</h3><p>${tr('statusNext')}</p></div></section><section class="timeline"><h3>${tr('journeyTitle')}</h3><ol>${stages}</ol></section><div class="source">${tr('sourceLabel')}: ${tr('syntheticSource')} · ${tr('updatedLabel')} ${status.updatedAt}</div><div class="dialog-actions"><button class="secondary" id="understood">${tr('understood')}</button></div><details><summary>${tr('howDecided')}</summary><p>${tr('howDecidedBody')}</p><code>Intent: ${routing.intent} · Confidence: ${routing.confidence}</code></details>`;
}
function fillTemplate(text, params) { return Object.entries(params).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, value), text); }
function benefitsMarkup() {
  const cards = potentialBenefits(farmer).map(({ id, params }) => {
    const reason = fillTemplate(tr(`${id}Reason`), params);
    return `<article><span>${tr(`${id}Tag`)}</span><h3>${tr(`${id}Name`)}</h3><p class="scheme-official">${tr(`${id}Official`)}</p><p>${tr(`${id}Detail`)}</p><small><b>${tr('whySeeing')}</b> ${reason}</small><p class="scheme-demo-note">${tr(`${id}Note`)}</p><button class="benefit-cta" data-benefit="${id}">${tr(`${id}Certainty`)} →</button></article>`;
  }).join('');
  return `<p class="kicker">POTENTIAL BENEFITS</p><h2>${tr('benefits')}</h2><p class="lead">${tr('benefitsLead')}</p><div class="benefit-list">${cards}</div>`;
}
function open(markup) { $('#dialog-body').innerHTML = markup; if (!$('#journey-dialog').open) $('#journey-dialog').showModal(); }
function renderWorkflow(workflow) { currentWorkflow = workflow; if (workflow.type === 'payment-status') open(paymentMarkup(workflow)); else if (workflow.type === 'clarify') open(`<p class="kicker">${tr('clarifyKicker')}</p><h2>${tr('clarifyTitle')}</h2><p class="lead">${tr('clarifyLead')}</p><div class="choices">${workflow.choices.map(choice => `<button type="button" data-choice="${choice}">${choice}</button>`).join('')}</div>`); else open(`<p class="kicker">${tr('handoffKicker')}</p><h2>${tr(workflow.type === 'handoff' ? 'handoffMessage' : 'safeHandoffMessage')}</h2><p class="lead">${tr('handoffNote')}</p>`); }
function processInput(input) {
  const question = input.trim();
  if (!question) { toast(tr('emptyQuestionToast')); $('#question').focus(); return; }
  if (question.length > 280) { toast(tr('tooLongToast')); return; }
  if (!rateLimit()) return toast(tr('rateLimitToast'));
  auditEvent('citizen-request-started'); renderWorkflow(runWorkflow(question, { degraded }));
}
$('#language-select').addEventListener('change', event => { language = event.target.value; localStorage.setItem('kisan-sathi-language', language); localizePage(); toast(fillTemplate(tr('languageChangedToast'), { language: SUPPORTED_LANGUAGES[language] })); });
function updateCharacterCount() { $('#question-count').textContent = `${$('#question').value.length}/280`; }
$('#ask').onclick = () => processInput($('#question').value); $('#question').addEventListener('keydown', event => { if (event.key === 'Enter') processInput(event.currentTarget.value); }); $('#question').addEventListener('input', updateCharacterCount);
document.querySelectorAll('[data-query]').forEach(button => button.onclick = () => { $('#question').value = button.dataset.query; processInput(button.dataset.query); }); document.querySelectorAll('[data-open]').forEach(button => button.onclick = () => button.dataset.open === 'status' ? renderWorkflow(runWorkflow('mera paisa nahi aaya', { degraded })) : open(benefitsMarkup())); document.querySelectorAll('.close').forEach(button => button.onclick = () => button.closest('dialog').close());
const CLARIFICATION_QUERIES = { Payment: 'mera paisa nahi aaya', Application: 'mera application status', Loan: 'mujhe loan chahiye', 'Crop issue': 'meri fasal mein keede hain', 'Something else': '' };
$('#journey-dialog').addEventListener('click', event => {
  if (event.target.id === 'understood') { event.currentTarget.close(); toast(tr('allSetToast')); }
  if (event.target.dataset.choice) {
    const query = CLARIFICATION_QUERIES[event.target.dataset.choice];
    if (!query) { event.currentTarget.close(); $('#question').focus(); return; }
    $('#question').value = query; updateCharacterCount(); processInput(query);
  }
  if (event.target.dataset.benefit) {
    const query = { pmKisan: 'mera paisa nahi aaya', pmfby: 'meri fasal mein keede hain', kcc: 'mujhe loan chahiye' }[event.target.dataset.benefit];
    $('#question').value = query; updateCharacterCount(); processInput(query);
  }
}); $('#about-demo').onclick = () => $('#demo-dialog').showModal(); $('[data-close]').onclick = () => $('#demo-dialog').close();
$('#degraded').onchange = event => { degraded = event.target.checked; toast(tr(degraded ? 'outageSimulatedToast' : 'outageRestoredToast')); }; $('#reset').onclick = () => { $('#question').value = ''; updateCharacterCount(); degraded = false; $('#degraded').checked = false; currentWorkflow = null; toast(tr('resetToast')); };
$('#lite-toggle').onclick = event => { const on = !document.body.classList.toggle('lite-mode'); event.currentTarget.setAttribute('aria-pressed', on); event.currentTarget.querySelector('em').textContent = tr(on ? 'on' : 'off'); };
function applyFarmer(key) {
  farmer = demoFarmers[key];
  $('#farmer-name').textContent = farmer.name.split(' ')[0];
  $('#farm-meta').textContent = `${farmer.location} · ${farmer.land} · ${farmer.crops}`;
  $('#persona-button').textContent = farmer.initials;
}
function resetLoginForm() {
  $('#login-phone').value = ''; $('#login-otp').value = '';
  $('#login-phone-error').textContent = ''; $('#login-otp-error').textContent = '';
  $('#login-step-otp').hidden = true; $('#login-step-phone').hidden = false;
}
$('#persona-button').onclick = () => { localStorage.removeItem('kisan-sathi-account'); resetLoginForm(); $('#login-dialog').showModal(); };
$('[data-focus-ask]').onclick = () => $('#question').focus();

// Mock login: a public demo has no real backend to authenticate against, so this
// is a working OTP-shaped flow over two fixed demo accounts rather than a real
// auth system — the OTP is shown on screen instead of sent by SMS. Blocking with
// showModal() + swallowing `cancel` (Esc) means the rest of the app stays inert
// until a citizen "logs in", matching how judges were asked to test this: as a
// logged-in citizen, not from an unauthenticated landing page.
$('#login-dialog').addEventListener('cancel', event => event.preventDefault());
$('#login-phone').addEventListener('keydown', event => { if (event.key === 'Enter') $('#login-send-otp').click(); });
$('#login-otp').addEventListener('keydown', event => { if (event.key === 'Enter') $('#login-verify').click(); });
$('#login-send-otp').onclick = () => {
  const phone = $('#login-phone').value.trim();
  if (!/^\d{10}$/.test(phone)) { $('#login-phone-error').textContent = tr('loginErrorPhone'); return; }
  if (!DEMO_ACCOUNTS[phone]) { $('#login-phone-error').textContent = tr('loginErrorUnknown'); return; }
  $('#login-phone-error').textContent = '';
  $('#login-otp-demo-note').textContent = fillTemplate(tr('loginOtpDemoNote'), { otp: DEMO_OTP });
  $('#login-step-phone').hidden = true; $('#login-step-otp').hidden = false;
  $('#login-otp').value = ''; $('#login-otp').focus();
};
$('#login-back').onclick = resetLoginForm;
$('#login-verify').onclick = () => {
  const accountKey = DEMO_ACCOUNTS[$('#login-phone').value.trim()];
  if ($('#login-otp').value.trim() !== DEMO_OTP) { $('#login-otp-error').textContent = tr('loginErrorOtp'); return; }
  localStorage.setItem('kisan-sathi-account', accountKey);
  applyFarmer(accountKey);
  $('#login-dialog').close();
  toast(fillTemplate(tr('welcomeToast'), { name: farmer.name.split(' ')[0] }));
};

const savedAccount = localStorage.getItem('kisan-sathi-account');
if (savedAccount && demoFarmers[savedAccount]) applyFarmer(savedAccount);
else { resetLoginForm(); $('#login-dialog').showModal(); }

localizePage(); updateCharacterCount();
