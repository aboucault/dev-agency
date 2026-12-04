import { test } from 'node:test';
import assert from 'node:assert/strict';
import { specialistName, agentTurnState, isAgentOutputRecord } from '../server/team.mjs';

test('recognizes specialist task names without misidentifying unrelated tasks', () => {
  assert.equal(specialistName('devon'), 'Devon');
  assert.equal(specialistName('ursula_analyse'), 'Ursula');
  assert.equal(specialistName('karen'), 'Karen');
  assert.equal(specialistName('gregoire_audit'), 'Grégoire');
  assert.equal(specialistName('developer_review'), null);
  assert.equal(specialistName('not_devon'), null);
});
test('a follow-up starts a new real turn after a completed one', () => {
  assert.equal(agentTurnState('task_complete'), 'completed');
  assert.equal(agentTurnState('task_started'), 'working');
  assert.equal(agentTurnState('agent_message'), null);
});
test('only agent output enters the bubble, not incoming task envelopes', () => {
  assert.equal(isAgentOutputRecord({type:'response_item',payload:{type:'agent_message',author:'/root',recipient:'/root/devon'}}), false);
  assert.equal(isAgentOutputRecord({type:'response_item',payload:{type:'message',role:'assistant'}}), true);
  assert.equal(isAgentOutputRecord({type:'event_msg',payload:{type:'agent_message'}}), true);
  assert.equal(isAgentOutputRecord({type:'response_item',payload:{type:'message',role:'developer'}}), false);
});
