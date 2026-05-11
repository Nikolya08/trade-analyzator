// Production environment
// ─────────────────────────────────────────────────────────────────────────────
// After deploying your backend to Railway or Render, paste the URL below.
//
//   Railway example : https://trade-analyzator-backend-production.up.railway.app
//   Render example  : https://trade-analyzator-backend.onrender.com
//
// Then rebuild the frontend:  npm run build:prod
// Then push /docs to GitHub:  git add ../docs && git commit -m "deploy" && git push
// ─────────────────────────────────────────────────────────────────────────────
export const environment = {
  production: true,
  apiUrl: 'https://trade-analyzator-production.up.railway.app', // ← replace this with your Railway or Render URL
};
