# React + TypeScript + Vite

## Admin authentication

Admin login is handled by server-side Vercel Functions under `api/admin`. The password is not embedded in frontend code. A successful login sets an eight-hour, signed, `HttpOnly`, `SameSite=Strict` session cookie; the session endpoint verifies it before showing the dashboard.

### Local development

Copy `.env.development.local.example` to `.env.development.local` and set a local username, password, and session secret. In PowerShell, use `Copy-Item .env.development.local.example .env.development.local`. Keep this file private; it is ignored by Git. The session secret must contain at least 32 bytes.

Run the frontend and local API together:

```powershell
npm run dev
```

The website runs at `http://localhost:5174`; Vite proxies `/api` requests to the local auth server.

### Vercel deployment

In the Vercel project, open **Settings → Environment Variables** and add these as **Secret** values for **Production** (and Preview if you want admin access on preview deployments):

- `ADMIN_USERNAME` — for example, `admin`
- `ADMIN_PASSWORD` — use a unique, strong password. Do not use the demo password shared in chat.
- `ADMIN_SESSION_SECRET` — a random secret of at least 32 bytes. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and do not share it.

Do not prefix these names with `VITE_`; that prefix would expose values to browser code. Save the variables, push the code containing the `api/admin` functions, and let Vercel create a new deployment. Vercel runs those functions automatically; no separate production API process is needed.

Admin content is still stored in browser local storage and is not shared with visitors or other browsers. A shared database and content API are needed to publish edits to all visitors.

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
