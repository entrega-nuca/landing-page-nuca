export function formatDateTimeBr(iso: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
}

export function slugifyText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export interface PasswordRuleCheck {
  label: string;
  valid: boolean;
}

export function checkStrongPasswordRules(password: string): PasswordRuleCheck[] {
  return [
    { label: 'Mínimo de 12 caracteres', valid: password.length >= 12 },
    { label: 'Ao menos uma letra maiúscula (A-Z)', valid: /[A-Z]/.test(password) },
    { label: 'Ao menos uma letra minúscula (a-z)', valid: /[a-z]/.test(password) },
    { label: 'Ao menos um número (0-9)', valid: /[0-9]/.test(password) },
    { label: 'Ao menos um símbolo (!@#$...)', valid: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function isStrongPassword(password: string): boolean {
  return checkStrongPasswordRules(password).every((rule) => rule.valid);
}
