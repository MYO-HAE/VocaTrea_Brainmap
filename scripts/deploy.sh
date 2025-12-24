#!/bin/bash

# BrainMap Vocab Deployment Script
# Phase 9: Launch Preparation
# 
# This script handles deployment to Firebase (functions + hosting)
# and Vercel (frontend)

set -e  # Exit on error

echo "🚀 Starting BrainMap Vocab deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env files exist
if [ ! -f "frontend/.env.local" ]; then
  echo -e "${YELLOW}⚠️  Warning: frontend/.env.local not found${NC}"
  echo "   Please ensure environment variables are configured"
fi

if [ ! -f "functions/.env" ]; then
  echo -e "${YELLOW}⚠️  Warning: functions/.env not found${NC}"
  echo "   Please ensure environment variables are configured"
fi

# Step 1: Build frontend
echo -e "\n${GREEN}📦 Building frontend...${NC}"
cd frontend
npm run build
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Frontend build failed${NC}"
  exit 1
fi
cd ..

# Step 2: Build functions
echo -e "\n${GREEN}📦 Building Cloud Functions...${NC}"
cd functions
npm run build
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Functions build failed${NC}"
  exit 1
fi
cd ..

# Step 3: Deploy Firestore rules and indexes
echo -e "\n${GREEN}📋 Deploying Firestore rules and indexes...${NC}"
firebase deploy --only firestore:rules,firestore:indexes
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Firestore deployment failed${NC}"
  exit 1
fi

# Step 4: Deploy Cloud Functions
echo -e "\n${GREEN}☁️  Deploying Cloud Functions...${NC}"
firebase deploy --only functions
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Functions deployment failed${NC}"
  exit 1
fi

# Step 5: Deploy frontend to Vercel (if vercel CLI is available)
if command -v vercel &> /dev/null; then
  echo -e "\n${GREEN}🌐 Deploying frontend to Vercel...${NC}"
  cd frontend
  vercel --prod
  if [ $? -ne 0 ]; then
    echo -e "${YELLOW}⚠️  Vercel deployment failed or skipped${NC}"
  fi
  cd ..
else
  echo -e "\n${YELLOW}⚠️  Vercel CLI not found. Skipping frontend deployment.${NC}"
  echo "   Please deploy manually: cd frontend && vercel --prod"
fi

# Step 6: Run post-deployment checks
echo -e "\n${GREEN}✅ Running post-deployment checks...${NC}"

# Check if functions are deployed
echo "   Checking Cloud Functions..."
firebase functions:list | grep -q "detectLowEngagement" && echo "   ✓ Low engagement function deployed" || echo "   ⚠️  Low engagement function not found"
firebase functions:list | grep -q "checkMilestoneAchievements" && echo "   ✓ Milestone check function deployed" || echo "   ⚠️  Milestone check function not found"

echo -e "\n${GREEN}🎉 Deployment completed!${NC}"
echo ""
echo "Next steps:"
echo "  1. Verify functions are running: firebase functions:log"
echo "  2. Test Channel Talk widget on dashboard"
echo "  3. Run accessibility audit: npm run test:a11y (if configured)"
echo "  4. Monitor error logs: firebase functions:log --only errors"








