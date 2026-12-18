# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Copy `.env.example` to `.env`, then install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

The local frontend sends API requests to the Django backend at
`http://127.0.0.1:8000/api`.

## clean generated files

stop the frontend server before running this from the frontend folder:

```powershell
npm.cmd run clean
npm.cmd run postinstall
```

the clean command removes `.nuxt`, `.output`, `dist`, and the vite and nuxt caches under `node_modules`. the second command regenerates the types used by the editor.

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
