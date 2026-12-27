# React + TypeScript + Vite

## Admin sign-in and access

The admin login uses a server-side Azure Functions API. Passwords are never stored as readable text or sent to the browser as a credential list. Each user record contains a per-user salt and scrypt password hash. Successful sign-in creates an eight-hour, signed, `HttpOnly`, `SameSite=Strict` session cookie.

### Add or update an admin

Run this in an interactive terminal for each account:

```powershell
npm run add-admin --prefix api
```

Enter the admin email and a password of at least 12 characters when prompted. Password input is hidden. The command creates or updates the ignored, local-only `api/admin-users.json` file; it never writes the plaintext password.

### Local development

```powershell
npm run dev
```

This starts the frontend at `http://localhost:5174` and the local admin API on port 7071 together. The local API creates an in-memory session secret when one is not configured; sessions are invalidated when the API restarts. Add an admin first with the command above.

### Azure deployment

Deploy the app as an Azure Static Web App with `api` as the API location. In the Static Web App's **Environment variables** configuration, add:

- `ADMIN_USERS_JSON`: the JSON content from the private admin user file (hashed credentials only).
- `ADMIN_SESSION_SECRET`: a randomly generated secret of at least 32 bytes. Do not reuse the local secret.

Never commit `api/admin-users.json`, `api/local.settings.json`, or plaintext passwords. To revoke an account, remove its record from the user list and restart/redeploy the API. The session endpoint checks the current user list, so removed or password-updated accounts lose access immediately.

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
