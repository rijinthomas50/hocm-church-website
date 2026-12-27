# React + TypeScript + Vite

## Admin sign-in and access

The admin login uses Vercel Functions under `api/admin`. There is one admin username (default: `admin`). Its password is stored as a per-account salt and scrypt hash on the server, never as readable text in the browser. Successful sign-in creates an eight-hour, signed, `HttpOnly`, `SameSite=Strict` session cookie.

### Set or change the admin password

Run this in an interactive terminal:

```powershell
npm run setup-admin --prefix api
```

Leave the username as `admin` or enter a different one. Choose a password of at least 12 characters; password entry is hidden. The command creates or replaces the ignored `api/admin-credential.json` file containing only a salted hash. Do not use a public default such as `admin@123`.

### Local development

```powershell
npm run dev
```

This starts the frontend at `http://localhost:5174` and the local admin API on port 7071 together. The local API creates an in-memory session secret when one is not configured; sessions are invalidated when the API restarts. Set the single admin credential with the command above.

### Vercel deployment

Vercel automatically deploys the Node.js handlers in `api/admin` along with the Vite website. In the Vercel project, open **Settings → Environment Variables** and add these for the Production environment:

- `ADMIN_CREDENTIAL_JSON`: the JSON content from the private `api/admin-credential.json` file (it contains only a password hash).
- `ADMIN_SESSION_SECRET`: a randomly generated secret of at least 32 bytes. Do not reuse the local secret.

Save the variables and redeploy. Vercel runs the API on demand; no separate server process needs to be started in production. Never commit `api/admin-credential.json` or plaintext passwords. Remove the old `ADMIN_USERS_JSON` Vercel variable if it was previously configured. To change the password, run the setup command again, update `ADMIN_CREDENTIAL_JSON`, and redeploy. The session endpoint checks the current credential version, invalidating existing sessions after a password change.

**Content storage limitation:** content edits are currently stored in browser local storage. They are not shared across different admins' browsers or published to all visitors. A shared database and server-side content API must be connected before using the CMS for live parish content.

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
