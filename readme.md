# MarketPulse

MarketPulse is a B2B sales and marketing intelligence workspace built around the repository's [high-level architecture](architecture.md) and [requirements baseline](requirements.md). The app includes a React dashboard, an Express/Mongoose API, a MongoDB data model, authenticated role access, an ERP demo event source, central buying-intent scoring, campaign audiences, tasks, persistent notifications, and Socket.IO delivery.

## Architecture

```text
frontend/  React + Vite workspace and ERP visitor demo (/demo)
backend/   Express REST API, Mongoose models, services, and Socket.IO
MongoDB    Users, Companies, Contacts, Leads, Activities, Campaigns,
           CampaignAccounts, Tasks, and Notifications
```

The browser sends JSON to `/api/v1`. Protected routes use bearer JWTs. The demo site submits visitor events using the separate demo-event key. The backend stores each event by its unique `eventId`, recomputes the associated company's score from stored activity points, persists qualifying notifications, and then emits live updates to authenticated user rooms.

## Local setup

Requirements: Node.js 20.19 or newer and npm, plus a MongoDB instance (local or hosted).

1. Copy `backend/.env.example` to `backend/.env` and set a long random `JWT_SECRET`. Set `MONGODB_URI` to your MongoDB connection string. Change `SEED_ADMIN_PASSWORD` before using the demo beyond a private local machine.
2. Install the root runner and each app's dependencies:

   ```sh
   npm install
   cd backend
   npm install
   cd ../frontend
   npm install
   cd ..
   ```

3. Create the demo data and four sample roles:

   ```sh
   npm run seed
   ```

4. Start the API and frontend together:

   ```sh
   npm run dev
   ```

   On Windows, `.\start-local.ps1` can start MongoDB when needed, seed the database, and launch both apps with local logs under `.runtime/`.

5. Open [http://127.0.0.1:5174](http://127.0.0.1:5174) for MarketPulse. Open [http://127.0.0.1:5174/demo](http://127.0.0.1:5174/demo) for the Northstar ERP demonstration site.

The admin email is `admin@marketpulse.local`. Its password is the value of `SEED_ADMIN_PASSWORD`. The seed script requires a unique password of at least 14 characters and reuses existing sample accounts and records rather than changing their passwords.

For deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md). The production defaults use an HttpOnly, SameSite=Strict, Secure cookie when the frontend and API share a site. `AUTH_TRANSPORT=bearer` enables expiring bearer JWTs for separate-site hosts such as the included Vercel + Render setup. `COOKIE_SECURE=false` is for controlled local proxy testing only. Never put server secrets in a `VITE_*` variable. The public browser demo sends events only in Vite development mode. Production event integrations must submit from a trusted server using `x-demo-event-key`.

For initial production access, run `npm run admin:create` from `backend/` with `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (14+ characters) set in the process environment. The command creates one administrator and refuses to overwrite an existing account. The demo `npm run seed` command is disabled when `NODE_ENV=production`.

## Features

- Four roles: Admin, Sales Manager, Sales Representative, and Marketing Manager.
- JWT sign-in, account status checks, profile editing, and bcrypt password hashes.
- Searchable, filterable, paginated company, contact, lead, task, campaign, and activity lists.
- Server-side access checks, manager-only lead assignments, and admin team management.
- Visitor activity ingestion with event-key validation, rate limiting, and duplicate-event protection.
- Central intent weights and score bands: Low 0–39, Medium 40–69, High 70–100.
- Persisted notifications before live socket delivery.
- Campaign audience criteria for industry, location, company size, and minimum intent score; matching accounts are stored as CampaignAccounts.
- Dashboard figures and charts derived from MongoDB queries.
- Mobile-friendly UI, CSV exports for visible records, task status updates, and the ERP demo website.

## API map

Base path: `/api/v1`. Except for sign-in, health, and trusted event ingestion, endpoints require an authenticated session. Development accepts bearer JWTs; production uses the HttpOnly session cookie (bearer tokens are still accepted for server integrations).

| Area | Routes |
|---|---|
| Health/auth/profile | `GET /health`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/me` |
| Team (active assignees) | `GET /team` |
| Admin users | `GET /users`, `POST /users`, `PATCH /users/:id` |
| CRM | `GET/POST /companies`, `/contacts`, `/leads` and `GET/PATCH/DELETE /:id` |
| Activity | `POST /activities` with `x-demo-event-key`; authenticated `GET /activities` |
| Campaigns | `GET/POST /campaigns`, `PATCH/DELETE /campaigns/:id`, `POST /campaigns/:id/audience`, `GET /campaigns/:id/accounts` |
| Tasks | `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/:id` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Campaign reporting | `GET /campaigns/:id/performance`, `PATCH /campaigns/:id/accounts/:accountId/performance` |
| Analytics | `GET /dashboard` |

List endpoints accept `page`, `limit` (maximum 100), `q`, and supported module filters. Responses use `{ items, page, limit, total, pages }`. Errors use `{ error: { message, details? } }`.

### Activity event example

```json
{
  "eventId": "unique-browser-generated-id",
  "visitorId": "anonymous-visitor-id",
  "sessionId": "session-id",
  "type": "pricing_view",
  "page": "/pricing",
  "occurredAt": "2026-12-09T10:00:00.000Z"
}
```

Recognized weights are configured in `backend/src/services/intent.js`. Events without a company association are retained but do not affect an account's score. The demo intentionally does not identify anonymous visitors as real-world companies.

## Demo accounts and local assumptions

The seed script creates the Admin, Sales Manager, Sales Representative, and Marketing Manager accounts with the configured seed password. The dashboard currently treats managers as workspace-wide viewers, while Sales Representatives see records assigned to or owned by them. These are implementation defaults because the requirements file marks the final permission matrix and team scoping as TBD. Confirm that policy before production use.

Scoring weights and the 0–39 / 40–69 / 70–100 thresholds follow the implementation plan accompanying the repository. They should be replaced if the approved SRS defines different rules. Notifications for newly high-intent accounts currently go to active Admins and Sales Managers.

The local browser demo uses the development event key, which is not a security boundary. Production builds omit browser event submission. A trusted ERP integration server can post events with the server-side `DEMO_EVENT_KEY`; the backend validates the event type and rate-limits intake. Anonymous visitors remain unassociated unless a legitimate, consented company match is provided by that integration.

Campaign performance counts come from `CampaignAccounts` records. Admins and Marketing Managers can maintain enquiry and conversion counts for each matched account. This reports recorded results; campaign delivery, CRM attribution, consent management, and visitor identity resolution require approved integrations and are not implemented.

Production rollout still requires the organization to approve the role/record permission matrix, intent weights, campaign metric definitions, event retention and consent rules, data backup/restore targets, and the hosting/network topology. The current defaults are documented in this file; they should be reviewed against the approved SRS before handling real customer data.

The source requirements describe registration, recovery, campaign delivery, production ERP integration, and advanced AI as TBD or out of scope. This build does not add those flows or claim email/SMS delivery, AI predictions, or reliable visitor-to-company identification.

