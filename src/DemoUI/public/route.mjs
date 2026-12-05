const byId = id => document.getElementById(id);
const names = ['Checkout', 'Payment', 'Risk', 'Notification'];
const logBuffers = [[], [], [], [], []];
const logOpen = new Set([1, 2, 3]);

let gitSha = '';
export function setGitSha(value) {
  gitSha = /^[a-f0-9]{40,64}$/.test(value || '') ? value : '';
  document.querySelectorAll('.repo-revision').forEach(label => {
    label.textContent = gitSha ? `SHA ${gitSha.slice(0, 7)}` : 'SHA unavailable';
    label.title = gitSha;
  });
}
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const money = value => `AUD ${Number(value).toFixed(2)}`;
function checkout(outcome, state, detail) {
  const data = outcome?.data;
  const failed = state.includes('route-failed') || Boolean(outcome?.error);
  const review = data?.riskDecision === 'review';
  const versions = [0, 1, 2].map(index => Boolean(outcome?.trace?.[index]?.isV2));
  const [paymentV2, riskV2, notificationV2] = versions;
  const bits = versions.map(value => value ? '1' : '0').join('');
  return `<div class="store-brand">NORTH<span> / Everyday essentials</span></div>
    <h3 class="checkout-title">${failed ? 'Checkout interrupted' : data ? review ? 'One more step' : 'Payment approved' : 'Your checkout'}</h3>
    <div class="basket-item"><span class="product-art" aria-hidden="true">◒</span><div><strong>Everyday carry bag</strong><small>Sand · Quantity 1</small></div></div>
    ${data ? `<div class="receipt-versions" aria-label="Actual service versions">${['Payment','Risk','Notification'].map((name,index)=>`<span class="${versions[index] ? 'version-new' : ''}">${name} V${versions[index] ? '2' : '1'}</span>`).join('')}<small>Evaluated ${bits}</small></div>
    <section class="receipt-payment ${paymentV2 ? 'payment-upgraded' : 'payment-standard'}"><div class="receipt-label">PAYMENT</div>
      ${paymentV2 ? `<div class="discount-ticket"><span>✦</span><div><strong>50% OFF</strong><small>processing fee</small></div><b>−${money(data.feeDiscount)}</b></div>` : '<div class="standard-fee-heading">Standard checkout</div>'}
      <dl class="response-money"><div><dt>Subtotal</dt><dd>${money(data.amount)}</dd></div><div><dt>Processing fee</dt><dd>${paymentV2 ? `<del>${money(data.standardFee)}</del> ` : ''}${money(data.fee)}</dd></div><div><dt>${failed ? 'Calculated total' : 'Total'}</dt><dd>${money(data.total)}</dd></div></dl>
    </section>
    <section class="receipt-risk ${failed ? 'risk-error' : riskV2 ? review ? 'risk-review' : 'risk-checked' : 'risk-baseline'}"><span class="decision-icon">${failed ? '!' : riskV2 ? review ? '◷' : '◇' : '✓'}</span><div><div class="receipt-label">RISK</div><strong>${failed ? 'Checkout could not complete' : riskV2 ? review ? 'Payment under review' : 'Adaptive check passed' : 'Payment approved'}</strong><small>${escape(failed ? outcome.error : data.riskPolicy)}</small></div></section>
    <section class="notification-card ${notificationV2 ? 'notification-rich' : 'notification-basic'}"><div class="receipt-label">${failed ? '⚠ NOTIFICATION STATUS' : notificationV2 ? '✉ DETAILED RECEIPT' : 'NOTIFICATION'}</div>
      ${notificationV2 && !failed ? `<div class="receipt-envelope">✉</div><strong>Your payment summary</strong><div class="receipt-mini-grid"><div><span>Amount</span><b>${money(data.amount)}</b></div><div><span>Savings</span><b>${money(data.feeDiscount)}</b></div><div><span>Total</span><b>${money(data.total)}</b></div></div>` : ''}
      <p>${escape(data.notification)}</p>
    </section>` : `<div class="checkout-status ${failed ? 'is-error' : ''}"><strong>${failed ? '⚠ Checkout unavailable' : 'Ready when you are'}</strong><span>${escape(failed ? detail : 'Place an order to see the API result here.')}</span></div>`}`;
}
function logContent(index) {
  return logBuffers[index].map(entry => `<span class="log-line ${entry.level === 'error' ? 'log-error' : ''}">${escape(entry.text)}</span>`).join('') || 'Waiting for requests…';
}
function serviceLogs(index) {
  if (index < 1 || index > 3) return '';
  return `<details class="service-logs" ${logOpen.has(index) ? 'open' : ''}><summary>Application logs</summary><pre data-log="${index}">${logContent(index)}</pre></details>`;
}
function node(index, state = 'waiting', detail = 'Waiting') {
  if (index === 0) return `<article class="route-node phone" data-hop="0"><div class="phone-status"><span>9:41</span><span class="dynamic-island"></span><span>▴ ▰</span></div><div class="phone-screen"><div id="mobile-result" hidden></div></div><div class="home-indicator"></div></article>`;
  return `<article class="route-node ${state}" data-hop="${index}"><strong>${names[index]}</strong><div class="route-track"><span class="route-packet"></span><span class="route-branch default-branch">V1</span><span class="route-branch v2-branch">V2</span></div><span class="route-detail">${escape(detail)}</span><code class="repo-revision" title="${gitSha}">${gitSha ? `SHA ${gitSha.slice(0, 7)}` : 'SHA unavailable'}</code>${serviceLogs(index)}</article>`;
}
function mobileResult(outcome, state, detail = '') {
  byId('web-ui-controls').hidden = true;
  const screen = byId('mobile-result');
  screen.hidden = false;
  screen.className = 'checkout-result';
  screen.innerHTML = checkout(outcome, state, detail);
  byId('route-flow').querySelector('.phone-screen').scrollTop = 0;
}
function drawConnections() {
  const flow = byId('route-flow');
  const origin = flow.getBoundingClientRect();
  const box = element => {
    const r = element.getBoundingClientRect();
    return {left:r.left-origin.left, right:r.right-origin.left, y:r.top-origin.top+r.height/2};
  };
  const nodes = [...flow.querySelectorAll('[data-hop]')];
  const svg = flow.querySelector('.route-connections');
  if (!svg) return;
  svg.setAttribute('viewBox', `0 0 ${flow.clientWidth} ${flow.clientHeight}`);
  const branch = node => box(node.querySelector(node.classList.contains('selected-v2') ? '.v2-branch' : '.default-branch'));
  flow.querySelectorAll('.route-arrow').forEach((connection, index) => {
    const from = box(nodes[index]);
    const to = box(nodes[index+1]);
    const startY = index ? branch(nodes[index]).y : from.y;
    const endY = branch(nodes[index+1]).y;
    const startX = from.right;
    const endX = to.left;
    const middle = (startX+endX)/2;
    connection.querySelector('.outbound-arrow').setAttribute('d', `M ${startX} ${startY} C ${middle} ${startY}, ${middle} ${endY}, ${endX} ${endY}`);
    const returnY = box(nodes[index+1].querySelector('.service-logs')).y;
    const previousY = index ? box(nodes[index].querySelector('.service-logs')).y : returnY;
    connection.querySelector('.inbound-arrow').setAttribute('d', `M ${endX} ${returnY} C ${middle} ${returnY}, ${middle} ${previousY}, ${startX} ${previousY}`);
  });
}
export function resetRoute(pending = false) {
  if (pending) logBuffers.forEach(buffer => { buffer.length = 0; });
  const controls = byId('web-ui-controls');
  byId('route-flow').innerHTML = names.map((_, index) => `${index ? '' : ''}${node(index)}`).join('');
  if (controls) {
    controls.hidden = false;
    byId('route-flow').querySelector('.phone-screen').prepend(controls);
  }
  byId('route-flow').insertAdjacentHTML('beforeend', `<svg class="route-connections" ${pending ? '' : 'hidden'} aria-hidden="true"><defs><marker id="route-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/></marker></defs>${[0,1,2].map(() => '<g class="route-arrow"><path class="outbound-arrow"/><path class="inbound-arrow"/></g>').join('')}</svg>`);
  drawConnections();
  byId('route-status').textContent = pending ? 'Sending your order…' : 'Place an order to follow its journey.';
  if (pending) byId('route-flow').querySelector('[data-hop="0"]').classList.add('active');
}
export function failRoute(message) {
  byId('route-status').textContent = 'Request failed · reset to try again';
  mobileResult(null, 'route-failed', message);
}
export async function replayRoute(result) {
  resetRoute();
  byId('route-flow').querySelector('.route-connections').removeAttribute('hidden');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flow = byId('route-flow');
  // Replay the returned trace: outbound through each service, then back to the phone.
  for (const index of [0, 1, 2, 3]) {
    const step = index ? result.trace[index - 1] : null;
    const target = flow.querySelector(`[data-hop="${index}"]`);
    if (index) target.outerHTML = node(index, `${step?.isV2 ? 'selected-v2' : 'selected-default'} active`, '');
    else target.classList.add('active');
    drawConnections();
    byId('route-status').textContent = index ? `Request → ${names[index]}` : 'Request leaves the phone';
    if (index) flow.querySelectorAll('.route-arrow')[index - 1].querySelector('.outbound-arrow').classList.add('traversed', 'travelling');
    if (!reduced) await pause(280);
    flow.querySelector(`[data-hop="${index}"]`).classList.remove('active');
    flow.querySelectorAll('.route-arrow .travelling').forEach(arrow => arrow.classList.remove('travelling'));
  }
  for (const index of [2, 1, 0]) {
    const arrow = flow.querySelectorAll('.route-arrow')[index].querySelector('.inbound-arrow');
    arrow.classList.add('traversed', 'travelling', 'returning');
    byId('route-status').textContent = index ? `Response ← ${names[index]}` : 'Response returns to the phone';
    if (!reduced) await pause(280);
    arrow.classList.remove('travelling');
  }
  mobileResult(result, result.error ? 'route-failed' : 'route-complete');
  byId('route-status').textContent = result.error ? 'Checkout interrupted · reset to try again' : 'Response received · reset for another checkout';
}

// Keep log buffers separate from the replay so animation never discards incoming events.
const flow = byId('route-flow');
new ResizeObserver(drawConnections).observe(flow);
flow.addEventListener('toggle', event => {
  if (!event.target.matches('.service-logs')) return;
  drawConnections();
  const index = Number(event.target.closest('[data-hop]').dataset.hop);
  if (event.target.open) logOpen.add(index); else logOpen.delete(index);
}, true);
for (const [offset, service] of ['payment', 'risk', 'notification'].entries()) {
  const index = offset + 1;
  const stream = new EventSource(`/api/logs/${service}`);
  stream.onmessage = event => {
    const entry = JSON.parse(event.data);
    logBuffers[index].push({level: entry.level, text: `${new Date(entry.time).toLocaleTimeString()} [${entry.requestId}] ${entry.message}`});
    if (logBuffers[index].length > 100) logBuffers[index].shift();
    const output = flow.querySelector(`[data-log="${index}"]`);
    if (output) { output.innerHTML = logContent(index); output.scrollTop = output.scrollHeight; }
  };
  window.addEventListener('pagehide', () => stream.close(), {once: true});
}
