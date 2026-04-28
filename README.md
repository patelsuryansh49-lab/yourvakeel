# yourvakeel

yourvakeel is a full-stack legal marketplace for India with bilingual English/Hindi UX, AI legal assistance, advocate discovery, booking, wallet flows, case tracking, chat, and admin tools.

## Project Structure

```text
yourvakeel/
|-- backend/   Node.js + Express API
|-- frontend/  React + Vite + Tailwind app
`-- database/  Supabase schema
```

## Local Setup

### 1. Supabase

1. Create a new Supabase project.
2. Run `database/schema.sql` in the Supabase SQL editor.
3. Create a public storage bucket named `yourvakeel-documents`.
4. Copy the project URL, anon key, and service role key.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Fill at least these values in `backend/.env`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_key
RAZORPAY_KEY_ID=rzp_live_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret
ANTHROPIC_API_KEY=your_anthropic_api_key
OPENAI_API_KEY=your_openai_api_key
SMTP_HOST=smtp.gmail.com
SMTP_USER=your@email.com
SMTP_PASS=your_app_password
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Set these values in `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_RAZORPAY_KEY_ID=rzp_live_your_key_id
```

## Production Deployment

### Recommended Stack

- Frontend: Vercel
- Backend: Railway
- Database and storage: Supabase

### 1. Deploy the Backend on Railway

1. Push this repo to GitHub.
2. In Railway, create a new project from GitHub.
3. Set the service root directory to `backend`.
4. Railway will use `npm install` and `npm start` automatically.
5. Add the environment variables from `backend/.env.example`.
6. Set `NODE_ENV=production`.
7. Set `FRONTEND_URL` to your primary Vercel production URL after the frontend is deployed.
8. If you want multiple frontend domains, set `FRONTEND_URLS` as a comma-separated list.
9. If you want Vercel preview deployments to work without updating CORS every time, set `ALLOW_VERCEL_PREVIEWS=true`.

Example production backend values:

```env
NODE_ENV=production
FRONTEND_URL=https://yourvakeel.vercel.app
FRONTEND_URLS=https://www.yourvakeel.com,https://yourvakeel.com
ALLOW_VERCEL_PREVIEWS=true
APP_NAME=yourvakeel
SUPABASE_STORAGE_BUCKET=yourvakeel-documents
```

After deployment, note the Railway backend URL, for example:

```text
https://yourvakeel-backend.up.railway.app
```

### 2. Deploy the Frontend on Vercel

1. In Vercel, import the same GitHub repo.
2. Set the root directory to `frontend`.
3. Add these environment variables:

```env
VITE_API_URL=https://yourvakeel-backend.up.railway.app/api
VITE_SOCKET_URL=https://yourvakeel-backend.up.railway.app
VITE_RAZORPAY_KEY_ID=rzp_live_your_key_id
```

4. Deploy.

The repo already includes `frontend/vercel.json`, which rewrites all routes to `index.html` so React Router works on direct refresh and deep links.

### 3. Final Domain Wiring

After Vercel gives you the frontend URL:

1. Put that URL into Railway as `FRONTEND_URL`.
2. Add any extra custom domains to `FRONTEND_URLS`.
3. Redeploy the Railway backend if needed.

## Environment Notes

### Backend CORS

The backend now supports:

- `FRONTEND_URL` for the main frontend
- `FRONTEND_URLS` for multiple domains
- `ALLOW_VERCEL_PREVIEWS=true` for preview deployments on `*.vercel.app`

### Frontend Routing

The frontend is a Vite single-page app. `frontend/vercel.json` is required so routes like `/login`, `/cases`, and `/admin` do not 404 on Vercel refresh.

## Quick Production Checklist

1. Supabase schema imported
2. Public bucket `yourvakeel-documents` created
3. Railway backend deployed from `backend`
4. Vercel frontend deployed from `frontend`
5. `VITE_API_URL` points to Railway `/api`
6. `VITE_SOCKET_URL` points to the Railway base URL
7. `FRONTEND_URL` and optional `FRONTEND_URLS` set in Railway
8. `ALLOW_VERCEL_PREVIEWS=true` if you want preview deployments to work automatically

## Admin User

Run this in the Supabase SQL editor to promote a user to admin:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```
