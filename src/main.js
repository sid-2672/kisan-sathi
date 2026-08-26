import './style.css';
import './overrides.css';
import './lite.css';
import './resilience.css';
import './mobile-qa.css';
import './demo-mode.css';
import { demoFarmers, potentialBenefits, runWorkflow } from './orchestrator.js';
import { auditEvent, createLocalRateLimiter } from './security.js';
let farmer = demoFarmers.ramesh; let degraded = false; let offline = false;
const $ = s => document.querySelector(s);
const cachedProfile = (() => { try { return JSON.parse(localStorage.getItem('kisan-sathi-demo-profile') || 'null'); } catch { return null; } })();
if (cachedProfile) farmer = demoFarmers[cachedProfile] || farmer;
const toast = message => { const t = $('#toast'); t.textContent = message; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3300); };
const humanHandoffMarkup = () => `<p class="kicker">HUMAN SUPPORT HANDOFF</p><h2>Talk to a support person before raising a grievance.</h2><p class="lead">Your bank verification is still with the verification authority. A support person can help if that status does not change after a reasonable wait.</p><section class="handoff-note"><h3>What to keep ready</h3><p>Your PM-KISAN application reference and the date you last checked. This demo does not collect either item and no grievance has been submitted.</p></section><div class="dialog-actions"><button class="primary" id="handoff-understood">I understand</button></div>`;
const statusMarkup = workflow => { const { status, routing } = workflow; const stages = status.stages.map(([name, state]) => `<li class="${state}"><span>${state === 'complete' ? '✓' : state === 'current' ? '!' : '○'}</span><b>${name}</b><small>${state === 'complete' ? 'Completed' : state === 'current' ? 'Waiting for verification' : 'Starts after verification'}</small></li>`).join(''); return `<p class="kicker">${workflow.degraded ? 'LAST AVAILABLE STATUS · ' : ''}${status.service} · ${status.applicationId}</p>${workflow.degraded ? '<div class="outage"><b>Service temporarily unavailable</b><span>Showing your last available status from 14 minutes ago. We’ll retry automatically.</span></div>' : ''}<h2>Your payment is pending.</h2><p class="lead">We found the reason, so you don’t need to start a grievance.</p><section class="four"><div><span>01</span><h3>What happened?</h3><p>${status.issue}.</p></div><div><span>02</span><h3>Why?</h3><p>Your registration, e-KYC and land checks have passed. This external verification has not finished.</p></div><div><span>03</span><h3>Do I need to do anything?</h3><p><b>🟢 ${status.citizenAction}.</b> The next move belongs to the ${status.owner.toLowerCase()}.</p></div><div><span>04</span><h3>What happens next?</h3><p>${status.next}</p></div></section><section class="timeline"><h3>Your PM-KISAN journey</h3><ol>${stages}</ol></section><div class="source">Source: ${status.source} · Updated ${status.updatedAt}</div><div class="dialog-actions"><button class="primary" id="understood">I understand what’s next</button><button class="secondary" id="grievance">Raise a grievance anyway</button></div><details><summary>How did Kisan Sathi decide this?</summary><p>It recognised a payment issue from your words, routed it to PM-KISAN, then checked the service adapter’s synthetic status. AI did not determine or invent your payment status.</p><code>Intent: ${routing.intent} · Confidence: ${routing.confidence}</code></details>`; };
const benefitsMarkup = () => `<p class="kicker">POTENTIAL BENEFITS</p><h2>Relevant paths, without false promises.</h2><p class="lead">These suggestions use your synthetic demo farm profile. They are not an eligibility decision.</p><div class="benefit-list">${potentialBenefits(farmer).map(b => `<article><span>${b.tag}</span><h3>${b.name}</h3><p>${b.detail}</p><small><b>Why am I seeing this?</b> ${b.reason}</small><footer>${b.certainty} →</footer></article>`).join('')}</div>`;
function open(content) { $('#dialog-body').innerHTML = content; $('#journey-dialog').showModal(); }
function processInput(input) { const workflow = runWorkflow(input, { degraded }); if (workflow.type === 'payment-status') open(statusMarkup(workflow)); else if (workflow.type === 'clarify') open(`<p class="kicker">LET’S GET THIS RIGHT</p><h2>I want to make sure I help with the right thing.</h2><p class="lead">Choose the closest topic. You can always change it.</p><div class="choices">${workflow.choices.map(c => `<button data-clarify-choice="${c}">${c}</button>`).join('')}</div><p class="source">No status was checked. Kisan Sathi does not guess citizen records.</p>`); else open(`<p class="kicker">RIGHT DIRECTION, SAFE HANDOFF</p><h2>${workflow.message}</h2><p class="lead">We only claim a service outcome when a verified workflow supports it. For this prototype, PM-KISAN has the complete implemented journey.</p><div class="dialog-actions"><button class="secondary" id="handoff-understood">Back to home</button></div>`); }
$('#ask').onclick = () => processInput($('#question').value || 'Mera PM-KISAN ka paisa nahi aaya');
$('#question').addEventListener('keydown', e => { if (e.key === 'Enter') processInput(e.currentTarget.value); });
document.querySelectorAll('[data-query]').forEach(b => b.onclick = () => { $('#question').value = b.dataset.query; processInput(b.dataset.query); });
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => open(b.dataset.open === 'status' ? statusMarkup(runWorkflow('mera paisa nahi aaya', { degraded })) : benefitsMarkup()));
document.querySelectorAll('.close').forEach(b => b.onclick = () => b.closest('dialog').close());
$('#about-demo').onclick = () => $('#demo-dialog').showModal(); document.querySelector('[data-close]').onclick = () => $('#demo-dialog').close();
$('#journey-dialog').addEventListener('click', e => {
  if (e.target.id === 'understood' || e.target.id === 'handoff-understood') { e.currentTarget.close(); toast('You’re all set. We’ll keep this journey clear for you.'); }
  if (e.target.id === 'grievance') open(humanHandoffMarkup());
  const choice = e.target.dataset.clarifyChoice;
  if (choice === 'Payment' || choice === 'Application') processInput('Mera PM-KISAN ka paisa nahi aaya');
  if (choice === 'Loan') processInput('Mujhe loan chahiye');
  if (choice === 'Crop issue') processInput('Meri fasal mein keede hain');
  if (choice === 'Something else') { e.currentTarget.close(); $('#question').focus(); }
});
$('#degraded').onchange = e => { degraded = e.target.checked; toast(degraded ? 'PM-KISAN outage simulated. Cached status remains available.' : 'PM-KISAN demo service restored.'); };
$('#reset').onclick = () => { $('#question').value = ''; degraded = false; $('#degraded').checked = false; toast('Demo reset to the default safe state.'); };
$('#lite-toggle').onclick = e => { const on = !document.body.classList.toggle('lite-mode'); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.querySelector('span').textContent = on ? 'On' : 'Off'; toast(on ? 'Lite mode is on: reduced effects and lighter UI.' : 'Lite mode is off.'); };
$('#voice').onclick = () => toast('Voice input is optional. Type or tap a suggested question to continue.');
$('#persona-button').onclick = () => { farmer = farmer === demoFarmers.ramesh ? demoFarmers.kavita : demoFarmers.ramesh; $('#farmer-name').textContent = farmer.name.split(' ')[0]; $('#farm-meta').textContent = `${farmer.location} · ${farmer.land} · ${farmer.crops}`; $('#persona-button').textContent = farmer.initials; try { localStorage.setItem('kisan-sathi-demo-profile', farmer === demoFarmers.ramesh ? 'ramesh' : 'kavita'); } catch { /* Profile cache is optional in storage-restricted browsers. */ } toast(`Switched to synthetic profile: ${farmer.name}.`); };
document.querySelector('[data-focus-ask]').onclick = () => { $('#question').focus(); window.scrollTo({ top: 230, behavior: 'smooth' }); };

const offlineBanner = document.createElement('aside');
offlineBanner.className = 'offline-banner';
offlineBanner.hidden = true;
offlineBanner.setAttribute('role', 'status');
offlineBanner.innerHTML = '<b>◌ You’re offline.</b><span>Your last available farm information is still here. Messages will be queued until you reconnect.</span>';
document.querySelector('main').before(offlineBanner);
const offlineControl = document.createElement('label');
offlineControl.innerHTML = '<input type="checkbox" id="offline"> Simulate offline';
document.querySelector('.demo-dock').insertBefore(offlineControl, $('#reset'));
const deliveredProcessInput = processInput;
processInput = input => {
  if (!offline) return deliveredProcessInput(input);
  try {
    const queue = JSON.parse(localStorage.getItem('kisan-sathi-demo-queue') || '[]');
    queue.push({ message: input, queuedAt: 'demo-session' });
    localStorage.setItem('kisan-sathi-demo-queue', JSON.stringify(queue));
  } catch { /* Queuing is optional in storage-restricted browsers. */ }
  toast('You’re offline. Your message was queued; your last farm information remains available.');
};
$('#offline').onchange = e => {
  offline = e.target.checked;
  offlineBanner.hidden = !offline;
  toast(offline ? 'Offline simulation on. New messages will be queued locally.' : 'You’re back online. Queued messages remain a demo-only local record.');
};
$('#reset').addEventListener('click', () => {
  offline = false;
  $('#offline').checked = false;
  offlineBanner.hidden = true;
  try { localStorage.removeItem('kisan-sathi-demo-queue'); } catch { /* No local queue to remove. */ }
});

const acceptCitizenRequest = createLocalRateLimiter();
const safeProcessInput = processInput;
processInput = input => {
  if (!acceptCitizenRequest()) {
    auditEvent('request-limited');
    return toast('Please wait a moment before sending another request.');
  }
  auditEvent('citizen-request-started');
  return safeProcessInput(input);
};

const profileChips = document.createElement('div');
profileChips.className = 'profile-chips';
profileChips.setAttribute('aria-label', 'Synthetic farmer profile');
profileChips.innerHTML = '<span>Small farmer</span><span>Irrigation: yes</span><span>Age 42</span>';
$('#farm-meta').after(profileChips);
const quickActions = document.querySelector('.quick-asks');
quickActions.insertAdjacentHTML('beforeend', '<button data-home-benefits>🏛 Benefits</button><button data-home-status>📋 Applications</button><button data-help>🧑‍🌾 Get help</button>');
document.querySelector('[data-home-benefits]').onclick = () => open(benefitsMarkup());
document.querySelector('[data-home-status]').onclick = () => open(statusMarkup(runWorkflow('mera paisa nahi aaya', { degraded })));
document.querySelector('[data-help]').onclick = () => open('<p class="kicker">GET HELP</p><h2>You should not have to guess.</h2><p class="lead">For a request that Kisan Sathi cannot verify safely, we would offer a human support handoff. No grievance or personal record is created in this demo.</p><button class="primary" id="help-back">Back to home</button>');
$('#journey-dialog').addEventListener('click', e => { if (e.target.id === 'help-back') e.currentTarget.close(); });

const saverStatus = document.createElement('p');
saverStatus.className = 'saver-status';
saverStatus.hidden = true;
saverStatus.innerHTML = '<b>⚡ Data saver on</b><span>Cached farm profile · reduced effects · lightweight responses</span>';
document.querySelector('.ask-panel').append(saverStatus);
$('#lite-toggle').addEventListener('click', () => {
  const on = document.body.classList.contains('lite-mode');
  saverStatus.hidden = !on;
});

const demoStart = document.createElement('dialog');
demoStart.className = 'demo-start';
demoStart.setAttribute('aria-labelledby', 'demo-start-title');
demoStart.innerHTML = '<div class="demo-start-mark">⌁</div><p class="kicker">KISAN SATHI · DEMO MODE</p><h2 id="demo-start-title">A clearer path to public services.</h2><p>Explore a complete PM-KISAN journey with Ramesh Patil, a synthetic farmer from Nashik.</p><ul><li>Synthetic farmer profile</li><li>No login or personal data</li><li>Not an official government service</li></ul><button class="primary" id="enter-demo">Enter demo →</button>';
document.body.append(demoStart);
demoStart.showModal();
document.querySelector('#enter-demo').onclick = () => {
  demoStart.close();
  toast('Demo mode started with synthetic farmer data.');
};
