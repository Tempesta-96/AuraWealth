const test = require('node:test');
const assert = require('node:assert/strict');
const {initialState, requestReview, decideReview, route, escape, money, setAmount, scenarioProfile, estimateRisk} = require('../static/showcase/sandbox.js');
const fs = require('node:fs');
const vm = require('node:vm');
function fixture(name) {
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(require.resolve(`../static/showcase/${name}.js`),'utf8'),context);
  return JSON.parse(JSON.stringify(context.window[`AURA_${name.toUpperCase()}`]));
}

test('visitor state is independent, with no real account grants or persistence', () => {
  const first=initialState(), second=initialState();
  requestReview(first,'alice');
  assert.equal(first.reviews.alice.status,'pending');
  assert.equal(second.reviews.alice,undefined);
  assert.throws(()=>requestReview(first,'alice'),/already pending/);
  assert.throws(()=>requestReview(first,'advisor'),/profile/);
});
test('human reviews require a reason, cannot overwrite a decision, and reset cleanly', () => {
  const state=initialState();
  assert.throws(()=>decideReview(state,'ben','approved',' '),/reason/);
  assert.equal(decideReview(state,'ben','rejected',' Insufficient evidence ').reason,'Insufficient evidence');
  assert.throws(()=>decideReview(state,'ben','approved','change'),/no longer pending/);
  assert.equal(initialState().reviews.ben.status,'pending');
});
test('only valid demo routes and profiles are selected; text is escaped', () => {
  assert.deepEqual(route('#client/ben'),{page:'client',profile:'ben'});
  assert.deepEqual(route('#admin/evil'),{page:'home',profile:null});
  assert.deepEqual(route('#client/advisor'),{page:'client',profile:null});
  assert.equal(escape('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
  assert.equal(money(60000),'S$60,000.00');
});
test('recorded workflow answers use the correct profile and specialist traces', () => {
  const agents=fixture('agents');
  assert.match(agents.runs.alice.worth.response,/S\$60,000\.00/);
  assert.match(agents.runs.ben.worth.response,/S\$135,000\.00/);
  assert.equal(agents.runs.alice.review.trace[0].selected.length,4);
  assert.equal(agents.runs.alice.sequential.trace[0].strategy,'sequential');
  assert.equal(agents.runs.ben.review.trace[0].strategy,'hierarchical');
});
test('playground fixture has exact table, chart and synthetic row thresholds', () => {
  const lab=fixture('lab');
  assert.equal(lab.table.cell_count,40);
  assert.equal(lab.table.chart.data_point_count,30);
  assert.equal(lab.table.chart.series_count,3);
  assert.equal(lab.synthetic.records.length,100);
  assert.equal(lab.synthetic.source_rows,10);
  assert.equal(lab.table.records[0].Equities,28500);
});
test('search samples cover multilingual and hybrid results while guardrails distinguish harmless and blocked inputs', () => {
  const lab=fixture('lab');
  assert.equal(lab.searches.chinese.semantic[0].topic,'retirement');
  assert.equal(lab.searches.malay.hybrid[0].topic,'retirement');
  assert.equal(lab.searches.retirement.keyword.length,3);
  assert.deepEqual(lab.guardrails.map(item=>item.allowed),[true,false,false,false]);
});
test('engineering fixture exposes real measured summary and isolated MCP trace', () => {
  const data=fixture('engineering');
  assert.equal(data.corpus.chunks,1200);
  assert.equal(data.retrieval.hybrid.cases,120);
  assert.equal(data.retrieval.hybrid.top1_accuracy,0.7917);
  assert.equal(data.guardrails.malicious_cases,60);
  assert.ok(data.vector.queries_per_second>100);
  assert.equal(data.mcp.messages.find(msg=>msg.id===3).result.isError,false);
  assert.ok(data.mcp.logs.some(line=>line.includes('hello world')));
});

test('asset scenarios recalculate net worth, allocations, risk and proposal, independently per profile', () => {
  const profiles=fixture('profiles'), state=initialState();
  assert.equal(scenarioProfile(state,'alice',profiles.alice).portfolio.net_worth,60000);
  setAmount(state,'alice','CASH',28000,profiles.alice);
  setAmount(state,'alice','GLOBAL-ETF',40000,profiles.alice);
  setAmount(state,'alice','liabilities',18000,profiles.alice);
  const p=scenarioProfile(state,'alice',profiles.alice);
  assert.equal(p.portfolio.assets,98000);
  assert.equal(p.portfolio.net_worth,80000);
  assert.equal(p.portfolio.allocation.find(a=>a.asset_class==='Equity').weight_pct,40.82);
  assert.equal(p.portfolio.goals[0].saved,18000);
  assert.notEqual(p.risk.score,profiles.alice.risk.score);
  assert.equal(p.proposal.rows.find(r=>r.asset_class==='Equity').target_value,19600);
  assert.equal(scenarioProfile(state,'ben',profiles.ben).portfolio.net_worth,135000);
  assert.equal(profiles.alice.portfolio.net_worth,60000);
  assert.equal(estimateRisk(profiles.alice.portfolio).score,profiles.alice.risk.score);
  assert.equal(estimateRisk(profiles.ben.portfolio).score,profiles.ben.risk.score);
});
test('zero assets, bounded slider values, reset and review snapshots are safe', () => {
  const profiles=fixture('profiles'), state=initialState(), base=profiles.alice;
  assert.throws(()=>setAmount(state,'alice','fake',1000,base),/valid amount/);
  assert.throws(()=>setAmount(state,'alice','CASH','NaN',base),/valid amount/);
  assert.equal(setAmount(state,'alice','CASH',999999999,base),100000);
  const snapshot=scenarioProfile(state,'alice',base).proposal;
  requestReview(state,'alice',snapshot);
  for(const h of base.portfolio.holdings)setAmount(state,'alice',h.symbol,0,base);
  const empty=scenarioProfile(state,'alice',base);
  assert.equal(empty.portfolio.net_worth,-8000);
  assert.equal(empty.risk.score,null);
  assert.ok(empty.portfolio.allocation.every(a=>a.weight_pct===0));
  assert.equal(state.reviews.alice.proposal.assets,snapshot.assets);
  decideReview(state,'alice','approved','Illustrative only');
  assert.equal(state.reviews.alice.proposal.assets,snapshot.assets);
  assert.throws(()=>requestReview(state,'alice',empty.proposal),/Add assets/);
  state.amounts.alice={};
  assert.equal(scenarioProfile(state,'alice',base).portfolio.net_worth,60000);
});

test('vision transformations use actual pixel values and retain the selected image dimensions', () => {
  const {visionSamples,transformPixels,imageStats}=require('../static/showcase/multimodal.js');
  assert.equal(Object.keys(visionSamples).length,4);
  const pixels=new Uint8ClampedArray([0,0,0,255,255,255,255,255,100,100,100,255]);
  assert.equal(imageStats(pixels).pixels,3);
  assert.deepEqual(Array.from(transformPixels(pixels,3,1,100,'binary',128)),[0,0,0,255,255,255,255,255,0,0,0,255]);
  const dark=transformPixels(pixels,3,1,50,'gray');assert.equal(dark[4],128);
  assert.equal(transformPixels(pixels,3,1,100,'edges')[0],255);
  assert.ok(imageStats(dark).mean<imageStats(pixels).mean);
});
test('voice waveform and measured audio statistics are computed from decoded samples', () => {
  const {voiceSamples,audioStats,waveformBins}=require('../static/showcase/multimodal.js');
  const channel=Float32Array.from([-.5,.5,0,1]);
  assert.equal(audioStats([channel]).peak,1);
  assert.ok(Math.abs(audioStats([channel]).rms-Math.sqrt(1.5/4))<1e-10);
  assert.deepEqual(waveformBins(channel,2),[[-.5,.5],[0,1]]);
  assert.equal(Object.keys(voiceSamples).length,3);
  for(const sample of Object.values(voiceSamples)){
    const wave=fs.readFileSync(require('node:path').join(__dirname,'../static/showcase',sample.file));
    assert.equal(wave.toString('ascii',0,4),'RIFF');assert.equal(wave.toString('ascii',8,12),'WAVE');
    assert.ok(wave.length>10000);assert.ok(sample.turns.length>=2);
  }
});
