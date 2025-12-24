/**
 * Seed Words to Firestore
 * 
 * Seeds 10 sample words with full Frayer Model fields for Phase 3 testing.
 * Run this as a Cloud Function or one-time script.
 */

import { collection, doc, Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';

// Note: wordId is included in the data object, not as document ID
// The document ID will be the wordId value

/**
 * Sample words data matching the Word schema from PRD
 */
const sampleWords = [
  {
    wordId: 'word_001',
    lemma: 'abundant',
    cefr: 'B2',
    level: 2,
    definitionEn: 'Existing or available in large quantities; plentiful.',
    definitionKo: '풍부한, 많은',
    exampleSentences: [
      'The forest has abundant wildlife, including deer, rabbits, and birds.',
      'She has abundant energy for outdoor activities like hiking and cycling.',
      'The restaurant serves abundant portions that can easily feed two people.',
    ],
    nonExamples: [
      'The desert has scarce water resources. (opposite: scarce)',
      'Food was limited during the drought. (opposite: limited)',
      'Supplies are rare in this remote area. (opposite: rare)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/abundant_forest_wildlife.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/abundant_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency', 'Gifted entrance', 'SAT word'],
    difficulty: 'intermediate',
    frequency: 1850,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_002',
    lemma: 'analyze',
    cefr: 'B2',
    level: 2,
    definitionEn: 'To examine something in detail to understand it better.',
    definitionKo: '분석하다, 검토하다',
    exampleSentences: [
      'Scientists analyze data to find patterns and make discoveries.',
      'Students need to analyze the story to understand its deeper meaning.',
      'The detective will analyze the evidence to solve the mystery.',
    ],
    nonExamples: [
      'She quickly glanced at the paper. (opposite: superficial look)',
      'He ignored the problem completely. (opposite: ignore)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/analyze_microscope.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/analyze_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency', 'Science vocabulary'],
    difficulty: 'intermediate',
    frequency: 1200,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_003',
    lemma: 'ancient',
    cefr: 'B1',
    level: 2,
    definitionEn: 'Very old; belonging to a time long ago in history.',
    definitionKo: '고대의, 오래된',
    exampleSentences: [
      'The ancient pyramids of Egypt are thousands of years old.',
      'Archaeologists study ancient civilizations to learn about the past.',
      'This ancient tree has been standing for over 500 years.',
    ],
    nonExamples: [
      'The new building was just completed. (opposite: new)',
      'Modern technology changes quickly. (opposite: modern)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/ancient_pyramids.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/ancient_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Social Studies',
    tags: ['Big 3 frequency', 'History vocabulary'],
    difficulty: 'intermediate',
    frequency: 2100,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_004',
    lemma: 'appreciate',
    cefr: 'B2',
    level: 2,
    definitionEn: 'To recognize the value or importance of something; to be grateful for.',
    definitionKo: '감사하다, 인정하다, 가치를 알다',
    exampleSentences: [
      'I appreciate your help with my homework.',
      'She learned to appreciate classical music after taking piano lessons.',
      'We should appreciate the beauty of nature around us.',
    ],
    nonExamples: [
      'He took everything for granted. (opposite: take for granted)',
      'She ignored the gift completely. (opposite: ignore)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/appreciate_thanks.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/appreciate_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency'],
    difficulty: 'intermediate',
    frequency: 1500,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_005',
    lemma: 'approach',
    cefr: 'B2',
    level: 2,
    definitionEn: 'To come near or nearer to something; a way of dealing with a situation.',
    definitionKo: '접근하다, 다가가다; 접근 방법',
    exampleSentences: [
      'The cat slowly approached the bird feeder.',
      'We need a different approach to solve this problem.',
      'As winter approaches, the days get shorter.',
    ],
    nonExamples: [
      'She walked away from the building. (opposite: move away)',
      'They avoided the difficult question. (opposite: avoid)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/approach_path.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/approach_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency'],
    difficulty: 'intermediate',
    frequency: 800,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_006',
    lemma: 'benefit',
    cefr: 'B2',
    level: 2,
    definitionEn: 'An advantage or help received from something; to gain an advantage.',
    definitionKo: '이익, 혜택; 이익을 얻다',
    exampleSentences: [
      'Exercise has many health benefits, like stronger muscles.',
      'Students benefit from reading books every day.',
      'The new policy will benefit all families in the community.',
    ],
    nonExamples: [
      'The change caused many problems. (opposite: cause problems)',
      'She suffered from the decision. (opposite: suffer)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/benefit_health.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/benefit_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency'],
    difficulty: 'intermediate',
    frequency: 1100,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_007',
    lemma: 'challenge',
    cefr: 'B2',
    level: 2,
    definitionEn: 'A difficult task or problem; to invite someone to compete.',
    definitionKo: '도전, 과제; 도전하다',
    exampleSentences: [
      'Learning a new language is a fun challenge.',
      'The math problem was a real challenge for the students.',
      'She challenged her friend to a race.',
    ],
    nonExamples: [
      'The easy task took only five minutes. (opposite: easy task)',
      'He gave up without trying. (opposite: give up)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/challenge_mountain.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/challenge_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency', 'Gifted entrance'],
    difficulty: 'intermediate',
    frequency: 900,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_008',
    lemma: 'compare',
    cefr: 'B1',
    level: 2,
    definitionEn: 'To examine two or more things to find similarities and differences.',
    definitionKo: '비교하다',
    exampleSentences: [
      'Let\'s compare these two books to see which one is better.',
      'Scientists compare data from different experiments.',
      'It\'s helpful to compare prices before buying something.',
    ],
    nonExamples: [
      'She looked at only one option. (opposite: single view)',
      'He ignored the differences completely. (opposite: ignore)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/compare_balance.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/compare_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency'],
    difficulty: 'intermediate',
    frequency: 700,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_009',
    lemma: 'conclude',
    cefr: 'B2',
    level: 2,
    definitionEn: 'To reach a decision or judgment; to end something.',
    definitionKo: '결론을 내리다, 끝내다',
    exampleSentences: [
      'After studying the evidence, the detective concluded that the suspect was innocent.',
      'The meeting will conclude at 3 PM.',
      'Scientists conclude that exercise is important for health.',
    ],
    nonExamples: [
      'The investigation is just beginning. (opposite: begin)',
      'She started the presentation. (opposite: start)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/conclude_finish.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/conclude_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency'],
    difficulty: 'intermediate',
    frequency: 1300,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    wordId: 'word_010',
    lemma: 'consider',
    cefr: 'B2',
    level: 2,
    definitionEn: 'To think carefully about something before making a decision.',
    definitionKo: '고려하다, 생각하다',
    exampleSentences: [
      'Please consider all options before choosing a school.',
      'The teacher will consider your request for extra help.',
      'We need to consider the weather before planning the picnic.',
    ],
    nonExamples: [
      'He made a quick decision without thinking. (opposite: decide quickly)',
      'She ignored the suggestion completely. (opposite: ignore)',
    ],
    visualUrl: 'https://res.cloudinary.com/brainmap/image/upload/w_400,h_300,c_fill,q_auto,f_auto/words/consider_think.jpg',
    audioUrl: 'https://storage.googleapis.com/brainmap-audio/consider_en-US-Standard-F.mp3',
    audioProvider: 'google_tts',
    themeCluster: 'Academic Vocabulary',
    tags: ['Big 3 frequency'],
    difficulty: 'intermediate',
    frequency: 600,
    curationStatus: 'approved' as const,
    reviewedBy: 'reviewer_system',
    reviewedAt: Timestamp.now(),
    schemaVersion: 2,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
];

/**
 * Seed words to Firestore
 * This can be called as a Cloud Function or run as a one-time script
 */
export async function seedWords() {
  const batch = db.batch();
  const wordsRef = collection(db, 'words');

  for (const word of sampleWords) {
    const wordRef = doc(wordsRef, word.wordId);
    batch.set(wordRef, word);
  }

  await batch.commit();
  console.log(`Seeded ${sampleWords.length} words to Firestore`);
  return { success: true, count: sampleWords.length };
}

// If running as a script (not Cloud Function)
if (require.main === module) {
  seedWords()
    .then(() => {
      console.log('Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}

