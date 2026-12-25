const test = require('node:test');
const assert = require('node:assert/strict');
const {initialState, requestReview, decideReview, route, escape, money} = require('../static/showcase/sandbox.js');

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
