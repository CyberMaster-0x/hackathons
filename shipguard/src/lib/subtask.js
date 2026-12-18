// Pure helpers for mitigation subtasks (unit-testable, no Forge imports).

// Team-managed projects call the type "Subtask"; company-managed call it
// "Sub-task". Never guess by name: pick the type flagged subtask:true from
// createmeta, falling back to either known name.
export function pickSubtaskType(issueTypes = []) {
  return (
    issueTypes.find((t) => t && t.subtask === true) ||
    issueTypes.find((t) => /^sub-?task$/i.test(t?.name || '')) ||
    null
  );
}

// Must agree with normaliseProjectKeyStrict in validation.js (2-20 chars).
// The old loose pattern accepted 1-char and over-long keys here, then JQL
// building rejected them later with a confusing generic error.
export function normaliseProjectKey(value) {
  const key = String(value || '').trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]{1,19}$/.test(key) ? key : null;
}
