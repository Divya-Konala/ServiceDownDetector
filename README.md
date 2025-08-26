# DownDetector – Service Uptime & Response Monitor

A full-stack, real-time dashboard to monitor web service availability and performance. It polls your URLs on a schedule, stores recent history in memory, and streams live status updates to the UI.

Built with the help of GPT-5 in less than 2 hours, this project is an assignment for the session "Supercharging Development with AI Tools" conducted by Mroads.

## Features
- Live status (up/down/unknown) with last checked timestamp and response time
- Charts for uptime timeline and response times
- Incident counts and last incident time
- Add/remove monitored services
- “Overall status”, “Average uptime”, and “Active alerts” summary cards
- Real-time updates via WebSockets

## Tech Stack
- Backend: Node.js, Express, Socket.IO, undici
- Frontend: React, Vite, Tailwind CSS, Recharts

## Architecture
- Poller (`backend/src/poller.ts`):
  - Performs HTTP GET to each service with a 10s timeout
  - Records `status`, `lastChecked`, `responseMs`, and optional `error`
  - Emits `status_update` via Socket.IO for live updates
- Store (`backend/src/store.ts`):
  - In-memory store for services and their recent history (up to 500 entries)
  - Methods: `add`, `remove`, `list`, `updateStatus(id, status, info)`
- API (`backend/src/routes.ts`):
  - `GET /api/services` → list all services
  - `POST /api/services` { url } → add a service (starts polling soon after)
  - `DELETE /api/services/:id` → remove a service
  - `GET /api/services/:id/history` → fetch recent status history
- Realtime (`backend/src/server.ts`):
  - Socket.IO broadcasts `services_snapshot` and `status_update`
  - Starts polling on boot and every minute thereafter
- Frontend (`frontend/src`):
  - Dashboard with sidebar list, detail card, and charts
  - Top summary cards and active alerts with dismiss buttons
  - Uses `socket.io-client` to stay in sync with the backend

## Getting Started

### Prerequisites
- Node.js 18+

### Backend
```bash
cd backend
npm install
npm run dev
```
- Server runs at `http://localhost:4000`
- REST base URL: `http://localhost:4000/api`
- Health check: `GET /health`

Optional environment variables:
- `PORT` (default: `4000`)
- `CORS_ORIGIN` (comma-separated list; default: `*` via `cors` true)

### Frontend
```bash
cd frontend
npm install
npm run dev
```
- App runs at `http://localhost:5173` (Vite default)
- Configure API base with `VITE_API_BASE` in `.env` if your backend runs elsewhere

## Usage
1. Open the frontend and add a URL (e.g., `https://example.com`).
2. The backend immediately triggers a poll cycle; within seconds you’ll see the status.
3. The dashboard updates automatically as the poller runs every minute.
4. Click a service to view details: uptime, response metrics, incidents, exact last-checked time.
5. Use the trash icon to remove a service.

## Data Model
- Service
  - `id: string`
  - `url: string`
  - `status: 'unknown' | 'up' | 'down'`
  - `lastChecked?: string (ISO)`
  - `responseMs?: number`
  - `error?: string`
- History Entry
  - `timestamp: string (ISO)`
  - `status: 'unknown' | 'up' | 'down'`
  - `responseMs?: number`
  - `error?: string`

## Notes
- This project uses an in-memory store; restarting the server clears data.
- For production, replace the store with a database and add authentication.
- Timezones in the UI use the browser’s locale (`toLocaleString()`).

## Acknowledgements
- Implemented rapidly with the help of GPT-5 — completed in under 2 hours.
