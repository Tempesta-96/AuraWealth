const test = require('node:test');
const assert = require('node:assert/strict');
const {initialState, requestReview, decideReview, route, escape, money} = require('../static/showcase/sandbox.js');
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
