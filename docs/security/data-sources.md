# Data Sources

| File | Contents | Replace with (recommended) |
|---|---|---|
| `python-engine/app/data/common_passwords.txt` | ~350 well-known leaked passwords, ranked | SecLists `Passwords/Common-Credentials/10k-most-common.txt` (or 100k), keep rank order |
| `python-engine/app/data/words.txt` | ~1,900 common English words (dictionary detection and passphrases) | EFF large wordlist (7,776 words): passphrases go from ≈10.9 to ≈12.9 bits per word |
| `python-engine/app/data/names.txt` | Common Arabic/English first names, cities and countries | Larger name and place lists for your audience |
| `server/src/data/common-passwords.txt` | Copy of the common-password list for account passwords | Keep in sync with the engine's list |

Lists are loaded once and cached (`lru_cache`). Keep each line lowercase; lines starting with `#` are comments.
Check each source's licence before adding it to the repository.

Breach data comes live from the Have I Been Pwned Pwned Passwords range API (free, no key needed):
https://haveibeenpwned.com/API/v3#PwnedPasswords
