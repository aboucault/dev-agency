const TEAM = { devon: 'Devon', ursula: 'Ursula', karen: 'Karen', gregoire: 'Grégoire' };
export function agentTurnState(type) {
  if (type === 'task_started') return 'working';
  if (type === 'task_complete') return 'completed';
  return null;
}
export function isAgentOutputRecord(record) {
  const p = record?.payload;
  return !!p && ((record.type === 'response_item' && p.type === 'message' && p.role === 'assistant')
    || (record.type === 'event_msg' && p.type === 'agent_message'));
}
export function specialistName(taskName, team = Object.entries(TEAM).map(([key,name]) => ({key,name}))) {
  const prefix = String(taskName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split('_')[0];
  return team.find(member => member.key === prefix)?.name || null;
}

// A forked rollout may contain copied parent turns with fresh timestamps.
// This marker identifies the start of the actual child thread.
export function isAgentRecord(agent, record) {
  if (!agent.ready) {
    if (record.type === 'event_msg' && record.payload?.type === 'thread_settings_applied') agent.ready = true;
    return false;
  }
  return true;
}
