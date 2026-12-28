# Apna School — Multi School Management System

This project is a multi-page **React + Vite + TypeScript + Tailwind CSS** web application with optional **Supabase PostgreSQL** cloud sync.

## 1. GitHub Pages Deployment (No White Screen)

Do **not** deploy directly from the root branch (raw `index.html` points to `/src/main.tsx`, which browsers cannot run directly). Instead, use the included GitHub Actions workflow (`.github/workflows/deploy-pages.yml`):

1. Open your GitHub repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. (Optional — for live Supabase sync) Go to **Settings → Secrets and variables → Actions → New repository secret** and add:
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your public Supabase **anon** key (never use the service/secret key)
4. Push to `main` (or trigger **Actions → Deploy Apna School to GitHub Pages → Run workflow**).

## 2. Vercel / Netlify Deployment

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables (optional):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## 3. Run Locally After Downloading

```bash
npm install
npm run build
npm run preview
```

For development mode:

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to connect to Supabase.
