# Ledgerly: Personal Finance Tracker (MERN)

React + Vite frontend, Express + MongoDB backend, JWT auth, bcrypt hashing.

## Run locally
```bash
# backend
cd server && cp .env.example .env   # fill MONGO_URI and JWT_SECRET
npm install && npm run dev           # http://localhost:5000

# frontend
cd client && cp .env.example .env
npm install && npm run dev           # http://localhost:5173
```

## API (all except auth need `Authorization: Bearer <token>`)
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Sign up / log in |
| GET | /api/transactions?type=&category=&month= | List (filters) |
| POST / PUT / DELETE | /api/transactions[/:id] | Add / edit / delete |
| GET | /api/transactions/summary?month=YYYY-MM | Dashboard totals, trend, categories |
| GET / POST / DELETE | /api/categories[/:id] | Manage categories |
| GET / PUT | /api/budget?month=YYYY-MM | Monthly budget and spent |

Every query is scoped to the logged-in user's id, so nobody can see or change another user's data.

## Deploy
- **Database:** MongoDB Atlas (allow `0.0.0.0/0` in Network Access).
- **Backend (Render):** root `server`, build `npm install`, start `node server.js`. Env: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your frontend URL, no trailing slash).
- **Frontend (Vercel/Netlify):** root `client`, build `npm run build`, output `dist`. Env: `VITE_API_URL=https://<your-backend>.onrender.com/api`. Page refresh works via `vercel.json` / `public/_redirects`.
