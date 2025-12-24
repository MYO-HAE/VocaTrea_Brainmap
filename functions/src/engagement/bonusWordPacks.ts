/**
 * Bonus Word Pack Activation
 * 
 * Detects milestone achievements (Day 30, 60, 90) and activates bonus word packs
 * Phase 9: Retention Logic - Monthly Surprise Rewards
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import * as moment from 'moment-timezone';

/**
 * Bonus word pack definitions
 * Pre-curated packs for milestone rewards
 */
const BONUS_WORD_PACKS = {
  pack1: {
    packId: 'pack1',
    name: 'K-pop & Entertainment',
    description: 'K-pop과 엔터테인먼트 관련 단어 50개',
    words: 50,
    theme: 'K-pop & Entertainment',
    milestoneDay: 30,
  },
  pack2: {
    packId: 'pack2',
    name: 'Sports & Gaming',
    description: '스포츠와 게임 관련 단어 50개',
    words: 50,
    theme: 'Sports & Gaming',
    milestoneDay: 60,
  },
  pack3: {
    packId: 'pack3',
    name: 'Tech & Social Media',
    description: '기술과 소셜미디어 관련 단어 50개',
    words: 50,
    theme: 'Tech & Social Media',
    milestoneDay: 90,
  },
};

/**
 * Scheduled function: Check milestone achievements (Daily at 9am KST)
 * Activates bonus word packs for children who reach Day 30, 60, or 90
 */
export const checkMilestoneAchievements = onSchedule(
  {
    schedule: '0 9 * * *', // 9am KST daily
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    console.log('Checking milestone achievements...');

    // Get all premium children
    const children = await db
      .collection('children')
      .where('accountStatus', '==', 'premium')
      .get();

    console.log(`Checking ${children.size} premium children for milestones`);

    let packsActivated = 0;

    for (const childDoc of children.docs) {
      const childData = childDoc.data();
      const childId = childDoc.id;

      // Calculate days since account creation
      const accountCreatedAt = childData.accountCreatedAt?.toDate?.() || 
                               childData.createdAt?.toDate?.() ||
                               new Date();
      
      const daysSinceCreation = Math.floor(
        (Date.now() - accountCreatedAt.getTime()) / (24 * 60 * 60 * 1000)
      );

      // Check which milestone packs should be activated
      const activatedPacks = childData.activatedBonusPacks || [];
      
      for (const pack of Object.values(BONUS_WORD_PACKS)) {
        // Skip if already activated
        if (activatedPacks.includes(pack.packId)) {
          continue;
        }

        // Activate if milestone reached
        if (daysSinceCreation >= pack.milestoneDay) {
          try {
            await activateBonusWordPack(childId, pack.packId, pack);
            packsActivated++;

            // Mark pack as activated
            await childDoc.ref.update({
              activatedBonusPacks: [...activatedPacks, pack.packId],
              [`bonusPacks.${pack.packId}`]: {
                activatedAt: Timestamp.now(),
                milestoneDay: pack.milestoneDay,
                wordsCount: pack.words,
              },
              updatedAt: Timestamp.now(),
            });

            console.log(`Activated ${pack.name} for child ${childId} (Day ${daysSinceCreation})`);

            // Send notification email to parent about bonus pack
            const { sendLowEngagementEmail } = await import('../notifications/email');
            // Using low engagement email as template - can be customized later
            await sendLowEngagementEmail(childData.parentId, childId, 0).catch(err => {
              console.error('Failed to send bonus pack notification email:', err);
            });
          } catch (error) {
            console.error(`Failed to activate bonus pack ${pack.packId} for child ${childId}:`, error);
          }
        }
      }
    }

    console.log(`Milestone check completed: ${packsActivated} bonus packs activated`);
  }
);

/**
 * Activate a bonus word pack for a child
 * Creates word progress entries for all words in the pack
 */
async function activateBonusWordPack(
  childId: string,
  packId: string,
  pack: typeof BONUS_WORD_PACKS.pack1
): Promise<void> {
  // Get words for this pack theme
  // In production, these would be pre-curated words stored in Firestore
  // For now, we'll create a placeholder structure
  
  const packWordsRef = db.collection('bonusWordPacks').doc(packId);
  const packWordsDoc = await packWordsRef.get();

  if (!packWordsDoc.exists) {
    // Create pack structure if it doesn't exist
    // In production, these would be seeded separately
    console.log(`Bonus word pack ${packId} not found in Firestore, creating placeholder`);
    
    await packWordsRef.set({
      packId,
      name: pack.name,
      description: pack.description,
      theme: pack.theme,
      milestoneDay: pack.milestoneDay,
      words: [], // Will be populated with actual word IDs
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  }

  // Mark pack as available for child
  // The actual words will be loaded when child accesses the pack
  const childPackRef = db
    .collection('children')
    .doc(childId)
    .collection('bonusPacks')
    .doc(packId);

  await childPackRef.set({
    packId,
    activatedAt: Timestamp.now(),
    milestoneDay: pack.milestoneDay,
    wordsCount: pack.words,
    status: 'available',
    createdAt: Timestamp.now(),
  });

  console.log(`Bonus word pack ${packId} activated for child ${childId}`);
}

