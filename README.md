# Lux

**Lux** is a modern React + Vite application for converting restaurant menu text into polished, AI-generated food photography.

## What it does

- Accepts plain menu text input.
- Uses Google Gemini to parse the menu into structured dish data.
- Builds photography prompts for each dish using selectable visual styles.
- Generates dish images with Gemini image generation.
- Displays live preview cards and lets users download generated photos.

## Key features

- Menu parsing with AI
- Dish prompt generation for photography styles:
  - Rustic/Dark
  - Bright/Modern
  - Social Media
- Image generation in 1K / 2K / 4K
- Sample menu loader for quick testing
- API key selection support for AI Studio environments

## Tech stack

- React 19
- Vite 6
- TypeScript
- Tailwind CSS 4
- Motion for animated transitions
- `@google/genai` for Gemini API access
- Custom `components/ui` design system

## Project structure

- `src/App.tsx` — main user interface and app flow
- `src/lib/gemini.ts` — Gemini API helpers for menu parsing and image generation
- `src/types.ts` — shared TypeScript models
- `src/index.css` — global styles and theme tokens
- `vite.config.ts` — Vite config, aliases, and environment binding
- `components/ui/` — reusable UI primitives powered by Tailwind CSS

## Setup

1. Install packages

```bash
npm install
```

2. Add your Gemini API key in a `.env` file:

```env
GEMINI_API_KEY=your_api_key_here
```

> The app also checks `process.env.API_KEY` as a fallback, but `GEMINI_API_KEY` is the primary variable used in this project.

3. Start the development server

```bash
npm run dev
```

4. Open the local URL shown in the terminal.

## Usage

1. Paste a restaurant menu into the editor.
2. Click `Analyze Menu`.
3. Choose a photography style and resolution.
4. Generate images for each dish.
5. Download the results via the card download action.

## Environment details

- `vite.config.ts` exposes `process.env.GEMINI_API_KEY` to the client bundle.
- `window.aistudio` integration is used for selecting an API key when running inside an AI Studio environment.
- Local dev works with a `.env` file and the `GEMINI_API_KEY` variable.

## Notes

- The menu parser sends the raw menu text to Gemini and expects a JSON array of dishes.
- Generated images are produced as base64 PNG data URIs.
- The app currently uses the Gemini preview models configured in `src/lib/gemini.ts`.
