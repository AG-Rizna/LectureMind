export const UNIVERSITY_EMAIL_ERROR =
  'Please use your university email address (@stu.vau.ac.lk or .ac.lk).';

export function isUniversityEmail(email: string): boolean {
  const trimmed = String(email || '').trim().toLowerCase();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf('@')) {
    return false;
  }
  const domain = trimmed.slice(atIndex + 1);
  if (!domain || !domain.includes('.')) {
    return false;
  }
  return domain === 'stu.vau.ac.lk' || domain.endsWith('.ac.lk');
}
