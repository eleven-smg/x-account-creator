import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAN_KEY, validatePlan, savePlan, loadPlan, deletePlan } from '../research/plan-storage.mjs';
const valid = () => ({ a:'Text only', b:'Photo', start:'2026-12-01', end:'2026-12-31', metric:'Likes', age:7 });
const store = () => { const values=new Map(); return { getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value), removeItem:key=>values.delete(key) }; };
test('explicit save, replace, load and delete of only settings', () => {
  const storage=store(); assert.equal(loadPlan(storage).status,'missing');
  assert.equal(savePlan(storage, valid()),'saved'); assert.deepEqual(loadPlan(storage).plan,valid());
  assert.equal(savePlan(storage,{...valid(),age:3}),'saved');assert.equal(loadPlan(storage).plan.age,3);
  assert.equal(deletePlan(storage),'deleted');assert.equal(loadPlan(storage).status,'missing');
});
test('rejects extra content, invalid dates and malformed saved records', () => {
  const storage=store();assert.equal(savePlan(storage,{...valid(),caption:'do not store'}),'invalid');
  assert.equal(savePlan(storage,{...valid(),start:'2026-02-30'}),'invalid');
  assert.equal(validatePlan({...valid(),a:'Photo'}),null);assert.equal(validatePlan({...valid(),age:0}),null);
  storage.setItem(PLAN_KEY,'{broken');assert.equal(loadPlan(storage).status,'invalid');
  storage.setItem(PLAN_KEY,JSON.stringify({version:1,plan:{...valid(),handle:'@other'}}));assert.equal(loadPlan(storage).status,'invalid');
  storage.setItem(PLAN_KEY,'x'.repeat(5000));assert.equal(loadPlan(storage).status,'invalid');
});
test('reports inaccessible storage without leaking errors', () => {
  const storage={getItem(){throw Error('private path')},setItem(){throw Error('private path')},removeItem(){throw Error('private path')}};
  assert.equal(savePlan(storage,valid()),'unavailable');assert.deepEqual(loadPlan(storage),{status:'unavailable'});assert.equal(deletePlan(storage),'unavailable');
  assert.equal(savePlan(null,valid()),'unavailable');
});
