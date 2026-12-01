# Visual Book Generator

A browser-based tool for generating visual book layouts from text and images.

The tool will reduce manual typesetting effort by generating layout alternatives for individual pages and will allow users to combine their preferred layouts into a book draft.

## Features

- Create a book with an optional title and objective.
- Add text and images to individual pages.
- Generate two AI-designed layout options based on page content and book context.
- Select a preferred layout for each page.
- Update book details during creation.
- Preview and navigate through completed book pages.
- Export the completed book as a PDF using browser printing.

## Getting started

### Prerequisites

- Node.js 24 LTS
- npm
- OpenAI API key with available credits

### Setup

Install dependencies:

```bash
npm ci
```

Create a local environment file:

```bash
cp .env.example .env
```

Add your OpenAI API key to the `.env` file:

```env
OPENAI_API_KEY=your_api_key
```

Start the frontend and backend:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

The backend runs on port 3001. The default model is gpt-4.1-mini and can be changed through OPENAI_MODEL in the environment file.

## PDF export

Google Chrome is recommended for PDF export. Select A4 paper, default margins and 100% scale, and disable browser headers and footers in the print dialog.

Book data is stored in memory, so refreshing or closing the application will discard the current book.

## Development

Run linting:

```bash
npm run lint
```

Format code with Prettier:

```bash
npm run format
```

Run TypeScript checks and build the frontend:

```bash
npm run build
```

Run unit tests:

```bash
npm test
```

## Tech stack

- React, TypeScript, Vite, CSS
- Node.js, Express
- OpenAI API, Zod
- Vitest, React Testing Library

## Design Notes

See [Design Notes](docs/design-notes.md) for the approach, design decisions, assumptions and trade-offs.
