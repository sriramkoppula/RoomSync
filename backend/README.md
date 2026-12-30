# Roommate Management System — Backend

A CommonJS Node.js + Express + MongoDB REST API for authentication, household membership, shared expenses, expense splitting, household tasks, payment settlements and dashboard summaries.

## Requirements

- Node.js 18 or newer
- npm
- MongoDB local instance or MongoDB Atlas database
- Postman (recommended)

## 1. Install

```bash
npm install
```

## 2. Configure environment

Copy `.env.example` to `.env`:

Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Windows CMD:
```cmd
copy .env.example .env
```

Edit `.env` and set:
- `MONGODB_URI`: your MongoDB connection string
- `JWT_SECRET`: a long, private random string
- `CLIENT_URL`: your frontend origin, e.g. `http://localhost:5173`
- `PORT`: API port (default 5000)

Never commit `.env` or share your JWT secret.

## 3. Run

Development:
```bash
npm run dev
```

Production-style local run:
```bash
npm start
```

Health check:
`GET http://localhost:5000/api/health`

## 4. Authentication

Register:
`POST /api/auth/register`
```json
{ "name": "Asha", "email": "asha@example.com", "password": "password123" }
```

Login:
`POST /api/auth/login`
```json
{ "email": "asha@example.com", "password": "password123" }
```

Copy the returned `token`. For protected endpoints add this header in Postman:
`Authorization: Bearer YOUR_TOKEN`

Current-user:
`GET /api/auth/me`

Logout:
`POST /api/auth/logout`

This starter returns JWTs in JSON and expects the client to remove the token on logout. If you later choose httpOnly cookies, configure cookie flags, CSRF protection and deployment settings before using them.

## 5. Household workflow

1. Register and login as the first roommate.
2. Create a household:
`POST /api/households`
```json
{ "name": "Sunrise Apartment", "address": "Mumbai" }
```
3. Save the returned `inviteCode`.
4. Register/login as another roommate.
5. Join using:
`POST /api/households/join`
```json
{ "inviteCode": "YOUR_INVITE_CODE" }
```
6. Get your households:
`GET /api/households`

## 6. Expense workflow

Create an equal split:
`POST /api/expenses`
```json
{
  "householdId": "HOUSEHOLD_ID",
  "title": "Monthly groceries",
  "amount": 1500,
  "category": "groceries",
  "paidBy": "PAYER_USER_ID",
  "splitType": "equal"
}
```
If `participants` is omitted, the amount is split equally among all current household members.

Custom split:
```json
{
  "householdId": "HOUSEHOLD_ID",
  "title": "Electricity",
  "amount": 1200,
  "paidBy": "PAYER_USER_ID",
  "splitType": "custom",
  "participants": [
    { "user": "USER_ID_1", "share": 700 },
    { "user": "USER_ID_2", "share": 500 }
  ]
}
```

Percentage split:
```json
{
  "householdId": "HOUSEHOLD_ID",
  "title": "Internet",
  "amount": 900,
  "paidBy": "PAYER_USER_ID",
  "splitType": "percentage",
  "participants": [
    { "user": "USER_ID_1", "percentage": 60 },
    { "user": "USER_ID_2", "percentage": 40 }
  ]
}
```

Other expense endpoints:
- `GET /api/expenses/:householdId`
- `GET /api/expenses/:householdId/summary`
- `GET /api/expenses/single/:id`
- `PUT /api/expenses/:id`
- `DELETE /api/expenses/:id`

Amounts are stored internally as integer paise to avoid common floating-point currency errors. API input/output amounts are in rupees.

## 7. Tasks

Create:
`POST /api/tasks`
```json
{
  "householdId": "HOUSEHOLD_ID",
  "title": "Clean kitchen",
  "description": "Wipe counters and wash dishes",
  "assignedTo": "ROOMMATE_USER_ID",
  "dueDate": "2027-01-02T18:00:00.000Z",
  "priority": "high"
}
```

Endpoints:
- `GET /api/tasks/:householdId`
- `GET /api/tasks/:householdId?status=pending`
- `GET /api/tasks/:householdId?assignedTo=USER_ID`
- `PATCH /api/tasks/:id/status` body `{ "status": "completed" }`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`

## 8. Settlements

- `GET /api/settlements/:householdId` — net balances
- `GET /api/settlements/:householdId/suggestions` — suggested transfers
- `GET /api/settlements/:householdId/history` — payment records
- `POST /api/settlements` — create a pending payment record
- `PATCH /api/settlements/:id/status` — recipient/admin confirms with `{ "status": "completed" }` or rejects with `{ "status": "rejected" }`

A pending settlement does not affect balances. Only a completed settlement affects the calculated balance. The app does not process UPI/bank payments; this is a manual confirmation ledger, not a payment gateway.

## 9. Dashboard

`GET /api/dashboard/:householdId`

Returns household name, member count, expense totals, task counts, pending settlement count and member balances.

## API route overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/logout` | Client-side token logout |
| POST | `/api/households` | Create household |
| GET | `/api/households` | My households |
| POST | `/api/households/join` | Join with invite code |
| GET | `/api/households/:id` | Household details |
| GET | `/api/households/:id/members` | Members |
| DELETE | `/api/households/:id/members/:userId` | Remove member |
| POST | `/api/expenses` | Create expense |
| GET | `/api/expenses/:householdId` | List expenses |
| GET | `/api/expenses/:householdId/summary` | Expense summary |
| GET | `/api/expenses/single/:id` | One expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:householdId` | List tasks |
| PUT | `/api/tasks/:id` | Update task |
| PATCH | `/api/tasks/:id/status` | Update task status |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/settlements/:householdId` | Balances |
| GET | `/api/settlements/:householdId/suggestions` | Suggested transfers |
| GET | `/api/settlements/:householdId/history` | Payment history |
| POST | `/api/settlements` | Record pending payment |
| PATCH | `/api/settlements/:id/status` | Confirm/reject payment |
| GET | `/api/dashboard/:householdId` | Dashboard summary |

## Notes before deployment

This is a functional internship/MVP foundation, not a fully audited financial product. Before production:
- Add automated unit/integration tests and API schema documentation.
- Add pagination and stricter validation/rate limits for public endpoints.
- Consider MongoDB transactions for multi-document workflows.
- Add invite-code expiry/rotation and member-leave workflows.
- Add audit logs for expense edits, deletions and payment confirmations.
- Review settlement confirmation rules with your project owner.
- Use HTTPS and secure token storage in the frontend.
- Add a real payment provider only if the project explicitly requires payment processing.

## Common issues

**MongoDB connection error:** check `MONGODB_URI`, Atlas network access and database user credentials.

**401 Unauthorized:** login again and pass `Authorization: Bearer <token>`.

**CORS error:** set `CLIENT_URL` to the exact frontend origin, including port.

**Invalid ObjectId:** ensure IDs copied from MongoDB are complete 24-character ObjectIds.
