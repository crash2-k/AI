# MarketPulse — Software Requirements

> **Status:** Draft requirements baseline  
> **Basis:** The MarketPulse architecture currently documented in `architecture.md`. The linked SRS Google Doc could not be opened during preparation, so this file must be reconciled with the approved SRS before it is treated as the final specification. Items marked **TBD** require confirmation.

## 1. Purpose

MarketPulse is a B2B Sales & Marketing Intelligence Platform for managing company accounts, contacts, leads, website activity, buying intent, marketing campaigns, tasks, notifications, and analytics.

This document describes the functional and non-functional requirements for the platform. It is intended to guide implementation, API design, database modelling, and testing.

## 2. Scope

The system will provide:

- User authentication and profile management.
- Role-based access control for Admin, Sales Manager, Sales Representative, and Marketing Manager.
- Company/account, contact, and lead management.
- Website activity collection from an ERP demonstration website.
- Backend calculation and classification of company buying intent.
- Marketing campaign and target-account management.
- Task assignment and follow-up tracking.
- Persistent notifications with real-time delivery.
- Analytics dashboards based on stored application data.

### 2.1 Out of scope unless approved separately

- Guaranteed identification of anonymous website visitors as real-world companies.
- Automated sending of external email/SMS campaigns.
- Production ERP integration beyond the demonstration event source.
- AI-generated recommendations or predictive models beyond the defined intent-scoring rules.
- Billing, subscription, and payment processing.

## 3. User Roles

| Role | Intended responsibilities |
|---|---|
| Admin | Platform administration and user/role management |
| Sales Manager | Sales-team oversight, lead assignment, and team analytics |
| Sales Representative | Work on assigned leads, accounts, and follow-ups |
| Marketing Manager | Create campaigns, select target accounts, and review campaign analytics |

The precise permission matrix and record-visibility rules are **TBD** and must be approved before implementation.

## 4. Functional Requirements

Requirement identifiers are provided for traceability and testing.

### 4.1 Authentication and Profile Management

- **FR-AUTH-01:** The system shall allow registered users to sign in using their configured credentials.
- **FR-AUTH-02:** The system shall verify submitted passwords against securely hashed password values.
- **FR-AUTH-03:** On successful authentication, the backend shall issue a signed JWT for authorized API access.
- **FR-AUTH-04:** The backend shall reject requests with missing, invalid, or expired authentication tokens on protected endpoints.
- **FR-AUTH-05:** The system shall provide an authenticated user with access to their profile.
- **FR-AUTH-06:** The system shall allow users to update permitted profile fields.
- **FR-AUTH-07:** The system shall provide a logout mechanism that clears the client-side authenticated session. Token revocation/refresh-token policy is **TBD**.
- **FR-AUTH-08:** Registration, password reset, account lockout, and email verification requirements are **TBD**.

### 4.2 User and Role Administration

- **FR-USER-01:** Authorized administrators shall be able to view user records.
- **FR-USER-02:** Authorized administrators shall be able to create and update user accounts.
- **FR-USER-03:** Each user account shall have an assigned role.
- **FR-USER-04:** The system shall support the four roles listed in Section 3.
- **FR-USER-05:** The system shall support an account status, such as active or inactive; allowed statuses and transition rules are **TBD**.
- **FR-USER-06:** Users shall not be able to assign themselves elevated roles.
- **FR-USER-07:** All user-administration operations shall be authorized by the backend.

### 4.3 Authorization and Access Control

- **FR-RBAC-01:** The backend shall enforce role-based authorization for protected operations.
- **FR-RBAC-02:** The backend shall enforce record-level access restrictions, including ownership or team scope where applicable.
- **FR-RBAC-03:** The frontend may hide unavailable actions, but frontend visibility shall not be treated as an authorization control.
- **FR-RBAC-04:** Unauthorized requests shall return a consistent authorization error.
- **FR-RBAC-05:** The system shall prevent users from reading or modifying records outside their permitted scope.
- **FR-RBAC-06:** A documented permission matrix shall be approved for every role and module before release. The detailed matrix is **TBD**.

### 4.4 Company / Account Management

- **FR-COMP-01:** Authorized users shall be able to create company/account records.
- **FR-COMP-02:** Authorized users shall be able to view company details and company lists within their access scope.
- **FR-COMP-03:** Authorized users shall be able to update permitted company information.
- **FR-COMP-04:** The system shall support searching, filtering, and sorting company records.
- **FR-COMP-05:** A company record shall support association with contacts, leads, activities, and campaigns.
- **FR-COMP-06:** The company record shall store or expose its current buying-intent summary when available.
- **FR-COMP-07:** The system shall validate company data before persistence.
- **FR-COMP-08:** Duplicate-company detection and merge policy are **TBD**.

The exact company fields, uniqueness rules, and deletion/archive policy are **TBD**.

### 4.5 Contact Management

- **FR-CON-01:** Authorized users shall be able to create contact records.
- **FR-CON-02:** Each contact shall be associated with a company.
- **FR-CON-03:** Authorized users shall be able to view and update contact records within their access scope.
- **FR-CON-04:** The system shall support searching and filtering contacts.
- **FR-CON-05:** The system shall validate contact data before persistence.
- **FR-CON-06:** The system shall preserve valid company-contact relationships when records are updated.
- **FR-CON-07:** Contact deletion, archival, and duplicate-handling rules are **TBD**.

The exact contact fields and required/optional field rules are **TBD**.

### 4.6 Lead Management

- **FR-LEAD-01:** Authorized users shall be able to create lead records.
- **FR-LEAD-02:** A lead shall be linkable to a company and, where applicable, a contact.
- **FR-LEAD-03:** Authorized users shall be able to view and update leads within their access scope.
- **FR-LEAD-04:** Authorized managers shall be able to assign leads to sales representatives.
- **FR-LEAD-05:** The system shall store the lead's current stage/status.
- **FR-LEAD-06:** The system shall support filtering and searching leads by permitted attributes, including assignment and status.
- **FR-LEAD-07:** The system shall retain relevant lead updates and follow-up activity where required.
- **FR-LEAD-08:** Invalid or unauthorized lead assignments shall be rejected.
- **FR-LEAD-09:** The lead lifecycle, stage names, transition rules, and reassignment policy are **TBD**.

The exact lead fields, scoring relationship, and required qualification data are **TBD**.

### 4.7 Website Activity Tracking

- **FR-ACT-01:** The backend shall expose an API endpoint for receiving activity events from the ERP demonstration website.
- **FR-ACT-02:** The backend shall validate event payloads before accepting them.
- **FR-ACT-03:** Accepted events shall be persisted in the Activities collection.
- **FR-ACT-04:** An event shall include a stable event identifier or equivalent idempotency key.
- **FR-ACT-05:** Repeated submissions of the same event shall not create duplicate activity records or inflate intent calculations.
- **FR-ACT-06:** Where available, an event shall be associated with a company and visitor/session reference.
- **FR-ACT-07:** The system shall record the event type and event timestamp.
- **FR-ACT-08:** Invalid events shall be rejected with a consistent error response.
- **FR-ACT-09:** The system shall not claim reliable identification of an anonymous visitor's real-world company unless a separately approved identification mechanism exists.
- **FR-ACT-10:** Event types, required payload fields, retention period, and rate limits are **TBD**.

### 4.8 Buying-Intent Scoring

- **FR-SCORE-01:** Buying-intent calculations shall be performed by the backend.
- **FR-SCORE-02:** The scoring service shall use accepted activity records as its input.
- **FR-SCORE-03:** The service shall update the associated company's intent score or summary when qualifying activity is processed.
- **FR-SCORE-04:** The system shall classify company intent into Low, Medium, or High categories.
- **FR-SCORE-05:** The system shall use approved activity weights, scoring rules, and category thresholds. Their exact values are **TBD**.
- **FR-SCORE-06:** Duplicate activity events shall not increase the score more than once.
- **FR-SCORE-07:** The system shall make the latest available intent summary accessible to authorized users.
- **FR-SCORE-08:** The scoring service shall be designed so scoring rules can be changed centrally without relying on frontend calculations.
- **FR-SCORE-09:** Score decay, recalculation frequency, tie-breaking, and historical score retention are **TBD**.

### 4.9 ERP Demonstration Website Integration

- **FR-ERP-01:** The ERP demonstration website shall act as an event source for MarketPulse.
- **FR-ERP-02:** Relevant visitor interactions on the demonstration website shall be converted into agreed event payloads.
- **FR-ERP-03:** The website shall submit events to the activity tracking API.
- **FR-ERP-04:** The integration shall handle API validation failures and network failures without treating rejected events as successfully recorded.
- **FR-ERP-05:** The event contract, allowed origins, authentication/signing mechanism, and retry policy are **TBD**.

### 4.10 Campaign Management

- **FR-CAMP-01:** Authorized Marketing Managers shall be able to create campaign records.
- **FR-CAMP-02:** Authorized users shall be able to view and update campaigns within their permission scope.
- **FR-CAMP-03:** A campaign shall support audience criteria.
- **FR-CAMP-04:** Proposed audience criteria include industry, location, company size, and minimum buying-intent score; the final supported criteria are **TBD**.
- **FR-CAMP-05:** The backend shall identify companies matching the configured campaign criteria.
- **FR-CAMP-06:** Campaign-to-company associations shall be stored using the CampaignAccounts relationship.
- **FR-CAMP-07:** The system shall provide campaign performance information based on persisted data.
- **FR-CAMP-08:** Campaign statuses, scheduling, activation, completion, and deletion rules are **TBD**.
- **FR-CAMP-09:** External campaign execution or message delivery shall not be assumed unless separately specified.

### 4.11 Task and Follow-up Management

- **FR-TASK-01:** Authorized users shall be able to create tasks.
- **FR-TASK-02:** A task shall support an assignee and due date.
- **FR-TASK-03:** A task may be associated with a lead and/or company.
- **FR-TASK-04:** Authorized users shall be able to view tasks within their access scope.
- **FR-TASK-05:** Authorized users shall be able to update task details and status.
- **FR-TASK-06:** The system shall support filtering tasks by assignee, due date, and status.
- **FR-TASK-07:** Task status values, overdue behavior, reminders, and reassignment rules are **TBD**.

### 4.12 Notifications and Real-Time Updates

- **FR-NOTIF-01:** The system shall create persistent notification records for qualifying system events.
- **FR-NOTIF-02:** A notification shall identify its intended recipient.
- **FR-NOTIF-03:** A notification may reference a related company, lead, campaign, or other application record.
- **FR-NOTIF-04:** The notification service shall persist a notification before attempting real-time delivery.
- **FR-NOTIF-05:** The Socket.IO gateway shall deliver real-time updates to the intended authenticated user when connected.
- **FR-NOTIF-06:** Users shall be able to retrieve their stored notifications after reconnecting or signing in again.
- **FR-NOTIF-07:** The system shall support notification read/unread state.
- **FR-NOTIF-08:** A qualifying high-intent event may trigger a notification for the configured recipient(s).
- **FR-NOTIF-09:** Notification types, recipient rules, retention, and delivery guarantees are **TBD**.

### 4.13 Analytics Dashboard

- **FR-AN-01:** The system shall provide an analytics dashboard to authorized users.
- **FR-AN-02:** Dashboard metrics shall be derived from persisted application data.
- **FR-AN-03:** The dashboard shall present metrics relevant to the authenticated user's role and data-access scope.
- **FR-AN-04:** The analytics service shall use database queries or aggregations rather than hardcoded metric values.
- **FR-AN-05:** The dashboard may display company, contact, lead, activity, campaign, and buying-intent summaries where supported by approved requirements.
- **FR-AN-06:** Metric definitions, formulas, date ranges, refresh behavior, and role-specific dashboard layouts are **TBD**.

### 4.14 Search, Filtering, and Sorting

- **FR-SEARCH-01:** List views shall support the search and filter operations defined for their module.
- **FR-SEARCH-02:** Search and filter results shall respect the authenticated user's access scope.
- **FR-SEARCH-03:** Invalid filter and sort parameters shall be validated by the backend.
- **FR-SEARCH-04:** Pagination defaults, maximum page sizes, and supported sort fields are **TBD**.

### 4.15 API and Error Handling

- **FR-API-01:** The backend shall expose REST APIs for the application modules.
- **FR-API-02:** Protected APIs shall require valid authentication and applicable authorization.
- **FR-API-03:** Request bodies, query parameters, path identifiers, and event payloads shall be validated.
- **FR-API-04:** APIs shall return consistent success and error response structures.
- **FR-API-05:** The backend shall use centralized error handling.
- **FR-API-06:** API documentation, versioning strategy, and exact endpoint contracts are **TBD**.

## 5. Data Requirements

The proposed MongoDB collections are:

| Collection | Purpose |
|---|---|
| `Users` | User identity, password hash, role, and account status |
| `Companies` | B2B company/account information and intent summary |
| `Contacts` | People associated with companies |
| `Leads` | Sales opportunities, stages, and assignments |
| `Activities` | Website and account interaction events |
| `Campaigns` | Marketing campaign configuration and status |
| `CampaignAccounts` | Association between campaigns and target companies |
| `Tasks` | Assigned tasks and follow-up information |
| `Notifications` | Persisted user notifications and read state |

### 5.1 Relationship requirements

- One company may have multiple contacts.
- One company may have multiple leads.
- A contact shall belong to a company.
- A lead may reference a company and a contact.
- A lead may be assigned to a user.
- An activity may be associated with a company and visitor session.
- A campaign may target multiple companies through CampaignAccounts.
- A task may reference a lead and/or company and shall have an assignee.
- A notification shall belong to a recipient user and may reference a related record.

Exact schemas, field types, indexes, validation constraints, and retention policies are **TBD**.

## 6. Non-Functional Requirements

### 6.1 Security

- **NFR-SEC-01:** Passwords shall be hashed using bcrypt or an approved secure password-hashing configuration.
- **NFR-SEC-02:** Passwords, JWTs, signing secrets, and other credentials shall not be logged.
- **NFR-SEC-03:** Secrets shall be stored in environment configuration and excluded from source control.
- **NFR-SEC-04:** Authorization shall be enforced on the server for every protected operation.
- **NFR-SEC-05:** User input shall be validated before it is used in database operations.
- **NFR-SEC-06:** Real-time connections shall be authenticated and notifications shall be scoped to their intended recipients.
- **NFR-SEC-07:** Sensitive data exposure and transport-security requirements shall be reviewed before production deployment.

### 6.2 Reliability and Data Integrity

- **NFR-REL-01:** Repeated activity submissions shall be handled idempotently.
- **NFR-REL-02:** Notifications shall be persisted before Socket.IO delivery is attempted.
- **NFR-REL-03:** Invalid references and unauthorized relationship changes shall be rejected.
- **NFR-REL-04:** The system shall use consistent validation and error handling across modules.

### 6.3 Performance and Scalability

- **NFR-PERF-01:** Frequently queried fields and relationship keys shall be reviewed for appropriate MongoDB indexes.
- **NFR-PERF-02:** List APIs shall support pagination to avoid unbounded result sets.
- **NFR-PERF-03:** Dashboard calculations shall use efficient database queries or aggregations.
- **NFR-PERF-04:** API latency, concurrent-user capacity, event throughput, and dashboard response-time targets are **TBD** and require measurable acceptance thresholds.

### 6.4 Maintainability

- **NFR-MAINT-01:** Backend functionality shall be separated into routes, controllers, services, models, and middleware where appropriate.
- **NFR-MAINT-02:** Frontend functionality shall be organized into reusable components, pages, layouts, and service modules.
- **NFR-MAINT-03:** Business rules such as buying-intent scoring shall be implemented centrally in backend services.
- **NFR-MAINT-04:** Configuration and secrets shall be separated from application source code.
- **NFR-MAINT-05:** The API and key business rules shall be documented.

### 6.5 Observability

- **NFR-OBS-01:** The backend shall record operational errors and relevant diagnostic information.
- **NFR-OBS-02:** Logs shall not contain passwords, access tokens, or unnecessary sensitive personal data.
- **NFR-OBS-03:** Important failures in event ingestion, scoring, and notification delivery shall be diagnosable.

### 6.6 Compatibility and Deployment

- **NFR-DEP-01:** The application shall be deployable as a React frontend and Node.js/Express backend connected to MongoDB.
- **NFR-DEP-02:** Environment-specific configuration shall be provided outside committed secrets.
- **NFR-DEP-03:** Supported browsers, hosting environment, backup strategy, and deployment availability targets are **TBD**.

## 7. Validation and Acceptance Criteria

The following baseline acceptance checks shall be covered by testing:

1. A valid user can authenticate and access protected functions permitted by their role.
2. Invalid or expired authentication tokens are rejected by protected APIs.
3. A user cannot access records outside their authorized scope.
4. Authorized users can create and retrieve companies, contacts, and leads.
5. A lead can be assigned only by a user with the required permission.
6. Valid ERP demo events are stored, and duplicate event submissions do not create duplicate activity or duplicate scoring effects.
7. Company intent is calculated by the backend using the approved scoring rules and classified into the approved categories.
8. Campaign audience selection stores the resulting company associations.
9. Tasks can be assigned, retrieved, and updated by authorized users.
10. Notifications are stored before real-time delivery and remain retrievable when a recipient is offline.
11. Dashboard values are calculated from database records and respect the user's access scope.
12. Invalid input produces a consistent validation response and does not corrupt stored data.

Numeric performance thresholds and the complete role-by-module test matrix are **TBD**.

## 8. Open Decisions Before Implementation Sign-off

The following items must be checked against the approved SRS and confirmed by the project stakeholders:

1. Exact fields and validation rules for every collection.
2. Full role-permission matrix and record/team visibility rules.
3. Lead stages, statuses, and allowed state transitions.
4. Activity event catalogue and event payload schema.
5. Buying-intent activity weights, score formula, thresholds, and score decay.
6. Rules for identifying or associating website activity with a company.
7. Notification triggers, recipient rules, and retention period.
8. Campaign lifecycle, audience criteria, scheduling, and performance formulas.
9. Task statuses, reminders, and overdue-task behavior.
10. Dashboard metrics, formulas, filters, and role-specific layouts.
11. API endpoint contracts, pagination limits, and error codes.
12. Performance, availability, backup, and data-retention targets.
13. Registration, password reset, token expiry, and account recovery requirements.
14. Data privacy, consent, and retention requirements for website tracking.

## 9. Technology Baseline

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Real-time communication | Socket.IO |
| API style | REST |

Technology versions, deployment services, testing frameworks, and CI/CD tooling are **TBD**.

## 10. Traceability Note

This file is a draft derived from the currently documented MarketPulse architecture. It does not claim to reproduce requirements from the inaccessible SRS document. Before final sign-off, compare every section with the approved SRS, replace proposed requirements with the source's exact wording where needed, and resolve all **TBD** items with the project stakeholders.
