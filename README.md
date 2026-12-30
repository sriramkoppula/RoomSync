# RoomSync — Roommate Management System (Frontend)

A modern, responsive dark-theme SaaS frontend for the **Roommate Management System** internship project, built with **React**, **Vite**, **React Router**, **Axios**, **Lucide React**, and **Recharts**.

> **Scope:** This repository contains **frontend code only**. Backend services, database management, expense splitting logic, task assignment APIs, and settlement calculations are handled by the backend API server at `http://localhost:5000/api`.

## Tech Stack

- **React 18** + **Vite 6** (JavaScript)
- **React Router v7** (protected routing & nested layout shell)
- **Axios** (centralized API client with JWT interceptor & error handling)
- **Lucide React** (clean icons)
- **Recharts** (interactive expense category pie & bar charts)
- **CSS3** (custom dark SaaS design system with responsive breakpoints)

## Features & Modules

- **Authentication**: Login, Registration, client-side validation, JWT persistence in `localStorage`, automatic `Authorization: Bearer <token>` header injection, `/auth/me` profile fetch, protected routes, and logout.
- **Dashboard**: Household name, total roommates, total expenses & amount, pending/completed tasks, pending settlements, roommate net balances, interactive Pie/Bar expense category chart, and recent activities.
- **Households**: Create household, view household list & details, join via invite code, copy invite code, view members, and remove members.
- **Expenses**: Add, edit, view, filter, search, and delete expenses across `Rent`, `Groceries`, `Electricity`, `Water`, `Internet`, `Maintenance`, `Transport`, and `Other`. Supports **Equal**, **Custom**, and **Percentage** splits with live validation and category breakdown chart.
- **Tasks**: Create, edit, assign to roommates, set due dates & priorities (`Low`, `Medium`, `High`), inline status updates (`Pending`, `In Progress`, `Completed`), delete tasks, and toggle between **List View** and **Calendar View**.
- **Settlements & Payments**: Net balance breakdown, simplified payment suggestions with one-click pre-fill, manual payment recording (`Cash`, `UPI`, `Bank Transfer`, `Other`), confirm/reject pending payments, and payment history table. *(Manual confirmations only — no payment gateway.)*

## Project Structure

```text
src/
  components/   # Reusable UI components (StatCard, Modal, ConfirmDialog, Badge, EmptyState, etc.)
  context/      # AuthContext, HouseholdContext, ToastContext
  hooks/        # useAuth, useHousehold, useToast
  layouts/      # AppLayout (sidebar + topbar) and AuthLayout (split-screen)
  pages/        # Login, Register, Dashboard, Households, Expenses, Tasks, Settlements
  services/     # Centralized Axios instance + domain API services
  styles/       # Design tokens (variables.css), global.css, layout.css
  utils/        # Constants, formatters, validators
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create or verify `.env` in the project root (see `.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Start the Development Server

```bash
npm run dev
```

The app runs at `http://localhost:5173`.

### 4. Production Build

```bash
npm run build
npm run preview
```

## API Endpoints Integrated

All requests use `VITE_API_BASE_URL` (default `http://localhost:5000/api`) and automatically attach `Authorization: Bearer <token>`:

- **Auth**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- **Households**: `POST /households`, `GET /households`, `POST /households/join`, `GET /households/:id`, `GET /households/:id/members`, `DELETE /households/:id/members/:userId`
- **Expenses**: `POST /expenses`, `GET /expenses/:householdId`, `GET /expenses/:householdId/summary`, `GET /expenses/single/:id`, `PUT /expenses/:id`, `DELETE /expenses/:id`
- **Tasks**: `POST /tasks`, `GET /tasks/:householdId`, `PUT /tasks/:id`, `PATCH /tasks/:id/status`, `DELETE /tasks/:id`
- **Settlements**: `GET /settlements/:householdId`, `GET /settlements/:householdId/suggestions`, `GET /settlements/:householdId/history`, `POST /settlements`, `PATCH /settlements/:id/status`
- **Dashboard**: `GET /dashboard/:householdId`

## Error Handling

The centralized Axios interceptor in `src/services/api.js` handles `400`, `401`, `403`, `404`, `500`, timeout, and network errors cleanly. Failed backend requests display clear error banners with retry controls rather than replacing responses with dummy data.
