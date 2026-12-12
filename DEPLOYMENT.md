# Deploy MarketPulse

This repository contains a React frontend, an Express/Socket.IO API, and MongoDB models. GitHub Pages can publish the static frontend but cannot run the API or database. For a working deployment with the current architecture, use Vercel for the frontend, Render for the persistent API/WebSocket service, and MongoDB Atlas for the database.

## 1. Deploy the API on Render

1. Create a MongoDB Atlas cluster and database user. Add the Render service's outbound access to the Atlas network allowlist (or use the Atlas networking option approved for your account). Keep the connection string private.
2. In Render, create a Blueprint from this repository and select `render.yaml`. Render creates the API service and generates `JWT_SECRET` and `DEMO_EVENT_KEY`.
3. Set the prompted `MONGODB_URI` to the Atlas connection string. Set `CLIENT_ORIGIN` to the Vercel frontend origin after the frontend project has been created.
4. Confirm the Render service is healthy at `/api/v1/health`.

The blueprint selects bearer authentication because the default Vercel and Render hostnames are different sites and browsers may block cross-site session cookies. The API uses short-lived JWTs over HTTPS. For a custom same-site domain, set `AUTH_TRANSPORT=cookie` to use the HttpOnly, Secure, SameSite=Strict session cookie instead.

## 2. Deploy the frontend on Vercel

1. Import `crash2-k/AI` into Vercel.
2. Set the Vercel project's **Root Directory** to `frontend` and leave the Vite build command/output defaults (`npm run build` and `dist`).
3. Add these environment variables for Production (and Preview if needed):

   - `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`
   - `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`

4. Deploy the frontend, copy its origin (for example, `https://<your-project>.vercel.app`), and set that exact origin as the Render service's `CLIENT_ORIGIN`. Redeploy the API after changing it.
5. Sign in with an administrator account. For first-time production setup, use `npm run admin:create` from the backend directory with `MONGODB_URI`, `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique 14+ character `ADMIN_PASSWORD` in the secure operator environment. Do not run the demo seed command in production.

The browser demo site intentionally does not send public activity events in production. Send production events from a trusted ERP server to the API with its server-side `DEMO_EVENT_KEY`; never put that key in a `VITE_*` variable.

## 3. GitHub Pages

GitHub Pages is static hosting only. It cannot host Express, MongoDB, or the Socket.IO server, so it is not sufficient by itself for this application. The GitHub repository remains the source for Vercel/Render deployments.

