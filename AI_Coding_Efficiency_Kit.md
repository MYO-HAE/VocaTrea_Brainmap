# BrainMap Vocab – AI Coding Efficiency Kit
**How to Build This Project With AI (Copilot/Claude/ChatGPT/Other)**

---

## 1. File Boundaries & Project Directory Structure

```plaintext
brainmap-vocab/
├── .env.local          # Local secrets (never commit)
├── .env.example        # Template (safe to commit)
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── firebase.json
├── .firebaserc
├── firestore.rules
├── firestore.indexes.json
├── storage.rules
├── public/
│   ├── images/         # Sample word images
│   ├── audio/          # Sample TTS files
│   └── locales/
│       ├── en/common.json
│       └── ko/common.json
│
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── dashboard/
│   │   ├── missions/
│   │   ├── test/
│   │   └── api/
│   │       ├── auth/
│   │       ├── children/
│   │       ├── brain-map/
│   │       ├── missions/
│   │       ├── tests/
│   │       └── subscription/
│   ├── components/
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── brain-map/BrainMapVisualization.tsx
│   │   ├── frayer-card/FrayerCard.tsx
│   │   └── missions/SentenceBuilder.tsx
│   ├── lib/
│   │   ├── hooks/useAuth.ts
│   │   ├── hooks/useBrainMap.ts
│   │   └── i18n/config.ts
│   │   └── utils/errors.ts
│   ├── types/
│   │   ├── firestore.ts        # Data schemas
│   │   ├── validation.ts       # Zod schemas
│   └── styles/globals.css
│
├── functions/
│   ├── src/
│   │   ├── index.ts
│   │   ├── auth/pinAuth.ts
│   │   ├── auth/childManagement.ts
│   │   ├── trial/checkExpiredTrials.ts
│   │   ├── trial/startTrial.ts
│   │   ├── ai/evaluateSentence.ts
│   │   ├── ai/processQueue.ts
│   │   ├── ai/resetCounters.ts
│   │   ├── tests/testScheduler.ts
│   │   ├── tests/startTest.ts
│   │   ├── tests/submitTest.ts
│   │   ├── brainmap/regenerate.ts
│   │   ├── payments/webhook.ts
│   │   ├── payments/gracePeriod.ts
│   │   ├── leaderboard/rankings.ts
│   │   └── notifications/email.ts
│   ├── package.json
│   └── tsconfig.json
│
└── tests/firestore.test.ts        # Security rules testing
```

**How to use:**  
- When requesting AI code, always specify the file path (e.g. "Generate `src/components/brain-map/BrainMapVisualization.tsx` using TypeScript and Tailwind CSS as per wireframe below...").

---

## 2. Sample Seed Data (Starter Documents)

### **Firestore Documents (JSON)**

```json
// parents/{parentId}
{
  "parentId": "parent0001",
  "email": "parent@domain.com",
  "displayName": "김미영",
  "phoneNumber": "010-1234-5678",
  "accountCreatedAt": "2026-03-10T08:10:00.000Z",
  "subscriptionStatus": "trial",
  "trialStartedAt": "2026-03-10T08:12:00.000Z",
  "trialEndsAt": "2026-03-24T08:12:00.000Z",
  "maxChildren": 5,
  "currentChildCount": 1,
  "language": "ko",
  "childrenSummary": [
    {
      "childId": "child0001",
      "name": "Minjun",
      "weeklyWords": 11,
      "currentStreak": 5,
      "big3ReadinessScore": 72,
      "lastTestScore": 80,
      "totalWordsLearned": 80,
      "lastUpdated": "2026-04-01T09:00:00.000Z"
    }
  ],
  "schemaVersion": 2
}

// children/{childId}
{
  "childId": "child0001",
  "parentId": "parent0001",
  "username": "minjun123",
  "displayName": "Minjun",
  "gradeLevel": 4,
  "birthdate": "2016-03-15T00:00:00.000Z",
  "authMethod": "pin",
  "pinHash": "$2a$08$7QXBX8V3Pd...",
  "pinAttempts": 0,
  "pinLockedUntil": null,
  "vocabularyLevel": 2,
  "dailyAIEvaluations": { "count": 2, "date": "2026-04-15" },
  "accountStatus": "trial",
  "totalWordsLearned": 80,
  "lastLogin": "2026-04-01T10:01:00.000Z",
  "schemaVersion": 2
}

// words/{wordId}
{
  "wordId": "word_001",
  "lemma": "abundant",
  "level": 2,
  "cefrLevel": "B2",
  "definitionEn": "Available in large quantities; plentiful.",
  "definitionKo": "풍부한, 많은",
  "examples": ["The forest has abundant wildlife.", "She has abundant energy."],
  "nonExamples": ["Food was limited during the drought."],
  "visualUrl": "/images/abundant_forest.jpg",
  "audioUrl": "/audio/abundant.mp3",
  "themeCluster": "Academic Vocabulary",
  "synonyms": ["plentiful", "ample"],
  "antonyms": ["scarce", "limited"],
  "big3Frequency": "high",
  "curationStatus": "approved",
  "createdAt": "2026-03-01T12:00:00.000Z",
  "updatedAt": "2026-04-01T14:00:00.000Z",
  "schemaVersion": 2
}
```

### **.env.example**

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=brainmap-vocab
ANTHROPIC_API_KEY=sk-ant-api03-XXXXXXX
GOOGLE_CLOUD_TTS_API_KEY=AIzaSy...
SENDGRID_API_KEY=SG.XXXXXXXXXXX
TOSS_PAYMENTS_CLIENT_KEY=test_ck_XXXX
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=brainmap-vocab
NEXT_PUBLIC_CHANNEL_TALK_PLUGIN_KEY=XXXX-XXXX
NEXT_PUBLIC_SENTRY_DSN=https://XXXXX@o123456.ingest.sentry.io/1234567
NEXT_PUBLIC_APP_URL=https://brainmap.co.kr
NODE_ENV=development
```

### **Translations (i18n)**

```json
// public/locales/en/common.json
{
  "auth": { "login": "Login", "signup": "Sign Up" },
  "dashboard": { "title": "Dashboard", "wordsLearned": "Words Learned" },
  "error": { "AI_SERVICE_UNAVAILABLE": "AI temporarily unavailable. Please try again later." }
}
// public/locales/ko/common.json
{
  "auth": { "login": "로그인", "signup": "회원가입" },
  "dashboard": { "title": "대시보드", "wordsLearned": "학습 단어 수" },
  "error": { "AI_SERVICE_UNAVAILABLE": "AI 평가 서비스가 일시적으로 사용 불가합니다." }
}
```

---

## 3. UI Design Guide (Quick Reference for AI)

**Figma**: If available, link here. If not:

### **Core Design Principles**
- **Typography:** Sans-serif, medium weight (Pretendard or Inter)
- **Colors:**
    - Primary: #2563EB (blue, for actions and highlights)
    - Success: #10B981 (green, completed/mastered)
    - Warning: #FCD34D (yellow, learning/in-progress)
    - Danger: #F59E0B (orange/gold, expert status)
    - Neutral: #9CA3AF (gray, new/unattempted)
    - Background: #F9FAFB (light gray)
- **Buttons:** Tailwind: `px-4 py-2 rounded bg-blue-500 text-white hover:bg-blue-600`
- **Cards:** `rounded-lg`, subtle `shadow-md`, padding, white background
- **Forms:** Use shadcn/ui/react-hook-form
- **Brain Map:** Rendered with Cytoscape.js in SVG, nodes colored by `status`, edges: light gray, preset layout for immediate feedback.
- **Accessibility:** All interactive elements must have ARIA labels and keyboard support.
- **Error Boundary:** All visualizations (BrainMap, Missions) must provide error fallback UI, e.g., word list if main graph fails.

### **Sample UI Wireframes:**

**FrayerCard**
- Four quadrants (Definition, Examples, Non-examples, Visual)
- Definition: Left-top
- Examples: Left-bottom
- Non-examples: Right-bottom
- Visual: Right-top (image preview)
- Audio: Small play button (🔊) next to lemma

**BrainMapVisualization**
- Node-link graph, colored nodes by mastery status
- Clickable nodes open FrayerCard
- Responsive, fallback to list if Cytoscape fails

**Parent Dashboard**
- Sidebar: Child dropdown, Reports, Subscription
- Main: Progress cards, comparison view, heat map (pie/bar chart), recent activity table
- Button: "Export Brain Map", "Download PDF", "Upgrade Subscription"

**Mission System**
- Card with mission type, instructions in English, CTA button
- Immediate feedback (AI evaluated) with spinner/progress bar on submission

---

## 4. Coding Protocol & Preferences (for AI Agents)

- All **React components** use function syntax, TypeScript, Tailwind CSS classes.
- **Validation:** Always use Zod schemas for API/form validation.
- **State management:** Client state with Zustand/SWR, backend state via Firestore.
- **Error handling:** All API JSON responses include `{ error, code }` on failure.
- **Testing:** Use Vitest for unit tests. Playwright for e2e where applicable.
- **Security:** Always obey Firestore rules spec. No client writes to protected collections.
- **Performance:** Use indexed fields for all Firestore queries.
- **Accessibility:** All UI elements compliant with WCAG 2.1 AA.

---

## 5. Instructions for AI/Human Onboarding

**When adding a new feature/module:**
1. Locate correct file/folder path (see section 1).
2. Clearly state file name, path, and intended feature.
3. If possible, include a sample input/output or wireframe sketch.
4. Reference acceptance criteria from PRD as needed.
5. Generate code or review according to above style guide—don't assume unstated details.

**When requesting code from AI/Copilot/Claude:**
- Start prompt with: "Generate code for `src/components/brain-map/BrainMapVisualization.tsx` using the style X, and purpose Y, as per section Z of the PRD."
- For backend: Specify endpoint, input/output shape, Zod validation, and corresponding Firestore schema.

---

## 6. Quicklinks

- Full PRD: See `BrainMap_Vocab_PRD_v1.md` (for feature logic, business flows, etc)
- Security Rules: See `firestore.rules`, `storage.rules` (for compliance)
- Environment: Use `.env.example` as template
- Testing: See `tests/firestore.test.ts` (security tests)
- Sample assets: Place sample word image in `/public/images` and sample audio in `/public/audio`

---

**Ready for AI Coding. You can generate, review, and test modules efficiently.**