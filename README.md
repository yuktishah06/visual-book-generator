# Visual Book Generator

A browser-based tool for generating visual book layouts from text and images.

This project will reduce manual typesetting effort by generating layout alternatives for individual pages and allowing users to combine their preferred layouts into a book draft.

## Getting started

### Prerequisites

- Node.js 24 LTS
- npm

### Setup

Install dependencies:

```bash
npm ci
```

Create a local environment file:

```bash
cp .env.example .env
```

Start the frontend and backend:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

The backend runs on port 3001.

## Development

Run linting:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

## Tech stack

- React
- TypeScript
- Vite
- CSS
- Node.js
- Express
- Zod

## Design Notes

See [Design Notes](docs/design-notes.md) for the approach, design decisions, assumptions and trade-offs.