# System Architecture

## Components

| Layer | Technology | Responsibilities | Ever sees an analysed password? |
|---|---|---|---|
| Presentation | React 19, Vite, Tailwind CSS 4 | UI, instant offline checks, results, dashboards, admin console, English/Arabic | Yes (it's typed there), never persisted |
| Analysis engine | Python 3.12+, FastAPI | Strength analysis, pattern detection, guess estimation, breach check (k-anonymity), policy evaluation, generation, signed summaries | Yes, in memory for one request |
| Application backend | Node.js 24, Express 5, Mongoose | Accounts, sessions, RBAC, policies, analysis history, statistics, audit events | **No** |
| Data | MongoDB | Users, sessions, reset tokens, history metadata, policy, audit log | **No** |
| External | Have I Been Pwned range API | Returns hash suffixes for a 5-character SHA-1 prefix | No (prefix only) |

## Deployment view

```mermaid
flowchart LR
    B[Browser<br/>React app] -->|/engine/* passwords| V{{Vercel<br/>static + rewrites}}
    B -->|/api/* accounts, history| V
    V -->|/engine/*| E[Analysis engine<br/>FastAPI on Render]
    V -->|/api/*| N[App server<br/>Express on Render]
    E -->|SHA-1 prefix only| H[(HIBP range API)]
    N --> M[(MongoDB Atlas)]
    E -. HMAC secret shared .- N
```

Both backends sit behind Vercel rewrites, so the browser talks to a single origin.
That lets the session cookie be first-party and `SameSite=Strict`, and removes
the need for cross-origin CORS in production.

## Password analysis workflow (plan section 6.2)

```mermaid
sequenceDiagram
    actor U as User
    participant R as React
    participant E as Analysis engine
    participant H as HIBP
    participant N as Node API
    participant D as MongoDB
    U->>R: types password
    R->>R: instant offline check (length, character classes)
    U->>R: clicks Analyze
    R->>N: GET /api/policies (no password)
    R->>E: POST /analyze {password, userInputs, policy}
    E->>H: GET /range/{first 5 hex of SHA-1}
    H-->>E: ~800 suffixes + padding
    E->>E: compare suffix locally, estimate guesses, build feedback
    E-->>R: result + signed summary token (scores and codes only)
    Note over E: password goes out of scope, nothing stored or logged
    opt user clicks "Save summary to my history"
        R->>N: POST /api/history {summaryToken}
        N->>N: verify HMAC, age, schema, one-time jti
        N->>D: insert {score, level, issue codes, ...}
    end
```

## Data model (plan section 6.3, extended)

```mermaid
erDiagram
    USER ||--o{ SESSION : has
    USER ||--o{ PASSWORD_RESET_TOKEN : has
    USER ||--o{ ANALYSIS_HISTORY : owns
    USER ||--o{ AUDIT_LOG : "acts in"
    USER {
        ObjectId _id
        string name
        string email "unique, lowercase"
        string passwordHash "Argon2id PHC string"
        string role "user | admin"
        bool disabled
        int failedLoginCount
        date lockUntil
        date createdAt
        date updatedAt
    }
    SESSION {
        string tokenHash "SHA-256 of cookie value"
        ObjectId userId
        date expiresAt "TTL index"
    }
    PASSWORD_RESET_TOKEN {
        string tokenHash
        ObjectId userId
        date expiresAt "30 min, TTL index"
    }
    ANALYSIS_HISTORY {
        ObjectId userId
        int score
        string strengthLevel
        number entropyBits
        string[] detectedIssues "fixed codes only"
        string[] recommendations "fixed codes only"
        bool breached
        string jti "unique: each analysis saved once"
        date createdAt
    }
    PASSWORD_POLICY {
        int minimumLength
        int maximumLength
        bool blockCommonPasswords
        bool blockBreachedPasswords
        bool blockPersonalInfo
        int maxRepeatedCharacters
        string minimumStrengthLevel
    }
    AUDIT_LOG {
        ObjectId userId
        string action
        string outcome
        ObjectId targetId
        date timestamp "TTL: AUDIT_RETENTION_DAYS"
    }
```

Additions to the original design: `Session` and `PasswordResetToken` (needed for
server-side sessions and recovery), `jti` on history (replay protection),
`disabled`/lockout fields on users, and `targetId` on audit events.

## Use cases

```mermaid
flowchart LR
    G((Visitor)) --- A1[Analyze password]
    G --- A2[Generate password]
    G --- A3[Register / sign in / recover]
    U((User)) --- A1 & A2
    U --- B1[Save result summary]
    U --- B2[View dashboard and trends]
    U --- B3[Download CSV report]
    U --- B4[Delete history / account]
    U --- B5[Update profile / change password]
    AD((Admin)) --- C1[Configure password policy]
    AD --- C2[Manage users: role, disable, delete]
    AD --- C3[View aggregate statistics]
    AD --- C4[Review audit events]
```

## Repository layout

```
client/          React app (Vite). src/{components,pages,services,hooks,utils,i18n,styles}
server/          Express API. src/{config,controllers,middleware,models,routes,security,services,validation}
python-engine/   FastAPI engine. app/{api,core,analyzers,generators,data}
docs/            requirements, architecture, security, testing, decisions (ADRs)
```
