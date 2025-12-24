# Vocab BrainMap

브레인맵 영단어 학습 플랫폼 - Big 3 Academy 준비를 위한 과학적 어휘 학습 시스템

## Project Structure

This is a monorepo using pnpm workspaces:

- `frontend/` - Next.js 14 application (React, TypeScript, Tailwind CSS)
- `functions/` - Firebase Cloud Functions (Node.js, TypeScript)

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 8+
- Firebase CLI

### Installation

```bash
# Install dependencies
pnpm install

# Setup environment variables
cp .env.example .env.local
# Edit .env.local with your Firebase and API keys
```

### Development

```bash
# Start Next.js dev server
pnpm dev

# Start Firebase emulators
pnpm firebase:emulators

# Run functions in watch mode
pnpm functions:dev
```

### Build

```bash
# Build frontend
pnpm build

# Build functions
pnpm functions:build
```

## Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** Firebase (Firestore, Auth, Functions, Storage)
- **State:** Zustand, SWR
- **Validation:** Zod
- **Visualization:** Cytoscape.js
- **AI:** Claude 3 Haiku (Anthropic)

## Project Status

Currently in Phase 1: Project Foundation & Architecture

See `Sprint_Plan_BrainMap_Vocab.md` for detailed sprint plan.

## Documentation

- `BrainMap_Vocab_PRD_v1.md` - Full product requirements
- `AI_Coding_Efficiency_Kit.md` - Development guide for AI-assisted coding
- `Sprint_Plan_BrainMap_Vocab.md` - Agile sprint breakdown









