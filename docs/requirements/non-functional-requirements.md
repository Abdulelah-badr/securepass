# Non-Functional Requirements

Source: SecurePass project plan, section 4.

Non-functional requirements establish the application’s quality standards.

## NFR-01: Security

| ID | Requirement |
|---|---|
| NFR-01.1 | The system shall never store analyzed passwords. |
| NFR-01.2 | The system shall never transmit analyzed passwords to the application backend. |
| NFR-01.3 | All production communications shall use HTTPS. |
| NFR-01.4 | Account passwords shall be hashed using Argon2id. |
| NFR-01.5 | The system shall protect against NoSQL injection. |
| NFR-01.6 | The system shall implement XSS protection. |
| NFR-01.7 | The system shall implement secure authentication and authorization. |
| NFR-01.8 | The system shall implement CSRF protection where applicable. |
| NFR-01.9 | The system shall implement rate limiting. |
| NFR-01.10 | User inputs shall be validated. |
| NFR-01.11 | Sensitive configuration shall be stored in environment variables. |
| NFR-01.12 | Application logs shall not contain passwords or sensitive credentials. |


## NFR-02: Performance

| ID | Requirement |
|---|---|
| NFR-02.1 | Local password analysis should complete within 500 milliseconds under documented test conditions. |
| NFR-02.2 | The main interface should load within 3 seconds under documented test conditions. |
| NFR-02.3 | The application shall support its documented concurrent-user capacity. |
| NFR-02.4 | Database queries shall use appropriate indexes. |
| NFR-02.5 | The application shall avoid unnecessary API requests. |


## NFR-03: Reliability

| ID | Requirement |
|---|---|
| NFR-03.1 | Unexpected errors shall not crash the entire application. |
| NFR-03.2 | Meaningful error messages shall be provided. |
| NFR-03.3 | Database consistency shall be maintained. |
| NFR-03.4 | Temporary service interruptions shall be handled gracefully. |
| NFR-03.5 | The production availability target shall be 99.5% monthly, excluding planned maintenance and external provider outages. |


## NFR-04: Usability

| ID | Requirement |
|---|---|
| NFR-04.1 | The interface shall be understandable to non-technical users. |
| NFR-04.2 | The application shall support mobile, tablet, and desktop layouts. |
| NFR-04.3 | Security results shall use understandable descriptions. |
| NFR-04.4 | The application shall maintain appropriate color contrast. |
| NFR-04.5 | The interface shall support keyboard navigation. |
| NFR-04.6 | Major user actions shall provide clear feedback. |


## NFR-05: Maintainability

| ID | Requirement |
|---|---|
| NFR-05.1 | The application shall follow a modular architecture. |
| NFR-05.2 | Frontend and backend code shall be maintained separately. |
| NFR-05.3 | Consistent naming conventions shall be followed. |
| NFR-05.4 | Core functionality shall have automated tests. |
| NFR-05.5 | Technical documentation shall be maintained. |
| NFR-05.6 | Dependencies shall be reviewed periodically. |


## NFR-06: Compatibility

| ID | Requirement |
|---|---|
| NFR-06.1 | Support current stable versions of major browsers. |
| NFR-06.2 | Support Windows, macOS, Android, and iOS through supported browsers. |
| NFR-06.3 | Support responsive screen sizes. |
| NFR-06.4 | Backend services shall be deployable to standard hosting environments. |


## NFR-07: Privacy

| ID | Requirement |
|---|---|
| NFR-07.1 | Submitted passwords shall never be retained. |
| NFR-07.2 | Only necessary personal information shall be collected. |
| NFR-07.3 | Users shall be able to delete accounts and associated analysis history. |
| NFR-07.4 | User information shall not be exposed to other users. |
| NFR-07.5 | Analysis history shall contain only non-sensitive results and metadata. |
