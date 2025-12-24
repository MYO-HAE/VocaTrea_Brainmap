# BrainMap Vocab – Agile Sprint Plan

**Goal:** Build BrainMap Vocab MVP in 5 months (as specified in PRD), using small incremental tasks and clearly defined phases for maximum velocity and AI efficiency.  
**Strategy:** Each sprint is 1-2 weeks, broken down into atomic tasks for clear progress, easy context management, and modular code handoff (ideal for human or AI agents).

---

## Phase 1 – Project Foundation & Architecture (Sprint 1, 2 weeks)

#### 1.1 Repo & Environment Setup
- [ ] Create monorepo using provided directory structure
- [ ] Setup Next.js 14 + TypeScript, pnpm workspaces for frontend/back/functions
- [ ] Add `.env.example`, sample Firestore doc seeders
- [ ] Configure Firebase project (emulators, hosting, functions)
- [ ] Setup basic CI/CD (GitHub Actions, test deploy script)

#### 1.2 Firestore & Security Rules
- [ ] Implement initial `firestore.rules` for parents/children/documents
- [ ] Add `storage.rules` for profile images/audio
- [ ] Write and run security unit tests (`tests/firestore.test.ts`)
- [ ] Deploy rules to staging env

#### 1.3 Global Styling & Design Foundations
- [ ] Setup Tailwind CSS and global style imports
- [ ] Add sample color palette, fonts in central config
- [ ] Scaffold Home (`layout.tsx`, `page.tsx`) with placeholder copy

---

## Phase 2 – Authentication & Account Onboarding (Sprint 2, 1 week)

#### 2.1 Parent Auth (Email/Password)
- [ ] Implement `/api/auth/signup` and `/api/auth/login` endpoints
- [ ] Add Zod validation for signup and login forms
- [ ] Firestore write: parents collection + password hashing
- [ ] Error handling, translation for error codes (ko/en)
- [ ] Basic parent dashboard landing page (Korean UI text)

#### 2.2 Child Auth (Username + 4-Digit PIN)
- [ ] Cloud Function: `handlePINAttempt`, lockout logic, audit subcollection
- [ ] UI: Child login page with PIN pad
- [ ] Parent: Add child via dashboard (form + Zod validation + Firestore create)
- [ ] Cloud Function: `resetChildPIN`, parent access only

#### 2.3 Initial Trial Logic & Communication
- [ ] On first child creation, set trial timestamps, propagate to family
- [ ] Scheduled function: end trial, downgrade to demo mode
- [ ] Basic test for trial period edge cases

---

## Phase 3 – Frayer Model Learning Flow & Word Data (Sprint 3, 1 week)

#### 3.1 Word Database Seeding & API
- [ ] Seed Firestore with 10 sample words (full Frayer fields)
- [ ] API to fetch word data by level/cluster for child
- [ ] API translation integration for parent/child toggle

#### 3.2 FrayerCard Component
- [ ] Build `FrayerCard.tsx` UI from wireframe
- [ ] Add audio playback via TTS/sample mp3 (with error fallback)
- [ ] Mark word as learned (Firestore update, Zod validation)

#### 3.3 Mission/Completion State
- [ ] Update child progress/streak on word learned
- [ ] UI feedback (notifications, badges placeholder)

---

## Phase 4 – Brain Map Visualization & Incremental Update (Sprint 4, 2 weeks)

#### 4.1 Brain Map Data Model & Cloud Function
- [ ] Design `brainMaps` Firestore doc schema
- [ ] Build scheduled Cloud Function: daily COSE layout regen
- [ ] Add one-off incremental update on word learned (fixed position)

#### 4.2 BrainMapVisualization Component
- [ ] Build Cytoscape-based graph UI, color/ARIA as per guide
- [ ] Implement error/fallback UI (word list view)
- [ ] Node click opens FrayerCard

---

## Phase 5 – Mission System (Sprint 5, 1 week)

#### 5.1 Speed Challenge Mission
- [ ] API to generate MCQ mission by learned words
- [ ] Timer and UI for 30 sec challenge, feedback animation

#### 5.2 Sentence Builder (AI Evaluation)
- [ ] Frontend mission flow, AI quota pre-check
- [ ] Cloud Function: `evaluateSentence` with Claude Haiku + profanity filter
- [ ] Queue retry logic, atomic daily counter for trial users

#### 5.3 Connection Quest
- [ ] Generate mission from word relationships
- [ ] Chain validation function + frontend display

---

## Phase 6 – Monthly Big 3 Test & Scoring (Sprint 6, 1.5 weeks)

#### 6.1 Monthly Test Scheduling & Lockout
- [ ] Function to open/close test window as per calendar (server time)
- [ ] API for test start/submit, validates window, single attempt

#### 6.2 Test Structure & Scoring
- [ ] Question generation (MCQ, sentence completion, synonym/antonym)
- [ ] Cloud Function to score and store readiness bands
- [ ] PDF export stub for parent reports (placeholder if needed)

#### 6.3 Parent Notification Integration
- [ ] End-of-test triggers Korean email (SendGrid API stub)

---

## Phase 7 – Parent Dashboard & Reporting (Sprint 7, 1.5 weeks)

#### 7.1 Overview Screen & Child Comparison
- [ ] Build child selector, summary cards, sparkline graphs
- [ ] API to fetch children summary (cached + real-time fallback)

#### 7.2 Data Export & PDF Download
- [ ] Button + backend stub for ZIP/PDF data export

#### 7.3 Email Settings, Bounce Banner, Peer Comparison
- [ ] Daily/weekly/monthly email setting toggles
- [ ] Bounce warning logic (test banner)
- [ ] Peer ranking logic, privacy checks (≥50 students)

---

## Phase 8 – Subscriptions & Payments (Sprint 8, 1 week)

#### 8.1 Toss Payments SDK Integration
- [ ] Payment page UI, subscription plans display
- [ ] Cloud Function for webhook, payment confirmation, error handling

#### 8.2 Grace Period & Refund Logic
- [ ] Grace period flow, failed payment trigger
- [ ] Refund request logic for annual plan

#### 8.3 Feature Flags, Circuit Breaker, Admin Tools
- [ ] Feature flag toggle for AI/test/leaderboards
- [ ] Firestore circuit breaker logic, admin alert stub

---

## Phase 9 – Chat Support, Retention Logic, Launch Polish (Sprint 9, 1 week)

#### 9.1 Channel Talk Integration
- [ ] Load widget, parent context, ALF FAQ setup

#### 9.2 Engagement Functions
- [ ] Scheduled function for low engagement, notification triggers
- [ ] Bonus word pack activation on milestone

#### 9.3 Polish, Accessibility, Final Testing
- [ ] Run accessibility audit (axe-core), fix ARIA/focus issues
- [ ] Manual smoke tests + QA feedback cycles
- [ ] Prepare deploy scripts and launch checklist

---

## **Ongoing:**
- [ ] Write/playwright/units for all major modules
- [ ] Sentry/Firebase error monitoring review
- [ ] PR reviews: Require 1+ passing test for merge
- [ ] Update `AI_Coding_Efficiency_Kit.md` as boundaries evolve

---

## **How to Execute:**
- **Start with Phase 1, complete all subtasks before Phase 2.**
- **Each module is atomic: only one context block at a time for AI agents.**
- **All code, API contracts, and schema changes traceable by file and module.**
- **Sprint retro every 1-2 weeks to rescope, reprioritize, or polish as needed.**

---

> **Tip:** When using Copilot/GPT/Claude, paste only the current sprint phase and atomic task you want to tackle, not the whole plan.

---

**Ready to execute! As you go, mark tasks complete, and iterate phase-by-phase.**