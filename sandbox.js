/* Public browser sandbox. No credentials, network requests or persistent storage. */
const AuraSandbox = (() => {
  'use strict';
  const initialState = () => ({profile: 'alice', reviews: {ben: {status: 'pending', reason: ''}}, chats: {alice: [], ben: []}, amounts: {alice: {}, ben: {}}});
  const validProfile = (key) => ['alice', 'ben'].includes(key);
  const round = (n, places=2) => Number(n.toFixed(places));
  function sliderSettings(base) {
    return {min:0, max:Math.max(100000, Math.ceil(base*3/50000)*50000), step:500};
  }
  function setAmount(state, key, symbol, value, profile) {
    if (!validProfile(key) || !profile) throw new Error('Choose a demo profile.');
    const base = symbol==='liabilities' ? profile.portfolio.liabilities : profile.portfolio.holdings.find(h=>h.symbol===symbol)?.value;
    if (base===undefined || value==='' || !Number.isFinite(Number(value))) throw new Error('Choose a valid amount.');
    const {max,step}=sliderSettings(base);
    const amount=Math.min(max,Math.max(0,Math.round(Number(value)/step)*step));
    if(amount===base) delete state.amounts[key][symbol]; else state.amounts[key][symbol]=amount;
    return amount;
  }
  function scenarioProfile(state, key, base) {
    const amounts=state.amounts[key];
    if(!Object.keys(amounts).length) return base;
    const holdings=base.portfolio.holdings.map(h=>({...h,value:amounts[h.symbol]??h.value,units:(amounts[h.symbol]??h.value)/h.price}));
    const assets=holdings.reduce((total,h)=>total+h.value,0);
    const liabilities=amounts.liabilities??base.portfolio.liabilities;
    const totals={}; for(const h of holdings) totals[h.asset_class]=(totals[h.asset_class]||0)+h.value;
    const allocation=Object.entries(totals).map(([asset_class,value])=>({asset_class,value,weight_pct:assets?round(100*value/assets):0}));
    const portfolio={...base.portfolio,holdings,assets,liabilities,net_worth:assets-liabilities,allocation};
    const rows=base.proposal.rows.map(r=>{const current_value=totals[r.asset_class]||0,target_value=round(assets*r.target_pct/100);return {...r,current_value,target_value,difference:round(target_value-current_value)};});
    return {...base,portfolio,risk:estimateRisk(portfolio),proposal:{...base.proposal,rows,assets}};
  }
  function estimateRisk(p) {
    const method='Weighted simulated portfolio rubric, not a prediction or suitability assessment.';
    if(p.assets<=0)return {level:'Unrated',score:null,components:{},reasons:['No portfolio assets to assess.'],method};
    const weights=Object.fromEntries(p.allocation.map(r=>[r.asset_class,r.value/p.assets]));
    const market=(weights.Equity||0)+(weights.Property||0), concentration=Math.max(...Object.values(weights)), leverage=p.liabilities/p.assets, cash=weights.Cash||0;
    const components={market_exposure:round(40*market),concentration:round(25*concentration),leverage:round(20*Math.min(leverage,1)),liquidity:round(15*Math.max(0,1-cash/.2))};
    const score=round(Object.values(components).reduce((a,b)=>a+b,0),1),reasons=[];
    if(market>=.6)reasons.push('Equity and property exposure is at least 60%.');
    if(concentration>=.5)reasons.push('One asset class accounts for at least half of assets.');
    if(leverage>=.25)reasons.push('Liabilities are at least 25% of assets.');
    if(cash<.1)reasons.push('Cash is below 10% of assets.');
    return {score,level:score>=60?'High':score>=35?'Moderate':'Low',components,reasons:reasons.length?reasons:['No major threshold breaches in this demonstration rubric.'],method};
  }
  function requestReview(state, key, proposal) {
    if (!validProfile(key)) throw new Error('Choose a demo profile.');
    if (state.reviews[key]?.status === 'pending') throw new Error('A review is already pending.');
    if(proposal && proposal.assets<=0) throw new Error('Add assets before requesting a review.');
    state.reviews[key] = {status: 'pending', reason: '', ...(proposal?{proposal}: {})};
    return state.reviews[key];
  }
  function decideReview(state, key, decision, reason) {
    if (!validProfile(key) || state.reviews[key]?.status !== 'pending') throw new Error('This review is no longer pending.');
    if (!['approved', 'rejected'].includes(decision) || typeof reason !== 'string' || !reason.trim() || reason.trim().length > 1000) throw new Error('Choose a decision and enter a reason (1–1,000 characters).');
    state.reviews[key] = {...state.reviews[key], status: decision, reason: reason.trim()};
    return state.reviews[key];
  }
  function route(hash) {
    const [page, profile] = String(hash || '').replace(/^#/, '').split('/');
    return {page: ['client', 'advisor', 'playground', 'engineering'].includes(page) ? page : 'home', profile: validProfile(profile) ? profile : null};
  }
  function money(value) { return 'S$' + Number(value).toLocaleString('en-SG', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return {initialState, validProfile, requestReview, decideReview, route, money, escape, sliderSettings, setAmount, scenarioProfile, estimateRisk};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = AuraSandbox;
if (typeof document !== 'undefined') {
  const {initialState, validProfile, requestReview, decideReview, route, money, escape: esc, sliderSettings, setAmount, scenarioProfile} = AuraSandbox;
  const profiles = window.AURA_PROFILES;
  let state = initialState();
  const $ = id => document.getElementById(id);
  const html = (id, markup) => { $(id).innerHTML = markup; };
  const pill = (status, type='decision') => `<span class="${type}-pill ${esc(status.toLowerCase())}">${esc(status)}</span>`;
  const current = key => scenarioProfile(state,key,profiles[key]);
  const changed = key => Object.keys(state.amounts[key]).length>0;
  const labels={Cash:'Cash',Equity:'Stocks / equity','Fixed income':'Bonds / fixed income',Property:'Property / REITs'};
  function sliderMarkup(key,prefix) {
    const p=current(key).portfolio, base=profiles[key].portfolio;
    const items=[...base.holdings.map(h=>({symbol:h.symbol,label:labels[h.asset_class]||h.asset_class,base:h.value,value:p.holdings.find(x=>x.symbol===h.symbol).value})),{symbol:'liabilities',label:'Liabilities / debt',base:base.liabilities,value:p.liabilities}];
    return items.map((h,i)=>{const id=`${prefix}-${i}`, {min,max,step}=sliderSettings(h.base);return `<div class="asset-slider"><div class="row-label"><label for="${id}">${esc(h.label)}</label><output for="${id}" id="${id}-amount">${money(h.value)}</output></div><input type="range" id="${id}" data-profile="${key}" data-symbol="${esc(h.symbol)}" min="${min}" max="${max}" step="${step}" value="${h.value}" aria-valuetext="${money(h.value)}"><div class="slider-scale"><span>S$0</span><span>${money(max).replace('.00','')}</span></div></div>`;}).join('');
  }
  function bar(label, value, right, detail='') {
    const width = Math.max(0, Math.min(100, Number(value) || 0));
    return `<div class="bar-row"><div class="row-label"><strong>${esc(label)}</strong><span>${esc(right)}</span></div><div class="track" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${width}" aria-valuemin="0" aria-valuemax="100"><i style="width:${width}%"></i></div>${detail ? `<small class="muted">${esc(detail)}</small>` : ''}</div>`;
  }
  function table(columns, rows) {
    return `<div class="table-wrap"><table><thead><tr>${columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function riskView(risk) {
    return `<div class="risk-score">${risk.score==null?'&mdash;':esc(risk.score)+'/100'} <small>${pill(risk.level, 'risk')}</small></div><ul class="risk-list">${risk.reasons.map(reason=>`<li>${esc(reason)}</li>`).join('')}</ul><details><summary>Risk score breakdown</summary>${Object.entries(risk.components||{}).map(([key,val])=>`<div class="row-label"><span>${esc(key.replaceAll('_',' '))}</span><b>${esc(val)}</b></div>`).join('')}<p class="small muted">${esc(risk.method)}</p></details>`;
  }
  function renderClient(rebuildSliders=true) {
    const profile = current(state.profile), p = profile.portfolio;
    $('profile-select').value = state.profile;
    $('client-title').textContent = `Your wealth overview · ${profile.name}`;
    $('client-description').textContent = profile.description;
    if(rebuildSliders)html('client-sliders',sliderMarkup(state.profile,'client-slider'));
    $('scenario-status').textContent=changed(state.profile)?'Custom scenario - calculated locally':'Original demo portfolio';
    $('reset-amounts').disabled=!changed(state.profile);
    html('client-metrics', [['Net worth',p.net_worth],['Total assets',p.assets],['Liabilities',p.liabilities]].map(([label,value])=>`<div class="metric"><span>${label} · SGD</span><strong>${money(value)}</strong></div>`).join(''));
    html('client-allocation', p.allocation.map(a=>bar(a.asset_class,a.weight_pct,`${a.weight_pct}%`,money(a.value))).join(''));
    html('client-goals', p.goals.map(g=>bar(g.name,g.progress_pct,`${g.progress_pct}%`,`${money(g.saved)} saved of ${money(g.target)} target`)).join(''));
    html('client-risk',riskView(profile.risk));
    html('client-holdings',table(['Holding','Asset class','Value (SGD)'],p.holdings.map(h=>[h.symbol,h.asset_class,money(h.value)])));
    const review=state.reviews[state.profile];
    html('client-review', review ? `<p>${pill(review.status)} ${review.reason ? esc(review.reason) : 'Awaiting a human decision.'}</p>` : '<p>No review requested yet.</p>');
    $('request-review').disabled = review?.status === 'pending'||p.assets<=0;
    $('request-review').textContent = review?.status === 'pending' ? 'Review requested' : p.assets<=0?'Add assets to request review':'Request review';
    if (window.renderAuraChat) window.renderAuraChat(state);
  }
  function renderAdvisor() {
    const keys = Object.keys(profiles).sort((x,y)=>(current(y).risk.score??-1)-(current(x).risk.score??-1));
    html('advisor-clients',keys.map(key=>{const p=current(key);return `<article class="card"><div class="advisor-head"><span class="profile-icon ${key==='alice'?'green':'blue'}">${key==='alice'?'AT':'BL'}</span><div><h3>${esc(p.name)}</h3><span class="muted small">${esc(p.role)} &middot; <span id="advisor-worth-${key}">${money(p.portfolio.net_worth)}</span></span></div></div><div id="advisor-risk-${key}">${riskView(p.risk)}</div><details class="advisor-scenario"><summary>Adjust simulated assets</summary><div class="slider-grid compact">${sliderMarkup(key,'advisor-'+key)}</div><button type="button" class="button secondary reset-advisor-amounts" data-client="${key}" ${changed(key)?'':'disabled'}>Reset amounts</button></details><button type="button" class="button secondary advisor-request" data-client="${key}" ${state.reviews[key]?.status==='pending'||p.portfolio.assets<=0?'disabled':''}>Prepare review</button><a class="text-link" href="#client/${key}">View client &rarr;</a></article>`;}).join(''));
    const reviews=Object.entries(state.reviews);
    html('advisor-reviews',reviews.length ? reviews.map(([key,review])=>{
      const profile=profiles[key];
      return `<article class="card review-item"><div class="section-head"><h3>${esc(profile.name)} · allocation proposal</h3>${pill(review.status)}</div><p class="small muted">Portfolio snapshot at time of request: ${money((review.proposal||profile.proposal).assets)} in assets.</p>${table(['Asset class','Current','Illustrative target','Difference'],(review.proposal||profile.proposal).rows.map(r=>[r.asset_class,money(r.current_value),money(r.target_value),money(r.difference)]))}${review.status==='pending'?`<form class="review-form" data-client="${key}"><input name="reason" required maxlength="1000" placeholder="Reason for the decision" aria-label="Reason for ${esc(profile.name)}'s review"><button class="button primary" name="decision" value="approved">Approve</button><button class="button danger" name="decision" value="rejected">Reject</button><p class="small review-error" role="alert"></p></form>`:`<p><strong>Decision reason:</strong> ${esc(review.reason)}. No holdings changed.</p>`}</article>`;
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
  $('request-review').addEventListener('click',()=>{requestReview(state,state.profile,current(state.profile).proposal);renderClient();});
  function onSlider(e){const el=e.target;if(!el.matches('input[type=range][data-profile]'))return;
    const key=el.dataset.profile, amount=setAmount(state,key,el.dataset.symbol,el.value,profiles[key]);
    $(el.id+'-amount').textContent=money(amount);el.setAttribute('aria-valuetext',money(amount));
    if(route(location.hash).page==='client')renderClient(false);
    else {const p=current(key);$('advisor-worth-'+key).textContent=money(p.portfolio.net_worth);html('advisor-risk-'+key,riskView(p.risk));const card=el.closest('.card');card.querySelector('.advisor-request').disabled=state.reviews[key]?.status==='pending'||p.portfolio.assets<=0;card.querySelector('.reset-advisor-amounts').disabled=!changed(key);}
  }
  $('client-sliders').addEventListener('input',onSlider);
  $('advisor-clients').addEventListener('input',onSlider);
  $('reset-amounts').addEventListener('click',()=>{state.amounts[state.profile]={};renderClient();});
  $('advisor-clients').addEventListener('click',e=>{const button=e.target.closest('.advisor-request');const reset=e.target.closest('.reset-advisor-amounts');if(button){requestReview(state,button.dataset.client,current(button.dataset.client).proposal);renderAdvisor();}else if(reset){state.amounts[reset.dataset.client]={};renderAdvisor();}});
  $('advisor-reviews').addEventListener('submit',e=>{e.preventDefault();const form=e.target;try{decideReview(state,form.dataset.client,e.submitter?.value,form.elements.reason.value);renderAdvisor();}catch(error){form.querySelector('.review-error').textContent=error.message;}});
  document.querySelectorAll('.reset-demo').forEach(button=>button.addEventListener('click',()=>{const profile=state.profile;state=initialState();state.profile=profile;if(route(location.hash).page==='advisor')renderAdvisor();else renderClient();}));
  if(location.pathname.startsWith('/static/showcase/')) $('live-app-link').hidden=false;
  window.AuraShowcase = {getState:()=>state, renderClient, table, bar, esc, money, current, changed};
  document.querySelector('.skip').addEventListener('click', e=>{e.preventDefault();$('main').focus();});
  window.addEventListener('hashchange',navigate);
  window.addEventListener('DOMContentLoaded',navigate);
}
