# MarketPulse — High-Level Architecture

## 1. Overview

MarketPulse is a B2B Sales & Marketing Intelligence Platform for managing company accounts, contacts, leads, website activity, buying intent, marketing campaigns, tasks, notifications, and analytics.

The application follows a modular MERN-style architecture:

- **Frontend:** React.js
- **Backend:** Node.js and Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT and bcrypt
- **Real-time communication:** Socket.IO
- **API style:** REST

## 2. System Context

The platform supports four primary user roles:

| Role | Main responsibilities |
|---|---|
| Admin | Platform administration and user/role management |
| Sales Manager | Sales-team oversight, lead assignment, and team analytics |
| Sales Representative | Assigned leads, account activity, and follow-ups |
| Marketing Manager | Campaign creation, audience targeting, and campaign analytics |

An ERP demonstration website generates visitor events. MarketPulse receives these events, stores them, calculates company buying intent, and makes the resulting insights available to authorized users.

## 3. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Users["Users"]
        A["Admin"]
        SM["Sales Manager"]
        SR["Sales Representative"]
        MM["Marketing Manager"]
    end

    subgraph External["External / Demo System"]
        ERP["ERP Demonstration Website"]
    end

    subgraph Frontend["React.js Frontend"]
        UI["Application UI"]
        AUTHUI["Login / Registration / Profile"]
        DASH["Analytics Dashboard"]
        CRM["CRM: Companies, Contacts, Leads"]
        CAMPUI["Campaign Management"]
        TASKUI["Tasks & Notifications"]
    end

    subgraph Backend["Node.js + Express.js Backend"]
        API["REST API Gateway"]
        AUTH["Authentication & RBAC"]
        USER["User Management"]
        COMPANY["Company / Account Service"]
        CONTACT["Contact Service"]
        LEAD["Lead Service"]
        ACTIVITY["Activity Tracking Service"]
        SCORE["Buying Intent Scoring Service"]
        CAMPAIGN["Campaign Service"]
        ANALYTICS["Analytics Service"]
        TASK["Task Management Service"]
        NOTIFY["Notification Service"]
        SOCKET["Socket.IO Gateway"]
    end

    subgraph Database["MongoDB"]
        USERS[("Users")]
        COMPANIES[("Companies")]
        CONTACTS[("Contacts")]
        LEADS[("Leads")]
        ACTIVITIES[("Activities")]
        CAMPAIGNS[("Campaigns")]
        CAMPAIGNACCOUNTS[("CampaignAccounts")]
        TASKS[("Tasks")]
        NOTIFICATIONS[("Notifications")]
    end

    A --> UI
    SM --> UI
    SR --> UI
    MM --> UI
    UI --> AUTHUI
    UI --> DASH
    UI --> CRM
    UI --> CAMPUI
    UI --> TASKUI

    AUTHUI --> API
    DASH --> API
    CRM --> API
    CAMPUI --> API
    TASKUI --> API

    API --> AUTH
    API --> USER
    API --> COMPANY
    API --> CONTACT
    API --> LEAD
    API --> ACTIVITY
    API --> SCORE
    API --> CAMPAIGN
    API --> ANALYTICS
    API --> TASK
    API --> NOTIFY

    ERP -->|"Visitor events"| ACTIVITY
    ACTIVITY --> SCORE
    SCORE --> NOTIFY
    NOTIFY --> SOCKET
    SOCKET -.->|"Live updates"| UI

    USER --> USERS
    AUTH --> USERS
    COMPANY --> COMPANIES
    CONTACT --> CONTACTS
    LEAD --> LEADS
    ACTIVITY --> ACTIVITIES
    SCORE --> COMPANIES
    CAMPAIGN --> CAMPAIGNS
    CAMPAIGN --> CAMPAIGNACCOUNTS
    ANALYTICS --> COMPANIES
    ANALYTICS --> CONTACTS
    ANALYTICS --> LEADS
    ANALYTICS --> ACTIVITIES
    ANALYTICS --> CAMPAIGNS
    TASK --> TASKS
    NOTIFY --> NOTIFICATIONS
```

## 4. Frontend Layer

The React.js frontend provides the user interface and communicates with the backend through REST APIs.

### Main UI modules

- **Authentication and profile:** Login, registration where enabled, and profile management.
- **Analytics dashboard:** Summary metrics, charts, and high-intent account insights.
- **CRM:** Company, contact, and lead listing and detail workflows.
- **Campaign management:** Campaign creation, audience selection, and performance views.
- **Tasks:** Assigned work, due dates, and follow-up status.
- **Notifications:** Persistent notification history and live notification updates.

The frontend may hide controls that a role cannot use, but all access restrictions must also be enforced by the backend.

## 5. Backend Layer

The Node.js and Express.js backend exposes REST endpoints and owns application business logic.

| Service | Responsibility |
|---|---|
| REST API Gateway | Routes client requests to the relevant module |
| Authentication & RBAC | Verifies JWTs and enforces role and record-level permissions |
| User Management | Manages user records and profile operations |
| Company / Account Service | Company CRUD, search, filters, and account details |
| Contact Service | Contact records and company associations |
| Lead Service | Lead lifecycle, assignment, and status updates |
| Activity Tracking Service | Receives, validates, and stores website events |
| Buying Intent Scoring Service | Calculates and classifies company intent |
| Campaign Service | Campaigns, audience criteria, and campaign-company membership |
| Analytics Service | Database-backed metrics and aggregations |
| Task Management Service | Task assignment, due dates, and status |
| Notification Service | Creates and retrieves persisted notifications |
| Socket.IO Gateway | Sends authorized real-time updates to connected clients |

## 6. Database Layer

MongoDB stores the platform's operational data. The proposed collections are:

| Collection | Purpose |
|---|---|
| `Users` | User identity, password hash, role, and account status |
| `Companies` | B2B company/account information and intent summary |
| `Contacts` | People associated with companies |
| `Leads` | Potential sales opportunities, stages, and assignments |
| `Activities` | Website and account interaction events |
| `Campaigns` | Marketing campaign configuration and status |
| `CampaignAccounts` | Association between campaigns and target companies |
| `Tasks` | Assigned tasks and follow-up information |
| `Notifications` | Persisted user notifications and read state |

### Main relationships

- One company can have multiple contacts.
- One company can have multiple leads.
- A contact belongs to a company.
- A lead can reference a company and a contact.
- A lead can be assigned to a user.
- An activity can be associated with a company and visitor session.
- A campaign can target multiple companies through CampaignAccounts.
- A task can reference a lead and/or company and has an assignee.
- A notification belongs to a recipient user and may reference a related record.

## 7. Key Data Flows

### 7.1 Authentication

1. A user submits credentials through the React login page.
2. The backend verifies the password hash.
3. On success, the backend issues a JWT.
4. The frontend uses the token for protected API requests.
5. Authentication middleware validates the token, and RBAC middleware checks permissions.

### 7.2 CRM workflow

1. An authorized user creates a company.
2. Contacts are added and associated with the company.
3. A lead is created and optionally linked to a contact.
4. An authorized manager assigns the lead to a representative.
5. The representative updates the lead and records follow-up activity.

### 7.3 Website tracking and buying intent

1. A visitor interacts with the ERP demonstration website.
2. The demo website sends an event to the activity tracking API.
3. The backend validates and stores the event in Activities.
4. Duplicate event submissions are ignored using an event identifier or equivalent idempotency key.
5. The scoring service updates the associated company's intent score.
6. The company is classified as Low, Medium, or High Intent using the approved scoring thresholds.
7. A qualifying High Intent event creates a persisted notification.

### 7.4 Campaign workflow

1. A Marketing Manager creates a campaign.
2. The manager configures audience criteria such as industry, location, company size, and minimum intent score.
3. The backend finds matching companies.
4. Campaign-company membership is stored in CampaignAccounts.
5. Campaign analytics are calculated from persisted campaign and CRM activity data.

### 7.5 Real-time notification workflow

1. The notification service stores a notification in MongoDB.
2. The Socket.IO gateway sends the notification to the intended authenticated user if connected.
3. If the user is offline, the notification remains stored and can be retrieved later through the API.

## 8. Security and Cross-Cutting Concerns

- **JWT authentication:** Protects authenticated API operations.
- **Password hashing:** bcrypt is used; plaintext passwords are never stored.
- **RBAC:** Authorization is enforced server-side for roles and record ownership/team scope.
- **Input validation:** Request bodies, query parameters, IDs, and event payloads are validated.
- **Centralized error handling:** API errors follow a consistent response structure.
- **Secrets management:** Credentials and signing secrets are kept in environment variables and excluded from source control.
- **Logging:** Operational errors are logged without exposing passwords, tokens, or sensitive data.
- **Idempotency:** Repeated tracking events must not inflate activity totals or buying-intent scores.
- **Notification durability:** Notifications are persisted before real-time delivery.
- **API testing:** Endpoints are tested with Postman or an equivalent API client.

## 9. Suggested Backend Project Structure

```text
backend/
├── src/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── sockets/
│   ├── utils/
│   └── app.js
├── server.js
└── .env.example
```

## 10. Suggested Frontend Project Structure

```text
frontend/
├── src/
│   ├── components/
│   ├── pages/
│   ├── layouts/
│   ├── routes/
│   ├── services/
│   ├── context/
│   ├── hooks/
│   └── utils/
└── package.json
```

## 11. Architecture Decisions and Implementation Notes

1. Build the core CRM and authentication workflows before optional AI enhancements.
2. Keep business rules and intent-score calculations in backend services rather than the frontend.
3. Define API contracts and database schemas before parallel module development.
4. Use MongoDB aggregation APIs for dashboard metrics; do not hardcode dashboard values.
5. Persist notifications before attempting Socket.IO delivery.
6. Make activity ingestion idempotent to prevent duplicate scoring.
7. Enforce record-level access in backend queries, not only through frontend visibility.
8. Treat the ERP website as a demonstration event source; do not imply reliable identification of anonymous real-world companies unless a separate, legitimate identification capability is implemented.

## 12. Scope Notes

This document describes the high-level architecture based on the MarketPulse project architecture previously established. Exact field definitions, campaign rules, activity weights, detailed permission rules, and metric formulas should be confirmed against the approved SRS before implementation.
