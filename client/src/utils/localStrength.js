// Instant, offline feedback while typing (FR-10.2). Runs entirely in the browser:
// keystrokes are never sent anywhere. The full analysis only runs when the user
// asks for it, so partial passwords don't travel over the network.

export const RECOMMENDED_LENGTH = 15;

export function quickCheck(password, minimum = RECOMMENDED_LENGTH) {
  const chars = Array.from(password ?? '');
  const classes = {
    lowercase: chars.some((c) => c >= 'a' && c <= 'z'),
    uppercase: chars.some((c) => c >= 'A' && c <= 'Z'),
    digits: chars.some((c) => c >= '0' && c <= '9'),
    symbols: chars.some((c) => !/[a-zA-Z0-9]/.test(c)),
  };
  const variety = Object.values(classes).filter(Boolean).length;
  // Length dominates (NIST SP 800-63B); variety adds a little.
  const progress = chars.length === 0 ? 0 : Math.min(1, chars.length / 20 * 0.85 + variety * 0.0375);
  return { length: chars.length, classes, progress, belowMinimum: chars.length < minimum };
}
