import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAgentRecord } from '../server/team.mjs';

test('ignores inherited parent history until the child session starts', () => {
  const agent = { ready: false };
  assert.equal(isAgentRecord(agent, {type:'event_msg', payload:{type:'turn_aborted'}}), false);
  assert.equal(isAgentRecord(agent, {type:'event_msg', payload:{type:'thread_settings_applied'}}), false);
  assert.equal(isAgentRecord(agent, {type:'event_msg', payload:{type:'task_complete'}}), true);
});
