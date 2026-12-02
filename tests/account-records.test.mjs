import test from 'node:test';
import assert from 'node:assert/strict';
import { DemoAccountRecords } from '../public/account-records.mjs';

const sample = () => ({ username: 'sample_user', displayName: 'Example', dateOfBirth: '2000-01-02', mailbox: 'example@gmail.com', alias: 'example+one@gmail.com' });

test('record keeps mailbox and alias separate and does not claim status', () => {
  const store = new DemoAccountRecords();
  const record = store.add(sample());
  assert.equal(record.mailbox, 'example@gmail.com');
  assert.equal(record.alias, 'example+one@gmail.com');
  assert.equal(record.signupStatus, 'unknown');
  assert.equal(record.accountStatus, 'unknown');
  assert.deepEqual(store.get(record.id), record);
});
test('records are independent copies and can be removed', () => {
  const store = new DemoAccountRecords();
  const first = store.add(sample());
  const second = store.add({ ...sample(), username: 'another' });
  first.username = 'changed';
  store.list()[1].mailbox = 'changed';
  assert.equal(store.get(first.id).username, 'sample_user');
  assert.equal(store.get(second.id).mailbox, 'example@gmail.com');
  assert.equal(store.remove(first.id), true);
  assert.equal(store.get(first.id), null);
  assert.equal(store.remove(first.id), false);
  assert.equal(store.list().length, 1);
});
test('rejects secrets and unexpected fields without echoing them', () => {
  const store = new DemoAccountRecords();
  assert.throws(() => store.add({ ...sample(), password: 'dummy-secret' }), (error) => !error.message.includes('dummy-secret'));
  assert.throws(() => store.add({ ...sample(), token: 'dummy-token' }), /supported/);
  assert.equal(store.list().length, 0);
});
test('rejects missing fields and invalid calendar dates', () => {
  const store = new DemoAccountRecords();
  assert.throws(() => store.add({ ...sample(), alias: '' }), /required/);
  assert.throws(() => store.add({ ...sample(), dateOfBirth: '2023-02-29' }), /valid/);
  assert.throws(() => store.add({ ...sample(), dateOfBirth: '01/02/2000' }), /valid/);
  assert.doesNotThrow(() => store.add({ ...sample(), dateOfBirth: '2000-02-29' }));
});
