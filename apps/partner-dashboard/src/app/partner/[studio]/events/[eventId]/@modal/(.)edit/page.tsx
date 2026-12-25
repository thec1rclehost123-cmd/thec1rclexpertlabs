// Intercepts client-side navigation to `./edit` so the edit dialog opens over the
// current workspace page instead of replacing it (no route loading skeleton).
// Direct loads / refreshes of `/edit` still render `../edit/page.tsx`.
export { default } from '../../edit/page';
