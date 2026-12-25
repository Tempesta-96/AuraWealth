/* Replays exact service outputs captured by scripts/export_showcase.py. */
(() => {
  'use strict';
  const fixture = window.AURA_AGENTS;
  const $ = id => document.getElementById(id);
  const {esc} = window.AuraShowcase;
  const names = {'aura.orchestrator.v1':'Orchestrator','aura.validator.v1':'Evidence validator',
    'aura.portfolio.v1':'Portfolio specialist','aura.risk.v1':'Risk specialist',
    'aura.goals.v1':'Goals specialist','aura.knowledge.v1':'Knowledge specialist','guardrails':'Guardrails'};
  const agentName = id => names[id] || id;
  function traceMarkup(result, title='How this answer was generated') {
    const traces=result.trace.map(event=>`<li><div><strong>${esc(agentName(event.agent))}</strong><small>${esc(event.status)}${event.selected ? ` · ${esc(event.selected.join(', '))}` : ''}</small></div><span>${event.elapsed_ms != null ? `${esc(event.elapsed_ms)} ms` : ''}</span></li>`).join('');
    return `<details class="trace-card"><summary>${esc(title)}</summary><div class="trace-meta"><span>Evidence score: <b>${Math.round((result.confidence||0)*100)}%</b></span><span>Fallback: <b>${result.fallback?'Yes':'No'}</b></span><span>Sources: <b>${result.citations?.length||0}</b></span></div><ol class="trace-list">${traces}</ol>${result.citations?.length?`<p class="small muted">Source chunks: ${esc(result.citations.join(', '))}</p>`:''}<p class="small muted">Timings are captured per specialist, not live page latency.</p></details>`;
  }
  function render(state) {
    const messages=state.chats[state.profile];
    $('chat-suggestions').innerHTML=Object.entries(fixture.prompts).map(([key,prompt])=>`<button type="button" class="suggestion" data-prompt="${esc(key)}">${esc(prompt)} ↗</button>`).join('');
    const log=$('demo-chat-log');
    log.innerHTML=messages.length?messages.map(key=>`<div class="chat-bubble user">${esc(fixture.prompts[key])}</div><div class="chat-bubble ai"><span class="bubble-name">AuraWealth advisor</span>${esc(fixture.runs[state.profile][key].response)}</div>`).join(''):'<div class="chat-empty">Hi! Choose a question above to explore your portfolio and the AI workflow.</div>';
    log.scrollTop=log.scrollHeight;
    const last=messages.at(-1), target=$('demo-trace');
    target.hidden=!last;
    target.innerHTML=last?traceMarkup(fixture.runs[state.profile][last]):'';
    $('clear-chat').disabled=!messages.length;
  }
  $('chat-suggestions').addEventListener('click',e=>{
    const key=e.target.closest('button[data-prompt]')?.dataset.prompt;
    if(!Object.hasOwn(fixture.prompts,key))return;
    const state=window.AuraShowcase.getState();
    state.chats[state.profile].push(key);
    if(state.chats[state.profile].length>20)state.chats[state.profile].shift();
    render(state);
  });
  $('clear-chat').addEventListener('click',()=>{const state=window.AuraShowcase.getState();state.chats[state.profile]=[];render(state);});
  window.renderAuraChat=render;
  window.AuraTraceMarkup=traceMarkup;
})();
