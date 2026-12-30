# Password Analysis Algorithm

Implementation: `python-engine/app/analyzers/`. Approach inspired by Dropbox's zxcvbn ("realistic password
strength estimation"), reimplemented from scratch for this project.

## 1. Pattern matching

Every detector returns matches as `(start, end, kind, guesses)` with index ranges only, never text.

| Detector | Finds | Guess estimate |
|---|---|---|
| `dictionary` | Common passwords (ranked list), dictionary words, names/places, the user's own name/email tokens, reversed words, leet variants (`p@ssw0rd`) | rank (common) / 2,000 (word) / 1 (personal) × capitalisation variants × 2^substitutions × 2 if reversed |
| `sequences` | `abc`, `9876`, `FEDcba` (step ±1, ≥3 chars) | base (4 for obvious starts like `a`/`1`, 10 digits, 26 letters) × length × 2 if descending |
| `keyboard` | QWERTY walks incl. diagonals and shifted keys (`qwerty`, `1qaz`, `!QAZ`), ≥4 keys | 47 × 4 × length × (1 + direction changes) × 2 if shifted |
| `repeats` | `aaaa` and repeated units (`abcabc`) | guesses for the unit × repetitions |
| `dates` | Years 1900–2039, dates in d/m/y, m/d/y, y/m/d with or without separators | 140 (year) / 365 × 140 (date), ×4 with separators |

## 2. Minimum-guess cover (dynamic programming)

`best[k]` = fewest log2-guesses to produce the first `k` characters. Each position is either a brute-force
character (`log2(pool size)` bits, pool from the character classes present) or the end of a match
(`best[start] + log2(match guesses) + 1 bit` penalty for choosing that pattern). The final value is the
**pattern-aware entropy** reported to the user. The chosen cover drives the "How an attacker would see it" view
and the issue list.

When the cheapest cover is a single whole-password dictionary hit (e.g. `Password123!` is itself a known password),
the engine recomputes the cover without that hit to explain the underlying structure (word + sequence).

## 3. Scoring

| Pattern-aware bits | Level |
|---|---|
| < 20 | Very Weak |
| 20 – 33 | Weak |
| 33 – 50 | Fair |
| 50 – 70 | Strong |
| ≥ 70 | Very Strong |

`score = min(100, bits × 100 / 90)`. A password found in breach data is capped at Very Weak / score ≤ 10.

The naive formula `length × log2(pool)` is reported separately as "character-set maximum" and labelled as an upper
bound, as required by plan section 5.2.

## 4. Guessing scenarios (section 5.3)

Worst-case time = guesses ÷ rate, under these documented assumptions:

| Scenario | Rate | Meaning |
|---|---|---|
| `online_throttled` | 100 / hour | Login with rate limiting |
| `online_unthrottled` | 10 / s | Login without rate limiting |
| `offline_slow_hash` | 10⁴ / s | Stolen DB hashed with Argon2id/bcrypt |
| `offline_fast_hash` | 10¹⁰ / s | Stolen DB of unsalted MD5/SHA-1 on GPUs |

Credential stuffing is represented by the breach check: a breached password is shown as guessable instantly.

## 5. Sample results (from the test suite / sanity runs)

| Password | Level | Pattern-aware bits | Naive bits | Main findings |
|---|---|---|---|---|
| `123456` | Very Weak | 1.0 | 19.9 | common password |
| `Password123!` | Very Weak | 10.4 | 78.8 | common password, sequence |
| `p@ssw0rd` | Very Weak | 4.0 | 48.9 | common password, leet |
| `Riyadh@2025` | Weak | 27.7 | 72.3 | place name, year |
| `Summer2024!!qwerty` | Weak | 33.0 | 118.3 | common word, year, keyboard/common |
| `correcthorsebatterystaple` | Very Strong | 85.0 | 117.5 | dictionary words |
| `T7#qv!9Lm2@xR4&z` | Very Strong | 105.1 | 105.1 | none |

## Limitations

- Word lists are starter-sized (≈1,900 words, ≈350 common passwords, ≈400 names/places). Larger ranked lists make
  estimates more realistic (see `data-sources.md`).
- Separators between words are priced as brute-force characters, which flatters passphrases slightly.
- Keyboard detection covers QWERTY only (not AZERTY or Arabic layouts).
- Estimates are orders of magnitude, not predictions.
