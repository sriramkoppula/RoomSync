# RoomSync — Roommate Management System

A full-stack roommate management application that helps roommates manage shared households, expenses, tasks, and settlements through a modern, responsive dark-themed interface.

## Tech Stack

### Frontend
- React 18 + Vite 6 (JavaScript)
- React Router v7
- Axios
- Lucide React
- Recharts
- CSS3

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT Authentication
- REST API

## Features & Modules

### 1. Authentication
- User registration and login
- Client-side and server-side validation
- JWT authentication
- Protected routes
- Automatic authorization headers
- Profile fetching and logout

### 2. Dashboard
- Household overview and roommate count
- Total expenses and expense amount
- Pending and completed tasks
- Pending settlements
- Roommate net balances
- Expense category charts
- Recent activities

### 3. Households
- Create and view households
- Join using invite codes
- View household members
- Copy invite codes
- Manage household membership

### 4. Expenses
- Add, edit, view, filter, search, and delete expenses
- Categories: Rent, Groceries, Electricity, Water, Internet, Maintenance, Transport, and Other
- Equal, Custom, and Percentage expense splitting
- Expense summaries and category breakdowns

### 5. Tasks
- Create, edit, assign, and delete tasks
- Set due dates and priorities
- Update task statuses
- List and Calendar views

### 6. Settlements & Payments
- View roommate net balances
- Simplified payment suggestions
- Record manual payments
- Payment methods: Cash, UPI, Bank Transfer, and Other
- Confirm or reject pending payments
- View payment history

> **Note:** Payments are manually recorded and confirmed. No payment gateway is integrated.

## Project Structure

```text
RoomSync/
├── backend/
│   ├── src/
│   ├── package.json
│   └── ...
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   ├── services/
│   ├── styles/
│   └── utils/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## Getting Started

### Prerequisites
- Node.js and npm
- MongoDB Atlas account or a MongoDB instance

### 1. Clone the repository

```bash
git clone https://github.com/sriramkoppula/RoomSync.git
cd RoomSync
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

Configure the backend environment variables using the backend's environment example or configuration requirements.

Configure the frontend `.env` in the project root:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

Do not commit real database credentials, JWT secrets, or other sensitive environment values.

### 5. Start the backend

From the `backend` directory:

```bash
npm run dev
```

- **Backend URL:** http://localhost:8000
- **Health check:** http://localhost:8000/api/health

### 6. Start the frontend

Open another terminal in the project root:

```bash
npm run dev
```

- **Frontend URL:** http://localhost:5173

## Production Build

From the project root:

```bash
npm run build
npm run preview
```

## API Integration

The frontend communicates with the backend through a centralized Axios API client.

**Integrated modules:**
- Authentication
- Households
- Expenses
- Tasks
- Settlements
- Dashboard

Default API base URL: `http://localhost:8000/api`

## Error Handling

The centralized Axios client handles API errors, authentication failures, network issues, and request timeouts.

## Project Status

RoomSync includes an integrated React frontend and Node.js backend with MongoDB persistence.

Final end-to-end testing should verify registration, login, household operations, expenses, splitting calculations, settlements, tasks, and logout.

## Contributors

- **Frontend and project integration:** Sriram Koppula
- **Backend collaboration:** Ujjwal Singh (`ujjwaldev07`)

## Repository

[GitHub — RoomSync](https://github.com/sriramkoppula/RoomSync)
