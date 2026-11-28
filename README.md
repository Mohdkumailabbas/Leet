# CodeRecall

CodeRecall is a full-stack DSA practice tracker built with React, Express, MongoDB, and Mongoose. It combines a personal question library with an outcome-based spaced repetition schedule, revision history, and database-backed progress analytics.

## Run locally

### Requirements

- Node.js 20 or newer and npm
- MongoDB Atlas, or a local MongoDB replica set (revision writes use transactions)

For local MongoDB, run a replica set (the sample connection string expects the name `rs0`): start MongoDB with `mongod --replSet rs0 --dbpath C:\data\db`, then run `mongosh --eval "rs.initiate()"` once. MongoDB Atlas already supports transactions.

### Setup

1. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`).
2. Set `MONGODB_URI` and replace `JWT_SECRET` with a random value of at least 32 characters.
3. From the project root, run:

   ```sh
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`. The API listens at `http://localhost:5000`.

The client proxies `/api` requests to the local API. For a separate frontend/API deployment, set `VITE_API_URL` to the API base URL and configure `CLIENT_ORIGIN` to the frontend origin. Cross-site deployments also need cookie settings adjusted to use `SameSite=None; Secure` and a CSRF strategy suitable for that deployment.

### Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `NODE_ENV` | No | `development` or `production` |
| `PORT` | No | API port; defaults to `5000` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signing secret, minimum 32 characters |
| `CLIENT_ORIGIN` | No | Allowed browser origin; defaults to `http://localhost:5173` |
| `EMAIL_HOST` | For email | SMTP server hostname |
| `EMAIL_PORT` | For email | SMTP port; defaults to `587` |
| `EMAIL_USER` | For email | SMTP account |
| `EMAIL_PASSWORD` | For email | SMTP credential |
| `EMAIL_FROM` | No | Sender shown in reminder emails |

Email reminders remain disabled unless enabled in the user’s preferences and SMTP variables are configured.

## What is implemented

- Email/password registration and login, bcrypt password hashing, protected API routes, and HTTP-only JWT cookies.
- Account profile editing and password changes with current-password verification.
- User-scoped question creation, editing, deletion, search, filters, sorting, and JSON import.
- Configurable spaced repetition intervals (default `1, 3, 7, 20, 45` days) with `easy`, `hint`, and `failed` outcomes and a persisted revision history.
- Dashboard activity and counts, topic performance derived from review outcomes, and a responsive dark/light interface.
- Daily local-time revision email digest with per-user/day duplicate protection.
- LeetCode username and verified profile-stat manual import.

LeetCode profile and submission endpoints are not a stable, officially supported public API. The application does not fabricate profile values or request LeetCode credentials. Live profile syncing and recent-submission data are not enabled; profile values and question records can be imported manually.

## API overview

All API routes are under `/api/v1`.

| Endpoint | Methods | Purpose |
|---|---|---|
| `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me` | `POST`, `GET` | Account access |
| `/users/me` | `PATCH` | Update display name |
| `/users/me/password` | `PATCH` | Change password after verifying the current password |
| `/users/me/preferences` | `PATCH` | Intervals, timezone, theme, reminders |
| `/questions` | `GET`, `POST` | Search/list and create questions |
| `/questions/topics` | `GET` | List topics available in the signed-in user’s library |
| `/questions/import` | `POST` | Import up to 100 question records |
| `/questions/:id` | `GET`, `PATCH`, `DELETE` | Manage an owned question |
| `/questions/:id/revisions` | `GET`, `POST` | Read history and record an outcome |
| `/revisions/due`, `/revisions/upcoming`, `/revisions/history` | `GET` | Revision queue |
| `/dashboard/summary`, `/dashboard/analytics/topics` | `GET` | Dashboard and analytics data |
| `/integrations/leetcode` | `GET`, `PUT` | Read profile data and save username |
| `/integrations/leetcode/import` | `POST` | Import manually verified profile stats |
| `/health` | `GET` | API health check |

## Revision behavior

- A new question is scheduled for the first configured interval after its solve date.
- Remembered easily advances to the next configured interval; after the final interval, the interval grows by 1.5×.
- Needed a hint schedules the next review at 1.2× the current interval.
- Couldn’t solve resets to the first configured interval.
- The question update and history insert are committed in a MongoDB transaction.

Topic recall scores count an easy review as full credit, a hint as half credit, and a failed review as zero. A topic is marked weak/strong only after at least three reviews, so small samples are not presented as conclusions.

## Validation

Run the API’s focused unit tests and the production client build:

```sh
npm test --workspace=server
npm run build
```

The API requires a reachable MongoDB instance to start. SMTP reminders require a configured SMTP account to deliver email.
