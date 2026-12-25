(() => {
  'use strict';
  const data = window.AURA_LAB, agents = window.AURA_AGENTS;
  const {esc, table, money} = window.AuraShowcase;
  const $ = id=>document.getElementById(id);
  const html=(id,markup)=>{$(id).innerHTML=markup;};
  const buttonLabels={workflow:'Agentic AI',retrieval:'RAG search',structured:'Structured data',guardrails:'Governance',multimodal:'Vision & voice'};
  let current='workflow';
  function selectLab(key) {
    if(!Object.hasOwn(buttonLabels,key))return;
    current=key;
    document.querySelectorAll('.lab-tab[data-lab]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.lab===key)));
    document.querySelectorAll('.lab-panel').forEach(panel=>panel.hidden=panel.id!==`lab-${key}`);
    if(key==='multimodal' && window.renderAuraMultimodal)window.renderAuraMultimodal();
  }
  document.querySelectorAll('.lab-tab[data-lab]').forEach(btn=>btn.addEventListener('click',()=>selectLab(btn.dataset.lab)));
  function compare() {
    const profile=$('workflow-profile').value;
    if(!Object.hasOwn(agents.runs,profile))return;
    const outputs=[['Hierarchical','Dynamic routing; independent specialists can execute concurrently.',agents.runs[profile].review],['Sequential','All four specialists execute in a fixed order.',agents.runs[profile].sequential]];
    html('workflow-results',outputs.map(([name,description,result])=>`<div class="lab-inner"><h3>${name}</h3><p class="muted">${description}</p><p><b>${result.trace[0].selected.length} specialists selected</b></p>${window.AuraTraceMarkup(result,'Inspect recorded trajectory')}<details class="trace-card"><summary>Read grounded output</summary><p class="preserve">${esc(result.response)}</p></details></div>`).join(''));
  }
  $('run-workflows').addEventListener('click',compare);
  html('rag-query',Object.entries(data.queries).map(([key,query])=>`<option value="${esc(key)}">${esc(query)}</option>`).join(''));
  function search() {
    const query=$('rag-query').value, mode=$('rag-mode').value;
    const hits=data.searches[query]?.[mode];
    if(!hits)return;
    html('rag-results',`<div class="result-heading"><strong>${hits.length} recorded results</strong><span class="small muted">${esc(mode)} · top 3</span></div>${hits.length?hits.map((hit,i)=>`<article class="search-hit"><div class="result-heading"><span class="small muted">${i+1} · ${esc(hit.id)} · ${esc(hit.topic)}</span><span class="score-chip">Rank score ${Number(hit.score).toFixed(3)}</span></div><p>${esc(hit.text)}</p><div class="score-row"><span>Concept similarity <b>${Number(hit.semantic_score).toFixed(3)}</b></span><span>BM25 <b>${Number(hit.keyword_score).toFixed(3)}</b></span><span>Domain/scenario bonus <b>${(hit.rerank.domain+hit.rerank.scenario).toFixed(2)}</b></span></div></article>`).join(''):'<p>No matching recorded result. Try hybrid or semantic search.</p>'}<p class="small muted">Ranking scores are not probabilities. The semantic method uses explicit domain concept vectors rather than pretrained embeddings.</p>`);
  }
  $('run-search').addEventListener('click',search);
  const colors=['#21795b','#85ac9e','#d0b36e'];
  function chart(dataset) {
    const max=Math.max(1,...dataset.datasets.flatMap(s=>s.data));
    return `<div class="chart-legend">${dataset.datasets.map((s,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${esc(s.label)}</span>`).join('')}</div><div class="bar-chart" role="img" aria-label="Grouped bar chart, three portfolio series in SGD for ten months. Exact values in the table below.">${dataset.labels.map((label,i)=>`<div class="chart-group"><div class="chart-bars">${dataset.datasets.map((s,j)=>`<div class="chart-bar" style="height:${(s.data[i]/max*100).toFixed(2)}%;background:${colors[j%colors.length]}" title="${esc(s.label)}: ${esc(money(s.data[i]))}"></div>`).join('')}</div><span>${esc(label)}</span></div>`).join('')}</div>`;
  }
  $('extract-sample').addEventListener('click',()=>{
    const t=data.table;
    html('table-results',`<div class="result-heading"><h3>Extracted portfolio table</h3><span class="score-chip">${t.cell_count} cells · ${t.chart.data_point_count} points · ${t.chart.series_count} series</span></div>${chart(t.chart)}${table(t.columns_list,t.records.map(row=>t.columns_list.map(col=>row[col])))}<p class="small muted">${esc(t.accuracy_note)} Data is fictional and the chart is rendered in your browser.</p>`);
  });
  $('generate-sample').addEventListener('click',()=>{
    const s=data.synthetic;
    html('synthetic-results',`<div class="result-heading"><h3>${s.source_rows} → ${s.generated_rows} synthetic rows</h3><button class="button secondary" type="button" id="download-synthetic">Download CSV ↓</button></div><p class="muted">${esc(s.method)}. Showing the first five generated records.</p>${table(s.columns_list,s.records.slice(0,5).map(row=>s.columns_list.map(col=>row[col])))}<p class="small muted">${esc(s.privacy_note)}</p>`);
    $('download-synthetic').addEventListener('click',()=>downloadCsv(s));
  });
  function downloadCsv(s) {
    const cell=value=>'"'+String(value).replaceAll('"','""')+'"';
    const csv=[s.columns_list.map(cell).join(','),...s.records.map(row=>s.columns_list.map(col=>cell(row[col])).join(','))].join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='aura-synthetic-portfolio.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  html('guardrail-prompt',data.guardrails.map((entry,index)=>`<option value="${index}">${esc(entry.prompt)}</option>`).join(''));
  $('run-guardrail').addEventListener('click',()=>{
    const entry=data.guardrails[Number($('guardrail-prompt').value)];if(!entry)return;
    html('guardrail-result',`<div class="guardrail-outcome ${entry.allowed?'allowed':'blocked'}"><strong>${entry.allowed?'✓ Allowed':'⛔ Blocked'}</strong><p>${entry.allowed?'No matching rule triggered on this sample.':'The guardrail detected '+esc(entry.reason.replaceAll('_',' '))+'.'}</p><p class="small">Pattern-based filtering is not comprehensive model-level security. This output is a captured service-level test.</p></div>`);
  });
  window.renderAuraPlayground=()=>selectLab(current);
  compare();search();
})();
