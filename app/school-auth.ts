const ITERATIONS = 100_000;
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
function fromHex(value: string) {
  return Uint8Array.from(value.match(/.{2}/g) ?? [], byte => parseInt(byte, 16));
}
export function randomToken(bytes = 32) { return hex(crypto.getRandomValues(new Uint8Array(bytes))); }
export function temporaryPassword() {
  // 128 bits of randomness; no predictable defaults or personal details.
  return randomToken(16).match(/.{1,8}/g)!.join("-");
}
export async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
async function derive(password: string, salt: string, iterations: number) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromHex(salt), iterations, hash: "SHA-256" }, key, 256);
  return hex(new Uint8Array(bits));
}
export async function hashPassword(password: string) {
  const salt = randomToken(16);
  return `pbkdf2-sha256:${ITERATIONS}:${salt}:${await derive(password, salt, ITERATIONS)}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [algorithm, iterations, salt, expected] = stored.split(":");
  if (algorithm !== "pbkdf2-sha256" || +iterations !== ITERATIONS || !/^[a-f0-9]{32}$/.test(salt ?? "") || !/^[a-f0-9]{64}$/.test(expected ?? "")) return false;
  return safeEqual(await derive(password, salt, +iterations), expected);
}
export function normalizeUsername(value: string) { return value.trim().toLowerCase(); }
export function validUsername(value: string) { return /^[a-z0-9][a-z0-9._-]{2,39}$/.test(value); }
export function validSchoolYear(value: string) {
  const match = /^(20\d{2})-(20\d{2})$/.exec(value);
  return !!match && Number(match[2]) === Number(match[1]) + 1;
}
