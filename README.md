# EventSphere — Event Management Platform

A full-stack event management system built with Node.js, Express, MongoDB, and React. EventSphere supports four distinct user roles — attendee, organization, host, and admin — each with a dedicated dashboard and feature set.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express.js, MongoDB, Mongoose |
| Auth | JWT, bcryptjs |
| Email | Nodemailer (SMTP / Gmail App Password) |
| Frontend | React 18, Vite, React Router v6 |
| Charts | Recharts |
| QR Scanning | html5-qrcode |
| Styling | Custom responsive CSS (Manrope + Sora fonts) |

---

## Roles

| Role | Description |
|------|-------------|
| **Attendee** | Browse events, book tickets, manage favorites, view QR tickets, cancel bookings |
| **Organization** | Create and manage events, ticket types, staff, vendors, schedules, view reports |
| **Host** | Assigned to events, performs QR check-in of attendees at the door |
| **Admin** | Approves ticket requests and organization registrations, monitors platform activity |

---

## Main Features

- JWT authentication with bcrypt password hashing and role-based access control
- Event discovery with search, filters, and personalized recommendations
- Ticket booking with simulated payment and atomic oversell prevention
- QR code generation per ticket, revealed on-demand in the ticket wallet
- QR-based check-in by hosts with duplicate scan prevention
- Admin approval flow for tickets and organizer registration requests
- Organizer dashboard with revenue charts, registration management, and event reports
- Attendee dashboard with upcoming bookings, favorites, and notifications
- Email notifications (booking confirmation, approval/rejection, password reset, reminders)
- Email logging — all sent emails are stored in DB and viewable in the admin panel
- Forgot/reset password flow
- Printable ticket passes
- Organizer messaging — send messages to all attendees of an event
- Favorites system with persistent saves
- Notification inbox with read/unread toggle

---

## Project Structure

```
.
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── api/             # Axios client
│   │   ├── components/      # Shared UI components
│   │   ├── context/         # Auth context
│   │   ├── hooks/           # Custom hooks
│   │   ├── pages/           # Page components by role
│   │   ├── styles/          # Global CSS
│   │   └── utils/           # Helper functions
│   ├── .env.example
│   └── package.json
├── server/                  # Express + MongoDB backend
│   ├── config/              # DB connection
│   ├── controllers/         # Route handlers
│   ├── middleware/          # Auth, error handling
│   ├── models/              # Mongoose schemas
│   ├── routes/              # Express routers
│   ├── seed/                # Demo data seeder
│   ├── utils/               # Email, notifications, booking helpers
│   ├── .env.example
│   ├── index.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## Backend Setup

```bash
cd server
npm install
```

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Required environment variables (`server/.env`):

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/eventsphere
JWT_SECRET=replace_with_a_long_random_string
CLIENT_URL=http://localhost:5173

# Email — leave blank to use preview-only mode (logs emails to DB instead of sending)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM="EventSphere <your_email@gmail.com>"
```

Start the backend:

```bash
npm run dev
```

Backend runs on `http://localhost:5000`.

---

## Frontend Setup

```bash
cd client
npm install
```

Copy the example env file:

```bash
cp .env.example .env
```

Required environment variables (`client/.env`):

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend runs on `http://localhost:5173`.

---

## Seeding Demo Data

From inside the `server` folder:

```bash
# Seed without wiping existing data
npm run seed

# Full reset — wipes all collections and reseeds from scratch
npm run seed:reset
```

The seed creates:
- 27 events across 12 categories (tech, music, sports, food, art, charity, etc.)
- Multiple organizer profiles, attendees, hosts, and an admin
- Ticket types, schedules, vendors, staff assignments
- Sample bookings, favorites, notifications, and feedback

> After running `seed:reset`, log out and back in — it recreates user accounts and invalidates old JWT tokens.

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@eventsphere.com` | `admin123` |
| Organizer | `omar@eventsphere.demo` | `Password123!` |
| Organizer | `lara@eventsphere.demo` | `Password123!` |
| Host | `lina@eventsphere.demo` | `Password123!` |
| Attendee | `rana.hassan@email.com` | `attendee123` |

---

## SMTP / Email Setup

EventSphere uses Nodemailer for transactional emails. If no SMTP credentials are configured, it runs in **preview mode** — emails are logged to the database and viewable in the Admin Dashboard under the Email Logs tab.

To enable real email sending with Gmail:
1. Enable 2-Factor Authentication on your Google account
2. Go to [Google App Passwords](https://myaccount.google.com/apppasswords)
3. Generate a new App Password for "Mail"
4. Set `EMAIL_USER` and `EMAIL_PASS` in `server/.env`

Email flows covered:
- Booking confirmation
- Ticket approved / rejected
- Password reset
- Event reminder (triggered manually from admin dashboard)
- Organizer welcome

---

## QR Check-in Demo

1. Log in as an **attendee** and book a ticket for an upcoming event
2. Log in as **admin** and approve the ticket from the Admin Dashboard
3. Log back in as the attendee → go to **My Tickets** → click **Show QR Code**
4. Log in as a **host** → open **Host Dashboard** → click **Open Scanner** on the assigned event
5. Scan the attendee's QR code — the system validates, marks the ticket as used, and blocks duplicate scans

> The host must be assigned to the event by an organizer via **Manage Staff** before they can scan.

---

## Notes

- Payments are simulated — no real payment gateway is integrated
- The project is configured for local HTTP development; add HTTPS and stricter security for production deployment
- Staff assignment from the organizer UI currently requires the target user's MongoDB `_id`
- Rate limiting is in-memory and resets on server restart
