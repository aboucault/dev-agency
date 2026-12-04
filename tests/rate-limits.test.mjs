import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readRateLimits} from '../server/rate-limits.mjs';

test('selects only the codex 5 hour and weekly windows, reporting remaining percentage', () => {
  const value = readRateLimits({type:'token_count',rate_limits:{limit_id:'codex', primary:{window_minutes:300,used_percent:37,resets_at:2000000000},secondary:{window_minutes:10080,used_percent:53,resets_at:2000000100}}});
  assert.deepEqual(value,{fiveHours:{remaining:63,resetsAt:2000000000},week:{remaining:47,resetsAt:2000000100}});
});
test('rejects malformed or unrelated data and never reports expired data as current', () => {
  assert.equal(readRateLimits({type:'token_count',rate_limits:{limit_id:'other'}}),null);
  assert.equal(readRateLimits({type:'token_count',rate_limits:{limit_id:'codex',primary:{window_minutes:300,used_percent:110}}}),null);
});

test('current conversation context uses only the last model usage and reported window', async () => {
 const {readContextRemaining} = await import('../server/rate-limits.mjs');
 const info = {type:'token_count',info:{model_context_window:200000,last_token_usage:{total_tokens:50000},total_token_usage:{total_tokens:999999}}};
 assert.equal(readContextRemaining(info),75);
 assert.equal(readContextRemaining({type:'token_count',info:{model_context_window:0,last_token_usage:{total_tokens:4}}}),null);
 assert.equal(readContextRemaining({type:'token_count',info:{model_context_window:200000,last_token_usage:{}}}),null);
 assert.equal(readContextRemaining({type:'token_count',info:{model_context_window:200000,last_token_usage:{total_tokens:-1}}}),null);
});
