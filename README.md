# Apna School — Multi School Management System

Ready to open directly on **GitHub Pages (Deploy from a branch)**, Vercel, Netlify, or local preview.

## 1. GitHub Pages — Deploy from a Branch (Easiest, Zero Secrets Needed)

Every `npm run build` automatically mirrors the compiled static site into the **`docs/`** folder (including `.nojekyll` and relative `./` paths).

1. Go to your GitHub repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, keep **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/docs`** (or even **`/(root)`** — root pages automatically forward to `docs/` on GitHub Pages) and click **Save**.

## 2. Optional: GitHub Actions / Vercel / Netlify

- **GitHub Actions:** Choose **Source: GitHub Actions** to use `.github/workflows/deploy-pages.yml` (add `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` in Actions Secrets).
- **Vercel / Netlify:** Build command `npm run build`, output directory `dist`.

## 3. Run Locally After Downloading

```bash
npm install
npm run build
npm run preview
```

(Or serve the ready-made `docs/` folder with VS Code Live Server or `npx serve docs`.)
