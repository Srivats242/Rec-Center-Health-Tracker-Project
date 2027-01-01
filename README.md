# CS1530 - Rec Center Health Tracker

**[Live demo on Render](https://rec-center-health-tracker-project.onrender.com/)** · [GitHub Pages backup](https://srivats242.github.io/Rec-Center-Health-Tracker-Project/) · No sign-in required

Choose **Log Workout**, enter a fictional activity and save. Scroll down to add a lunch and a goal. The Express API gives each visitor a separate signed guest session and stores records in temporary PostgreSQL. Use fictional values only. Sessions expire after an hour. Reset starts a new session. A restart clears the database. The cloud service excludes the classroom login and student directory. The backup supports workouts in the current tab.

Render can take about a minute to start after inactivity. The Dockerfile runs the cloud version. Demo data resets when the container restarts.

A full-stack web application that helps University of Pittsburgh students track their workouts, meals, and health goals. The demo simulates Pitt sign-in, saves workouts and meals, and validates goal submissions.

## Contribution and scope

This is my fork of [ndokaman/CS1530-PROJECT](https://github.com/ndokaman/CS1530-PROJECT). I implemented the [gateway and ping endpoint](https://github.com/Srivats242/Rec-Center-Health-Tracker-Project/commit/e4da6ef), [goal submission, validation middleware and error handler](https://github.com/Srivats242/Rec-Center-Health-Tracker-Project/commit/a8da8ae), and [error documentation](docs/api-errors.md). Other team members built the client, authentication stub, workout service and meal service. The integration tests below extend the fork.

| Demo sign-in | Dashboard | Protected workout form |
| --- | --- | --- |
| ![Local sign-in](docs/screenshots/login.png) | ![Demo student dashboard](docs/screenshots/dashboard.png) | ![Workout form](docs/screenshots/workout.png) |

## Try the gateway locally

Run `npm ci` in `backend`, leave `DATABASE_URL` unset for an in-memory demo and run `npm start`. In a second terminal run `npm ci` and `npm run dev` from `frontend`. Use fictional inputs. The callback accepts a mock code and issues a JWT. The form only checks that both fields are filled. It does not authenticate with the university. The debug student list is public in this prototype. Do not expose this server or use real health data.

```powershell
$base = "http://localhost:3000"
$session = Invoke-RestMethod "$base/auth/pitt/callback?code=demo&username=alex"
$headers = @{Authorization = "Bearer $($session.accessToken)"}
$entry = @{date="2025-04-08"; type="Cardio"; exercise="Rowing"; duration=20; intensity="Medium"}
Invoke-RestMethod "$base/workouts" -Method Post -Headers $headers -ContentType "application/json" -Body ($entry | ConvertTo-Json)
Invoke-RestMethod "$base/workouts" -Headers $headers
```

| Route | Request and behavior |
|---|---|
| GET /auth/pitt/callback | `code` required, `username` optional. Returns `accessToken` and `user` or 400. |
| GET /workouts | Bearer token required. Returns the subject’s workouts under `data`. |
| POST /workouts | Body as above, positive numeric duration. Returns 201 or 400. |
| POST /meals | `date`, `mealType`, `name` required. Optional calories and macros. Returns 201 or 400. |
| POST /goals | `type` and `target` required. Returns 201 with submitted data or 400 with missing fields. |

Protected routes return 401 for absent, invalid or expired tokens. The gateway supplies ownership from the signed subject. A second login with another username cannot list the first username’s workouts. The mock callback permits arbitrary usernames, so this isolation depends on simulated identities.

### Demo database

```mermaid
erDiagram
    students ||--o{ workouts : logs
    students ||--o{ meals : records
    students {
      int id PK
      text pitt_sub UK
      text username
    }
    workouts {
      int id PK
      text user_id
      date date
      int duration
    }
    meals {
      int id PK
      text user_id
      date date
      text meal_type
    }
```

[Demo schema](backend/db/demo-schema.sql) uses logical joins from `user_id` to `pitt_sub`. The service implements these relationships without database foreign keys. The separate migration schema below describes a broader design.

### Test evidence

Run `npm test -- --runInBand --coverage` from `backend`. Local result across three suites was **10 tests passed**, 74.50% statement coverage and 73.43% branch coverage. [Integration tests](backend/gateway/session.integration.test.js) use Supertest through Express and pg-mem, including login, missing credentials, malformed requests, persistence and owner isolation. A real PostgreSQL server and university identity provider were outside this run.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Auth | Simulated Pitt sign-in + signed JWT |
| Deployment | Render (backend + DB) + Vercel (frontend) |
| Version Control | GitHub |

---
## Features

### Backend — API Gateway
**GET /ping**
A health check endpoint that confirms the server is running. Returns `{ "message": "pong" }` with a 200 status. No authentication required.

**Pitt SSO Authentication**
Stubs out the Pitt SSO login flow. Hit `/auth/pitt/login` to get a mock login URL, then `/auth/pitt/callback?code=mock-auth-code` to receive a JWT token for use in authenticated requests.

**JWT Authentication Middleware**
Protects routes by validating Bearer tokens on every request. Returns 401 if the token is missing or invalid.

**Input Validation Middleware**
Validates that required fields are present in request bodies before processing. Returns 400 with a list of missing fields if validation fails.

**POST /goals**
Creates a new health goal for the authenticated user. Requires a valid JWT Bearer token and a request body with `type` and `target` fields. Returns 201 on success.

**GET /goals**
Returns an empty placeholder list after JWT verification. Goal submissions are validated and echoed without persistence.

**GET /db-ping**
Verifies the backend is successfully connected to the PostgreSQL database. Returns the current server time if connected.

**Global Error Handler**
Catches any unhandled errors across the application and returns a clean 500 response instead of crashing the server.

---

### Backend — Workout & Meal Tracking
**POST /workouts**
Logs a new workout entry for the authenticated user. Connects to PostgreSQL and returns 201 on success.

**GET /workouts**
Retrieves all workout entries for the authenticated user from the database.

**POST /meals**
Logs a new meal entry for the authenticated user. Connects to PostgreSQL and returns 201 on success.

**GET /meals**
Returns an empty placeholder list. POST /meals stores rows, but the listing route is unfinished.

---

### Database
**PostgreSQL Schema**
Defines tables for Student, WorkoutEntry, MealEntry, Goal, and HealthLog. Run `node db/migrate.js` to apply the schema to your database.

**Database Connection Pool**
Manages PostgreSQL connections efficiently using a connection pool (5 s connection timeout, 30 s idle timeout), shared across all backend services.

---

### Frontend
**Login Page**
Allows students to log in via Pitt SSO stub. Stores a JWT token in localStorage on successful login and redirects to the dashboard.

**Dashboard**
Main landing page after login. Shows an overview of the student's health tracking activity. Protected route — redirects to login if not authenticated.

**Workout Log Form**
Form for logging a new workout entry. Protected route — requires authentication to access.

**Protected Routes**
Any route that requires authentication automatically redirects unauthenticated users to the login page.

**React Router Navigation**
Client-side routing between Login, Dashboard, and Workout Log pages without full page reloads.

## Project Structure
CS1530-PROJECT/
├── frontend/
│   ├── src/
│   │   ├── pages/        (Login, Dashboard, WorkoutLog)
│   │   ├── components/   (Layout, ProtectedRoute)
│   │   ├── lib/          (auth helpers)
│   │   └── App.jsx
│   └── vite.config.js
├── backend/
│   ├── gateway/          (SS2 - API Gateway)
│   ├── auth/             (SS3 - Auth Service)
│   ├── workouts/         (SS4 - Workout CRUD)
│   ├── meals/            (SS4 - Meal CRUD)
│   ├── db/               (SS5 - DB connection pool)
│   └── package.json
├── db/
│   ├── schema.sql        (PostgreSQL schema)
│   └── migrate.js        (migration script)
└── README.md

## Setup & Installation

### Prerequisites
- Node.js installed
- PostgreSQL database (or Render account)
- Git

### 1. Clone the repository
```bash
git clone https://github.com/aaravkakade/CS1530-PROJECT.git
cd CS1530-PROJECT
```

### 2. Set up the backend
```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` folder:
PORT=3000
JWT_SECRET=your-secret-here
JWT_EXPIRES_IN=1h
DATABASE_URL=your-postgresql-connection-string
### 3. Run database migrations
```bash
cd db
npm install
node migrate.js
```

The migration applies `db/schema.sql`, which creates the following tables (safe to re-run — uses `CREATE TABLE IF NOT EXISTS`):
┌─────────────────────────────────┐
│            Student              │
├─────────────────────────────────┤
│ id              SERIAL  PK      │
│ pitt_username   VARCHAR UNIQUE  │
│ email           VARCHAR UNIQUE  │
│ display_name    VARCHAR         │
│ created_at      TIMESTAMP       │
└──────────────┬──────────────────┘
│ student_id (FK)
┌───────┴────────────────────────────────────┐
│                                            │
┌──────▼──────────────────────┐   ┌────────────────▼────────────────┐
│        WorkoutEntry         │   │           MealEntry              │
├─────────────────────────────┤   ├─────────────────────────────────┤
│ id              SERIAL  PK  │   │ id              SERIAL  PK      │
│ student_id      INT     FK  │   │ student_id      INT     FK      │
│ workout_type    VARCHAR      │   │ meal_name       VARCHAR         │
│ duration_minutes INT         │   │ calories        INT             │
│ calories_burned INT          │   │ protein_g       DECIMAL(6,2)    │
│ notes           TEXT         │   │ carbs_g         DECIMAL(6,2)    │
│ logged_at       TIMESTAMP   │   │ fat_g           DECIMAL(6,2)    │
└─────────────────────────────┘   │ logged_at       TIMESTAMP       │
└─────────────────────────────────┘
┌──────────────────────────────┐   ┌─────────────────────────────────┐
│            Goal              │   │           HealthLog              │
├──────────────────────────────┤   ├─────────────────────────────────┤
│ id              SERIAL  PK   │   │ id              SERIAL  PK      │
│ student_id      INT     FK   │   │ student_id      INT     FK      │
│ goal_type       VARCHAR      │   │ log_date        DATE            │
│ target_value    DECIMAL(8,2) │   │ weight_lbs      DECIMAL(5,2)    │
│ target_date     DATE         │   │ sleep_hours     DECIMAL(4,2)    │
│ is_achieved     BOOLEAN      │   │ water_oz        INT             │
│ created_at      TIMESTAMP    │   │ mood_score      INT (1–5)       │
└──────────────────────────────┘   │ created_at      TIMESTAMP       │
└─────────────────────────────────┘

> All child tables reference `Student.id` with `ON DELETE CASCADE` — deleting a student removes all their associated records.

### 4. Set up the frontend
```bash
cd frontend
npm install
```

### Testing

Backend tests use Jest and Supertest for API endpoint testing.

```bash
cd backend
npx jest
```

---

## Running the Application

### Start the backend
```bash
cd backend
node gateway/index.js
```
Server runs on `http://localhost:3000`

### Start the frontend
```bash
cd frontend
npm run dev
```
Frontend runs on `http://localhost:5173`

---

## API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | /ping | Health check | No |
| GET | /auth/pitt/login | Pitt SSO login stub | No |
| GET | /auth/pitt/callback | SSO callback + JWT issuance | No |
| GET | /workouts | Get workouts | Yes |
| POST | /workouts | Log a workout | Yes |
| GET | /meals | Get meals | Yes |
| POST | /meals | Log a meal | Yes |
| GET | /goals | Get goals | Yes |
| POST | /goals | Create a goal | Yes |
| GET | /db-ping | Database connection check | No |

---

## Team Members & Contributions

| Name | Role | Contributions |
|------|------|--------------|
| Henry Ndoka | Scrum Master | Set up GitHub repo, folder structure, branch protection |
| Daniel A. Richard | Product Owner | PostgreSQL schema, migration scripts, /db-ping endpoint |
| Tanishq Bansod | Developer | Auth service skeleton, Pitt SSO stub, JWT middleware |
| Srivats Pulumati | Developer | API Gateway scaffold, input validation middleware, POST /goals, error handler |
| Aarav S. Kakade | Developer | Workout and meal CRUD endpoints, unit tests, PostgreSQL integration |
| Ajay Adhithiya Ohm Nathan | Developer | React + Vite + Tailwind setup, Login page, Dashboard, Workout Log form |
