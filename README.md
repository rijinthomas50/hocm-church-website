# React + TypeScript + Vite

## Admin authentication

Admin login is handled by server-side Vercel Functions under `api/admin`. The password is not embedded in frontend code. A successful login sets an eight-hour, signed, `HttpOnly`, `SameSite=Strict` session cookie; the session endpoint verifies it before showing the dashboard.

### Local development

Create a Neon Postgres database, then copy `.env.development.local.example` to `.env.development.local` and set `DATABASE_URL` to its pooled connection string along with a local username, password, and session secret. In PowerShell, use `Copy-Item .env.development.local.example .env.development.local`. Keep this file private; it is ignored by Git. The session secret must contain at least 32 bytes.

Run the frontend and local API together:

```powershell
npm run dev
```

The website runs at `http://localhost:5174`; Vite proxies `/api` requests to the local auth server.

### Vercel deployment

Create a Neon Postgres database using the Vercel Marketplace integration or Neon console. In the Vercel project, open **Environment Variables** and add the following as **Secret** values:

- `DATABASE_URL` — Neon pooled connection string. Select Production and Preview, using the same database value for both if those deployments should share content.
- `ADMIN_USERNAME` — for example, `admin`
- `ADMIN_PASSWORD` — use a unique, strong password. Do not use the demo password shared in chat.
- `ADMIN_SESSION_SECRET` — a random secret of at least 32 bytes. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and do not share it.

Do not prefix these names with `VITE_`; that prefix would expose values to browser code. The content table is created automatically the first time the shared content API runs. Save the variables, push the code containing the `api` functions, and let Vercel create a new deployment. Vercel runs those functions automatically; no separate production API process is needed.

If the admin page detects edits saved in the old browser-only store, it offers a one-time **Publish existing browser edits** action to copy them to Neon. After that, admin changes to events, announcements, services, sermons, leadership, contact, and about content are saved to the shared database. Public pages refresh shared content periodically and when opened.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
