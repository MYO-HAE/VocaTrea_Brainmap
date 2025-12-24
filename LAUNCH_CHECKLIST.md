# BrainMap Vocab - Launch Checklist

**Phase 9: Final Launch Preparation**

This checklist ensures all critical components are ready for production launch.

---

## Pre-Launch Requirements

### ✅ Environment Configuration

- [ ] All environment variables configured in production:
  - [ ] `NEXT_PUBLIC_FIREBASE_API_KEY`
  - [ ] `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - [ ] `ANTHROPIC_API_KEY`
  - [ ] `GOOGLE_CLOUD_TTS_API_KEY`
  - [ ] `SENDGRID_API_KEY`
  - [ ] `TOSS_PAYMENTS_CLIENT_KEY`
  - [ ] `NEXT_PUBLIC_CHANNEL_TALK_PLUGIN_KEY`
  - [ ] `NEXT_PUBLIC_SENTRY_DSN`
  - [ ] `NEXT_PUBLIC_APP_URL`

- [ ] `.env.example` file updated with all required variables
- [ ] Production secrets stored securely (Firebase Functions config, Vercel env vars)

### ✅ Security & Compliance

- [ ] Firestore security rules deployed and tested
- [ ] Storage rules deployed
- [ ] COPPA compliance review completed
- [ ] Privacy policy and terms of service published
- [ ] Data retention policy implemented (90 days for trials, 30 days after deletion)
- [ ] GDPR/PIPA compliance verified (data export functionality working)

### ✅ Infrastructure

- [ ] Firebase project configured (production)
- [ ] Firestore indexes created and deployed
- [ ] Cloud Functions deployed:
  - [ ] `detectLowEngagement` (scheduled: 8am KST daily)
  - [ ] `checkMilestoneAchievements` (scheduled: 9am KST daily)
  - [ ] `checkTrialExpirations` (scheduled: 1am KST daily)
  - [ ] `regenerateBrainMaps` (scheduled: 2am KST daily)
  - [ ] `checkGracePeriodExpirations` (scheduled: 9am KST daily)
  - [ ] All other Phase 1-8 functions

- [ ] Vercel project configured and deployed
- [ ] CDN and caching configured
- [ ] Error monitoring (Sentry) configured and tested

### ✅ Customer Support

- [ ] Channel Talk widget integrated and tested
- [ ] Channel Talk ALF FAQ configured (Korean):
  - [ ] FAQ 1: "체험 기간 연장이 가능한가요?"
  - [ ] FAQ 2: "비밀번호를 잊어버렸어요"
  - [ ] FAQ 3: "결제 오류가 발생했어요"
  - [ ] FAQ 4: "자녀가 로그인을 못해요"
  - [ ] FAQ 5: "PIN을 잊어버렸어요"

- [ ] Support team trained on Channel Talk
- [ ] Support SLA documented (Premium: 4hr, Trial: 24hr)

### ✅ Email & Notifications

- [ ] SendGrid templates created and tested:
  - [ ] Test results email (Korean)
  - [ ] Low engagement alert (Korean)
  - [ ] Trial expiration (Korean)
  - [ ] Payment failed reminders (Korean)
  - [ ] Subscription activated (Korean)
  - [ ] Bonus pack notification (Korean)

- [ ] Email bounce handling tested
- [ ] Email settings page functional

### ✅ Payment Integration

- [ ] Toss Payments SDK integrated and tested
- [ ] Payment webhook handlers tested
- [ ] Grace period logic tested
- [ ] Refund request flow tested
- [ ] Subscription plans configured correctly

### ✅ Accessibility (WCAG 2.1 AA)

- [ ] All interactive elements have ARIA labels
- [ ] Keyboard navigation works on all pages
- [ ] Focus indicators visible
- [ ] Screen reader tested (VoiceOver, NVDA)
- [ ] Color contrast ratios meet WCAG AA (4.5:1 for text)
- [ ] SVG rendering with ARIA labels (Brain Map)
- [ ] Form validation errors announced to screen readers

### ✅ Performance

- [ ] Lighthouse scores:
  - [ ] Performance: >90
  - [ ] Accessibility: >95
  - [ ] Best Practices: >90
  - [ ] SEO: >90

- [ ] Core Web Vitals:
  - [ ] LCP < 2.5s
  - [ ] FID < 100ms
  - [ ] CLS < 0.1

- [ ] Firestore queries use indexed fields
- [ ] Images optimized (WebP, lazy loading)
- [ ] Code splitting implemented

### ✅ Testing

- [ ] Unit tests passing (Vitest)
- [ ] E2E tests passing (Playwright) - critical flows:
  - [ ] Parent signup/login
  - [ ] Child login with PIN
  - [ ] Word learning flow
  - [ ] Mission completion
  - [ ] Payment flow
  - [ ] Dashboard data display

- [ ] Security rules tested (`tests/firestore.test.ts`)
- [ ] Manual smoke tests completed:
  - [ ] All user flows (parent, child)
  - [ ] Error handling
  - [ ] Edge cases (expired trials, failed payments)

### ✅ Content & Localization

- [ ] All Korean translations complete (`public/locales/ko/common.json`)
- [ ] English translations complete (`public/locales/en/common.json`)
- [ ] Word database seeded (minimum 100 words per level)
- [ ] Sample images and audio files uploaded

### ✅ Documentation

- [ ] README.md updated with setup instructions
- [ ] API documentation (if applicable)
- [ ] Deployment guide (`scripts/deploy.sh`)
- [ ] Support team runbook (Channel Talk, common issues)

---

## Launch Day Tasks

### Morning (Before Launch)

- [ ] Final deployment to production
- [ ] Verify all scheduled functions are running
- [ ] Test payment flow with test card
- [ ] Verify Channel Talk widget loads
- [ ] Check error monitoring dashboard (Sentry)
- [ ] Verify email delivery (send test email)

### Launch

- [ ] Announce launch (marketing channels)
- [ ] Monitor error logs in real-time
- [ ] Monitor Channel Talk for support requests
- [ ] Monitor payment processing
- [ ] Monitor server resources (Firebase, Vercel)

### Post-Launch (First 24 Hours)

- [ ] Review error logs hourly
- [ ] Respond to Channel Talk messages within SLA
- [ ] Monitor user signups and conversions
- [ ] Check scheduled functions execution logs
- [ ] Verify email delivery rates
- [ ] Monitor payment success rates

---

## Post-Launch Monitoring (First Week)

### Daily Checks

- [ ] Error rate < 1% (Sentry dashboard)
- [ ] Payment success rate > 95%
- [ ] Email delivery rate > 98%
- [ ] Scheduled functions executing successfully
- [ ] No critical security alerts

### Weekly Reviews

- [ ] User engagement metrics
- [ ] Conversion rate (trial → paid)
- [ ] Support ticket volume and response times
- [ ] Performance metrics (Lighthouse, Core Web Vitals)
- [ ] Cost analysis (Firebase, Vercel, APIs)

---

## Rollback Plan

If critical issues are discovered:

1. **Immediate Actions:**
   - [ ] Disable new signups (feature flag or maintenance mode)
   - [ ] Notify existing users via email/Channel Talk
   - [ ] Document issue in incident log

2. **Rollback Steps:**
   - [ ] Revert frontend deployment (Vercel)
   - [ ] Revert functions deployment (Firebase)
   - [ ] Restore Firestore rules from backup (if needed)

3. **Communication:**
   - [ ] Post status update (Channel Talk, email)
   - [ ] Update support team
   - [ ] Document root cause and fix

---

## Success Metrics (First Month)

- [ ] 100+ parent signups
- [ ] 35%+ trial-to-paid conversion rate
- [ ] <2% error rate
- [ ] <15 min average Channel Talk response time
- [ ] 4.5+ star rating (if app store)
- [ ] 80%+ user retention (Day 7)

---

**Last Updated:** Phase 9 Completion  
**Next Review:** Post-Launch Week 1








