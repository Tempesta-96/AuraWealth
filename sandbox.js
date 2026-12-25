/* Public browser sandbox. No credentials, network requests or persistent storage. */
const AuraSandbox = (() => {
  'use strict';
  const initialState = () => ({profile: 'alice', reviews: {ben: {status: 'pending', reason: ''}}, chats: {alice: [], ben: []}});
  const validProfile = (key) => ['alice', 'ben'].includes(key);
  function requestReview(state, key) {
    if (!validProfile(key)) throw new Error('Choose a demo profile.');
    if (state.reviews[key]?.status === 'pending') throw new Error('A review is already pending.');
    state.reviews[key] = {status: 'pending', reason: ''};
    return state.reviews[key];
  }
  function decideReview(state, key, decision, reason) {
    if (!validProfile(key) || state.reviews[key]?.status !== 'pending') throw new Error('This review is no longer pending.');
    if (!['approved', 'rejected'].includes(decision) || typeof reason !== 'string' || !reason.trim() || reason.trim().length > 1000) throw new Error('Choose a decision and enter a reason (1–1,000 characters).');
    state.reviews[key] = {status: decision, reason: reason.trim()};
    return state.reviews[key];
  }
  function route(hash) {
    const [page, profile] = String(hash || '').replace(/^#/, '').split('/');
    return {page: ['client', 'advisor', 'playground', 'engineering'].includes(page) ? page : 'home', profile: validProfile(profile) ? profile : null};
  }
  function money(value) { return 'S$' + Number(value).toLocaleString('en-SG', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return {initialState, validProfile, requestReview, decideReview, route, money, escape};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = AuraSandbox;
if (typeof document !== 'undefined') {
  const {initialState, validProfile, requestReview, decideReview, route, money, escape: esc} = AuraSandbox;
  const profiles = window.AURA_PROFILES;
  let state = initialState();
  const $ = id => document.getElementById(id);
  const html = (id, markup) => { $(id).innerHTML = markup; };
  const pill = (status, type='decision') => `<span class="${type}-pill ${esc(status.toLowerCase())}">${esc(status)}</span>`;
  function bar(label, value, right, detail='') {
    const width = Math.max(0, Math.min(100, Number(value) || 0));
    return `<div class="bar-row"><div class="row-label"><strong>${esc(label)}</strong><span>${esc(right)}</span></div><div class="track" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${width}" aria-valuemin="0" aria-valuemax="100"><i style="width:${width}%"></i></div>${detail ? `<small class="muted">${esc(detail)}</small>` : ''}</div>`;
  }
  function table(columns, rows) {
    return `<div class="table-wrap"><table><thead><tr>${columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function riskView(risk) {
    return `<div class="risk-score">${esc(risk.score)}/100 <small>${pill(risk.level, 'risk')}</small></div><ul class="risk-list">${risk.reasons.map(reason=>`<li>${esc(reason)}</li>`).join('')}</ul><details><summary>Risk score breakdown</summary>${Object.entries(risk.components).map(([key,val])=>`<div class="row-label"><span>${esc(key.replaceAll('_',' '))}</span><b>${esc(val)}</b></div>`).join('')}<p class="small muted">${esc(risk.method)}</p></details>`;
  }
  function renderClient() {
    const profile = profiles[state.profile], p = profile.portfolio;
    $('profile-select').value = state.profile;
    $('client-title').textContent = `Your wealth overview · ${profile.name}`;
    $('client-description').textContent = profile.description;
    html('client-metrics', [['Net worth',p.net_worth],['Total assets',p.assets],['Liabilities',p.liabilities]].map(([label,value])=>`<div class="metric"><span>${label} · SGD</span><strong>${money(value)}</strong></div>`).join(''));
    html('client-allocation', p.allocation.map(a=>bar(a.asset_class,a.weight_pct,`${a.weight_pct}%`,money(a.value))).join(''));
    html('client-goals', p.goals.map(g=>bar(g.name,g.progress_pct,`${g.progress_pct}%`,`${money(g.saved)} saved of ${money(g.target)} target`)).join(''));
    html('client-risk',riskView(profile.risk));
    html('client-holdings',table(['Holding','Asset class','Value (SGD)'],p.holdings.map(h=>[h.symbol,h.asset_class,money(h.value)])));
    const review=state.reviews[state.profile];
    html('client-review', review ? `<p>${pill(review.status)} ${review.reason ? esc(review.reason) : 'Awaiting a human decision.'}</p>` : '<p>No review requested yet.</p>');
    $('request-review').disabled = review?.status === 'pending';
    $('request-review').textContent = review?.status === 'pending' ? 'Review requested' : 'Request review';
    if (window.renderAuraChat) window.renderAuraChat(state);
  }
  function renderAdvisor() {
    const keys = Object.keys(profiles).sort((x,y)=>profiles[y].risk.score-profiles[x].risk.score);
    html('advisor-clients',keys.map(key=>{const p=profiles[key];return `<article class="card"><div class="advisor-head"><span class="profile-icon ${key==='alice'?'green':'blue'}">${key==='alice'?'AT':'BL'}</span><div><h3>${esc(p.name)}</h3><span class="muted small">${esc(p.role)} · ${money(p.portfolio.net_worth)}</span></div></div>${riskView(p.risk)}<button type="button" class="button secondary advisor-request" data-client="${key}" ${state.reviews[key]?.status==='pending'?'disabled':''}>Prepare review</button><a class="text-link" href="#client/${key}">View client ↗</a></article>`;}).join(''));
    const reviews=Object.entries(state.reviews);
    html('advisor-reviews',reviews.length ? reviews.map(([key,review])=>{
      const profile=profiles[key];
      return `<article class="card review-item"><div class="section-head"><h3>${esc(profile.name)} · allocation proposal</h3>${pill(review.status)}</div>${table(['Asset class','Current','Illustrative target','Difference'],profile.proposal.rows.map(r=>[r.asset_class,money(r.current_value),money(r.target_value),money(r.difference)]))}${review.status==='pending'?`<form class="review-form" data-client="${key}"><input name="reason" required maxlength="1000" placeholder="Reason for the decision" aria-label="Reason for ${esc(profile.name)}'s review"><button class="button primary" name="decision" value="approved">Approve</button><button class="button danger" name="decision" value="rejected">Reject</button><p class="small review-error" role="alert"></p></form>`:`<p><strong>Decision reason:</strong> ${esc(review.reason)}. No holdings changed.</p>`}</article>`;
    }).join('') : '<p class="card">No portfolio reviews yet. Prepare a review for a client above.</p>');
  }
  function navigate() {
    const target=route(location.hash);
    if (target.profile) state.profile=target.profile;
    document.querySelectorAll('.page').forEach(page=>page.hidden=page.id!==`page-${target.page}`);
    document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===target.page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(target.page==='client')renderClient();
    if(target.page==='advisor')renderAdvisor();
    if(target.page==='playground' && window.renderAuraPlayground)window.renderAuraPlayground();
    if(target.page==='engineering' && window.renderAuraEngineering)window.renderAuraEngineering();
    document.title = `${{home:'Wealth management, with clarity',client:'Client demo',advisor:'Advisor demo',playground:'AI Playground',engineering:'Engineering'}[target.page]} | AuraWealth`;
    window.scrollTo(0,0);
  }
  $('profile-select').addEventListener('change',e=>{if(validProfile(e.target.value))location.hash=`client/${e.target.value}`;});
  $('request-review').addEventListener('click',()=>{requestReview(state,state.profile);renderClient();});
  $('advisor-clients').addEventListener('click',e=>{const button=e.target.closest('.advisor-request');if(button){requestReview(state,button.dataset.client);renderAdvisor();}});
  $('advisor-reviews').addEventListener('submit',e=>{e.preventDefault();const form=e.target;try{decideReview(state,form.dataset.client,e.submitter?.value,form.elements.reason.value);renderAdvisor();}catch(error){form.querySelector('.review-error').textContent=error.message;}});
  document.querySelectorAll('.reset-demo').forEach(button=>button.addEventListener('click',()=>{const profile=state.profile;state=initialState();state.profile=profile;if(route(location.hash).page==='advisor')renderAdvisor();else renderClient();}));
  if(location.pathname.startsWith('/static/showcase/')) $('live-app-link').hidden=false;
  window.AuraShowcase = {getState:()=>state, renderClient, table, bar, esc, money};
  document.querySelector('.skip').addEventListener('click', e=>{e.preventDefault();$('main').focus();});
  window.addEventListener('hashchange',navigate);
  window.addEventListener('DOMContentLoaded',navigate);
}
