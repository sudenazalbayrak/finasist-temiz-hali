const commonPasswords = new Set([
  '1234567890',
  '123456789',
  '12345678',
  '1234567',
  '123456',
  '123123123',
  '1111111111',
  '0000000000',
  'password',
  'password1',
  'password123',
  'password1234',
  'passw0rd',
  'passw0rd123',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm123',
  'letmein',
  'letmein123',
  'welcome',
  'welcome123',
  'admin123',
  'administrator',
  'iloveyou',
  'iloveyou123',
  'abc123456',
  'abc123456789',
  'monkey123',
  'dragon123',
  'football123',
  'sunshine123',
  'princess123',
  'trustno1',
  'changeme123',
  'p@ssword123',
  'pass@word123',
  'finasist123',
  'turkiye123',
  'istanbul123',
  'ankara123',
  'sifre12345',
  'sifre123456',
  'parola12345',
  'parola123456',
  'qazwsx123',
  '1q2w3e4r5t',
  '1qaz2wsx3edc',
]);

function normalizeCommonPassword(password: string): string {
  const lower = password.toLocaleLowerCase('en-US');
  const suffixMatch = lower.match(/\d+$/);
  const suffix = suffixMatch?.[0] ?? '';
  const body = suffix ? lower.slice(0, -suffix.length) : lower;
  const normalizedBody = body
    .replaceAll('@', 'a')
    .replaceAll('$', 's')
    .replaceAll('0', 'o')
    .replaceAll('1', 'i')
    .replaceAll('3', 'e')
    .replaceAll('4', 'a')
    .replaceAll('5', 's')
    .replaceAll('7', 't');
  return `${normalizedBody}${suffix}`;
}

export function isCommonPassword(password: string): boolean {
  const normalized = normalizeCommonPassword(password);

  if (commonPasswords.has(normalized)) return true;

  return [...commonPasswords].some((commonPassword) => {
    if (!normalized.startsWith(commonPassword)) return false;
    return /^\d{1,6}$/.test(normalized.slice(commonPassword.length));
  });
}

export type PasswordStrength = 'zayıf' | 'orta' | 'iyi';

export function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < 10 || isCommonPassword(password)) return 'zayıf';

  let score = password.length >= 16 ? 2 : 1;
  if (/\p{Ll}/u.test(password) && /\p{Lu}/u.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^\p{L}\p{N}]/u.test(password)) score += 1;

  if (score >= 4) return 'iyi';
  return score >= 2 ? 'orta' : 'zayıf';
}
