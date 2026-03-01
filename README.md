# Workflow Dashboard UI

A React + TypeScript + Vite application for managing work requests and related items.

## Prerequisites

- **Node.js** v24+ (see `.nvmrc`)

## Getting Started

```bash
nvm use          # if using nvm
npm install
npm run dev
```

## Scripts

| Script                  | Description                         |
| ----------------------- | ----------------------------------- |
| `npm run dev`           | Start Vite dev server with HMR      |
| `npm run build`         | Type-check and build for production |
| `npm run lint`          | Run ESLint                          |
| `npm run format`        | Format all files with Prettier      |
| `npm run format:check`  | Check formatting (CI-friendly)      |
| `npm run preview`       | Preview the production build        |
| `npm test`              | Run tests once via Vitest           |
| `npm run test:coverage` | Run tests with coverage             |

## Editor Setup

The project includes VS Code workspace settings (`.vscode/settings.json`) that enable:

- **Format on save** via Prettier
- **Auto-fix ESLint** issues on save
- Recommended extensions: [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) and [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)

Open the project in VS Code and accept the recommended extensions prompt, or install them manually.

## Formatting & Linting

- **Prettier** handles code formatting (`.prettierrc`).
- **ESLint** handles code quality (`eslint.config.js`).
- `eslint-config-prettier` disables ESLint rules that conflict with Prettier.

## Architecture

See [AGENTS.md](AGENTS.md) for architectural principles and [docs/adr/](docs/adr/README.md) for decision records.
