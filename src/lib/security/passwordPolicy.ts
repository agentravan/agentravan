/** Password policy, shared by the server (enforcement) and the UI (hints). */

const COMMON = [
  "password",
  "qwerty",
  "123456",
  "admin",
  "welcome",
  "letmein",
  "school",
  "india",
  "vidyaflow",
  "iloveyou",
  "abc123",
];

export const PASSWORD_RULES = [
  "At least 12 characters",
  "Upper and lower case letters",
  "At least one number and one symbol",
  "Not your ID, mobile number or a common word",
];

export function passwordProblems(pw: string, ctx: { loginId?: string; mobile?: string; name?: string } = {}): string[] {
  const p: string[] = [];
  if (pw.length < 12) p.push("Use at least 12 characters.");
  if (pw.length > 128) p.push("Use at most 128 characters.");
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) p.push("Mix upper and lower case letters.");
  if (!/\d/.test(pw)) p.push("Add a number.");
  if (!/[^A-Za-z0-9]/.test(pw)) p.push("Add a symbol.");
  const low = pw.toLowerCase();
  if (COMMON.some((w) => low.includes(w))) p.push("Avoid common words like 'password' or the school name.");
  if (ctx.loginId && low.includes(ctx.loginId.toLowerCase())) p.push("Do not include your login ID.");
  if (ctx.mobile && pw.includes(ctx.mobile.slice(-6))) p.push("Do not include your mobile number.");
  const first = ctx.name?.split(" ")[0]?.toLowerCase();
  if (first && first.length >= 3 && low.includes(first)) p.push("Do not include your name.");
  if (/(.)\1{3,}/.test(pw)) p.push("Avoid repeating the same character.");
  return p;
}
