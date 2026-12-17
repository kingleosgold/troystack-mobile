/**
 * TroyStack - What a free limit says when someone reaches it
 *
 * The stack's item limit and the month's receipt scans speak the way Troy's
 * daily limit does (troyLimitPrompt in troyChat.js): they say what was used
 * and when it comes back, and pitch Gold with its free trial only when
 * upsellTrial says this account can get one. A prompt that names the trial
 * opens the Gold screen on that trial's plan (trial.cycle), so it's one tap
 * away. Nothing here imports React Native, so it runs under `node --test`.
 */
import { trialLabel } from './goldOffer.js';

// The free stack's item limit, checked when the add form opens.
export const FREE_HOLDINGS_LIMIT = 25;

/**
 * The Alert for a free stack that's full. limit is the item count the stack
 * stops at, trial is upsellTrial's answer (null when none can be promised).
 * An account that already pays never reaches this, since the add form only
 * checks the limit without Gold access, but one whose plan hasn't been read
 * yet can, and it gets See Gold with no trial named.
 */
export function holdingsLimitPrompt({ limit = FREE_HOLDINGS_LIMIT, trial } = {}) {
  const n = Number(limit) || FREE_HOLDINGS_LIMIT;
  return {
    title: 'Your free stack is full',
    message: trial
      ? `A free stack holds ${n} items. Gold holds as many as you own, and you can try it free for ${trialLabel(trial)}.`
      : `A free stack holds ${n} items. Gold holds as many as you own.`,
    action: trial ? 'Try Gold free' : 'See Gold',
  };
}

/** "January 4" for a reset time, or null when it isn't a date. */
export function resetDayLabel(resetsAt) {
  if (resetsAt === null || resetsAt === undefined || resetsAt === '') return null;
  const t = new Date(resetsAt);
  if (!Number.isFinite(t.getTime())) return null;
  return t.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

/**
 * The Alert for a free account whose scans for the month are used. Receipt
 * scans and spreadsheet imports draw on the same count, so it names neither.
 * limit and resetsAt come from the API's scan usage (GET /v1/scan-status),
 * trial is upsellTrial's answer.
 */
export function scanLimitPrompt({ limit, resetsAt, trial } = {}) {
  const n = Number(limit) || 0;
  const used = n ? `That's this month's ${n} free scans.` : "That's this month's free scans.";
  const day = resetDayLabel(resetsAt);
  const back = day ? ` They come back ${day}.` : '';
  const gold = trial
    ? ` Gold has no scan limit, and you can try it free for ${trialLabel(trial)}.`
    : ' Gold has no scan limit.';
  return {
    title: 'Scans used for the month',
    message: `${used}${back}${gold}`,
    action: trial ? 'Try Gold free' : 'See Gold',
  };
}
