import './style.css'; import './overrides.css'; import './lite.css'; import './resilience.css'; import './mobile-qa.css'; import './demo-mode.css';
import { demoFarmers, potentialBenefits, runWorkflow } from './orchestrator.js';
import { auditEvent, createLocalRateLimiter } from './security.js';
import { t, SUPPORTED_LANGUAGES, speechReply } from './i18n.js';
import { VoiceService, createBrowserSpeechFallback } from './voiceService.js';

const $ = selector => document.querySelector(selector);
let farmer = demoFarmers.ramesh, degraded = false, language = localStorage.getItem('kisan-sathi-language') || 'en', currentWorkflow = null, recorder, stream, recordedChunks = [], playingAudio;
const voice = new VoiceService(), rateLimit = createLocalRateLimiter();
const toast = message => { const node = $('#toast'); node.textContent = message; node.classList.add('show'); setTimeout(() => node.classList.remove('show'), 3300); };
const tr = key => t(language, key);
function setVoiceState(key = '') { $('#voice-state').textContent = key ? tr(key) : ''; $('#voice').classList.toggle('is-listening', key === 'listening'); $('#voice').setAttribute('aria-label', key === 'listening' ? tr('stop') : tr('speak')); }
function localizePage() {
  document.documentElement.lang = language === 'hinglish' ? 'hi-Latn' : language;
  document.querySelectorAll('[data-i18n]').forEach(node => node.textContent = tr(node.dataset.i18n));
  $('#question').placeholder = tr('placeholder'); $('#language-select').value = language;
  $('#voice').setAttribute('aria-label', tr('speak'));
  if ($('#journey-dialog').open && currentWorkflow) renderWorkflow(currentWorkflow);
}
function paymentMarkup(workflow) {
  const { status, routing } = workflow; const stages = status.stages.map(([name, state]) => `<li class="${state}"><span>${state === 'complete' ? '✓' : state === 'current' ? '!' : '○'}</span><b>${name}</b><small>${state === 'complete' ? 'Completed' : state === 'current' ? 'Waiting for verification' : 'Starts after verification'}</small></li>`).join('');
  return `<p class="kicker">${workflow.degraded ? 'LAST AVAILABLE STATUS · ' : ''}${status.service} · ${status.applicationId}</p>${workflow.degraded ? '<div class="outage"><b>Service temporarily unavailable</b><span>Showing your last available status from 14 minutes ago.</span></div>' : ''}<h2>${tr('paymentPending')}</h2><p class="lead">${tr('foundReason')}</p><section class="four"><div><span>01</span><h3>${tr('happened')}</h3><p>${status.issue}.</p></div><div><span>02</span><h3>${tr('why')}</h3><p>${language === 'hinglish' ? 'Registration, e-KYC aur land checks pass hain. Bank verification abhi complete nahi hua hai.' : 'Registration, e-KYC and land checks have passed. This external verification has not finished.'}</p></div><div><span>03</span><h3>${tr('action')}</h3><p><b>🟢 ${status.citizenAction}.</b> The next move belongs to the ${status.owner.toLowerCase()}.</p></div><div><span>04</span><h3>${tr('whatNext')}</h3><p>${status.next}</p></div></section><section class="timeline"><h3>Your PM-KISAN journey</h3><ol>${stages}</ol></section><div class="source">Source: ${status.source} · Updated ${status.updatedAt}</div><div class="dialog-actions"><button class="primary" id="listen-answer">🔊 ${tr('speakAnswer')}</button><button class="secondary" id="understood">I understand what’s next</button></div><details><summary>How did Kisan Sathi decide this?</summary><p>It recognised a payment issue, then checked deterministic synthetic service data. Voice and AI cannot determine or change your payment status.</p><code>Intent: ${routing.intent} · Confidence: ${routing.confidence}</code></details>`;
}
function benefitsMarkup() { return `<p class="kicker">POTENTIAL BENEFITS</p><h2>${tr('benefits')}</h2><p class="lead">${tr('benefitsLead')}</p><div class="benefit-list">${potentialBenefits(farmer).map(item => `<article><span>${item.tag}</span><h3>${item.name}</h3><p>${item.detail}</p><small><b>Why am I seeing this?</b> ${item.reason}</small><footer>${item.certainty} →</footer></article>`).join('')}</div>`; }
function open(markup) { $('#dialog-body').innerHTML = markup; if (!$('#journey-dialog').open) $('#journey-dialog').showModal(); }
function renderWorkflow(workflow) { currentWorkflow = workflow; if (workflow.type === 'payment-status') open(paymentMarkup(workflow)); else if (workflow.type === 'clarify') open(`<p class="kicker">LET’S GET THIS RIGHT</p><h2>I want to make sure I help with the right thing.</h2><p class="lead">Type or try a more specific question. No status was checked.</p>`); else open(`<p class="kicker">SAFE HANDOFF</p><h2>${workflow.message}</h2><p class="lead">PM-KISAN is the complete service journey in this demonstration.</p>`); }
function processInput(input) { if (!rateLimit()) return toast('Please wait a moment before sending another request.'); auditEvent('citizen-request-started'); renderWorkflow(runWorkflow(input, { degraded })); }
async function toggleRecording() {
  if (recorder?.state === 'recording') { recorder.stop(); return; }
  if (!voice.isRecordingSupported()) { setVoiceState('unsupported'); return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true }); recordedChunks = []; recorder = new MediaRecorder(stream);
    recorder.ondataavailable = event => { if (event.data.size) recordedChunks.push(event.data); };
    recorder.onstop = async () => { stream.getTracks().forEach(track => track.stop()); setVoiceState('understanding'); try { const transcript = await voice.transcribe(new Blob(recordedChunks, { type: recorder.mimeType || 'audio/webm' }), language); $('#question').value = transcript; setVoiceState(); processInput(transcript); } catch { setVoiceState('voiceError'); } };
    recorder.start(); setVoiceState('listening');
  } catch (error) { setVoiceState(error.name === 'NotAllowedError' ? 'permission' : 'voiceError'); }
}
async function speakAnswer() {
  const text = speechReply(language); if (playingAudio) { playingAudio.pause(); playingAudio = null; toast(tr('stopAudio')); return; }
  setVoiceState('speaking');
  try { const blob = await voice.speak(text, language); playingAudio = new Audio(URL.createObjectURL(blob)); playingAudio.onended = () => { URL.revokeObjectURL(playingAudio.src); playingAudio = null; setVoiceState(); }; await playingAudio.play(); }
  catch { const fallback = createBrowserSpeechFallback(text, language); if (!fallback) { setVoiceState('voiceError'); return; } fallback.onend = () => setVoiceState(); speechSynthesis.cancel(); speechSynthesis.speak(fallback); }
}

$('#language-select').addEventListener('change', event => { language = event.target.value; localStorage.setItem('kisan-sathi-language', language); localizePage(); toast(`${SUPPORTED_LANGUAGES[language]} selected. Your current service state is unchanged.`); });
$('#ask').onclick = () => processInput($('#question').value || 'Mera PM-KISAN ka paisa nahi aaya'); $('#question').addEventListener('keydown', event => { if (event.key === 'Enter') processInput(event.currentTarget.value); }); $('#voice').onclick = toggleRecording;
document.querySelectorAll('[data-query]').forEach(button => button.onclick = () => { $('#question').value = button.dataset.query; processInput(button.dataset.query); }); document.querySelectorAll('[data-open]').forEach(button => button.onclick = () => button.dataset.open === 'status' ? renderWorkflow(runWorkflow('mera paisa nahi aaya', { degraded })) : open(benefitsMarkup())); document.querySelectorAll('.close').forEach(button => button.onclick = () => button.closest('dialog').close());
$('#journey-dialog').addEventListener('click', event => { if (event.target.id === 'listen-answer') speakAnswer(); if (event.target.id === 'understood') { event.currentTarget.close(); toast('You’re all set.'); } }); $('#about-demo').onclick = () => $('#demo-dialog').showModal(); $('[data-close]').onclick = () => $('#demo-dialog').close();
$('#degraded').onchange = event => { degraded = event.target.checked; toast(degraded ? 'PM-KISAN outage simulated. Cached status remains available.' : 'PM-KISAN demo service restored.'); }; $('#reset').onclick = () => { $('#question').value = ''; degraded = false; $('#degraded').checked = false; currentWorkflow = null; toast('Demo reset to the default safe state.'); };
$('#lite-toggle').onclick = event => { const on = !document.body.classList.toggle('lite-mode'); event.currentTarget.setAttribute('aria-pressed', on); event.currentTarget.querySelector('em').textContent = tr(on ? 'on' : 'off'); };
$('#persona-button').onclick = () => { farmer = farmer === demoFarmers.ramesh ? demoFarmers.kavita : demoFarmers.ramesh; $('#farmer-name').textContent = farmer.name.split(' ')[0]; $('#farm-meta').textContent = `${farmer.location} · ${farmer.land} · ${farmer.crops}`; $('#persona-button').textContent = farmer.initials; }; $('[data-focus-ask]').onclick = () => $('#question').focus();
localizePage();
