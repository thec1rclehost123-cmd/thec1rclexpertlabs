/**
 * A validation message tied to the form control (or section) it belongs to.
 * `field` is the DOM id of that control, so the editor can render the message
 * next to it and move focus there.
 */
export interface FieldIssue {
  readonly field: string;
  readonly message: string;
}

/** Unique messages, in order, for callers that only need text. */
export function issueMessages(issues: readonly FieldIssue[]): string[] {
  return [...new Set(issues.map((issue) => issue.message))];
}

/** First message for an exact field, if any. */
export function issueFor(issues: readonly FieldIssue[], field: string): string | undefined {
  return issues.find((issue) => issue.field === field)?.message;
}

/** Unique messages for every field that starts with the given prefix. */
export function issuesWithPrefix(issues: readonly FieldIssue[], prefix: string): string[] {
  return issueMessages(issues.filter((issue) => issue.field.startsWith(prefix)));
}

export function fieldErrorId(field: string): string {
  return `${field}-error`;
}
