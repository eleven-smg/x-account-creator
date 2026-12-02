import test from 'node:test';
import assert from 'node:assert/strict';
import { EmailVault, UsernameVault } from '../public/vaults.mjs';

test('email list is sequential, deduplicated, then falls back to plus variants', () => {
  const v = new EmailVault('example.user@gmail.com', 'Example.User+work@gmail.com\nexample.user+WORK@gmail.com\nexampleuser@gmail.com');
  assert.equal(v.next(), 'Example.User+work@gmail.com');
  assert.equal(v.next(), 'exampleuser@gmail.com');
  assert.equal(v.next(), 'example.user+demo1@gmail.com');
  assert.equal(v.next(), 'example.user+demo2@gmail.com');
});
test('email rejects addresses not matching the base mailbox or unsupported domains', () => {
  assert.throws(() => new EmailVault('example@gmail.com', 'other@gmail.com'), /alias/);
  assert.throws(() => new EmailVault('example@work.com'), /gmail/);
  assert.throws(() => new EmailVault('example+tag@gmail.com'), /base/);
  assert.throws(() => new EmailVault('example@gmail.com', 'example@@gmail.com'), /invalid/);
});
test('dot generation is finite and skips a duplicate imported candidate', () => {
  const v = new EmailVault('abc@gmail.com', 'a.bc@gmail.com', 'dots');
  assert.equal(v.next(), 'a.bc@gmail.com');
  assert.equal(v.next(), 'ab.c@gmail.com');
  assert.equal(v.next(), 'a.b.c@gmail.com');
  assert.throws(() => v.next(), /exhausted/);
  assert.throws(() => new EmailVault('a@gmail.com', '', 'dots').next(), /exhausted/);
});
test('username list ignores duplicates and generates after exhaustion', () => {
  const v = new UsernameVault('base', 'alice\nALICE\nbob', () => 0);
  assert.equal(v.next(), 'alice'); assert.equal(v.next(), 'bob');
  assert.equal(v.next(), 'baseaaaa'); assert.throws(() => v.next(), /unused/);
});
test('username validation and generated collision are handled', () => {
  assert.throws(() => new UsernameVault('toolongusername'), /base/);
  assert.throws(() => new UsernameVault('valid', 'bad-name'), /entries/);
  let n = 0; const v = new UsernameVault('base', 'baseaaaa', () => n++ < 4 ? 0 : 0.1);
  assert.equal(v.next(), 'baseaaaa'); assert.equal(v.next(), 'basedddd');
});

test('snapshots restore candidate consumption after an aborted reservation', () => {
  const email = new EmailVault('example@gmail.com', 'example+one@gmail.com');
  const users = new UsernameVault('base', 'candidate');
  const es = email.snapshot(); const us = users.snapshot();
  assert.equal(email.next(), 'example+one@gmail.com'); assert.equal(users.next(), 'candidate');
  email.restore(es); users.restore(us);
  assert.equal(email.next(), 'example+one@gmail.com'); assert.equal(users.next(), 'candidate');
});
