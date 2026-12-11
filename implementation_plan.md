# MarketPulse — Project Implementation Plan

**B2B Sales & Marketing Intelligence Platform | MERN Stack**

## 1. Purpose and Scope

This plan turns the MarketPulse SRS and high-level architecture into an actionable development roadmap.

The target is a working B2B platform for managing companies, contacts and leads; capturing website activity; calculating buying intent; running campaigns; managing follow-ups; and monitoring business performance.

**Technology stack:** React.js, Node.js, Express.js, MongoDB/Mongoose, REST APIs, JWT, bcrypt and Socket.IO.

The eight-week schedule below is a suggested estimate, not a duration mandated by the SRS.

## 2. Delivery Priorities

### 2.1 Core Release (Must-have)

- Authentication, profiles and role-based access for Admin, Sales Manager, Sales Representative and Marketing Manager.
- Company management with search, filtering, sorting and pagination.
- Contact and lead management, assignment, status updates, notes and follow-ups.
- ERP demonstration website and visitor activity tracking.
- Backend buying-intent scoring, score classification and duplicate-event protection.
- Campaign creation, audience targeting and basic campaign performance.
- Database-backed analytics dashboard with required metrics and charts.
- Task management, persisted notifications and Socket.IO live updates.
- Testing, documentation, GitHub repository and deployed application.

### 2.2 Optional Extensions (After Core Release)

- AI-powered account summaries and AI sales assistant.
- Natural-language company search.
- Advanced intent scoring using activity frequency, recency and conversion history.
- AI campaign content generation.

Keep optional AI features outside the critical path until the mandatory workflow is stable.

## 3. Implementation Phases

### Phase 0 — Requirements and Design | 2–3 days

**Tasks**

- Confirm MVP scope, user journeys, role permissions and acceptance criteria.
- Break SRS modules into tasks; assign owners and priorities.
- Prepare wireframes, navigation map, database relationship diagram and API contracts.
- Agree validation rules, error response format, naming conventions and Git workflow.

**Exit criteria**

- Approved backlog and scope.
- Wireframes and navigation map.
- Database design and API contract.

### Phase 1 — Project Foundation | 2–3 days

**Tasks**

- Create GitHub repository with frontend and backend directories.
- Set up React, routing, shared layout and reusable components.
- Set up Express structure: config, models, controllers, routes, middleware, services and utilities.
- Connect MongoDB; configure environment variables and a safe `.env.example`.
- Add centralized error handling, validation structure and basic logging.

**Exit criteria**

- Running frontend and backend skeleton.
- Working MongoDB connection.
- Local setup instructions.

### Phase 2 — Database and Authentication | 4–5 days

**Tasks**

- Create schemas for Users, Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks and Notifications.
- Define references, validation, enums, timestamps and indexes.
- Implement registration, login, logout, profile and password change.
- Hash passwords with bcrypt; issue and verify JWTs.
- Implement backend RBAC middleware and protected frontend routes.
- Seed test accounts for all four roles and verify permissions.

**Exit criteria**

- Reviewed Mongoose schemas.
- Authentication APIs.
- Role/permission matrix and tests.

### Phase 3 — CRM Core | 1 week

**Tasks**

- Implement company create, read, update and archive operations.
- Add server-side search, filters, sorting and pagination.
- Implement contacts linked to companies.
- Implement leads linked to companies and contacts; support representative assignment.
- Implement stages: New, Contacted, Qualified, Proposal, Negotiation, Converted and Lost.
- Add notes, interaction history and follow-up scheduling; connect React pages to APIs.

**Exit criteria**

- Company, contact and lead APIs.
- CRM pages using live data.
- End-to-end CRM workflow.

### Phase 4 — Website Tracking and Intent Scoring | 4–5 days

**Tasks**

- Build ERP demo website with homepage, product, pricing, about and contact pages plus brochure download.
- Define event format: visitor/company reference, event type, page, timestamp, session ID and metadata.
- Implement activity ingestion API and persist events.
- Implement SRS scoring rules on the backend; normalize to 100.
- Classify 0–39 Low, 40–69 Medium and 70–100 High Intent.
- Prevent duplicate event processing; show score breakdown and trigger high-intent notification.

**Exit criteria**

- Demo website.
- Activity records and company timeline.
- Intent scoring service and boundary tests.

### Phase 5 — Campaign Management | 4–5 days

**Tasks**

- Implement campaign create, view, update and archive with Draft, Active and Completed states.
- Implement audience criteria: industry, location, minimum intent score and company size.
- Persist selected companies through CampaignAccounts.
- Show campaign members and detail pages.
- Track targeted companies, contacts, enquiries, converted leads and conversion rate.

**Exit criteria**

- Campaign APIs and UI.
- Audience selection and membership.
- Campaign performance view.

### Phase 6 — Dashboard, Tasks and Notifications | 1 week

**Tasks**

- Build dashboard APIs using MongoDB aggregation pipelines.
- Implement totals for companies, contacts, leads, high-intent accounts, active campaigns, converted leads, conversion rate and revenue pipeline.
- Build charts for leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies and representative performance.
- Implement tasks, assignments, due dates, statuses and overdue views.
- Persist notifications in MongoDB; add Socket.IO live delivery.
- Enforce role-aware visibility for dashboard data and notifications.

**Exit criteria**

- Database-backed dashboard.
- Task APIs and pages.
- Persisted and real-time notifications.

### Phase 7 — Integration, QA and Deployment | 1 week

**Tasks**

- Test complete workflows across tracking, scoring, leads, assignment, campaigns, tasks and conversion.
- Test authentication, authorization, CRUD, validation, duplicate events, score boundaries, analytics and notifications.
- Fix defects; verify responsive UI, loading, empty, success and error states.
- Review secrets, CORS, input validation, rate limiting and sensitive API responses.
- Deploy frontend, backend and database; verify production configuration.
- Prepare README, API docs, Postman collection, `.env.example`, screenshots, demo video and presentation.

**Exit criteria**

- Tested deployed application.
- Postman collection and API documentation.
- README and final demonstration.

## 4. Suggested 8-Week Schedule

| Week | Focus | Milestone |
|---|---|---|
| 1 | Requirements, design, setup, schemas and authentication foundation | Application skeleton and secure login |
| 2 | RBAC and company/contact/lead management | Core CRM workflow |
| 3 | Finish CRM, demo website and activity tracking | Visitor events visible in account timeline |
| 4 | Intent scoring and high-intent notification | Account prioritization |
| 5 | Campaign management and targeting | Campaign lifecycle and audience selection |
| 6 | Dashboard, tasks and Socket.IO | Analytics and follow-up workflow |
| 7 | Integration, security, QA and bug fixing | Release candidate |
| 8 | Deployment, documentation and demo | Final submission |

This assumes a small team working consistently. A solo developer should extend the schedule or reduce parallel work.

## 5. Dependency Order

1. Agree database schemas and API contracts before dependent frontend workflows.
2. Complete authentication and RBAC before exposing business data modules.
3. Build companies before contacts and leads that reference them.
4. Complete activity ingestion before validating intent scoring.
5. Make intent scores available before score-based campaign targeting.
6. Populate business records before validating dashboard metrics.
7. Persist notifications before adding Socket.IO delivery, so reconnecting users can retrieve missed notifications.

## 6. Suggested Team Ownership

| Role | Primary ownership | Shared responsibilities |
|---|---|---|
| Frontend developer | React pages, routing, forms, tables, charts and responsive UI | API contract review, integration tests, accessibility |
| Backend developer | Express APIs, services, JWT/RBAC, business rules and Socket.IO | Validation, logging, security and API documentation |
| Database/integration owner | Mongoose schemas, references, indexes, aggregation and seed data | Data consistency and test fixtures |
| QA/project coordinator | Test plan, issue tracking, milestone tracking and demo | End-to-end testing, documentation and release checklist |

For a smaller team, combine roles, but assign one accountable owner to every module.

## 7. Definition of Done for Each Module

- Database schema and validation are complete where required.
- API routes, controllers, services and authorization checks are implemented.
- Frontend uses real backend data; dashboard values are not hardcoded.
- Loading, empty, success and failure states are handled.
- Backend permissions are tested, not merely hidden in the UI.
- Main business rules and edge cases have automated or documented tests.
- API documentation and setup notes are updated.
- Code is reviewed and merged through the agreed Git workflow.

## 8. Core Acceptance Tests

1. Unauthenticated users cannot access protected pages or APIs.
2. Each role can perform only permitted actions and access permitted records.
3. Companies can be created, searched, filtered, sorted, paginated, viewed, updated and archived.
4. Contacts and leads maintain valid company/contact references.
5. Representatives can update assigned leads and schedule follow-ups.
6. The demo website records required events with timestamps and session identifiers.
7. Duplicate delivery of the same activity does not incorrectly increase the score twice.
8. Scores are normalized to 100 and classified correctly at boundary values.
9. Campaigns can target companies using industry, location, size and minimum intent score.
10. Dashboard charts and metrics reflect database records and respect permissions.
11. Tasks can be assigned, updated, completed and identified as overdue.
12. Notifications are persisted and can be delivered live through Socket.IO.
13. Errors are consistent and do not expose secrets or internal stack traces.

## 9. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| UI built before data/API agreement | Finalize schemas and endpoint contracts in Phase 0. |
| Too many modules developed at once | Follow dependencies and complete vertical slices. |
| Duplicate or invalid activity events | Use unique event IDs, idempotent processing and boundary tests. |
| Excessive role access | Enforce server-side RBAC and resource-level checks. |
| Hardcoded analytics | Use aggregation APIs and repeatable seed data. |
| Missed live notifications | Persist notifications first; use sockets as a live channel. |
| Optional AI delays core delivery | Defer AI until the mandatory workflow is stable. |
| Secrets committed to GitHub | Use environment configuration and keep only `.env.example` in source control. |

## 10. Final Submission Checklist

- Complete frontend and backend source code in GitHub.
- Project documentation describing features and architecture.
- Database collections, schema and relationship design.
- API documentation and Postman collection.
- `.env.example` containing variable names but no secret values.
- Deployed application URL with verified production workflow.
- Project presentation explaining architecture and technical decisions.
- Demo video showing the complete application workflow.
- README with installation, configuration and run instructions.

## 11. First Three Working Days

- **Day 1:** Review the SRS, agree MVP boundaries, map user journeys and assign module owners.
- **Day 2:** Draw database relationships, define the role-permission matrix and draft core API contracts.
- **Day 3:** Create the repository, frontend/backend skeletons, MongoDB connection, environment setup and shared UI layout.

---

**Build. Analyze. Prioritize. Convert.**
