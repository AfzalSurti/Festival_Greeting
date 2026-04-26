# 🎉 FestiveSend — Festival WhatsApp Sender
### By GoMindz

Auto-sends AI-generated WhatsApp festival greetings to all customers of every registered business client.

---

## Project Structure

```
Festival_Greeting_Message/
├── backend/
│   ├── index.js          ← Express API server
│   ├── db.js             ← Neon PostgreSQL connection + table setup
│   ├── scheduler.js      ← Cron job runs 8 AM daily for ALL clients
│   ├── festivals.js      ← All 40+ festival dates
│   ├── .env              ← Your credentials
│   ├── middleware/
│   │   └── auth.js       ← JWT verification
│   └── routes/
│       ├── auth.js       ← /api/auth/register, login, me
│       ├── contacts.js   ← /api/contacts CRUD + bulk import
│       ├── logs.js       ← /api/logs + stats
│       └── admin.js      ← /api/admin (your internal panel)
└── frontend/
    └── src/
        ├── App.js
        ├── pages/
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   └── Dashboard.jsx
        └── index.js
```

---

## Setup & Run

### Step 1 — Backend

```bash
cd backend
npm install
npm start
```

Server runs on: http://localhost:5000

### Step 2 — Frontend (new terminal)

```bash
cd frontend
npm install
npm start
```

Frontend runs on: http://localhost:3000

---

## Environment Variables (backend/.env)

```
DATABASE_URL=your_neon_connection_string
JWT_SECRET=gomindz_festival_secret_2025
ACCESS_TOKEN=your_meta_access_token
OPEN_ROUTER_KEY=your_openrouter_key
MODEL_NAME=openai/gpt-4o-mini
PORT=5000
ADMIN_KEY=gomindz_admin_2025
```

---

## How the Full Flow Works

1. Business visits your site → Registers with name, email, plan
2. They pay (Razorpay/manual) → You get notified
3. You register their WhatsApp number on Meta → Get their phone_number_id + access_token
4. You call Admin API to activate their account with Meta credentials
5. They log in → Add customer contacts via dashboard or CSV
6. Every day at 8 AM IST → Scheduler auto-sends AI festival messages to all their contacts
7. They see delivery logs in dashboard

---

## Admin API (Your Internal Use)

Add header: `x-admin-key: gomindz_admin_2025`

### Get all clients
```
GET /api/admin/clients
```

### Activate client after Meta setup
```
PUT /api/admin/clients/:id/activate
Body: {
  "phone_number_id": "1131421096713433",
  "access_token": "EAAOHpg...",
  "whatsapp_number": "919876543210"
}
```

### Deactivate client
```
PUT /api/admin/clients/:id/deactivate
```

---

## CSV Import Format

Upload a `.csv` file with this format:
```
name,phone_number
Rahul Sharma,919876543210
Priya Patel,919823456789
```

---

## Database Tables

| Table | Purpose |
|---|---|
| clients | Business accounts with Meta credentials |
| contacts | Each client's customer phone numbers |
| message_logs | Every message sent — festival, status, timestamp |

---

## Keep Running 24/7 (Production)

```bash
# Install PM2
npm install -g pm2

# Start backend with PM2
cd backend
pm2 start index.js --name "festivesend-backend"
pm2 save
pm2 startup
```

---

## Tech Stack

- Backend: Node.js + Express + PostgreSQL (Neon)
- Frontend: React + React Router
- WhatsApp: Meta WhatsApp Cloud API
- AI: OpenRouter (GPT-4o-mini)
- Scheduler: node-cron (IST timezone)
- Auth: JWT (7 day expiry)
