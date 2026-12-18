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

export function normaliseProjectKey(value) {
  const key = String(value || '').trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]*$/.test(key) ? key : null;
}
