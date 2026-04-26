# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FestiveSend — Auto-sends AI-generated WhatsApp festival greetings to customers of registered business clients.

## Commands

### Backend
```bash
cd backend
npm install          # Install dependencies
npm start            # Run Express server on port 5000
```

### Frontend
```bash
cd frontend
npm install          # Install dependencies
npm start            # Run React dev server on port 3000
```

### Festival Sender (standalone scheduler)
```bash
cd festival_sender
npm install          # Install dependencies
npm start            # Run scheduler
npm test             # Run tests
```

## Architecture

**Three-module structure:**

1. **backend/** — Express API server with PostgreSQL (Neon) database
   - `index.js` — Main server, initializes DB and scheduler
   - `scheduler.js` — Cron job runs daily at 8:00 AM IST, triggers AI message generation + WhatsApp sending
   - `festivals.js` — 40+ festival dates with mm-dd format
   - `routes/` — auth, contacts, logs, messages, admin endpoints
   - `middleware/auth.js` — JWT verification for user routes

2. **frontend/** — React SPA with React Router
   - Pages: Login, Register, Dashboard, AdminDashboard
   - PrivateRoute/AdminRoute wrappers for protected routes
   - Uses localStorage for token storage

3. **festival_sender/** — Standalone scheduler module (alternative deployment)

## Data Flow

1. Business registers → stored in `clients` table (inactive until admin activates)
2. Admin adds Meta WhatsApp credentials (phone_number_id, access_token) via `/api/admin/clients/:id/activate`
3. Client logs in → adds contacts via dashboard or CSV bulk import
4. Daily at 8 AM IST: scheduler finds today's festivals → generates AI messages via OpenRouter (GPT-4o-mini) → sends via WhatsApp Cloud API → logs to `message_logs`

## Database Schema

- `clients` — business accounts with Meta credentials, is_active flag
- `contacts` — customer phone numbers, linked to client_id
- `message_logs` — sent message history with festival_name, status, timestamp

## Environment Variables (backend/.env)

```
DATABASE_URL=neon_connection_string
JWT_SECRET=your_secret
ACCESS_TOKEN=meta_access_token
OPEN_ROUTER_KEY=openrouter_api_key
MODEL_NAME=openai/gpt-4o-mini
PORT=5000
ADMIN_KEY=gomindz_admin_2025
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
```

## API Authentication

- User routes: `Authorization: Bearer <jwt_token>` (7-day expiry)
- Admin routes: Same JWT format, decoded payload must have `role: 'admin'`

# Project Master Instructions

## Code Quality Rules
- Always follow clean architecture and separation of concerns
- Every function should do ONE thing only
- No hardcoded values — use constants or environment variables
- Always handle errors explicitly — no silent failures
- Validate all inputs at the boundary (API layer)
- Never expose stack traces or sensitive info in API responses

## Structure Rules
- Follow MVC strictly: routes → controllers → services → models
- Keep business logic in services, never in routes
- Group files by feature, not by type
- Every module must be independently testable

## Scalability Rules
- Write stateless code — no in-memory state between requests
- Use async/await consistently, never mix with callbacks
- Database queries must use indexes — explain your query choices
- No N+1 queries — use joins or batch fetches

## Bug Prevention Rules
- Always check for null/undefined before accessing properties
- Use try/catch on every async operation
- Log errors with context (which function, what input failed)
- Write defensive code — assume inputs will be wrong

## My Learning Rules (IMPORTANT)
- After every change, explain WHY you made that decision
- If you refactor something, explain what was wrong before
- Point out any bad patterns you find in my existing code
- Suggest better approaches even if current code works
- Teach me the principle behind each fix, not just the fix

## Before Writing Any Code
1. Explain what you're about to do and why
2. Mention any tradeoffs in your approach
3. Flag if my existing code has issues related to this task

## After Writing Code
1. Summarize what changed and why
2. Point out one thing I should learn from this change
3. Suggest what to test manually