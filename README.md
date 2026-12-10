# Eventful

Full-stack event discovery and ticketing starter application. Backend: Node.js/TypeScript/Express + MySQL/Prisma + Redis. Frontend: React/TypeScript/Vite. Default API port: **5000**.

## Deploy on Ubuntu

1. Upload and extract this folder to your VPS.
2. From the project root run:

```bash
chmod +x deploy.sh
sudo ./deploy.sh
```

The installer configures Node.js 22, MySQL, Redis, Nginx, PM2, database schema, frontend build and the API on port 5000. Nginx serves the website on port 80 and proxies `/api` to `127.0.0.1:5000`.

After installation, edit `backend/.env` and set your Paystack test secret (`sk_test_...`), then restart with `sudo -u YOUR_LINUX_USER pm2 restart eventful-api`. Paystack test mode does not charge real money. Do not commit `.env` or expose secret keys.

## Local development

```bash
# MySQL database and Redis must be running
cd backend && cp ../.env.example .env
# Edit DATABASE_URL and JWT_SECRET
npm install && npx prisma generate && npx prisma db push && npm run dev

# In another terminal
cd frontend && npm install && npm run dev
```

Backend: `http://localhost:5000`; Vite frontend: `http://localhost:5173`. Configure the Vite proxy for local development or set up a local reverse proxy; production Nginx routing is configured by `deploy.sh`.

## API

- `POST /api/auth/register` — create `EVENTEE` or `CREATOR` account.
- `POST /api/auth/login` — login.
- `GET /api/events` and `GET /api/events/:id` — discover events.
- `POST /api/events` — creator creates an event (JWT).
- `GET /api/creator/events` — creator's events.
- `POST /api/payments/initialize/:eventId` — start checkout (JWT).
- `GET /api/payments/verify/:reference` — verify checkout (JWT).
- `POST /api/payments/paystack/webhook` — Paystack webhook.
- `GET /api/tickets/mine` — attendee tickets and QR data (JWT).
- `POST /api/tickets/scan` — creator validates a ticket (JWT).
- `POST /api/reminders/:eventId` — set a personal reminder with `{ "remindAt": "ISO_DATE" }`.
- `GET /api/reminders/mine` — personal reminders.
- `GET /api/creator/payments` — creator payments.
- `GET /api/health` — health check.
- `GET /api/docs` — Swagger UI.

## Important implementation notes

- Paystack payment initialization and server-side verification are implemented. Configure the Paystack webhook URL as `https://YOUR_DOMAIN/api/payments/paystack/webhook` after setting up HTTPS. The webhook route verifies the Paystack HMAC signature.
- Tickets are issued only after a successful verification/webhook. QR payloads contain a random ticket code and event ID. Ticket scan uses an atomic state update to prevent reuse.
- Creator dashboard analytics currently provides event/ticket totals; the database stores payment and scan records for expanded reporting. The QR scan endpoint is ready for a camera scanner client.
- Reminders are persisted and processed every minute. Configure SMTP variables to send reminder emails; without SMTP, due reminders are marked sent (use SMTP for actual delivery).
- Event creator defaults and role checks are enforced on the API. Never trust client-side role flags.
- `prisma db push` is used by the first-install script to provision the schema. For ongoing production schema changes, create and review Prisma migrations and deploy them with `prisma migrate deploy`.

## Security / production checklist

- Replace the generated Paystack placeholder in `backend/.env` with a test key, then a live key only after assessment/testing.
- Set a strong JWT secret; the installer generates one.
- Enable HTTPS and update `CORS_ORIGIN` and `PAYSTACK_CALLBACK_URL` to your domain.
- Configure SMTP and test webhook delivery.
- Back up MySQL regularly; restrict SSH and firewall access. Keep port 5000 private; expose only Nginx ports 80/443.
- Review and extend tests before handling real transactions.
