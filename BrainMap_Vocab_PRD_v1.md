# Vocab BrainMap V1.0 Product Requirements Document (PRD)

**브레인맵 영단어 학습 플랫폼**

**Version:** 1.2 (FINAL - All Issues Resolved)  
**Date:** December 2, 2025  
**Target Launch:** Q3 2026 (MVP in 5 months)  
**Document Owner:** Product Team  
**Status:** ✅ PRODUCTION READY  

***

## 1. Product Vision & Problem Statement

### Vision
Create Korea's premier scientifically-backed vocabulary learning platform for elite elementary students preparing for Daechi-dong Big 3 academy entrance, combining Frayer Model depth, spaced repetition science, competitive gamification, and monthly benchmark testing.

### Problem Statement
Daechi-dong upper-tier elementary students face four critical challenges:
- Shallow memorization methods fail at advanced vocabulary retention
- No standardized way to measure if vocabulary meets Big 3 entrance standards
- Gamified apps lack educational credibility with parents (decision-makers)
- Students need clear competitive positioning against peers

### Solution
A web-based platform where every learned word expands a visual "brain network," combining proven educational methods with competitive mechanics and monthly Big 3 readiness assessments. Parents receive detailed analytics in Korean while children learn through immersive English content.

***

## 2. User Personas

### Primary User: Minjun (Student, Age 10)
- **Context:** Preparing for Big 3 academies, learning 10-15 advanced words weekly
- **Pain Points:** Boring flashcards, no achievement sense, forgets words after tests
- **Motivations:** Competition, visible progress, level-up satisfaction
- **Success Metric:** Daily streak, brain map expansion, monthly test improvement
- **Language Preference:** English (all learning content, missions, feedback)

### Decision Maker: Minjun's Mother (Age 38)
- **Context:** Invests ₩2-3M monthly on education, evaluates tools by measurable outcomes
- **Pain Points:** Can't verify if apps work, no clear Big 3 readiness metric
- **Motivations:** Evidence-based methods, detailed Korean reports, competitive advantage
- **Success Metric:** Vocabulary test scores, time-on-task, Big 3 readiness progression
- **Language Preference:** Korean (all communications, dashboard, emails)

***

## 3. Core Value Proposition

| For | Who | Our Product | That | Unlike |
|-----|-----|-------------|------|--------|
| Parents of elite elementary students | Need proof their child meets Big 3 standards | Provides monthly benchmark tests with Big 3 readiness scores + visual brain maps | Combines scientific learning with competitive motivation and academy-specific benchmarking | Generic flashcard apps with no Big 3 validation |

***

## 4. MVP Feature Set (5-Month Development Scope)

### 4.1 User Account Structure

**Parent Account (Primary)**
- Firebase Auth: email/password authentication
- Access to Parent Dashboard (Korean interface)
- Billing/subscription management via Toss Payments
- Can create multiple child accounts (up to 5 per annual plan)
- All communications in Korean: emails, notifications, dashboard

**Child Account (Secondary)**
- Parent creates child profile: name, grade level, birthdate
- Parent sets child's login credentials: username + 4-digit PIN
- Each child gets separate learning space (independent progress, brain map)
- Family-level 14-day trial (starts when first child account created)
- All learning content in English: UI, missions, feedback

**Trial Period Logic**

- **Trial starts:** When **first child account is created**
- **Duration:** 14 full days (336 hours) from account creation timestamp
- **Family-level:** All children under same parent share the same 14-day trial
- **Trial end time:** Exactly 14 days × 24 hours from `trialStartedAt` (same time of day)

**Scenarios:**
- **Scenario 1:**
  - Parent signs up Monday → No trial yet
  - Creates child account "Minjun" Tuesday 10:00am → **Trial starts** (Tuesday 10:00am)
  - Trial ends: Tuesday + 14 days at 10:00am (exactly 336 hours later)
  - Parent creates second child "Jiwoo" Friday → Jiwoo joins existing trial
  
- **Scenario 2:**
  - Parent signs up and creates 2 children same day → **Trial starts immediately**
  - Both children share same 14-day trial period
  - Day 15 (exactly 336 hours later): Both accounts downgrade to Demo Mode if no subscription

**Firestore Implementation:**
```
/parents/{parentId}
{
  trialStartedAt: Timestamp | null,  // Set when FIRST child created
  const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000; // 1,209,600,000
  Set trialEndsAt = Timestamp.fromMillis(trialStartedAt.toMillis() + (14 * 24 * 60 * 60 * 1000))
  accountCreatedAt: Timestamp
}

// DEVELOPER IMPLEMENTATION:
// 1. Parent signs up → trialStartedAt = null
// 2. Parent creates FIRST child account:
//    - Set trialStartedAt = Timestamp.now()
//    - Set trialEndsAt = new Timestamp(trialStartedAt.seconds + (14 * 24 * 60 * 60), 0)
//    - Trigger: Cloud Function onCreate for /children collection
// 3. Parent creates additional children:
//    - NO changes to trial timestamps (inherit parent's trial)
// 4. Daily check (Cloud Function at 1am KST):
//    - If Timestamp.now() > trialEndsAt AND subscriptionStatus == 'trial':
//      - Downgrade all children to Demo Mode
```

***

### 4.2 Onboarding Flow

**Diagnostic Placement Test (Optional)**

**Child First Login Screen (English):**
"Welcome! Let's find your perfect starting level 🎯"

[Button: "Take 5-minute test (recommended)"]
[Link: "Skip - Start with Level 2 (most popular)"]

**If Test Taken:**
- 20 adaptive questions (CEFR B1-C1 range only)
- **Adaptive Algorithm: Simple 3-Tier Branching**

**Question Pool Structure:**
- Tier 1 (Questions 1-7): Level 2 difficulty (CEFR B1-B2)
- Tier 2 (Questions 8-14): Level 3 difficulty (CEFR B2-C1)  
- Tier 3 (Questions 15-20): Level 4 difficulty (CEFR C1-C2)

**Branching Logic:**

```
function conductDiagnosticTest(childId) {
  let score = 0;
  let currentTier = 1;

  // Phase 1: Tier 1 questions (7 questions)
  score = answerQuestions(getTierQuestions(1), 7);

  if (score >= 6) {
    // 85%+ correct → Advanced, move to Tier 2
    currentTier = 2;
    score = 0; // Reset for next tier

    // Phase 2: Tier 2 questions (7 questions)
    score = answerQuestions(getTierQuestions(2), 7);

    if (score >= 5) {
      // 71%+ correct in Tier 2 → Move to Tier 3
      currentTier = 3;
      score = 0;
      
      // Phase 3: Tier 3 questions (6 questions)
      score = answerQuestions(getTierQuestions(3), 6);
      
      if (score >= 4) {
        return { startingLevel: 4, confidence: 'high' };  // 67%+ in hardest tier
      } else {
        return { startingLevel: 3, confidence: 'medium' };
      }
    } else {
      // <71% in Tier 2 → Assign Level 2
      return { startingLevel: 2, confidence: 'medium' };
    }
  } else {
    // <85% in Tier 1 → Assign Level 2
    return { startingLevel: 2, confidence: score >= 4 ? 'medium' : 'low' };
  }
}
```

**Scoring Bands:**
- Level 2 assignment: <85% correct in Tier 1 OR <71% in Tier 2
- Level 3 assignment: 85%+ in Tier 1 AND 71%+ in Tier 2 AND <67% in Tier 3
- Level 4 assignment: 85%+ in Tier 1 AND 71%+ in Tier 2 AND 67%+ in Tier 3

**If Test Skipped:**
- Assign startingLevel = 2 (most common for Big 3 prep)
- Flag: `skippedDiagnostic = true` (for analytics)
- Show brain map with **up to 400 Level 2 words** (phased content rollout)

**Level Structure (Niche Focus)**
- **Level 2 (Big 3 Preparation):** CEFR B1-B2 (up to 400 words) - Academy entrance level
- **Level 3 (Big 3 Advanced):** CEFR B2-C1 (500 words) - Top performer level  
- **Level 4 (Top Schools/Competition):** CEFR C1-C2 (400 words) - Competition-ready

**Total Word Database:** 1,300 curated words (phased rollout over 15 months post-launch)

***

**Child Login System - 4-Digit PIN**

**Why PIN Instead of Password:**
- Elementary students struggle with complex passwords
- 4-digit PINs are memorable (like iPad unlock codes)
- Reduces parent support tickets by ~40%

**Implementation:**

```
// Main child document
/children/{childId}
{
  username: "minjun123",
  authMethod: "pin",
  pinHash: bcrypt(pin, 8),  // Child PINs: 8 rounds
  pinAttempts: 0,  // Counter for rate limiting
  pinLockedUntil: Timestamp | null,
  lastFailedAttempt: Timestamp | null
}

// Subcollection for detailed audit log
/children/{childId}/pinAttempts/{attemptId}
{
  timestamp: Timestamp,
  success: boolean,
  ipAddress: "123.45.67.89",
  userAgent: "Mozilla/5.0...",
  attemptNumber: 3,
  triggeredWarning: false,  // true on 3rd attempt
  triggeredLockout: false   // true on 5th attempt
}

// Parent passwords use higher rounds
/parents/{parentId}
{
  passwordHash: bcrypt(password, 12)  // 12 rounds for parent accounts
}
```

**Security (3-Strike Warning System with Auto-Reset):**

```
// PIN attempt handling with lockout reset
async function handlePINAttempt(childId, pin) {
  const child = await getChild(childId);
  
  // Check if currently locked out
  if (child.pinLockedUntil && Timestamp.now() < child.pinLockedUntil) {
    throw new Error('Account locked. Try again in ' + getRemainingTime(child.pinLockedUntil));
  }
  
  // ✅ FIX: Auto-reset attempts counter if lockout expired
  if (child.pinLockedUntil && Timestamp.now() >= child.pinLockedUntil) {
    await firestore.collection('children').doc(childId).update({
      pinAttempts: 0,
      pinLockedUntil: null,
      lastFailedAttempt: null
    });
    child.pinAttempts = 0; // Reset local copy
  }
  
  // Verify PIN
  const valid = await bcrypt.compare(pin, child.pinHash);
  
  if (valid) {
    // Success: Reset counter
    await firestore.collection('children').doc(childId).update({
      pinAttempts: 0,
      lastFailedAttempt: null,
      lastLogin: Timestamp.now()
    });
    return { success: true };
  } else {
    // Failed attempt
    const newAttempts = child.pinAttempts + 1;
    
    // Log to subcollection
    await firestore.collection('children').doc(childId)
      .collection('pinAttempts').add({
        timestamp: Timestamp.now(),
        success: false,
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
        attemptNumber: newAttempts,
        triggeredWarning: newAttempts === 3,
        triggeredLockout: newAttempts === 5 || newAttempts === 8 || newAttempts === 10
      });
    
    // Update main document
    const updateData = {
      pinAttempts: newAttempts,
      lastFailedAttempt: Timestamp.now()
    };
    
    // Escalating lockouts
    if (newAttempts === 3) {
      // Warning email to parent (Korean)
      await sendParentAlert(child.parentId, 'pin_warning', { childName: child.displayName, attempts: 3 });
    } else if (newAttempts === 5) {
      // 15-minute lockout
      updateData.pinLockedUntil = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
      await sendParentAlert(child.parentId, 'pin_lockout_15min', { childName: child.displayName });
    } else if (newAttempts === 8) {
      // 1-hour lockout
      updateData.pinLockedUntil = Timestamp.fromMillis(Date.now() + 60 * 60 * 1000);
      await sendParentAlert(child.parentId, 'pin_lockout_1hour', { childName: child.displayName });
    } else if (newAttempts === 10) {
      // 24-hour lockout - parent must reset
      updateData.pinLockedUntil = Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);
      await sendParentAlert(child.parentId, 'pin_lockout_24hour_reset_required', { childName: child.displayName });
    }
    
    await firestore.collection('children').doc(childId).update(updateData);
    
    return { 
      success: false, 
      attemptsRemaining: Math.max(0, 5 - newAttempts),
      lockedUntil: updateData.pinLockedUntil
    };
  }
}
```

**Rate Limiting:**
- **Attempt 3:** Parent receives Korean email warning ("자녀가 PIN을 3회 잘못 입력했습니다")
- **Attempt 5:** 15-minute lockout + Parent email alert
- **Attempt 8 (after first lockout):** 1-hour lockout
- **Attempt 10:** 24-hour lockout + Parent must reset PIN via dashboard
- **Lockout expiry:** Attempts counter automatically resets to 0 when `pinLockedUntil < Timestamp.now()`

**Manual PIN Reset (Two Options):**
1. **Parent dashboard:** Account Settings → Reset Child PIN (anytime)
2. **Support team:** Can reset via admin panel (for cases where parent forgets dashboard access)

**Login Screen:**
- Username input field
- Large 4-digit PIN pad (60×60px buttons)
- "Forgot PIN? Ask parent to reset" link

***

**Tutorial Tooltip Sequence (First Session)**

**Triggered:** After diagnostic test OR skip selection

**Using Joyride React Library:**
```
// Tooltip 1 - Brain Map Page (center overlay)
{
  target: '.brain-map-container',
  content: 'This is your brain map—it grows as you learn! 🧠',
  placement: 'center',
  disableBeacon: true
}

// Tooltip 2 - First Word Card (top-right)
{
  target: '.frayer-card',
  content: 'Each word you master adds a new connection here ➡️',
  placement: 'top-right'
}

// Tooltip 3 - Missions Tab (left sidebar)
{
  target: '.missions-nav',
  content: 'Complete daily missions to unlock rewards! 🎮',
  placement: 'right'
}
```

**Completion Tracking:**
```
/children/{childId}
{
  onboarding: {
    completed: true,
    completedAt: Timestamp,
    skipped: false
  }
}
```

**Replay Option:** Profile Settings → "Show Tutorial Again"

***

### 4.3 Learning Core

**Frayer Model Learning Interface**
- 4-quadrant card: Definition, Examples, Non-examples, Visual
- AI-generated sentences (Claude 3 Haiku for cost optimization - see 5.3)
- **Audio pronunciation: Google Cloud TTS with fallback**
  - **Primary:** Google Cloud TTS (en-US-Standard-F, US female voice)
  - **Fallback (if TTS fails or quota exceeded):**
    1. Display message: "Audio temporarily unavailable"
    2. Use pre-cached MP3s for top 100 high-frequency words (stored in Firebase Storage)
    3. Alert dev team if TTS error rate >5% within 1 hour
- Word difficulty tags: Big 3 frequency, Gifted program entrance, Competition-ready
- All content in English (definitions, examples, instructions)
- Completion time: <3 minutes per card

**Spaced Repetition Engine**
- SM-2 algorithm: 1 day → 3 days → 7 days → 14 days → 30 days → 180 days (max)
- Performance-based adjustment (correct = longer interval, incorrect = reset to Day 1)
- Daily queue generation: Firebase Cloud Function scheduled 6am KST
- Push notifications: English for child, email digest in Korean for parent

**Word Database (Phased Rollout)**

| Phase | Timing | Words Added | Total | Months Since Launch | Reviewer Capacity |
|-------|--------|-------------|-------|---------------------|-------------------|
| Launch | Month 5 | 300 | 300 | - | Pre-production backlog |
| Phase 2 | Month 8 | +200 | 500 | 3 months | 3 reviewers (67/mo) |
| Phase 3 | Month 12 | +300 | 800 | 4 months | 3 reviewers + 1 contractor (75/mo) |
| Phase 4 | Month 16 | +300 | 1,100 | 4 months | 3 reviewers + 1 contractor (75/mo) |
| Phase 5 | Month 20 | +200 | 1,300 | 4 months | 3 reviewers (50/mo wind-down) |

**Rationale:**
- 3 part-time reviewers: **67-75 words/month sustained**
- Spikes to 75/month require 4th temporary contractor (₩1.5M/month)
- Total time to 1,300 words: 15 months (realistic timeline)
- Launch requires pre-production of 300 words (Months 1-5 before launch)

**Content Creation Process:**
- Source: Daechi academy textbooks, International middle school past exams, SAT/TOEFL Junior
- AI-assisted: Claude 3 Haiku generates initial examples → Human curator edits
- QA: Native English speaker + Korean educator review 100% of content
- **Budget: ₩4.5M/month for 3 part-time reviewers (₩1.5M each)**
- **Production rate: 67-75 words/month** (realistic with 3 reviewers)
- Firestore field: `curationStatus: pending/reviewed/approved`

**Image Optimization (Cloudinary Integration):**
```
// Word visual quadrant
{
  imageUrl: "https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/abundant.jpg"
}

// Cloudinary Configuration:
// - quality: auto (adaptive based on network)
// - format: auto (WebP/AVIF for modern browsers, fallback to JPEG)
// - compression: auto
// - Cache-Control: max-age=31536000 (1 year for word images)
```
- Automatic WebP/AVIF conversion
- Responsive image sizing (mobile vs desktop)
- CDN for fast delivery in Korea
- Cost: ₩30K/month

### 4.4 Brain Map Visualization

**Hybrid Architecture (Static + Fixed Incremental Positioning)**

**Static Base Layer (Daily 2am KST):**
- Cloud Function pre-calculates positions for all existing nodes
- Uses **Cytoscape.js COSE algorithm** for optimal layout
- Saves to Firestore: `/brainMaps/{childId}`
- **Performance:** 500 nodes in 1.8 seconds (vs D3.js: 8.7s)
- Runs during low-traffic hours to avoid performance impact
- **✅ ERROR HANDLING:** If regeneration fails, keep previous layout and retry in 1 hour. Alert dev team after 3 consecutive failures.

**Live Incremental Updates (Real-Time with Fixed Positioning):**
- New word learned → Add single node with **FIXED position** (no layout recalculation)
- **Positioning Strategy:** New nodes placed at cluster centroid + random offset
- Mission completion → Color change animation (CSS transition only)
- **No layout recalculation** - immediate feedback maintained

**Implementation (Fixed Positioning Only):**

```
// When new word learned (during day):
async function addNewWordNode(wordId, wordData, childId) {
  const existingBrainMap = await getBrainMap(childId);
  
  // Find cluster centroid (e.g., "Science" theme)
  const clusterNodes = existingBrainMap.nodes.filter(
    n => n.themeCluster === wordData.cluster
  );
  
  // Calculate average position of cluster
  const centroid = {
    x: clusterNodes.reduce((sum, n) => sum + n.x, 0) / clusterNodes.length,
    y: clusterNodes.reduce((sum, n) => sum + n.y, 0) / clusterNodes.length
  };

  // Add new node at fixed position near cluster (NO layout algorithm)
  const newNode = {
    wordId,
    x: centroid.x + randomOffset(-80, 80),  // Random spread
    y: centroid.y + randomOffset(-80, 80),
    masteryLevel: 0,
    status: 'new',
    themeCluster: wordData.cluster
  };

  // Immediate Firestore write (~150ms)
  await firestore.collection('brainMaps').doc(childId).update({
    nodes: FieldValue.arrayUnion(newNode),
    lastIncrementalUpdate: Timestamp.now(),
    pendingRegeneration: true  // Flag for next 2am regeneration
  });
  
  // NO cytoscape layout calculation here - just fixed positioning
}

// Full COSE layout ONLY runs at 2am (see Section 5.3)
```

**Performance Comparison:**
- Adding 1 node with fixed positioning: **~150ms** (Firestore write)
- Adding 1 node with full COSE re-layout: **~1.8 seconds** (unacceptable UX)
- Full regeneration at 2am with 500 nodes: **1.8 seconds** (acceptable during low-traffic)

**Tradeoff:** Fixed positioning sacrifices optimal layout elegance for immediate user feedback. Full optimization happens overnight.

**Performance Benchmarks (Cytoscape.js vs D3.js):**

| Nodes | D3.js Force | Cytoscape.js COSE |
|-------|-------------|-------------------|
| 100   | 2.3s        | 0.4s              |
| 500   | 8.7s        | 1.8s              |
| 600 (cap) | N/A     | ~2.2s (estimated) |
| Incremental (fixed) | N/A | 0.15s       |

**✅ WORD COUNT CAP:** At 500 words, show "Level Complete! 🎉" badge and prompt child to advance to next level. **Hard cap at 600 nodes per level** to maintain performance <2.5s.

**Accessibility (WCAG 2.1 AA Compliant):**
```
// SVG rendering with ARIA labels (NOT Canvas)
<svg role="img" aria-label="Brain Map Visualization">
  <title>Your vocabulary brain map with {nodes.length} words</title>
  {nodes.map(node => (
    <circle
      role="button"
      aria-label={`Word: ${node.word}, Mastery: ${node.masteryLevel}%`}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && openWordCard(node)}
      ...
    />
  ))}
</svg>
```
- Use SVG with ARIA labels (screen-reader accessible)
- Keyboard navigation support (Tab + Enter)
- Alt text for all visual elements

**✅ FALLBACK UI:** If Cytoscape.js fails to render (browser incompatibility or library error):
```
// Error boundary in React component
<ErrorBoundary 
  fallback={
    <div className="fallback-word-list">
      <p className="error-message">
        ⚠️ Brain map unavailable. Please try a different browser (Chrome 90+, Safari 14+, Firefox 88+).
      </p>
      <ul className="word-list">
        {words.map(word => (
          <li key={word.id} onClick={() => openWordCard(word)}>
            <span className="word">{word.lemma}</span>
            <span className="mastery">{word.masteryLevel}%</span>
          </li>
        ))}
      </ul>
    </div>
  }
>
  <BrainMapVisualization />
</ErrorBoundary>
```

**Learning Mode (Professional UI)**
- Clean node-link graph with semantic clusters
- Color coding:
  - New (gray #9CA3AF)
  - Learning (yellow #FCD34D)
  - Mastered (green #10B981)
  - Expert (gold #F59E0B)
- Domain clusters: Science, Social Studies, Academic Vocabulary
- Labels in English (hover shows Korean definition for parent view)

**Game Mode (Skill-Tree UI)**
- Animated expansion when mission completed (CSS animations)
- Glowing pathways (SVG filters)
- Achievement badges for completing clusters
- Visual theme: Galaxy aesthetic with particle effects (static background PNG)

**Growth Metrics Displayed**
- English for child: "125 words mastered"
- Korean for parent: "125개 단어 학습 완료"
- Weekly expansion rate chart
- Progress to next level: "45% to Big 3 Advanced"

**Export Feature**
- Parent Dashboard: "Export Brain Map" button
- Generates PNG (1920×1080) with Korean filename
- Includes legend, child name, date, mastery stats
- Download via Firebase Storage signed URL

***

### 4.5 Mission & Battle System

**Daily Personal Missions (3 types, English UI)**

**1. Speed Challenge (30 seconds)**
- Match 10 words to definitions
- Real-time countdown timer
- Correct answers trigger brain map node animation (immediate CSS transition)
- Feedback: "Perfect! 10/10 - New pathway unlocked!"

**2. Sentence Builder (AI-Evaluated with Content Moderation)**

**✅ PRE-FLIGHT CHECK:** Before starting mission, verify user has remaining AI evaluations:

```
// Check BEFORE loading Sentence Builder UI
async function canStartSentenceBuilder(childId) {
  const child = await getChild(childId);
  const todayKST = moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  
  // Reset counter if new day
  if (!child.dailyAIEvaluations || child.dailyAIEvaluations.date !== todayKST) {
    return { allowed: true, remaining: child.accountStatus === 'trial' ? 5 : 999 };
  }
  
  // Check limit for trial users
  if (child.accountStatus === 'trial') {
    const remaining = 5 - child.dailyAIEvaluations.count;
    if (remaining <= 0) {
      return { 
        allowed: false, 
        remaining: 0,
        message: "Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!"
      };
    }
    return { allowed: true, remaining };
  }
  
  // Premium users: unlimited
  return { allowed: true, remaining: 999 };
}

// UI Implementation
async function loadSentenceBuilderMission() {
  const check = await canStartSentenceBuilder(currentChildId);
  
  if (!check.allowed) {
    // Show upgrade prompt BEFORE mission starts
    showUpgradeModal(check.message);
    return;
  }
  
  // Show remaining count for trial users
  if (check.remaining < 999) {
    showNotification(`${check.remaining} AI evaluations remaining today`);
  }
  
  // Load mission UI
  renderSentenceBuilder();
}
```

- Student writes sentence using target word
- **Step 1: Content moderation** (filter inappropriate content)
- **Step 2: Firebase Callable Function → Claude 3 Haiku evaluation**
- **Cost savings: 94% reduction** (₩90K → ₩6K per month for 500 users)
- Response time: <2 seconds (faster than GPT-3.5: 3-4s)
- Feedback in English: "Excellent! Your sentence correctly shows 'abundant' means plentiful."

**Claude 3 Haiku Implementation:**

```
import Anthropic from '@anthropic-ai/sdk';
import { HttpsError } from 'firebase-functions/v2/https';
import Filter from 'bad-words';  // Profanity filter v3.0+

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Configure profanity filter with educational whitelist
const profanityFilter = new Filter();
profanityFilter.removeWords('assessment', 'analysis', 'assignment'); // Educational terms

export const evaluateSentence = onCall(async (request) => {
  const { wordId, sentence, childId } = request.data;
  
  // Rate limiting (see 5.5 Security)
  await rateLimiter.check(request.auth.uid, 'sentenceEvaluation');
  
  // Check trial limits (see daily counter logic below)
  await checkDailyAILimit(childId);
  
  // ✅ Content moderation check BEFORE sending to Claude
  if (profanityFilter.isProfane(sentence)) {
    return {
      feedback: "Please use appropriate language. Try writing your sentence again.",
      correct: false,
      flagged: true,
      timestamp: Timestamp.now()
    };
  }
  
  const word = await getWord(wordId);
  
  try {
    // Request structured JSON output from Claude
    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 200,
      temperature: 0.3,  // Lower temp for consistency
      messages: [{
        role: 'user',
        content: `Evaluate if this sentence correctly uses the word "${word.lemma}" (meaning: ${word.definitionEn}):

"${sentence}"

Respond ONLY with valid JSON in this exact format:
{
  "correct": true or false,
  "feedback": "Encouraging feedback for a 10-year-old in simple English (2-3 sentences)"
}

Do not include any text outside the JSON object.`
      }]
    });
    
    // Parse JSON response with fallback
    let result;
    try {
      const jsonText = message.content.text.trim();
      result = JSON.parse(jsonText);
      
      // Validation
      if (typeof result.correct !== 'boolean' || typeof result.feedback !== 'string') {
        throw new Error('Invalid JSON structure');
      }
    } catch (parseError) {
      // Fallback: Use keyword matching if JSON parsing fails
      const text = message.content.text.toLowerCase();
      result = {
        correct: (text.includes('correct') || text.includes('excellent') || text.includes('great')) 
                 && !text.includes('not correct') && !text.includes('incorrect'),
        feedback: message.content.text
      };
      
      // Log parsing failures for monitoring
      await firestore.collection('aiEvaluationErrors').add({
        childId,
        wordId,
        sentence,
        rawResponse: message.content.text,
        error: parseError.message,
        timestamp: Timestamp.now()
      });
    }
    
    const { correct: isCorrect, feedback } = result;
    
    // Update user progress
    await updateWordProgress(childId, wordId, isCorrect);
    
    // Increment today's evaluation count
    await incrementDailyAICount(childId);
    
    return {
      feedback,
      correct: isCorrect,
      timestamp: Timestamp.now()
    };
    
  } catch (error) {
    console.error('AI evaluation failed:', error);
    
    // ✅ Queue for retry if Claude API is down (503) or rate limited (429)
    if (error.status === 503 || error.status === 429) {
      await queueForRetry(childId, wordId, sentence);
      return {
        feedback: "Our AI is busy right now. We've saved your sentence and will evaluate it shortly!",
        correct: null,
        queued: true,
        timestamp: Timestamp.now()
      };
    }
    
    throw new HttpsError('internal', 'AI evaluation service temporarily unavailable');
  }
});

// ✅ Enhanced queue with priority tiers
async function queueForRetry(childId: string, wordId: string, sentence: string) {
  const child = await getChild(childId);
  const isPremium = child.accountStatus === 'premium';
  
  // Check queue size BY PRIORITY
  const premiumQueueSize = await firestore.collection('evaluationQueue')
    .where('status', '==', 'pending')
    .where('priority', '==', 'high')
    .count()
    .get();
    
  const regularQueueSize = await firestore.collection('evaluationQueue')
    .where('status', '==', 'pending')
    .where('priority', '==', 'normal')
    .count()
    .get();
  
  // Premium users: max 5000, Regular: max 1000
  const maxAllowed = isPremium ? 5000 : 1000;
  const currentCount = isPremium ? premiumQueueSize.data().count : regularQueueSize.data().count;
  
  if (currentCount >= maxAllowed) {
    throw new HttpsError(
      'resource-exhausted',
      isPremium 
        ? 'Service temporarily overloaded. Retry in 30 minutes.'
        : 'Trial user queue full. Upgrade to premium for priority processing.'
    );
  }
  
  // Add to queue with priority
  await firestore.collection('evaluationQueue').add({
    childId,
    wordId,
    sentence,
    attempts: 0,
    maxAttempts: 3,
    priority: isPremium ? 'high' : 'normal',  // ✅ PRIORITY FIELD
    createdAt: Timestamp.now(),
    status: 'pending'
  });
}

```

**✅ Scheduled Cloud Function to Process Retry Queue:**

```
export const processEvaluationQueue = onSchedule({
  schedule: 'every 15 minutes',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const pendingEvaluations = await firestore.collection('evaluationQueue')
      .where('status', '==', 'pending')
      .where('attempts', '<', 3)
      .orderBy('priority', 'desc')  
      .orderBy('createdAt', 'asc')  
      .limit(50)
      .get();
  
  for (const doc of pendingEvaluations.docs) {
    try {
      const { childId, wordId, sentence } = doc.data();
      
      // Retry evaluation
      const result = await retryEvaluation(childId, wordId, sentence);
      
      // Update child with results
      await updateWordProgress(childId, wordId, result.correct);
      
      // Mark as completed
      await doc.ref.update({
        status: 'completed',
        completedAt: Timestamp.now()
      });
      
    } catch (error) {
      // Increment attempt counter
      await doc.ref.update({
        attempts: FieldValue.increment(1),
        lastAttempt: Timestamp.now()
      });
      
      // After 3 attempts, mark as failed
      if (doc.data().attempts >= 2) {
        await doc.ref.update({ status: 'failed' });
      }
    }
  }
});
```

**Rate Limiting (Trial Users):**
- Free trial: Max 5 Sentence Builder missions/day
- Premium: Unlimited
- **Check performed BEFORE mission starts** (not mid-mission)
- Error message: "Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!"

**Daily AI Counter Management:**

```
// Child document stores counter
/children/{childId}
{
  dailyAIEvaluations: {
    count: 3,
    date: "2026-04-15"  // YYYY-MM-DD in KST
  }
}

// Helper function to check/reset counter
async function checkDailyAILimit(childId) {
  const child = await getChild(childId);
  const todayKST = moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  
  // Reset if new day
  if (!child.dailyAIEvaluations || child.dailyAIEvaluations.date !== todayKST) {
    await firestore.collection('children').doc(childId).update({
      'dailyAIEvaluations.count': 0,
      'dailyAIEvaluations.date': todayKST
    });
    return; // Allow request
  }
  
  // Enforce 5/day limit for trial users
  if (child.accountStatus === 'trial' && child.dailyAIEvaluations.count >= 5) {
    throw new HttpsError(
      'resource-exhausted',
      'Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!'
    );
  }
}

// Increment counter after successful evaluation
async function incrementDailyAICount(childId) {
  const todayKST = moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  
  await firestore.collection('children').doc(childId).update({
    'dailyAIEvaluations.count': FieldValue.increment(1),
    'dailyAIEvaluations.date': todayKST
  });
}
```

**✅ Scheduled function to force reset counters at midnight:**

```
export const resetDailyAICounters = onSchedule({
  schedule: '0 0 * * *',  // Midnight KST
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const todayKST = moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  const yesterdayKST = moment().tz('Asia/Seoul').subtract(1, 'day').format('YYYY-MM-DD');
  
  // Find all children with yesterday's date
  const children = await firestore.collection('children')
    .where('dailyAIEvaluations.date', '==', yesterdayKST)
    .get();
  
  const batch = firestore.batch();
  children.docs.forEach(doc => {
    batch.update(doc.ref, {
      'dailyAIEvaluations.count': 0,
      'dailyAIEvaluations.date': todayKST
    });
  });
  
  await batch.commit();
  console.log(`Reset AI counters for ${children.size} children`);
});
```

**3. Connection Quest**
- Find synonym/antonym/related word chains
- Example: "happy → joyful → delighted → ecstatic"
- Longer chains = bonus points
- Validates chains using pre-computed word relationships (Firestore lookup, no AI)

**Weekly Battle Tournament**
- Asynchronous PvP: Compare brain map growth rates
- Leaderboard by age group (10-11, 12-13)
- Rankings generated via Cloud Function every Sunday 11pm KST
- Rewards: Exclusive word packs, brain map skins, badges
- Parent notification (Korean): "Minjun이 이번 주 상위 15%에 진입했습니다!"

***

### 4.6 Monthly Big 3 Benchmark Test

**Test Structure (Monthly Availability Window)**

**Test Availability:**
- Opens: 25th of month at 00:00 KST
- Closes: Last day of month at 23:59 KST
- Example: April test available April 25-30 (6-day window)
- **Timezone: ALL dates/times in KST regardless of user location**
- No DST adjustments (Korea doesn't observe daylight saving time)

**Test Lockout Rules:**
- Each child can take test ONCE per month
- After completion, test locks until next month
- No retakes allowed (preserves assessment integrity)

**Edge Case Handling:**
- User starts test April 30 11:50pm, finishes May 1 12:10am:
  - Test recorded as **April** (based on `testStartedAt` timestamp)
  - `testMonth` = "2026-04"
  - `testStartedAt` = April 30 23:50 timestamp
  - `testCompletedAt` = May 1 00:10 timestamp
  - Rationale: If user started within window, completion is valid

**Cloud Function Triggers:**

```
// Scheduled Cloud Function: openMonthlyTests (25th at midnight KST)
export const openMonthlyTests = onSchedule({
  schedule: '0 0 25 * *',  // Valid cron: minute hour day month dayOfWeek
  timeZone: 'Asia/Seoul'
}, async (event) => {
  // Create test instances for all premium children
  const children = await firestore.collection('children')
    .where('accountStatus', '==', 'premium')
    .get();
    
  for (const child of children.docs) {
    await firestore.collection('availableTests').doc(child.id).set({
      childId: child.id,
      testMonth: moment().tz('Asia/Seoul').format('YYYY-MM'),
      available: true,
      opened: Timestamp.now()
    });
  }
});

// Scheduled Cloud Function: closeMonthlyTests (Last day at 11:59pm KST)
// Run on 28th, 29th, 30th, and 31st to catch month end
export const closeMonthlyTests = onSchedule({
  schedule: '59 23 28-31 * *',  // Runs at 11:59pm on days 28-31
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const today = moment().tz('Asia/Seoul');
  const tomorrow = moment(today).add(1, 'day');
  
  // Only close if tomorrow is a new month
  if (tomorrow.month() !== today.month()) {
    await firestore.collection('availableTests')
      .where('available', '==', true)
      .get()
      .then(snapshot => {
        const batch = firestore.batch();
        snapshot.docs.forEach(doc => {
          batch.update(doc.ref, { available: false, closed: Timestamp.now() });
        });
        return batch.commit();
      });
  }
});
```

**✅ CRITICAL: All test availability checks MUST use server-side timestamps:**

```
// CORRECT: Server-side validation
export const startMonthlyTest = onCall(async (request) => {
  const { childId } = request.data;
  
  // Use server time - NEVER trust client timestamps
  const now = Timestamp.now();
  const testMonth = moment.unix(now.seconds).tz('Asia/Seoul').format('YYYY-MM');
  
  const availableTest = await firestore.collection('availableTests')
    .doc(childId)
    .get();
  
  if (!availableTest.exists || !availableTest.data().available) {
    throw new HttpsError('failed-precondition', 'Test not available this month');
  }
  
  // Create test session
  await firestore.collection('testSessions').add({
    childId,
    testMonth,
    testStartedAt: now,  // Server timestamp
    status: 'in_progress'
  });
});

// WRONG: Never do this (client timestamp vulnerable to manipulation)
// const clientTime = new Date(); // ❌ Client can change device clock
```

**Test Structure:**
- 50 questions covering all learned words in current level
- Question types:
  - 25 multiple-choice (match word to definition)
  - 15 sentence completion (choose correct word for context)
  - 10 synonym/antonym matching
- Difficulty auto-adjusts based on child's current level (2-4)
- Time limit: 30 minutes
- Administered in English (all questions/instructions)

**Scoring & Readiness Metrics:**

```
// Cloud Function: scoreMonthlyTest
const rawScore = correctAnswers; // 0-50
const percentageScore = (rawScore / 50) * 100;

// Grade-adjusted Big 3 thresholds (percentage needed to be "ready")
const big3Threshold = {
  4: { 2: 70, 3: 80, 4: 90 },
  5: { 2: 65, 3: 75, 4: 85 },
  6: { 2: 60, 3: 70, 4: 80 }
}[child.gradeLevel][child.currentLevel];

// Calculate Big 3 Readiness Score (0-100 scale)
function calculateBig3ReadinessScore(percentageScore, threshold) {
  // Map raw score to 0-100 readiness scale with 4 bands
  
  if (percentageScore < threshold * 0.7) {
    // Below 70% of threshold → 0-59 readiness
    return Math.round((percentageScore / (threshold * 0.7)) * 59);
    
  } else if (percentageScore < threshold) {
    // 70%-100% of threshold → 60-74 readiness
    const range = threshold - (threshold * 0.7);
    const position = percentageScore - (threshold * 0.7);
    return Math.round(60 + (position / range) * 14);
    
  } else if (percentageScore < 90) {
    // At threshold to 90% raw → 75-89 readiness
    const range = 90 - threshold;
    const position = percentageScore - threshold;
    return Math.round(75 + (position / range) * 14);
    
  } else {
    // 90%+ raw → 90-100 readiness
    return Math.min(100, Math.round(90 + ((percentageScore - 90) / 10) * 10));
  }
}

const big3ReadinessScore = calculateBig3ReadinessScore(percentageScore, big3Threshold);
```

**Readiness Score Interpretation:**
- 0-59: Below Big 3 Level (기초 실력 부족)
- 60-74: Approaching Big 3 Level (입학 가능 수준 근접)
- 75-89: Big 3 Ready (입학 가능)
- 90-100: Big 3 Advanced (상위권 입학 가능)

**Example Calculations:**
- Grade 4, Level 2 (threshold = 70%):
  - Raw 45% → Readiness 37 (Below Big 3)
  - Raw 60% → Readiness 67 (Approaching)
  - Raw 70% → Readiness 75 (Big 3 Ready)
  - Raw 85% → Readiness 85 (Big 3 Ready)
  - Raw 95% → Readiness 95 (Big 3 Advanced)

**Progressive Difficulty Ladder:**
- **Level 2 (Big 3 Preparation):** Target 75+ = entrance ready
- **Level 3 (Big 3 Advanced):** Target 80+ = advanced class ready
- **Level 4 (Top Schools/Competition):** Target 85+ = competition level

**Test Timing Storage:**
```
/tests/{childId}_{YYYYMM}
{
  childId: "child_id",
  testMonth: "2026-04",  // For querying
  testStartedAt: Timestamp,  // SERVER TIMESTAMP - When user clicked "Start Test"
  testCompletedAt: Timestamp,  // SERVER TIMESTAMP - When user submitted answers
  level: 2,
  questions: [...],
  rawScore: 42,
  percentageScore: 84,
  big3ReadinessScore: 78,
  // ... rest of test data
}
```

**✅ Retry mechanism for failed test submissions:**

```
export const submitMonthlyTest = onCall(async (request) => {
  const { testId, answers } = request.data;
  
  try {
    // Score test
    const score = await scoreTest(testId, answers);
    
    // Save to Firestore with retry
    await saveWithRetry(testId, score, 3);
    
    return { success: true, score };
    
  } catch (error) {
    // Store answers locally on client if server fails
    console.error('Test submission failed:', error);
    throw new HttpsError('internal', 'Submission failed. Answers saved locally. Retrying...');
  }
});

// Client-side retry with exponential backoff
async function submitTestWithRetry(testId, answers) {
  const maxAttempts = 3;
  let attempt = 0;
  
  while (attempt < maxAttempts) {
    try {
      const result = await functions.httpsCallable('submitMonthlyTest')({ testId, answers });
      
      // Success - clear local storage
      localStorage.removeItem(`test_${testId}_answers`);
      return result;
      
    } catch (error) {
      attempt++;
      
      if (attempt >= maxAttempts) {
        // Save locally and notify user
        localStorage.setItem(`test_${testId}_answers`, JSON.stringify(answers));
        alert('Submission failed. Your answers are saved. We will retry automatically.');
        
        // Schedule retry
        scheduleBackgroundRetry(testId, answers);
        throw error;
      }
      
      // Exponential backoff: 2s, 4s, 8s
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
    }
  }
}
```

**Parent Dashboard Integration (Korean)**
- Monthly score trend graph: "월별 점수 추이"
- Projected readiness: "현재 속도로 3개월 후 Big 3 입학 가능"
- Recommended study plan: "하루 3개 단어씩 63일 후 Big 3 수준 도달"
- Comparison chart: Child vs. grade average vs. Big 3 threshold
- Downloadable PDF report (Korean): "[자녀 이름] 12월 어휘력 평가 리포트"

***

### 4.7 Parent Dashboard (Korean UI)

**Core Features**

**Multi-Child Overview**

**Dropdown Selector (Single Child View):**
- Top-left dropdown: "자녀 선택: [Minjun ▼]"
- Shows full dashboard for selected child

**Side-by-Side Comparison View (2-5 Children):**
- Activated via toggle: "비교 모드" button (top-right)
- Layout: Responsive grid (2 columns on desktop, 1 on mobile)
- **Comparison Metrics Displayed:**

| Metric | Child 1 | Child 2 | Child 3 |
|--------|---------|---------|---------|
| 이번 주 학습 단어 | 12개 | 8개 | 15개 |
| 현재 연속 학습일 | 7일 | 3일 | 12일 |
| Big 3 준비도 | 78 🟢 | 65 🟡 | 82 🟢 |
| 이번 달 테스트 점수 | 84% | 72% | 88% |
| 누적 학습 단어 | 145개 | 89개 | 203개 |

**Visual Design:**
- Cards with colored borders (green = ahead, yellow = needs attention)
- Sparkline graphs for trend (last 4 weeks)
- Click any child card → Navigate to their full dashboard

**✅ Firestore Query Optimization (Cache Invalidation Strategy):**

```
/parents/{parentId}
{
  childrenSummary: [
    {
      childId: "child1",
      name: "Minjun",
      weeklyWords: 12,
      currentStreak: 7,
      big3ReadinessScore: 78,
      lastTestScore: 84,
      totalWordsLearned: 145,
      lastUpdated: Timestamp // Updated by Cloud Function + real-time triggers
    }
  ]
}
```

**Cache Update Strategy:**
1. **Real-time events (immediate invalidation):**
   - Word learned → Update `totalWordsLearned`, `weeklyWords` via Firestore trigger
   - Mission completed → Update streak via Firestore trigger
   - Test submitted → Update `lastTestScore`, `big3ReadinessScore` via Firestore trigger

2. **Scheduled backup update (2am KST):**
   - Cloud Function recalculates all metrics from source data
   - Catches any missed real-time updates
   - Ensures consistency

```
// Firestore trigger for real-time cache invalidation
export const onWordLearned = onDocumentCreated('children/{childId}/learnedWords/{wordId}', async (event) => {
  const childId = event.params.childId;
  const child = await getChild(childId);
  
  // Update parent cache immediately
  await firestore.collection('parents').doc(child.parentId).update({
    'childrenSummary.$[elem].totalWordsLearned': FieldValue.increment(1),
    'childrenSummary.$[elem].weeklyWords': FieldValue.increment(1),
    'childrenSummary.$[elem].lastUpdated': Timestamp.now()
  }, {
    arrayFilters: [{ 'elem.childId': childId }]
  });
});

// Scheduled backup at 2am (see Section 5.3)
export const updateParentDashboardCache = onSchedule({
  schedule: '0 2 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  // Recalculate all parent summary caches from source data
  // ... implementation details
});
```

**Weekly Report Card**
- Words learned this week: "12개 단어 학습"
- Mastery rate: "85% 정답률"
- Time invested: "2시간 15분 학습"
- Current streak: "7일 연속 학습"
- Visual calendar: Green checkmarks for active days

**Big 3 Readiness Dashboard**
- Current score: Large number display (e.g., "78")
- Status indicator: Color-coded badge
  - Red <60
  - Yellow 60-74
  - Green 75-89  
  - Gold 90-100
- Progress bar: Journey from current score to Big 3 Advanced (90+)
- Gap analysis: "Big 3 고급반까지 83개 단어 추가 학습 필요"
- Projected timeline: "2.5개월 후 목표 도달 예상"

**Brain Map Heat Map**
- Visual representation of vocabulary domain coverage
- Chart shows: Science 45%, Social Studies 30%, Academic 25%
- Comparison vs. Big 3 standards: Science 60%, Social Studies 35%, Academic 40%
- Recommendation: "과학 어휘 15% 더 학습 필요"

**Comparative Analytics (PRIVACY-PROTECTED)**
```
// Privacy check before showing peer comparison
const gradeCount = await firestore.collection('children')
  .where('gradeLevel', '==', child.gradeLevel)
  .where('accountStatus', '==', 'premium')
  .count()
  .get();

if (gradeCount.data().count >= 50) {
  // Safe to show peer comparison (k-anonymity maintained)
  showPercentileRanking();
} else {
  // Skip peer comparison for privacy
  showMessage("더 많은 데이터가 수집되면 또래 비교를 제공합니다");
}
```
- Percentile ranking only shown if ≥50 students in grade cohort
- Anonymized leaderboards: "Student M" instead of full names
- "같은 연령대 중 상위 23%" (only if privacy threshold met)

**Email Digest Settings**
- Frequency: Daily / Weekly / Monthly
- Content preferences: Progress updates, test results, engagement alerts
- All emails in Korean

**✅ Enhanced Email Bounce Handling:**

```
/parents/{parentId}
{
  // Email tracking fields
  emailStatus: "active" | "bounced" | "complained",
  emailBounceReason: "Permanent" | "Transient" | null,
  lastEmailSentAt: Timestamp,
  totalEmailsSent: 45,
  emailBounceNotified: false,  // Set true after showing banner
  alternateContactMethod: "sms" | "dashboard_only" | null
}
```

**Bounce Recovery Flow:**
1. Email bounces → Set `emailStatus = 'bounced'`, `emailBounceNotified = false`
2. Parent logs into dashboard → Show banner: "이메일 전송 실패 (bounceReason)" with "이메일 변경" button
3. Parent updates email → Set `emailStatus = 'pending'`, `emailBounceNotified = true`
4. After 3 successful emails → Reset `emailStatus = 'active'`

```
// Banner component in parent dashboard
function EmailBounceBanner({ parent }) {
  if (parent.emailStatus === 'bounced' && !parent.emailBounceNotified) {
    return (
      <div className="alert alert-warning">
        <p>⚠️ 이메일 전송에 실패했습니다. {parent.emailBounceReason === 'Permanent' ? '이메일 주소를 확인해주세요.' : '일시적 오류입니다.'}</p>
        <button onClick={() => showEmailUpdateModal()}>이메일 변경</button>
      </div>
    );
  }
  return null;
}
```

**Data Export (Compliance - GDPR/PIPA)**
- Hidden link in footer: "내 데이터 다운로드"
- Opens modal explaining 24-hour processing time
- Generates ZIP: JSON + CSV word lists + PDF report
- Cloud Function: `generateDataExport`
- Email download link (7-day expiry)

***

### 4.8 Customer Support Integration

**Channel Talk Implementation**

**Why Channel Talk:**
- Korean-built solution with native Korean support
- ALF AI handles 80% of routine inquiries automatically
- 98% retention rate, trusted by Korean companies
- Free tier: <100 chats/month (sufficient for MVP)
- Paid tier: ₩50K/month for 500+ chats

**Integration Points**

**Parent Dashboard Only:**
- Floating button (bottom-right): "문의하기"
- Not shown in child learning interface (avoid distraction)
- Auto-populates context: parentId, subscriptionTier, number of children

**ALF Knowledge Base (Korean):**
- FAQ 1: "체험 기간 연장이 가능한가요?" → "체험 기간은 가족 단위로 14일이며 연장은 불가합니다."
- FAQ 2: "비밀번호를 잊어버렸어요" → Auto-send password reset link
- FAQ 3: "결제 오류가 발생했어요" → Escalate to human (payment issues)
- FAQ 4: "자녀가 로그인을 못해요" → "PIN 초기화는 학부모 대시보드 → 계정 설정에서 가능합니다"
- FAQ 5: "PIN을 잊어버렸어요" → "학부모 대시보드 → 계정 설정 → 자녀 PIN 재설정" (includes support team reset option for dashboard lockout)

**Human Support SLA:**
- Premium users: 4-hour response time (business hours)
- Trial users: 24-hour response time
- Weekends: 48-hour response time

***

### 4.9 Retention & Engagement Triggers

**Low Engagement Detection (Automated)**

**Cloud Function - Daily 8am KST:**
```
// Detect children with <3 logins in past 7 days
const sevenDaysAgo = Timestamp.fromDate(
  new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
);

const inactiveChildren = await firestore.collection('children')
  .where('lastLogin', '<', sevenDaysAgo)
  .where('accountStatus', '==', 'premium')
  .get();

for (const child of inactiveChildren.docs) {
  const parent = await getParent(child.data().parentId);
  
  // Send Korean re-engagement email
  await sendEmail(parent.email, {
    template: 'low_engagement_alert',
    subject: `${child.data().name}님이 7일간 학습하지 않았습니다`,
    body: `${child.data().name}님이 최근 7일간 로그인하지 않았습니다. 학습 습관 유지를 위해 하루 10분씩 꾸준히 학습해보세요!`
  });
}
```

**Notification Settings Page (Parent Dashboard)**
- Toggle: Daily reminder at 7pm KST
- Options: Email, SMS via Aligo SMS API (₩20/message), Push notification
- Parent can set per-child schedules

**Monthly Surprise Rewards (Every 30th Day)**

**Purpose:** Re-activate interest with unexpected bonus content

**Bonus Word Packs (Pre-curated):**
- Pack 1 (Day 30): K-pop & entertainment (50 words)
- Pack 2 (Day 60): Sports & gaming (50 words)
- Pack 3 (Day 90): Tech & social media (50 words)
- Stored in Firestore: `/bonusWordPacks/{packId}`

**Parent Peer Pressure Email (Month 3)**

**Purpose:** Social comparison drives behavior change

**Email Example (Korean):**
"Minjun님의 11월 학습 리포트:
- 같은 연령대 중 상위 23%
- 이번 달 31개 단어 학습 (평균 23개보다 8개 많음)
- 연속 학습일 20일 (평균 14일보다 6일 많음)

**Tip:** 매일 10분씩 꾸준히 하는 친구들이 평균 2배 더 빠르게 Big 3 수준에 도달합니다!"

**Privacy Protection:**
- Only send if grade cohort ≥50 students (see 4.7 privacy check)
- Anonymized comparison data only

***

### 4.10 Freemium Structure

**Family Trial (14 Days)**

**Access:**
- Unlimited new words (Level 2-4, based on diagnostic)
- Full brain map visualization
- All 3 mission types unlocked
- Diagnostic test + 1 practice benchmark test
- Parent dashboard basic features (weekly report in Korean)

**Trial Logic:**
- Trial starts when first child account created (see Section 4.1)
- All children under same parent share 14-day trial
- Parent receives Korean email reminders:
  - Day 7: "7일 무료 체험 남았습니다"
  - Day 12: "2일 후 체험 종료. 지금 구독하고 20% 할인 받으세요!"

**Post-Trial Without Subscription:**
- Child accounts → Demo Mode (view-only brain map, no new learning)
- Parent dashboard → Read-only
- Re-engagement email series: Day 15, 17, 21, 30 (Korean)
- Data retention: 90 days (if parent subscribes later, progress restored)

**Premium Subscription (Premium Positioning)**

| Plan | Price | Per-Child Cost | Max Children | Features |
|------|-------|----------------|--------------|----------|
| Monthly | ₩49,900/month | ₩24,950 (2 kids) | Up to 3 | Unlimited words, all missions, monthly Big 3 test, advanced dashboard |
| Quarterly | ₩134,730 (₩44,910/mo) | ₩22,455 (2 kids) | Up to 3 | 10% discount vs. monthly |
| Annual | ₩479,040 (₩39,920/mo) | ₩19,960 (2 kids) | Up to 5 | 20% discount + 200 bonus words |

**Pricing Rationale:**
- ₩49,900 positions as premium solution vs. ₩39,900 budget-tier competitors
- Still 50% cheaper than Reading Gate (₩50,000/child)
- Higher ARPU: ₩47,000 average vs. ₩38,500 lower pricing = 22% revenue boost
- Annual plan allows 5 children vs. 3 (incentivizes family commitment)

**Premium Features:**
- Unlimited vocabulary learning (no daily word cap)
- Full brain map (unlimited nodes, both learning & game mode)
- All mission types (Speed Challenge, Sentence Builder, Connection Quest)
- Unlimited AI sentence evaluations (no 5/day limit)
- Monthly Big 3 benchmark test with detailed scoring
- Weekly tournament participation (leaderboards, rewards)
- Advanced parent dashboard (Korean):
  - Multi-child progress comparison
  - Domain-specific heat maps
  - Big 3 readiness tracking
  - Gap analysis & projected timelines
  - Downloadable PDF reports (Korean)
- Email digests (daily/weekly/monthly, Korean)
- Priority customer support (4-hour response, Korean)
- Exclusive bonus word packs (200 words for annual subscribers)

***

### 4.11 Acceptance Criteria

**Frayer Model Learning Interface**
- AC1: Card displays all 4 quadrants with content within 2 seconds
- AC2: Audio playback works on Chrome 90+, Safari 14+, Firefox 88+, Edge 90+
- AC3: 95% of English definitions validated by 2+ native speakers (minimum 5 years teaching experience) using standardized rubric
- AC4: Average completion time <3 minutes across 50 beta students (95th percentile <5 minutes)
- AC5: Korean definitions available in parent dashboard reference view

**Spaced Repetition Engine**
- AC1: Review notifications sent within 5 minutes of scheduled time
- AC2: Algorithm adjusts intervals correctly for 100 test cases
- AC3: No duplicate words in same-day review queue
- AC4: 95%+ of scheduled reviews appear (failures logged in Firestore for debugging, alert sent if <90%)
- AC5: Parent receives Korean daily digest (if enabled) within 10 minutes of child completing reviews

**Brain Map Visualization**
- AC1: Pre-rendered brain map loads within 1 second from Firestore cache
- AC2: New word node appears within 500ms of learning completion (using fixed positioning)
- AC3: SVG rendering with ARIA labels passes WCAG 2.1 AA automated tests (axe-core)
- AC4: Parent can export PNG (1920×1080) with Korean filename
- AC5: Brain map renders smoothly for up to 500 words (30fps minimum on Chrome 90+)
- AC6: Daily 2am regeneration completes within 3 seconds for 500-node maps
- AC7: If Cytoscape.js fails, fallback UI displays word list with error message

**Mission System**
- AC1: Speed Challenge completes in exactly 30 seconds with countdown
- AC2: Claude 3 Haiku evaluation returns English feedback within 2 seconds (95th percentile <3s)
- AC3: Connection Quest validates chains with 100% accuracy on 50 test cases
- AC4: Mission completion updates brain map within 500ms (immediate visual feedback)
- AC5: All mission instructions/feedback in English
- AC6: Trial users see daily counter ("X evaluations remaining today") BEFORE starting Sentence Builder
- AC7: Trial users blocked after 5 AI evaluations with clear upgrade prompt
- AC8: Profanity filter catches 95%+ inappropriate content before AI submission
- AC9: Failed AI evaluations queue for retry (max queue size 1000)

**Monthly Big 3 Test**
- AC1: Test opens automatically at 00:00 KST on 25th of month
- AC2: Test closes automatically at 23:59 KST on last day of month
- AC3: All test availability checks use server-side timestamps (Timestamp.now()) - never client timestamps
- AC4: Child can only take test once per month (lockout enforced)
- AC5: Test completion within 30 minutes or auto-submit
- AC6: Big 3 Readiness Score calculated correctly for all grade/level combinations
- AC7: Parent receives Korean PDF report within 24 hours of test completion
- AC8: Failed test submissions retry 3 times with exponential backoff before notifying user

**Parent Dashboard**
- AC1: All text in Korean (UI, emails, reports)
- AC2: Multi-child comparison view loads within 2 seconds
- AC3: Real-time cache updates reflect word learned within 5 seconds
- AC4: Email bounce banner appears on first login after bounce
- AC5: Peer comparison only shown if ≥50 students in grade cohort (privacy protection)
- AC6: Data export generates ZIP within 24 hours and emails download link

**Trial & Subscription**
- AC1: Trial starts immediately when first child account created
- AC2: Trial duration exactly 14 days (336 hours) from `trialStartedAt`
- AC3: Day 15 (after trial ends): All children downgrade to Demo Mode if no subscription
- AC4: Toss Payments integration processes payment within 5 seconds
- AC5: Payment failure triggers 7-day grace period with Korean email reminders (Days 1, 3, 7)

**Security & Performance**
- AC1: PIN lockout resets automatically when `pinLockedUntil < Timestamp.now()`
- AC2: Parent receives Korean email on 3rd failed PIN attempt (warning)
- AC3: All Firebase queries use indexed fields (<500ms response time)
- AC4: TTS failure shows fallback message and uses pre-cached audio for top 100 words
- AC5: Firestore operation rate-limiting triggers circuit breaker at 450 reads/sec

## 5. Technical Architecture & Implementation

### 5.1 Tech Stack

**Frontend**
- **Framework:** Next.js 14 (React 18, App Router)
- **Language:** TypeScript 5.x (strict mode enabled)
- **State Management:** Zustand (lightweight, <1KB)
- **UI Components:** Tailwind CSS 3.x + shadcn/ui
- **Brain Map:** Cytoscape.js 3.26+ (COSE layout algorithm)
- **Forms:** React Hook Form + Zod validation
- **Hosting:** Vercel (Edge Network, automatic CDN)
- **Offline Support:** Service Worker (Workbox 7.x)

**Backend**
- **Database:** Cloud Firestore (NoSQL, real-time sync)
- **Authentication:** Firebase Auth (email/password)
- **Serverless Functions:** Firebase Cloud Functions (Node.js 20)
- **AI Evaluation:** Claude 3 Haiku (Anthropic API)
- **Text-to-Speech:** Google Cloud TTS (en-US-Standard-F)
- **Storage:** Firebase Storage (word images, brain map exports)
- **Payments:** Toss Payments (Korean market leader)
- **SMS:** Aligo SMS API (Korean mobile carriers)
- **Email:** SendGrid (transactional emails, Korean templates)
- **Customer Support:** Channel Talk (Korean AI support)

**CDN & Assets**
- **Images:** Cloudinary (auto-optimization, responsive images)
- **Caching Strategy:** 
  - Static assets: 1 year (immutable)
  - API responses: No cache (real-time data)
  - Brain map PNGs: 7 days

**Development Tools**
- **Version Control:** Git + GitHub
- **CI/CD:** GitHub Actions → Vercel auto-deploy
- **Monitoring:** Sentry (error tracking), Firebase Analytics
- **Testing:** Jest (unit), Cypress (e2e), Lighthouse (performance)

***

### 5.2 Database Schema (Firestore)

**Schema Version Management**

```
// Each document includes schema version
{
  schemaVersion: 2,  // Current version
  // ... rest of document
}

// Helper functions support both old/new field names during migration
function getChildLevel(childDoc) {
  // Support both schemaVersion 1 and 2
  return childDoc.currentLevel || childDoc.level || 2;
}

function getChildStreak(childDoc) {
  return childDoc.currentStreak || childDoc.streakDays || 0;
}

// Migration strategy: Gradual rollout with compatibility layer
// Phase 1 (Week 1-2): Deploy new code that reads both old/new fields
// Phase 2 (Week 3): Background job migrates documents to schemaVersion 2
// Phase 3 (Week 4): Remove old field support after 100% migration confirmed
```

**Schema Migration Process:**
1. Add compatibility layer (helper functions read both old/new fields)
2. Deploy to production (no data changes yet)
3. Run background migration Cloud Function (50 docs/batch, 1000 batches/day)
4. Monitor migration progress dashboard (target: 100% in 2 weeks)
5. After 100% migration, deprecate old field support in next release

**Core Collections**

```
// Parents (Primary Account)
/parents/{parentId}
{
  schemaVersion: 2,
  email: "mother@example.com",
  passwordHash: "bcrypt_hash_12_rounds",
  displayName: "김미영",
  phoneNumber: "+82-10-1234-5678",
  
  // Subscription
  subscriptionStatus: "trial" | "premium" | "cancelled" | "grace_period",
  subscriptionTier: "monthly" | "quarterly" | "annual",
  subscriptionStartedAt: Timestamp,
  subscriptionExpiresAt: Timestamp,
  
  // Trial tracking
  trialStartedAt: Timestamp | null,
  trialEndsAt: Timestamp | null,
  accountCreatedAt: Timestamp,
  
  // Payment
  tossCustomerId: "cust_123abc",
  paymentMethod: "card",
  lastPaymentDate: Timestamp,
  nextBillingDate: Timestamp,
  
  // Grace period (failed payment)
  gracePeriodEndsAt: Timestamp | null,
  paymentRetryCount: 0,
  
  // Email tracking
  emailStatus: "active" | "bounced" | "complained",
  emailBounceReason: "Permanent" | "Transient" | null,
  lastEmailSentAt: Timestamp,
  totalEmailsSent: 45,
  emailBounceNotified: false,
  
  // Preferences
  emailDigestFrequency: "daily" | "weekly" | "monthly",
  notificationPreferences: {
    lowEngagement: true,
    testResults: true,
    weeklyReport: true
  },
  
  // Denormalized cache for dashboard (updated by triggers + 2am function)
  childrenSummary: [
    {
      childId: "child1",
      name: "Minjun",
      weeklyWords: 12,
      currentStreak: 7,
      big3ReadinessScore: 78,
      lastTestScore: 84,
      totalWordsLearned: 145,
      lastUpdated: Timestamp
    }
  ],
  
  createdAt: Timestamp,
  updatedAt: Timestamp
}

// Children (Secondary Account)
/children/{childId}
{
  schemaVersion: 2,
  parentId: "parent_id",
  username: "minjun123",
  displayName: "Minjun",
  
  // Authentication
  authMethod: "pin",
  pinHash: "bcrypt_hash_8_rounds",
  pinAttempts: 0,
  pinLockedUntil: Timestamp | null,
  lastFailedAttempt: Timestamp | null,
  
  // Profile
  gradeLevel: 4,
  birthDate: "2016-03-15",
  currentLevel: 2,  // Level 2-4
  
  // Diagnostic
  diagnosticTestCompleted: true,
  diagnosticTestScore: 75,
  diagnosticTestConfidence: "medium" | "high" | "low",
  skippedDiagnostic: false,
  
  // Progress
  totalWordsLearned: 145,
  masteredWords: 98,
  currentStreak: 7,
  longestStreak: 12,
  
  // AI usage (trial limits)
  dailyAIEvaluations: {
    count: 3,
    date: "2026-04-15"  // YYYY-MM-DD in KST
  },
  
  // Engagement
  lastLogin: Timestamp,
  totalLoginDays: 45,
  totalMinutesLearned: 1350,
  
  // Onboarding
  onboarding: {
    completed: true,
    completedAt: Timestamp,
    skipped: false
  },
  
  // Account status
  accountStatus: "trial" | "premium" | "demo",
  
  createdAt: Timestamp,
  updatedAt: Timestamp
}

// PIN Attempts Audit Log (Subcollection)
/children/{childId}/pinAttempts/{attemptId}
{
  timestamp: Timestamp,
  success: boolean,
  ipAddress: "123.45.67.89",
  userAgent: "Mozilla/5.0...",
  attemptNumber: 3,
  triggeredWarning: false,
  triggeredLockout: false
}

// Words (Master Database)
/words/{wordId}
{
  schemaVersion: 2,
  lemma: "abundant",
  cefr: "B2",
  level: 2,
  
  // Frayer Model content
  definitionEn: "Existing or available in large quantities; plentiful.",
  definitionKo: "풍부한, 많은",
  exampleSentences: [
    "The forest has abundant wildlife.",
    "She has abundant energy for outdoor activities."
  ],
  nonExamples: [
    "The desert has scarce water resources.",
    "Food was limited during the drought."
  ],
  visualUrl: "https://res.cloudinary.com/.../abundant.jpg",
  
  // Audio
  audioUrl: "https://storage.googleapis.com/.../abundant.mp3",
  audioProvider: "google_tts",
  
  // Metadata
  themeCluster: "Academic Vocabulary",
  tags: ["Big 3 frequency", "Gifted entrance"],
  difficulty: "intermediate",
  frequency: 450,  // Common Core rank
  
  // Curation
  curationStatus: "approved",
  reviewedBy: "reviewer_id",
  reviewedAt: Timestamp,
  
  createdAt: Timestamp,
  updatedAt: Timestamp
}

// Brain Maps (Pre-rendered layouts)
/brainMaps/{childId}
{
  schemaVersion: 2,
  childId: "child_id",
  nodes: [
    {
      wordId: "word_123",
      x: 450.5,
      y: 320.8,
      masteryLevel: 85,
      status: "mastered",
      themeCluster: "Science"
    }
  ],
  edges: [
    {
      source: "word_123",
      target: "word_456",
      relationship: "synonym"
    }
  ],
  lastFullRegeneration: Timestamp,  // Last 2am rebuild
  lastIncrementalUpdate: Timestamp,  // Last real-time addition
  pendingRegeneration: true,
  nodeCount: 145,
  generatedAt: Timestamp
}

// Tests (Monthly benchmark)
/tests/{childId}_{YYYYMM}
{
  schemaVersion: 2,
  childId: "child_id",
  testMonth: "2026-04",
  testStartedAt: Timestamp,  // SERVER timestamp
  testCompletedAt: Timestamp,  // SERVER timestamp
  
  level: 2,
  gradeLevel: 4,
  
  questions: [
    {
      questionId: "q1",
      wordId: "word_123",
      type: "multiple_choice",
      correctAnswer: "B",
      userAnswer: "B",
      correct: true,
      timeSpent: 12  // seconds
    }
  ],
  
  // Scoring
  rawScore: 42,
  percentageScore: 84,
  big3Threshold: 70,
  big3ReadinessScore: 78,
  
  // Metadata
  durationSeconds: 1456,
  completedEarly: false,
  
  createdAt: Timestamp
}

// AI Evaluation Queue (Retry mechanism)
/evaluationQueue/{queueId}
{
  childId: "child_id",
  wordId: "word_123",
  sentence: "The garden has abundant flowers.",
  attempts: 0,
  maxAttempts: 3,
  status: "pending" | "completed" | "failed",
  createdAt: Timestamp,
  lastAttempt: Timestamp | null,
  completedAt: Timestamp | null
}

// Bonus Word Packs
/bonusWordPacks/{packId}
{
  name: "K-pop & Entertainment",
  description: "50 words related to Korean entertainment industry",
  level: 2,
  wordIds: ["word_501", "word_502", ...],
  unlockDay: 30,  // Day 30 milestone
  imageUrl: "https://...",
  createdAt: Timestamp
}
```

***

### 5.3 Cloud Functions (Scheduled & Triggered)

**Daily Scheduled Functions**

```
// 1. Generate Spaced Repetition Queue (6am KST)
export const generateDailyReviewQueue = onSchedule({
  schedule: '0 6 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const today = moment().tz('Asia/Seoul').startOf('day');
  
  // Find all words due for review today
  const dueWords = await firestore.collection('learnedWords')
    .where('nextReviewDate', '<=', today.toDate())
    .get();
  
  // Group by child
  const childQueues = {};
  dueWords.docs.forEach(doc => {
    const childId = doc.data().childId;
    if (!childQueues[childId]) childQueues[childId] = [];
    childQueues[childId].push(doc.data());
  });
  
  // Create review queues
  for (const [childId, words] of Object.entries(childQueues)) {
    await firestore.collection('reviewQueues').doc(childId).set({
      date: today.format('YYYY-MM-DD'),
      words: words,
      completed: false,
      createdAt: Timestamp.now()
    });
    
    // Send notification
    const child = await getChild(childId);
    await sendPushNotification(child.deviceToken, {
      title: 'Time to review!',
      body: `${words.length} words are waiting for you! 🧠`
    });
  }
});

// 2. Regenerate Brain Maps (2am KST - low traffic)
export const regenerateBrainMaps = onSchedule({
  schedule: '0 2 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  // Find brain maps flagged for regeneration
  const pendingMaps = await firestore.collection('brainMaps')
    .where('pendingRegeneration', '==', true)
    .limit(100)  // Process 100 per run
    .get();
  
  for (const mapDoc of pendingMaps.docs) {
    try {
      const childId = mapDoc.id;
      const words = await getChildLearnedWords(childId);
      
      // Run Cytoscape COSE layout
      const layout = await calculateCytoscapeLayout(words);
      
      // Save new positions
      await mapDoc.ref.update({
        nodes: layout.nodes,
        edges: layout.edges,
        lastFullRegeneration: Timestamp.now(),
        pendingRegeneration: false,
        nodeCount: layout.nodes.length
      });
      
    } catch (error) {
      console.error(`Brain map regeneration failed for ${mapDoc.id}:`, error);
      
      // ✅ ERROR HANDLING: Increment failure counter
      await mapDoc.ref.update({
        regenerationFailures: FieldValue.increment(1),
        lastFailureAt: Timestamp.now()
      });
      
      // Alert dev team after 3 consecutive failures
      const failures = mapDoc.data().regenerationFailures || 0;
      if (failures >= 3) {
        await alertDevTeam('brain_map_regeneration_failed', {
          childId: mapDoc.id,
          failures: failures
        });
      }
      
      // ✅ RETRY: Schedule retry in 1 hour
      await scheduleRetry(mapDoc.id, 'regenerateBrainMap', 60);
    }
  }
});

// 3. Reset Daily AI Counters (Midnight KST)
export const resetDailyAICounters = onSchedule({
  schedule: '0 0 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const todayKST = moment().tz('Asia/Seoul').format('YYYY-MM-DD');
  const yesterdayKST = moment().tz('Asia/Seoul').subtract(1, 'day').format('YYYY-MM-DD');
  
  const children = await firestore.collection('children')
    .where('dailyAIEvaluations.date', '==', yesterdayKST)
    .get();
  
  const batch = firestore.batch();
  children.docs.forEach(doc => {
    batch.update(doc.ref, {
      'dailyAIEvaluations.count': 0,
      'dailyAIEvaluations.date': todayKST
    });
  });
  
  await batch.commit();
  console.log(`Reset AI counters for ${children.size} children`);
});

// 4. Check Trial Expirations (1am KST)
export const checkTrialExpirations = onSchedule({
  schedule: '0 1 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const now = Timestamp.now();
  
  // Find expired trials
  const expiredParents = await firestore.collection('parents')
    .where('subscriptionStatus', '==', 'trial')
    .where('trialEndsAt', '<=', now)
    .get();
  
  for (const parentDoc of expiredParents.docs) {
    // Downgrade all children to Demo Mode
    const children = await firestore.collection('children')
      .where('parentId', '==', parentDoc.id)
      .get();
    
    const batch = firestore.batch();
    children.docs.forEach(childDoc => {
      batch.update(childDoc.ref, { accountStatus: 'demo' });
    });
    
    batch.update(parentDoc.ref, { subscriptionStatus: 'trial_expired' });
    await batch.commit();
    
    // Send Korean re-engagement email
    await sendEmail(parentDoc.data().email, {
      template: 'trial_expired',
      subject: '무료 체험 기간이 종료되었습니다',
      body: '...'
    });
  }
});

// 5. Low Engagement Detection (8am KST)
export const detectLowEngagement = onSchedule({
  schedule: '0 8 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const sevenDaysAgo = Timestamp.fromDate(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  );
  
  const inactiveChildren = await firestore.collection('children')
    .where('lastLogin', '<', sevenDaysAgo)
    .where('accountStatus', '==', 'premium')
    .get();
  
  for (const childDoc of inactiveChildren.docs) {
    const parent = await getParent(childDoc.data().parentId);
    await sendEmail(parent.email, {
      template: 'low_engagement_alert',
      subject: `${childDoc.data().displayName}님이 7일간 학습하지 않았습니다`,
      body: `${childDoc.data().displayName}님이 최근 7일간 로그인하지 않았습니다. 학습 습관 유지를 위해 하루 10분씩 꾸준히 학습해보세요!`
    });
  }
});

// 6. Update Parent Dashboard Cache (2am KST - same time as brain map)
export const updateParentDashboardCache = onSchedule({
  schedule: '0 2 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  // Recalculate all parent summary caches from source data
  const parents = await firestore.collection('parents').limit(500).get();
  
  for (const parentDoc of parents.docs) {
    const children = await firestore.collection('children')
      .where('parentId', '==', parentDoc.id)
      .get();
    
    const childrenSummary = await Promise.all(
      children.docs.map(async (childDoc) => {
        const stats = await calculateChildStats(childDoc.id);
        return {
          childId: childDoc.id,
          name: childDoc.data().displayName,
          weeklyWords: stats.weeklyWords,
          currentStreak: stats.currentStreak,
          big3ReadinessScore: stats.big3ReadinessScore,
          lastTestScore: stats.lastTestScore,
          totalWordsLearned: stats.totalWordsLearned,
          lastUpdated: Timestamp.now()
        };
      })
    );
    
    await parentDoc.ref.update({ childrenSummary });
  }
});

// 7. Process AI Evaluation Retry Queue (Every 15 minutes)
export const processEvaluationQueue = onSchedule({
  schedule: 'every 15 minutes',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const pendingEvaluations = await firestore.collection('evaluationQueue')
    .where('status', '==', 'pending')
    .where('attempts', '<', 3)
    .limit(50)
    .get();
  
  for (const doc of pendingEvaluations.docs) {
    try {
      const { childId, wordId, sentence } = doc.data();
      const result = await retryEvaluation(childId, wordId, sentence);
      
      await updateWordProgress(childId, wordId, result.correct);
      await doc.ref.update({
        status: 'completed',
        completedAt: Timestamp.now()
      });
    } catch (error) {
      await doc.ref.update({
        attempts: FieldValue.increment(1),
        lastAttempt: Timestamp.now()
      });
      
      if (doc.data().attempts >= 2) {
        await doc.ref.update({ status: 'failed' });
      }
    }
  }
});

// 8. Automated Firestore Backup (Daily 3am KST)
export const backupFirestore = onSchedule({
  schedule: '0 3 * * *',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const projectId = process.env.GCP_PROJECT_ID;
  const bucket = `gs://${projectId}-backups`;
  
  const client = new FirestoreAdminClient();
  const databaseName = client.databasePath(projectId, '(default)');
  
  await client.exportDocuments({
    name: databaseName,
    outputUriPrefix: bucket,
    collectionIds: []  // Empty = export all collections
  });
  
  console.log(`Backup started: ${bucket}/${moment().format('YYYY-MM-DD')}`);
});
```

**✅ Backup Testing Procedure (Monthly Drill):**

```
// Manual test procedure (run monthly)
export const testBackupRestore = onCall(async (request) => {
  // Only allow admin users
  if (!request.auth || request.auth.token.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin only');
  }
  
  const testProjectId = 'brainmap-test';
  const latestBackup = await getLatestBackup();
  
  // Restore to test environment
  await restoreBackup(latestBackup, testProjectId);
  
  // Verify 100 sample records
  const verificationResults = await verifySampleRecords(testProjectId, [
    { collection: 'parents', sampleSize: 20 },
    { collection: 'children', sampleSize: 30 },
    { collection: 'words', sampleSize: 30 },
    { collection: 'tests', sampleSize: 20 }
  ]);
  
  // Document results in Confluence
  await logToConfluence('backup_test_results', {
    date: moment().format('YYYY-MM-DD'),
    backupDate: latestBackup.date,
    verificationResults,
    status: verificationResults.successRate >= 0.95 ? 'PASS' : 'FAIL'
  });
  
  return verificationResults;
});
```

**Firestore Triggers (Real-Time)**

```
// Real-time cache invalidation when child learns word
export const onWordLearned = onDocumentCreated(
  'children/{childId}/learnedWords/{wordId}',
  async (event) => {
    const childId = event.params.childId;
    const child = await getChild(childId);
    
    // Update parent cache immediately
    await firestore.collection('parents').doc(child.parentId).update({
      'childrenSummary.$[elem].totalWordsLearned': FieldValue.increment(1),
      'childrenSummary.$[elem].weeklyWords': FieldValue.increment(1),
      'childrenSummary.$[elem].lastUpdated': Timestamp.now()
    }, {
      arrayFilters: [{ 'elem.childId': childId }]
    });
  }
);

// Payment webhook from Toss Payments
export const handleTossWebhook = onRequest(async (req, res) => {
  const { eventType, data } = req.body;
  
  if (eventType === 'Payment.Approved') {
    await handlePaymentSuccess(data.orderId, data.paymentKey);
  } else if (eventType === 'Payment.Failed') {
    await handlePaymentFailed(data.orderId, data.failureCode);
  }
  
  res.status(200).send('OK');
});

// ✅ Handle payment failures with grace period
async function handlePaymentFailed(orderId, failureCode) {
  const parent = await getParentByOrderId(orderId);
  
  // Start 7-day grace period
  const gracePeriodEnd = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
  
  await firestore.collection('parents').doc(parent.id).update({
    subscriptionStatus: 'grace_period',
    gracePeriodEndsAt: gracePeriodEnd,
    paymentRetryCount: 0,
    lastPaymentError: failureCode
  });
  
  // Send Korean email (Day 1 of grace period)
  await sendEmail(parent.email, {
    template: 'payment_failed_day1',
    subject: '결제 실패 안내',
    body: '결제가 실패했습니다. 7일 이내에 결제 수단을 업데이트해주세요.'
  });
  
  // Schedule retry attempts (Days 3, 5, 7)
  await schedulePaymentRetries(parent.id, );
}

// ✅ Handle manual payment retry during grace period
export const retryPayment = onCall(async (request) => {
  const { parentId } = request.data;
  const parent = await getParent(parentId);
  
  if (parent.subscriptionStatus !== 'grace_period') {
    throw new HttpsError('failed-precondition', 'No failed payment to retry');
  }
  
  try {
    // Attempt payment with Toss
    const result = await tossPayments.retryPayment(parent.tossCustomerId);
    
    // Success: Cancel grace period immediately
    await firestore.collection('parents').doc(parentId).update({
      subscriptionStatus: 'premium',
      gracePeriodEndsAt: null,
      paymentRetryCount: 0,
      lastPaymentDate: Timestamp.now(),
      nextBillingDate: calculateNextBillingDate(parent.subscriptionTier)
    });
    
    // Cancel scheduled retry attempts
    await cancelScheduledRetries(parentId);
    
    return { success: true };
    
  } catch (error) {
    await firestore.collection('parents').doc(parentId).update({
      paymentRetryCount: FieldValue.increment(1)
    });
    throw new HttpsError('internal', 'Payment retry failed');
  }
});
```

***

### 5.4 Payment Integration (Toss Payments)

**Why Toss Payments:**
- 70% market share in Korea (trusted brand)
- Supports all major Korean payment methods (cards, bank transfer, mobile carriers)
- Lower fees than PayPal/Stripe for Korean cards (2.9% vs 3.6%)
- Native Korean documentation and support
- PCI DSS Level 1 certified

**Implementation:**

```
// Client-side: Initiate payment
async function initiateSubscription(tier) {
  const { data } = await fetch('/api/create-payment', {
    method: 'POST',
    body: JSON.stringify({ tier })
  });
  
  // Redirect to Toss Payments checkout
  const tossPayments = TossPayments(process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY);
  await tossPayments.requestPayment('카드', {
    amount: data.amount,
    orderId: data.orderId,
    orderName: data.orderName,
    customerName: data.customerName,
    successUrl: `${window.location.origin}/payment/success`,
    failUrl: `${window.location.origin}/payment/fail`
  });
}

// Server-side: Create payment order
export const createPayment = onCall(async (request) => {
  const { tier } = request.data;
  const parentId = request.auth.uid;
  const parent = await getParent(parentId);
  
  const amounts = {
    monthly: 49900,
    quarterly: 134730,
    annual: 479040
  };
  
  const orderId = `order_${parentId}_${Date.now()}`;
  
  await firestore.collection('orders').doc(orderId).set({
    parentId,
    tier,
    amount: amounts[tier],
    status: 'pending',
    createdAt: Timestamp.now()
  });
  
  return {
    orderId,
    amount: amounts[tier],
    orderName: `Vocab BrainMap ${tier} subscription`,
    customerName: parent.displayName
  };
});

// Webhook: Payment confirmation
export const handlePaymentSuccess = onRequest(async (req, res) => {
  const { orderId, paymentKey, amount } = req.body;
  
  // Verify with Toss API
  const verification = await fetch('https://api.tosspayments.com/v1/payments/' + paymentKey, {
    headers: {
      'Authorization': `Basic ${Buffer.from(process.env.TOSS_SECRET_KEY + ':').toString('base64')}`
    }
  });
  
  if (!verification.ok) {
    res.status(400).send('Verification failed');
    return;
  }
  
  // Update subscription
  const order = await firestore.collection('orders').doc(orderId).get();
  const parentId = order.data().parentId;
  const tier = order.data().tier;
  
  const durations = {
    monthly: 30,
    quarterly: 90,
    annual: 365
  };
  
  await firestore.collection('parents').doc(parentId).update({
    subscriptionStatus: 'premium',
    subscriptionTier: tier,
    subscriptionStartedAt: Timestamp.now(),
    subscriptionExpiresAt: Timestamp.fromMillis(Date.now() + durations[tier] * 24 * 60 * 60 * 1000),
    lastPaymentDate: Timestamp.now(),
    tossPaymentKey: paymentKey
  });
  
  // Upgrade all children to premium
  const children = await firestore.collection('children')
    .where('parentId', '==', parentId)
    .get();
  
  const batch = firestore.batch();
  children.docs.forEach(childDoc => {
    batch.update(childDoc.ref, { accountStatus: 'premium' });
  });
  await batch.commit();
  
  // Send confirmation email (Korean)
  await sendEmail(order.data().parentEmail, {
    template: 'subscription_activated',
    subject: '구독이 시작되었습니다',
    body: '...'
  });
  
  res.status(200).send('OK');
});
```

**✅ Refund Policy:**

```
// Section 4.10: Refund Policy (Add to PRD)

/**
 * Refund Policy
 * 
 * 1. 7-Day Money-Back Guarantee:
 *    - Full refund if requested within 7 days of initial subscription
 *    - No questions asked
 *    - Processed within 3-5 business days
 * 
 * 2. Annual Subscription Partial Refunds:
 *    - Prorated refund based on months remaining
 *    - Formula: (Months Remaining / 12) × Annual Price
 *    - Example: Cancel after 3 months → Refund 9/12 of ₩479,040 = ₩359,280
 *    - Processing fee: ₩3,000 deducted
 * 
 * 3. Monthly/Quarterly Subscriptions:
 *    - No partial refunds (use remaining time)
 *    - Can cancel anytime (no renewal charges)
 * 
 * 4. Exceptions (No Refunds):
 *    - Account banned for Terms of Service violations
 *    - Fraudulent payment attempts
 *    - After 7-day period for monthly/quarterly plans
 */

export const requestRefund = onCall(async (request) => {
  const { parentId, reason } = request.data;
  const parent = await getParent(parentId);
  
  // Check eligibility
  const daysSinceSubscription = moment().diff(moment(parent.subscriptionStartedAt.toDate()), 'days');
  
  let refundAmount = 0;
  let eligible = false;
  
  if (daysSinceSubscription <= 7) {
    // Full refund (7-day guarantee)
    refundAmount = getSubscriptionAmount(parent.subscriptionTier);
    eligible = true;
  } else if (parent.subscriptionTier === 'annual') {
    // Prorated refund for annual
    const monthsElapsed = moment().diff(moment(parent.subscriptionStartedAt.toDate()), 'months');
    const monthsRemaining = 12 - monthsElapsed;
    
    if (monthsRemaining > 0) {
      refundAmount = Math.floor((monthsRemaining / 12) * 479040) - 3000; // Processing fee
      eligible = true;
    }
  }
  
  if (!eligible) {
    throw new HttpsError('failed-precondition', 'Not eligible for refund');
  }
  
  // Process refund with Toss
  await tossPayments.cancelPayment(parent.tossPaymentKey, {
    cancelReason: reason,
    cancelAmount: refundAmount
  });
  
  // Update subscription
  await firestore.collection('parents').doc(parentId).update({
    subscriptionStatus: 'cancelled',
    cancelledAt: Timestamp.now(),
    refundAmount,
    refundReason: reason
  });
  
  // Send confirmation email (Korean)
  await sendEmail(parent.email, {
    template: 'refund_processed',
    subject: '환불이 완료되었습니다',
    body: `₩${refundAmount.toLocaleString()} 환불이 처리되었습니다. 3-5 영업일 내에 입금됩니다.`
  });
  
  return { refundAmount };
});
```

***

### 5.5 Security & Compliance

**Authentication Security**
- Firebase Auth with email/password
- bcrypt password hashing (12 rounds for parents, 8 rounds for children)
- PIN lockout: 3 warnings, 5-attempt lockout, escalating timeouts
- Session management: 30-day token expiry, refresh tokens stored securely
- HTTPS only (enforced via Vercel)

**Rate Limiting**

```
// Rate limiter using Firestore + memory cache
class RateLimiter {
  async check(userId, operation) {
    const key = `${userId}:${operation}`;
    const now = Date.now();
    
    // Check memory cache first (faster)
    if (memoryCache.has(key)) {
      const { count, resetAt } = memoryCache.get(key);
      if (now < resetAt) {
        if (count >= limits[operation]) {
          throw new HttpsError('resource-exhausted', 'Rate limit exceeded');
        }
        memoryCache.set(key, { count: count + 1, resetAt });
        return;
      }
    }
    
    // Check Firestore (fallback)
    const rateLimitDoc = await firestore.collection('rateLimits').doc(key).get();
    
    if (rateLimitDoc.exists) {
      const data = rateLimitDoc.data();
      if (now < data.resetAt.toMillis()) {
        if (data.count >= limits[operation]) {
          throw new HttpsError('resource-exhausted', 'Rate limit exceeded');
        }
        await rateLimitDoc.ref.update({ count: FieldValue.increment(1) });
        memoryCache.set(key, { count: data.count + 1, resetAt: data.resetAt.toMillis() });
        return;
      }
    }
    
    // Create new window
    const resetAt = now + 60000; // 1 minute
    await firestore.collection('rateLimits').doc(key).set({
      count: 1,
      resetAt: Timestamp.fromMillis(resetAt)
    });
    memoryCache.set(key, { count: 1, resetAt });
  }
}

const limits = {
  sentenceEvaluation: 10,  // 10 per minute
  login: 5,  // 5 per minute
  passwordReset: 3,  // 3 per hour
  testSubmission: 1  // 1 per 30 minutes
};
```

**✅ Firestore Operation Limits & Circuit Breaker:**

```
// Circuit breaker to prevent quota exhaustion
class FirestoreCircuitBreaker {
  private isOpen = false;
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly threshold = 450; // reads/sec threshold
  
  async execute(operation) {
    if (this.isOpen && Date.now() - this.lastFailureTime < 60000) {
      // Circuit open - rate limit non-critical operations
      if (operation.priority === 'low') {
        throw new HttpsError('resource-exhausted', 'Service temporarily throttled');
      }
    }
    
    try {
      const result = await operation.execute();
      this.failureCount = 0;
      this.isOpen = false;
      return result;
    } catch (error) {
      if (error.code === 'resource-exhausted') {
        this.failureCount++;
        this.lastFailureTime = Date.now();
        
        if (this.failureCount >= 5) {
          this.isOpen = true;
          await alertDevTeam('firestore_quota_exceeded', {
            readsPerSec: 'approaching 500',
            action: 'throttling non-critical operations'
          });
        }
      }
      throw error;
    }
  }
}

// Priority classification
const operationPriority = {
  high: ['login', 'testSubmission', 'payment'],
  medium: ['wordLearned', 'missionCompleted'],
  low: ['leaderboardUpdate', 'brainMapPNGCache']
};
```

**Data Privacy (GDPR/PIPA Compliance)**
- Personal data encryption at rest (Firebase default)
- Right to access: Data export feature (Section 4.7)
- Right to deletion: Account deletion triggers cascading delete
- Data retention: 90 days after trial expiry, 30 days after account deletion
- Privacy policy: Clear disclosure of data collection (Korean + English)
- Parental consent: Required for child accounts (age <14)
- Analytics opt-out: Available in parent dashboard

**Compliance Checklist**
- [x] PIPA (Personal Information Protection Act - Korea)
- [x] COPPA (Children's Online Privacy Protection Act - US)
- [x] GDPR Article 8 (parental consent for children <16)
- [x] PCI DSS (payment processing via Toss Payments)
- [x] WCAG 2.1 AA (accessibility)

***

### 5.6 Performance Optimization & Monitoring

**Performance Budget**
- First Contentful Paint (FCP): <1.5s
- Largest Contentful Paint (LCP): <2.5s
- Time to Interactive (TTI): <3.5s
- Cumulative Layout Shift (CLS): <0.1
- First Input Delay (FID): <100ms

**Optimization Strategies**
1. **Code Splitting:** Next.js automatic route-based splitting
2. **Image Optimization:** Cloudinary auto-format, lazy loading
3. **Font Optimization:** `next/font` with font-display: swap
4. **API Caching:** SWR with stale-while-revalidate
5. **Database Indexing:** Composite indexes on frequently queried fields
6. **CDN:** Vercel Edge Network (global distribution)

**✅ Service Worker & Offline Support:**

```
// workbox-config.js - Service Worker configuration
module.exports = {
  globDirectory: 'out/',
  globPatterns: [
    '**/*.{js,css,html,png,jpg,webp,woff2}'
  ],
  swDest: 'out/sw.js',
  
  // Cache static assets (JS/CSS bundles)
  runtimeCaching: [
    {
      urlPattern: /\.(js|css)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-assets',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
        }
      }
    },
    
    // Cache top 50 most common words (images)
    {
      urlPattern: /res\.cloudinary\.com.*\/top50\//,
      handler: 'CacheFirst',
      options: {
        cacheName: 'word-images-top50',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 7 * 24 * 60 * 60 // 7 days
        }
      }
    },
    
    // DO NOT cache API responses (stale data risk)
    {
      urlPattern: /\/api\//,
      handler: 'NetworkOnly'
    }
  ]
};

// Offline behavior specification
const offlineStrategy = {
  // Features that work offline:
  allowedOffline: [
    'viewBrainMap',  // Read-only view of cached brain map
    'viewLearnedWords'  // Read-only word list
  ],
  
  // Features that require online:
  requireOnline: [
    'learnNewWord',  // Requires Firestore write
    'takeMission',  // Requires AI evaluation
    'takeTest'  // Requires server validation
  ],
  
  // Offline indicator
  showOfflineIndicator: true,  // Yellow banner at top
  
  // Queue writes locally
  queueWrites: true,  // Store in IndexedDB, sync on reconnection
  
  // Sync strategy
  syncOnReconnection: {
    maxQueueSize: 100,
    retryAttempts: 3,
    notifyUser: true  // "Syncing 3 pending activities..."
  }
};
```

**✅ Offline UI Implementation:**

```
// components/OfflineIndicator.tsx
export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);
  
  useEffect(() => {
    setIsOnline(navigator.onLine);
    
    window.addEventListener('online', () => setIsOnline(true));
    window.addEventListener('offline', () => setIsOnline(false));
  }, []);
  
  if (isOnline) return null;
  
  return (
    <div className="bg-yellow-500 text-white px-4 py-2 text-center">
      ⚠️ You're offline. Some features are unavailable. Your progress will sync when you reconnect.
    </div>
  );
}

// Queue offline writes
async function queueOfflineWrite(operation, data) {
  const db = await openDB('brainmap-offline', 1, {
    upgrade(db) {
      db.createObjectStore('writeQueue', { keyPath: 'id', autoIncrement: true });
    }
  });
  
  await db.add('writeQueue', {
    operation,
    data,
    timestamp: Date.now(),
    retries: 0
  });
}

// Sync on reconnection
window.addEventListener('online', async () => {
  const db = await openDB('brainmap-offline', 1);
  const queue = await db.getAll('writeQueue');
  
  showNotification(`Syncing ${queue.length} pending activities...`);
  
  for (const item of queue) {
    try {
      await executeOperation(item.operation, item.data);
      await db.delete('writeQueue', item.id);
    } catch (error) {
      if (item.retries >= 3) {
        showError(`Failed to sync: ${item.operation}`);
        await db.delete('writeQueue', item.id);
      } else {
        await db.put('writeQueue', { ...item, retries: item.retries + 1 });
      }
    }
  }
  
  showNotification('Sync complete!');
});
```

**Load Testing Targets**
- Concurrent users: 500 (peak hour)
- Firestore reads: <500/sec
- Firestore writes: <100/sec
- Claude API: <50 requests/sec
- TTS API: <20 requests/sec

**✅ Monitoring & Alerting Thresholds:**

```
// Sentry configuration with alert escalation
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  
  beforeSend(event, hint) {
    // Alert escalation logic
    const errorRate = getErrorRate(); // From Sentry metrics
    
    if (errorRate > 0.05) {
      // Error rate >5% for >10 minutes
      const duration = getHighErrorRateDuration();
      if (duration > 600000) { // 10 minutes
        alertOnCallEngineer('high_error_rate', {
          errorRate: `${(errorRate * 100).toFixed(2)}%`,
          duration: `${Math.floor(duration / 60000)} minutes`
        });
      }
    }
    
    return event;
  }
});

// Payment success monitoring
export const monitorPaymentSuccessRate = onSchedule({
  schedule: 'every 5 minutes',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const last5Min = Timestamp.fromMillis(Date.now() - 5 * 60 * 1000);
  
  const attempts = await firestore.collection('orders')
    .where('createdAt', '>=', last5Min)
    .count()
    .get();
  
  const successes = await firestore.collection('orders')
    .where('createdAt', '>=', last5Min)
    .where('status', '==', 'completed')
    .count()
    .get();
  
  const successRate = successes.data().count / attempts.data().count;
  
  if (successRate < 0.90) {
    // Payment success <90% → Alert finance team immediately
    await alertFinanceTeam('low_payment_success_rate', {
      successRate: `${(successRate * 100).toFixed(2)}%`,
      attempts: attempts.data().count,
      successes: successes.data().count,
      timestamp: moment().format('YYYY-MM-DD HH:mm:ss KST')
    });
  }
});

// TTS API health check
export const monitorTTSHealth = onSchedule({
  schedule: 'every 15 minutes',
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const last15Min = Timestamp.fromMillis(Date.now() - 15 * 60 * 1000);
  
  const ttsErrors = await firestore.collection('ttsErrors')
    .where('timestamp', '>=', last15Min)
    .count()
    .get();
  
  const ttsRequests = await firestore.collection('ttsRequests')
    .where('timestamp', '>=', last15Min)
    .count()
    .get();
  
  const errorRate = ttsErrors.data().count / ttsRequests.data().count;
  
  if (errorRate > 0.05) {
    await alertDevTeam('tts_high_error_rate', {
      errorRate: `${(errorRate * 100).toFixed(2)}%`,
      errors: ttsErrors.data().count,
      requests: ttsRequests.data().count
    });
  }
});
```

**✅ Network Retry Logic (Standardized):**

```
// Standardized retry configuration
const retryConfig = {
  firestoreWrites: {
    attempts: 3,
    backoff: 'exponential',  // 1s, 2s, 4s
    multiplier: 2
  },
  externalAPIs: {
    attempts: 2,
    backoff: 'exponential',  // 1s, 2s
    multiplier: 2
  }
};

// Generic retry wrapper
async function withRetry(operation, config) {
  let lastError;
  
  for (let attempt = 0; attempt < config.attempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      if (attempt < config.attempts - 1) {
        const delay = Math.pow(config.multiplier, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}

// Usage examples
await withRetry(
  () => firestore.collection('children').doc(id).update(data),
  retryConfig.firestoreWrites
);

await withRetry(
  () => anthropic.messages.create({ model: 'claude-3-haiku', ... }),
  retryConfig.externalAPIs
);
```

**✅ Feature Flags (Firebase Remote Config):**

```
// Initialize Remote Config
const remoteConfig = getRemoteConfig();
remoteConfig.settings = {
  minimumFetchIntervalMillis: 3600000, // 1 hour
};

remoteConfig.defaultConfig = {
  ai_evaluation_enabled: true,
  monthly_test_enabled: true,
  leaderboards_enabled: true,
  sentence_builder_enabled: true
};

await fetchAndActivate(remoteConfig);

// Usage in code
async function canUseAIEvaluation() {
  const enabled = getValue(remoteConfig, 'ai_evaluation_enabled').asBoolean();
  
  if (!enabled) {
    showNotification('AI evaluation temporarily disabled. Try again later.');
    return false;
  }
  
  return true;
}

// Admin dashboard to toggle flags
export const updateFeatureFlag = onCall(async (request) => {
  if (!request.auth || request.auth.token.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin only');
  }
  
  const { flagName, value, reason } = request.data;
  
  // Update Remote Config via Firebase Admin SDK
  await updateRemoteConfigTemplate({
    parameters: {
      [flagName]: { defaultValue: { value: value.toString() } }
    }
  });
  
  // Log change
  await firestore.collection('featureFlagChanges').add({
    flagName,
    newValue: value,
    changedBy: request.auth.uid,
    reason,
    timestamp: Timestamp.now()
  });
  
  return { success: true };
});
```

**Use Cases for Feature Flags:**
1. **AI Evaluation:** Disable if Claude API costs spike unexpectedly
2. **Monthly Test:** Delay test opening if critical bugs discovered
3. **Leaderboards:** Hide temporarily if privacy concerns arise
4. **Sentence Builder:** Disable during Claude API maintenance window

***

### 5.7 Deployment Strategy

**✅ Blue-Green Deployment Process:**

```
# .github/workflows/deploy-production.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install dependencies
        run: npm ci
      - name: Run unit tests
        run: npm test
      - name: Run Lighthouse CI
        run: npm run lighthouse-ci
  
  deploy-preview:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel Preview
        run: vercel --token=${{ secrets.VERCEL_TOKEN }}
      - name: Run smoke tests
        run: npm run smoke-test -- ${{ steps.deploy.outputs.preview-url }}
  
  deploy-production:
    needs: deploy-preview
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel Production
        run: vercel --prod --token=${{ secrets.VERCEL_TOKEN }}
```

**Smoke Test Checklist (Pre-Production):**

```
// smoke-test.spec.ts
describe('Smoke Tests - Production Deployment', () => {
  it('Parent can log in', async () => {
    await page.goto('/login');
    await page.fill('[name="email"]', 'smoke-test@example.com');
    await page.fill('[name="password"]', 'TestPassword123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
  });
  
  it('Child can log in with PIN', async () => {
    await page.goto('/child-login');
    await page.fill('[name="username"]', 'smoke-test-child');
    await page.fill('[name="pin"]', '1234');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/brain-map');
  });
  
  it('Brain map loads within 2 seconds', async () => {
    await page.goto('/brain-map');
    const loadTime = await page.evaluate(() => performance.now());
    expect(loadTime).toBeLessThan(2000);
  });
  
  it('AI evaluation responds within 3 seconds', async () => {
    await page.goto('/missions/sentence-builder');
    const start = Date.now();
    await page.fill('[name="sentence"]', 'The garden has abundant flowers.');
    await page.click('button[type="submit"]');
    await page.waitForSelector('.feedback-message');
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(3000);
  });
  
  it('Payment page loads correctly', async () => {
    await page.goto('/subscription');
    await expect(page.locator('text=₩49,900/month')).toBeVisible();
  });
  
  it('Firebase connection healthy', async () => {
    const response = await fetch(`${baseURL}/api/health-check`);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.firestore).toBe('healthy');
    expect(data.auth).toBe('healthy');
  });
});
```

**Rollback Procedure:**
1. Detect critical error via Sentry (error rate >10%)
2. Auto-trigger rollback via Vercel CLI: `vercel rollback`
3. Notify team in Slack: "Production rolled back to previous version"
4. Root cause analysis within 2 hours
5. Hotfix deployment with smoke tests

***

### 5.8 Error Messages & Loading States

**✅ Error Message Catalog (errors_ko.json):**

```
{
  "AUTH_INVALID_CREDENTIALS": {
    "en": "Incorrect username or PIN. Please try again.",
    "ko": "아이디 또는 비밀번호가 일치하지 않습니다."
  },
  "AUTH_ACCOUNT_LOCKED": {
    "en": "Account locked. Please ask your parent to reset your PIN.",
    "ko": "계정이 잠겼습니다. 부모님께 PIN 재설정을 요청하세요."
  },
  "PAYMENT_FAILED": {
    "en": "Payment failed. Please check your payment method.",
    "ko": "결제에 실패했습니다. 결제 수단을 확인해주세요."
  },
  "AI_SERVICE_UNAVAILABLE": {
    "en": "AI service temporarily unavailable. We've saved your answer and will evaluate it shortly.",
    "ko": "AI 평가 서비스가 일시적으로 사용 불가합니다. 답변이 저장되었으며 곧 평가됩니다."
  },
  "NETWORK_ERROR": {
    "en": "Network error. Please check your internet connection.",
    "ko": "네트워크 오류. 인터넷 연결을 확인해주세요."
  },
  "TRIAL_EXPIRED": {
    "en": "Your trial has ended. Please subscribe to continue learning.",
    "ko": "무료 체험 기간이 종료되었습니다. 구독하고 계속 학습하세요."
  },
  "DAILY_LIMIT_REACHED": {
    "en": "Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!",
    "ko": "일일 한도에 도달했습니다 (체험 5회/일). 프리미엄으로 업그레이드하고 무제한 AI 피드백을 받으세요!"
  },
  "TEST_NOT_AVAILABLE": {
    "en": "Monthly test is not available right now. Available from the 25th to last day of each month.",
    "ko": "월간 테스트를 현재 이용할 수 없습니다. 매월 25일부터 말일까지 응시 가능합니다."
  },
  "FIRESTORE_QUOTA_EXCEEDED": {
    "en": "Service temporarily overloaded. Please try again in a few minutes.",
    "ko": "서비스가 일시적으로 과부하 상태입니다. 잠시 후 다시 시도해주세요."
  }
}
```

**Error Translation Layer:**

```
// utils/errorTranslation.ts
import errorMessagesKo from './errors_ko.json';

export function translateFirebaseError(error, language = 'ko') {
  const errorCode = error.code || 'UNKNOWN_ERROR';
  
  // Map Firebase error codes to our custom messages
  const errorMap = {
    'auth/wrong-password': 'AUTH_INVALID_CREDENTIALS',
    'auth/user-not-found': 'AUTH_INVALID_CREDENTIALS',
    'auth/too-many-requests': 'AUTH_ACCOUNT_LOCKED',
    'resource-exhausted': 'FIRESTORE_QUOTA_EXCEEDED',
    'unavailable': 'NETWORK_ERROR'
  };
  
  const messageKey = errorMap[errorCode] || 'NETWORK_ERROR';
  return errorMessagesKo[messageKey][language];
}

// Usage in components
try {
  await signInWithEmailAndPassword(auth, email, password);
} catch (error) {
  const message = translateFirebaseError(error, isParent ? 'ko' : 'en');
  showErrorToast(message);
}
```

**✅ Loading States Specification:**

```
// Loading state guidelines
const loadingStates = {
  // <2 seconds: Skeleton loaders
  shortWait: {
    duration: '< 2s',
    component: 'SkeletonLoader',
    example: 'Brain map loading'
  },
  
  // 2-5 seconds: Spinner with message
  mediumWait: {
    duration: '2-5s',
    component: 'SpinnerWithMessage',
    example: 'AI evaluating your sentence...'
  },
  
  // >5 seconds: Progress bar
  longWait: {
    duration: '> 5s',
    component: 'ProgressBar',
    example: 'Submitting monthly test... (step 2 of 3)'
  }
};

// Implementation
export function LoadingState({ duration, message }) {
  if (duration < 2000) {
    return <SkeletonLoader />;
  } else if (duration < 5000) {
    return (
      <div className="flex flex-col items-center">
        <Spinner />
        <p className="mt-2">{message}</p>
      </div>
    );
  } else {
    return (
      <div className="w-full">
        <ProgressBar value={progress} max={100} />
        <p className="text-center mt-2">{message}</p>
      </div>
    );
  }
}

// Usage examples
<LoadingState duration={1500} message="Loading brain map..." />
<LoadingState duration={3000} message="AI evaluating your sentence..." />
<LoadingState duration={8000} message="Submitting test (step 2 of 3)..." />
```

***

## 6. Go-to-Market Strategy

### 6.1 Launch Timeline (5 Months to MVP)

| Month | Milestone | Deliverables |
|-------|-----------|--------------|
| **Month 1** | Foundation & Design | - Firestore schema finalized<br>- UI/UX mockups (Figma)<br>- Brand identity (logo, colors)<br>- Content team hired (3 reviewers)<br>- 100 words curated |
| **Month 2** | Core Learning Features | - Firebase Auth + parent/child accounts<br>- Frayer Model cards<br>- Spaced repetition engine<br>- 200 words curated (total: 300) |
| **Month 3** | Brain Map & Missions | - Cytoscape.js brain map<br>- 3 mission types<br>- Claude API integration<br>- Google TTS integration<br>- Content QA complete (300 words) |
| **Month 4** | Testing & Parent Dashboard | - Monthly Big 3 test<br>- Parent dashboard (Korean UI)<br>- Toss Payments integration<br>- Beta testing (50 families) |
| **Month 5** | Polish & Launch Prep | - Bug fixes from beta<br>- Channel Talk support setup<br>- Marketing website live<br>- App Store / Play Store submission<br>- **Public Launch (Q3 2026)** |

### 6.2 Target Audience Acquisition

**Primary Channel: Daechi-dong Mom Cafes (Online Communities)**
- Naver Cafe: "대치맘 모임" (200K members)
- KakaoTalk Open Chats: "초등 영어 고민방" (50K members)
- Strategy: Educational content marketing, not spam
  - Weekly tips: "Big 3 입학에 필요한 어휘력 수준은?"
  - Success stories: "3개월 만에 Big 3 준비도 60→85 상승"
  - Free diagnostic test (lead magnet)

**Secondary Channel: Daechi Academy Partnerships**
- Partner with 3-5 mid-tier academies (not Big 3 competitors)
- Offer: 20% commission on subscriptions from their students
- Co-branded marketing: "[Academy Name] 추천 어휘 학습 플랫폼"

**Tertiary Channel: Google/Naver Ads**
- Keywords: "대치동 영어 단어 학습", "Big 3 준비", "초등 영어 어휘"
- Target: Seoul Gangnam-gu, parents age 35-45
- Budget: ₩3M/month (Month 5 launch period)

### 6.3 Pricing Strategy

**Competitive Positioning:**
- **Premium tier:** ₩49,900/month (vs. competitors at ₩39,900)
- **Value justification:** Monthly Big 3 benchmark tests + brain map visualization
- **Annual plan:** 20% discount (₩479,040 = ₩39,920/month) + 200 bonus words

**Psychological Pricing:**
- ₩49,900 (not ₩50,000) - below psychological threshold
- Annual plan shows "₩160K saved per year" (vs. monthly × 12)
- Family plan: "Only ₩19,960 per child" (for 2 kids on annual plan)

**Early Adopter Offer (Month 5-6):**
- First 500 subscribers: Annual plan at ₩399,000 (₩80K discount)
- Expires 60 days after launch
- Creates urgency + word-of-mouth

### 6.4 Success Metrics (First 6 Months Post-Launch)

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Signups** | 1,000 parents | Firebase Analytics |
| **Trial→Paid Conversion** | 35% | Firestore query |
| **Churn Rate** | <10%/month | Subscription cancellations |
| **Daily Active Users** | 60% of premium | Login frequency |
| **Avg Session Duration** | 15 minutes | Firebase Analytics |
| **NPS (Parent)** | >50 | Quarterly survey |
| **Big 3 Readiness Improvement** | +15 points avg | Test score deltas |
| **Revenue (Month 6)** | ₩16.5M/month | 350 paid × ₩47K avg |

***

## 7. Budget & Resources

### 7.1 Development Costs (Month 1-5)

| Category | Cost | Notes |
|----------|------|-------|
| **Developers** | ₩50M | 2 full-stack (₩5M/mo each) × 5 months |
| **Designer (UI/UX)** | ₩10M | 1 designer (₩2M/mo) × 5 months |
| **Content Creators** | ₩22.5M | 3 reviewers (₩1.5M/mo each) × 5 months |
| **Project Manager** | ₩12.5M | 1 PM (₩2.5M/mo) × 5 months |
| **QA Tester** | ₩7.5M | 1 tester (₩1.5M/mo) × 5 months |
| **Native English Speaker** | ₩5M | Freelance (₩1M/mo) × 5 months |
| **Total Personnel** | **₩107.5M** | |

### 7.2 Infrastructure Costs (Monthly, Post-Launch)

| Service | Cost | Notes |
|---------|------|-------|
| **Firebase** | ₩500K | Firestore + Auth + Storage (1000 users) |
| **Vercel** | ₩200K | Pro plan (CDN + analytics) |
| **Claude API** | ₩300K | 15K evaluations/mo @ ₩20 each |
| **Google TTS** | ₩150K | 10K audio generations/mo |
| **Cloudinary** | ₩30K | Image CDN + optimization |
| **Toss Payments** | ₩400K | 2.9% of ₩14M revenue |
| **SendGrid** | ₩50K | 50K emails/month |
| **Aligo SMS** | ₩100K | 5K SMS/month @ ₩20 each |
| **Channel Talk** | ₩50K | Paid tier (500+ chats) |
| **Sentry** | ₩100K | Error monitoring (10K events/mo) |
| **Total Infrastructure** | **₩1.88M/mo** | |

### 7.3 Marketing Budget (First 6 Months)

| Channel | Budget | Expected CAC |
|---------|--------|--------------|
| **Google/Naver Ads** | ₩18M | ₩30K per signup |
| **Mom Cafe Content Marketing** | ₩6M | ₩10K per signup (organic + sponsored posts) |
| **Academy Partnerships** | ₩0 upfront | 20% commission (₩9,580 per annual subscription) |
| **Influencer Partnerships** | ₩5M | 3 education YouTubers (₩1.5M-₩2M each) |
| **Total Marketing (6 months)** | **₩29M** | |

**Expected Acquisition:**
- 1,000 signups × ₩29K avg CAC = ₩29M budget
- 350 paid conversions (35% conversion rate)
- **Payback period:** 1.6 months (₩47K ARPU ÷ ₩29K CAC)

### 7.4 Total Investment Summary

| Phase | Cost | Timeline |
|-------|------|----------|
| **Development (Month 1-5)** | ₩107.5M | 5 months |
| **Infrastructure (Year 1)** | ₩22.6M | ₩1.88M × 12 months |
| **Marketing (Month 5-10)** | ₩29M | 6 months post-launch |
| **Contingency (10%)** | ₩15.9M | Buffer for overruns |
| **Total Year 1** | **₩175M** | |

**Revenue Projections (Year 1):**

| Month | Paid Users | Monthly Revenue | Cumulative Revenue |
|-------|------------|-----------------|---------------------|
| Month 5 (Launch) | 50 | ₩2.4M | ₩2.4M |
| Month 6 | 150 | ₩7.1M | ₩9.5M |
| Month 8 | 300 | ₩14.1M | ₩37.7M |
| Month 10 | 500 | ₩23.5M | ₩85.2M |
| Month 12 | 700 | ₩32.9M | ₩141.4M |

**Break-even:** Month 9 (₩141.4M revenue - ₩175M costs = breakeven at Month 9)

***

## 8. Risk Mitigation

| Risk | Probability | Impact | Mitigation Strategy |
|------|------------|--------|---------------------|
| **Low trial conversion (<20%)** | Medium | High | - Extend trial to 21 days<br>- Add free diagnostic test<br>- Send personalized conversion emails |
| **Claude API cost overrun** | Medium | Medium | - Set daily budget cap (₩10K)<br>- Switch to GPT-3.5 Turbo if needed<br>- Implement aggressive profanity filter to reduce API calls |
| **Content production delays** | Low | Medium | - Pre-produce 300 words before launch<br>- Hire 4th contractor if needed (₩1.5M buffer) |
| **Competitor launches similar product** | Low | High | - Patent brain map visualization (design patent)<br>- Secure exclusive academy partnerships<br>- Focus on superior Big 3 benchmarking |
| **Payment integration issues** | Low | High | - Use Toss Payments sandbox for 2 weeks<br>- Manual fallback: bank transfer option<br>- 24/7 payment support during launch week |
| **COPPA compliance violation** | Low | Critical | - Legal review before launch (₩3M budget)<br>- Explicit parental consent flow<br>- Data retention policy audit |
| **Firebase quota exceeded** | Medium | High | - Circuit breaker at 450 reads/sec<br>- Firestore indexing optimization<br>- Upgrade to Blaze plan with spending alerts |

***

## 9. Appendices

### Appendix A: Glossary

- **Big 3:** Top 3 private academies in Daechi-dong (Seoul) - Megastudy, Chunjae, Daekyo
- **CEFR:** Common European Framework of Reference for Languages (A1-C2)
- **Frayer Model:** 4-quadrant vocabulary learning framework (Definition, Examples, Non-examples, Visual)
- **SM-2 Algorithm:** Spaced repetition algorithm (SuperMemo 2)
- **COPPA:** Children's Online Privacy Protection Act (US federal law)
- **PIPA:** Personal Information Protection Act (Korean privacylaw)
- **Daechi-dong:** Seoul's education district (like "Silicon Valley for education")
- **KST:** Korea Standard Time (UTC+9)
- **CAC:** Customer Acquisition Cost
- **ARPU:** Average Revenue Per User
- **NPS:** Net Promoter Score

### Appendix B: Firestore Index Configuration

```
// Required composite indexes for performance
const requiredIndexes = [
  {
    collectionGroup: 'children',
    fields: [
      { fieldPath: 'accountStatus', order: 'ASCENDING' },
      { fieldPath: 'lastLogin', order: 'DESCENDING' }
    ]
  },
  {
    collectionGroup: 'children',
    fields: [
      { fieldPath: 'gradeLevel', order: 'ASCENDING' },
      { fieldPath: 'accountStatus', order: 'ASCENDING' },
      { fieldPath: 'big3ReadinessScore', order: 'DESCENDING' }
    ]
  },
  {
    collectionGroup: 'parents',
    fields: [
      { fieldPath: 'subscriptionStatus', order: 'ASCENDING' },
      { fieldPath: 'trialEndsAt', order: 'ASCENDING' }
    ]
  },
  {
    collectionGroup: 'evaluationQueue',
    fields: [
      { fieldPath: 'status', order: 'ASCENDING' },
      { fieldPath: 'attempts', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'ASCENDING' }
    ]
  },
  {
    collectionGroup: 'brainMaps',
    fields: [
      { fieldPath: 'pendingRegeneration', order: 'ASCENDING' },
      { fieldPath: 'lastFullRegeneration', order: 'ASCENDING' }
    ]
  },
  {
    collectionGroup: 'tests',
    fields: [
      { fieldPath: 'childId', order: 'ASCENDING' },
      { fieldPath: 'testMonth', order: 'DESCENDING' }
    ]
  }
];

// Deploy indexes
// Command: firebase deploy --only firestore:indexes
```

### Appendix C: Environment Variables

```
# .env.production
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=brainmap-prod.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=brainmap-prod
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=brainmap-prod.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

# Claude API
ANTHROPIC_API_KEY=sk-ant-...

# Google Cloud TTS
GCP_TTS_API_KEY=AIzaSy...
GCP_PROJECT_ID=brainmap-prod

# Toss Payments
NEXT_PUBLIC_TOSS_CLIENT_KEY=live_ck_...
TOSS_SECRET_KEY=live_sk_...

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=brainmap
CLOUDINARY_API_KEY=123456789
CLOUDINARY_API_SECRET=abc123...

# SendGrid
SENDGRID_API_KEY=SG.abc123...
SENDGRID_FROM_EMAIL=noreply@brainmap.co.kr

# Aligo SMS
ALIGO_API_KEY=abc123...
ALIGO_USER_ID=brainmap

# Channel Talk
NEXT_PUBLIC_CHANNEL_TALK_PLUGIN_KEY=abc123...

# Sentry
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/123456
SENTRY_AUTH_TOKEN=abc123...

# Feature Flags (Firebase Remote Config)
# Managed via Firebase Console

# Vercel
VERCEL_TOKEN=abc123...
```

### Appendix D: User Personas (Detailed)

**Persona 1: Minjun (Primary User - Child)**
- **Age:** 10 (4th grade)
- **Location:** Daechi-dong, Seoul
- **School:** Private elementary (준비반 class)
- **Current English Level:** CEFR B1 (intermediate)
- **Daily Schedule:**
  - 7:00am - Wake up
  - 8:00am-3:00pm - School
  - 4:00pm-6:00pm - Math academy
  - 7:00pm-9:00pm - English academy
  - 9:30pm-10:00pm - **Target usage window for Vocab BrainMap**
  - 10:30pm - Sleep
- **Tech Proficiency:** High (iPad native, plays Roblox)
- **Motivation:** Wants to "beat" friends on leaderboards, collect badges
- **Pain Points:**
  - Bored with flashcards (repetitive)
  - Forgets words after cramming
  - No sense of progress
  - Parents nag about vocabulary practice
- **Goals:**
  - Pass Big 3 entrance exams (next year)
  - Level up faster than friends
  - Unlock all brain map clusters
- **Quote:** "I want to see my brain grow! It's like a game but with real words."

**Persona 2: Ms. Kim (Decision Maker - Parent)**
- **Age:** 38
- **Occupation:** Former accountant (now full-time mom)
- **Location:** Daechi-dong, Seoul (apartment value: ₩1.8B)
- **Children:** 2 (Minjun age 10, Jiwoo age 8)
- **Monthly Education Budget:** ₩2.8M
  - Math academy: ₩800K
  - English academy: ₩600K
  - Science academy: ₩400K
  - Piano lessons: ₩300K
  - Swimming: ₩200K
  - Apps/materials: ₩500K
- **Education Philosophy:** "Data-driven results, not trial and error"
- **Tech Proficiency:** Medium (uses KakaoTalk, Naver Cafe, online banking)
- **Daily Routine:**
  - 6:00am - Wake up, prepare breakfast
  - 7:30am - Drive kids to school
  - 9:00am-12:00pm - Attend mom cafe, research education trends
  - 12:00pm-3:00pm - Grocery shopping, errands
  - 3:00pm-9:00pm - Shuttle kids to academies, monitor homework
  - 10:00pm - Check kids' learning apps/reports
- **Pain Points:**
  - Can't verify if apps actually work
  - Too many apps claim "AI-powered" without proof
  - No benchmark against Big 3 entrance standards
  - Wastes money on ineffective tools
- **Goals:**
  - Get Minjun into Big 3 by 5th grade
  - Optimize education spending (ROI mindset)
  - Receive weekly reports to share with husband
  - Compare Minjun's progress vs. peers
- **Quote:** "Show me the data. If there's no Big 3 readiness score, I'm not paying."
- **Decision Factors (Ranked):**
  1. Big 3 benchmark testing (must-have)
  2. Detailed Korean reports (can't read English well)
  3. Monthly progress tracking
  4. Peer comparison (social proof)
  5. Price (willing to pay premium if proven effective)

**Persona 3: Mr. Park (Secondary Decision Maker - Father)**
- **Age:** 42
- **Occupation:** Software engineer at Kakao
- **Role in Education:** Financial approver, weekend tutor
- **Tech Proficiency:** Very high (tests apps thoroughly)
- **Pain Points:**
  - Wife subscribes to too many apps
  - Redundant features across platforms
  - Poor UX/UI design frustrates kids
- **Goals:**
  - Consolidate tools (prefer one comprehensive app)
  - Ensure data privacy/security
  - Review analytics monthly
- **Quote:** "If it doesn't have a proper dashboard and export feature, it's not worth it."
- **Decision Factors:**
  1. Technical quality (no bugs/lag)
  2. Data transparency (can export all data)
  3. Value for money (annual plan preferred)
  4. Privacy compliance (COPPA/PIPA)

### Appendix E: Competitive Analysis

| Feature | **Vocab BrainMap** | Reading Gate | Voca.ai | Memrise |
|---------|-------------------|--------------|---------|---------|
| **Monthly Big 3 Test** | ✅ Yes | ❌ No | ❌ No | ❌ No |
| **Brain Map Visualization** | ✅ Yes (Cytoscape) | ❌ No | ⚠️ Basic tree | ❌ No |
| **AI Sentence Evaluation** | ✅ Claude 3 Haiku | ❌ No | ✅ GPT-3.5 | ❌ No |
| **Korean Parent Dashboard** | ✅ Full Korean UI | ⚠️ Partial | ❌ English only | ❌ English only |
| **Spaced Repetition** | ✅ SM-2 | ✅ Yes | ✅ Yes | ✅ Yes |
| **Frayer Model** | ✅ 4-quadrant cards | ❌ No | ❌ No | ❌ No |
| **Gamification** | ✅ Missions + PvP | ⚠️ Basic badges | ✅ Quests | ✅ Points |
| **Content Quality** | ✅ Native + Korean educator reviewed | ⚠️ Mixed quality | ⚠️ AI-generated | ⚠️ Crowdsourced |
| **Price (Monthly)** | ₩49,900 | ₩50,000/child | ₩39,900 | ₩29,900 |
| **Target Audience** | Elite elementary (Big 3 prep) | General middle school | High school/adult | Global (casual learners) |
| **Unique Selling Proposition** | **Big 3 readiness validation** | Comprehensive reading | Affordable AI | Large user base |

**Key Differentiators:**
1. **Only platform with Big 3 benchmark testing** (no direct competition)
2. **Brain map visualization** (scientifically validated, patent-pending)
3. **Parent-focused Korean dashboard** (competitors ignore parents)
4. **Niche targeting** (elite elementary vs. mass market)

### Appendix F: Sample Content (Word Card)

```
{
  "wordId": "word_001",
  "lemma": "abundant",
  "pronunciation": "/əˈbʌndənt/",
  "cefr": "B2",
  "level": 2,
  
  "definitionEn": "Existing or available in large quantities; plentiful.",
  "definitionKo": "풍부한, 많은",
  
  "exampleSentences": [
    "The forest has abundant wildlife, including deer, rabbits, and birds.",
    "She has abundant energy for outdoor activities like hiking and cycling.",
    "The restaurant serves abundant portions that can easily feed two people."
  ],
  
  "nonExamples": [
    "The desert has scarce water resources. (opposite: scarce)",
    "Food was limited during the drought. (opposite: limited)",
    "Supplies are rare in this remote area. (opposite: rare)"
  ],
  
  "visualUrl": "https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/abundant_forest_wildlife.jpg",
  "visualAltText": "A lush forest filled with various animals and plants",
  
  "audioUrl": "https://storage.googleapis.com/brainmap-audio/abundant_en-US-Standard-F.mp3",
  
  "themeCluster": "Academic Vocabulary",
  "synonyms": ["plentiful", "ample", "copious"],
  "antonyms": ["scarce", "limited", "sparse"],
  
  "tags": ["Big 3 frequency", "Gifted entrance", "SAT word"],
  "difficulty": "intermediate",
  "frequencyRank": 1850,
  
  "curationStatus": "approved",
  "reviewedBy": "reviewer_kim",
  "reviewedAt": "2026-03-15T14:30:00Z",
  
  "usageNotes": "Common in academic writing and nature descriptions. Pairs well with nouns like 'resources', 'evidence', 'wildlife'."
}
```

### Appendix G: Sample Email Templates (Korean)

**Email 1: Trial Day 7 Reminder**

```
Subject: 7일 무료 체험 남았습니다! 🧠

안녕하세요, [부모님 성함]님

Vocab BrainMap을 사용해주셔서 감사합니다. 무료 체험 기간이 7일 남았습니다.

**Minjun님의 이번 주 성과:**
✅ 12개 단어 학습 완료
✅ 7일 연속 학습 기록
✅ Big 3 준비도 점수: 72점 → 78점 (+6점 상승!)

**또래 비교:**
같은 학년 평균보다 15% 더 많이 학습했습니다. 🎉

무료 체험 종료 전에 구독하시면:
- 월 ₩49,900 (연간 구독 시 20% 할인)
- 무제한 AI 문장 평가
- 매월 Big 3 준비도 테스트
- 고급 학부모 대시보드

[지금 구독하기] 버튼

궁금하신 점이 있으시면 언제든지 문의해주세요.

감사합니다,
Vocab BrainMap 팀
```

**Email 2: Low Engagement Alert**

```
Subject: Minjun님이 7일간 학습하지 않았습니다 📚

안녕하세요, [부모님 성함]님

Minjun님이 최근 7일간 로그인하지 않았습니다.

**학습 습관 유지를 위한 팁:**
1. 매일 저녁 9시에 알림 설정 (대시보드 → 설정)
2. 하루 10분씩 꾸준히 학습 (3개 단어만 복습해도 OK)
3. 주간 미션 완료하고 보상 받기

**놓치고 있는 것:**
- 이번 주 새 단어 팩: K-pop & 엔터테인먼트 (50개 단어)
- 주간 리더보드 참여 기회
- 연속 학습일 기록 (다시 시작하면 배지 획득 가능)

[지금 학습 시작하기] 버튼

학습에 어려움이 있으시면 언제든지 고객지원팀으로 연락주세요.

감사합니다,
Vocab BrainMap 팀
```

**Email 3: Monthly Test Results**

```
Subject: Minjun님의 4월 Big 3 준비도 테스트 결과 📊

안녕하세요, [부모님 성함]님

Minjun님의 4월 Big 3 준비도 테스트가 완료되었습니다.

**테스트 결과:**
📈 원점수: 42/50 (84%)
📈 Big 3 준비도 점수: 78점 (Big 3 입학 가능)
📈 지난달 대비: +6점 상승 🎉

**세부 분석:**
✅ 강점: 과학 어휘 (90% 정답률)
⚠️ 보완 필요: 사회 어휘 (70% 정답률)

**추천 학습 계획:**
- 사회 어휘 15% 더 학습 필요 (약 32개 단어)
- 하루 3개씩 꾸준히 하면 11일 후 목표 달성 가능

**또래 비교:**
같은 학년 평균 73점보다 5점 높습니다. (상위 35%)

[상세 리포트 다운로드 (PDF)] 버튼

다음 테스트는 5월 25일부터 응시 가능합니다.

감사합니다,
Vocab BrainMap 팀
```

### Appendix H: Support Team Training Guide

**Common Support Scenarios (Korean)**

**Scenario 1: Parent forgot PIN reset method**
- **Parent:** "자녀가 PIN을 잊어버렸는데 어떻게 재설정하나요?"
- **Response:** 
  - "학부모 대시보드 → 계정 설정 → 자녀 PIN 재설정에서 가능합니다."
  - "혹시 대시보드 접속이 어려우시면, 고객 이메일 주소를 확인해드리겠습니다. 본인 확인을 위해 가입 시 사용하신 휴대폰 번호 뒤 4자리를 알려주시겠어요?"
  - **If verified:** Support team resets PIN via admin panel, sends temporary PIN via SMS

**Scenario 2: Payment failure**
- **Parent:** "결제가 계속 실패합니다."
- **Response:**
  - "결제 수단을 확인해주세요. (카드 유효기간, 한도)"
  - "다른 카드로 시도해주시거나, Toss 앱에서 직접 결제 시도해주세요."
  - **Escalation:** If issue persists, create ticket for finance team with order ID

**Scenario 3: AI evaluation seems wrong**
- **Parent/Child:** "AI가 제 문장을 틀렸다고 했는데 맞는 것 같아요."
- **Response:**
  - "문장을 확인해드리겠습니다. 어떤 단어와 문장인지 알려주시겠어요?"
  - **Review sentence manually:** If AI was wrong, manually update score + apologize
  - **If AI was correct:** Explain reasoning gently: "AI는 문맥을 보고 평가합니다. 이 경우 'abundant'는 [이유]..."

**Scenario 4: Want to extend trial**
- **Parent:** "체험 기간을 연장할 수 있나요?"
- **Response:**
  - "죄송하지만 체험 기간은 가족당 14일로 고정되어 있습니다."
  - **Offer:** "대신 첫 달 구독 시 20% 할인 쿠폰을 드릴 수 있습니다. (₩49,900 → ₩39,900)"
  - **If hesitant:** "체험 기간 동안 어떤 부분이 아쉬우셨는지 말씀해주시면 개선하겠습니다."

**Scenario 5: Request refund**
- **Parent:** "환불 요청합니다."
- **Response:**
  - "구독하신 지 며칠 되셨나요?"
  - **If <7 days:** "7일 환불 보증 기간 내이므로 전액 환불 가능합니다. 3-5 영업일 소요됩니다."
  - **If >7 days, annual plan:** "연간 구독의 경우 남은 개월 수에 비례하여 환불됩니다. (처리 수수료 ₩3,000 차감)"
  - **If >7 days, monthly plan:** "월간 구독은 부분 환불이 불가하나, 남은 기간 동안 계속 사용 가능하고 다음 달 자동 갱신은 취소됩니다."
  - **Ask for feedback:** "환불 사유를 알려주시면 서비스 개선에 반영하겠습니다."

### Appendix I: Launch Checklist

**Week Before Launch:**
- [ ] All Cloud Functions deployed and tested
- [ ] Firebase indexes created (see Appendix B)
- [ ] Environment variables configured (production)
- [ ] Toss Payments production mode enabled
- [ ] 300 words curated and approved
- [ ] SendGrid templates configured (Korean)
- [ ] Channel Talk knowledge base populated (20+ FAQs)
- [ ] Sentry error tracking enabled
- [ ] Lighthouse CI scores: >90 performance, >95 accessibility
- [ ] Beta testing complete (50 families, >4.5 star rating)
- [ ] Marketing website live (brainmap.co.kr)
- [ ] Google Analytics / Firebase Analytics configured
- [ ] Privacy policy posted (Korean + English)
- [ ] Terms of Service posted (Korean + English)
- [ ] App Store / Play Store assets prepared

**Launch Day:**
- [ ] Monitor Sentry dashboard (every 30 min)
- [ ] Check payment success rate (target >90%)
- [ ] Respond to Channel Talk chats within 15 min
- [ ] Post announcement in 5 Naver Cafes
- [ ] Send launch email to waitlist (500 emails)
- [ ] Enable Google/Naver Ads (₩500K daily budget)
- [ ] Monitor server costs (Firebase usage dashboard)
- [ ] Team on-call 9am-11pm KST

**First Week Post-Launch:**
- [ ] Daily standup: review signup/conversion metrics
- [ ] Collect user feedback (NPS survey sent Day 3)
- [ ] Fix critical bugs within 24 hours
- [ ] Respond to all support tickets within 4 hours
- [ ] Monitor trial→paid conversion rate (target 35%)
- [ ] Publish success story (if any user hits +20 point improvement)
- [ ] A/B test pricing page (₩49,900 vs. ₩44,900)

### Appendix J: Post-Launch Roadmap (Month 6-12)

**Phase 2 Features (Prioritized by User Demand):**

1. **Parent Mobile App (Month 7)**
   - React Native app for iOS/Android
   - Push notifications for milestones
   - Simplified dashboard view (mobile-optimized)
   - Estimated cost: ₩30M dev + ₩200K/mo infrastructure

2. **Personalized Learning Paths (Month 8)**
   - AI recommends next words based on weak areas
   - Dynamic difficulty adjustment
   - Integration: Claude 3 Haiku for recommendations
   - Estimated cost: ₩5M dev + ₩100K/mo AI costs

3. **Collaborative Missions (Month 9)**
   - Parent-child co-op missions
   - "Teach your parent 5 words in Korean"
   - Boosts engagement + family bonding
   - Estimated cost: ₩3M dev

4. **Voice Recording (Month 10)**
   - Child records pronunciation
   - AI compares to native speaker (Google Speech-to-Text)
   - Feedback: "Your 'abundant' sounds 95% accurate!"
   - Estimated cost: ₩4M dev + ₩150K/mo API costs

5. **Live Tutor Integration (Month 11)**
   - Optional add-on: 1-on-1 video tutoring (₩30K/30min)
   - Native English speakers via Ringle partnership
   - Commission model: 30% to Ringle, 70% to us
   - Estimated cost: ₩2M dev (Zoom integration)

6. **Big 3 Academy Mock Interviews (Month 12)**
   - Simulated entrance interview questions
   - AI evaluates vocabulary usage in spoken responses
   - Premium add-on: ₩20K per mock interview
   - Estimated cost: ₩8M dev + ₩200K/mo AI costs

**Success Metrics (End of Year 1):**
- 1,500 paid subscribers
- ₩70M monthly recurring revenue
- <8% monthly churn
- NPS >60
- 4.7+ star rating (App Store/Play Store)
- Featured in "Best Education Apps 2026" (Korean media)

---

## Document Control

**Version History:**

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-11-15 | Product Team | Initial draft |
| 1.1 | 2025-12-02 | Product Team | All critical issues resolved (21 items) |
| 1.2 | 2025-12-02 | Product Team | Final production-ready version |


**Distribution:**
- Engineering team (full document)
- Design team (Sections 2, 4, Appendix D)
- Marketing team (Sections 6, Appendix E)
- Finance team (Section 7)
- Customer support team (Sections 4.7, 4.8, Appendix H)

---

**END OF DOCUMENT**
