const MAX_INPUT_LENGTH = 280;
const localAudit = [];

export function validateCitizenInput(input) {
  if (typeof input !== 'string') return { valid: false, safe: '', reason: 'Input must be text.' };
  const cleaned = input.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  if (cleaned.length > MAX_INPUT_LENGTH) return { valid: false, safe: '', reason: `Please keep your question to ${MAX_INPUT_LENGTH} characters or fewer.` };
  const safe = cleaned;
  return safe ? { valid: true, safe } : { valid: false, safe: '', reason: 'Please type or select a question.' };
}

export function createLocalRateLimiter({ max = 8, windowMs = 60_000 } = {}) {
  const timestamps = [];
  return () => {
    const now = Date.now();
    while (timestamps[0] && timestamps[0] <= now - windowMs) timestamps.shift();
    if (timestamps.length >= max) return false;
    timestamps.push(now);
    return true;
  };
}

// Deliberately excludes message text and personal identifiers.
export function auditEvent(event, detail = {}) {
  localAudit.push({ event, ...detail });
  if (localAudit.length > 50) localAudit.shift();
}

export function getAuditEvents() { return [...localAudit]; }
