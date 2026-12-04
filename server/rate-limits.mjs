// Codex reports usage as percentages, not a fixed token allowance.
export function readRateLimits(payload) {
  const limits = payload?.type === 'token_count' && payload.rate_limits;
  if (!limits || (limits.limit_id && limits.limit_id !== 'codex')) return null;
  const result = {fiveHours: null, week: null};
  for (const window of [limits.primary, limits.secondary]) {
    if (!window || !Number.isFinite(window.used_percent) || window.used_percent < 0 || window.used_percent > 100 || !Number.isFinite(window.resets_at)) continue;
    const key = window.window_minutes === 300 ? 'fiveHours' : window.window_minutes === 10080 ? 'week' : null;
    if (key) result[key] = {remaining: Math.max(0, Math.min(100, 100 - window.used_percent)), resetsAt: window.resets_at};
  }
  return result.fiveHours || result.week ? result : null;
}

// The last request is the current conversation footprint, not lifetime usage.
export function readContextRemaining(payload) {
  const info = payload?.type === 'token_count' && payload.info;
  const window = info?.model_context_window, used = info?.last_token_usage?.total_tokens;
  if (!Number.isFinite(window) || window <= 0 || !Number.isFinite(used) || used < 0) return null;
  return Math.max(0, Math.min(100, Math.floor(100 * (window - used) / window)));
}
