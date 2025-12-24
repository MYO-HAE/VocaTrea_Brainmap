/**
 * Test Question Generator
 * 
 * Generates 50 questions for monthly Big 3 benchmark test:
 * - 25 multiple-choice (match word to definition)
 * - 15 sentence completion (choose correct word for context)
 * - 10 synonym/antonym matching
 */

import { db } from '../config/firebase';
import { Word } from '../types';

/**
 * Generate test questions based on child's learned words
 */
export async function generateTestQuestions(
  childId: string,
  level: number,
  learnedWordIds: string[]
): Promise<any[]> {
  // Get word documents
  const wordDocs = await Promise.all(
    learnedWordIds.map(id => db.collection('words').doc(id).get())
  );

  const words: Word[] = wordDocs
    .filter(doc => doc.exists)
    .map(doc => ({ wordId: doc.id, ...doc.data() } as Word))
    .filter(word => word.level === level); // Filter by child's current level

  if (words.length < 50) {
    // If not enough words at current level, include words from lower levels
    const allWordDocs = await Promise.all(
      learnedWordIds.map(id => db.collection('words').doc(id).get())
    );
    const allWords: Word[] = allWordDocs
      .filter(doc => doc.exists)
      .map(doc => ({ wordId: doc.id, ...doc.data() } as Word));
    
    words.push(...allWords.filter(w => !words.find(ew => ew.wordId === w.wordId)));
  }

  // Shuffle words
  const shuffled = words.sort(() => Math.random() - 0.5);
  const selectedWords = shuffled.slice(0, 50);

  const questions: any[] = [];

  // Generate 25 multiple-choice questions
  for (let i = 0; i < 25 && i < selectedWords.length; i++) {
    const word = selectedWords[i];
    
    // Get 3 random distractors
    const distractors = shuffled
      .filter(w => w.wordId !== word.wordId)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(w => w.definitionEn);

    // Combine correct answer with distractors and shuffle
    const options = [word.definitionEn, ...distractors].sort(
      () => Math.random() - 0.5
    );

    questions.push({
      questionId: `q${i + 1}`,
      wordId: word.wordId,
      type: 'multiple_choice',
      question: `What is the definition of "${word.lemma}"?`,
      options,
      correctAnswer: word.definitionEn,
    });
  }

  // Generate 15 sentence completion questions
  const remainingWords = selectedWords.slice(25);
  for (let i = 0; i < 15 && i < remainingWords.length; i++) {
    const word = remainingWords[i];
    
    // Create sentence with blank
    const exampleSentence = word.exampleSentences?.[0] || `The ${word.lemma} was important.`;
    const sentenceWithBlank = exampleSentence.replace(
      new RegExp(word.lemma, 'gi'),
      '______'
    );

    // Get 3 random distractors
    const distractors = shuffled
      .filter(w => w.wordId !== word.wordId)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(w => w.lemma);

    // Combine correct answer with distractors and shuffle
    const options = [word.lemma, ...distractors].sort(
      () => Math.random() - 0.5
    );

    questions.push({
      questionId: `q${26 + i}`,
      wordId: word.wordId,
      type: 'sentence_completion',
      question: `Complete the sentence: ${sentenceWithBlank}`,
      options,
      correctAnswer: word.lemma,
    });
  }

  // Generate 10 synonym/antonym matching questions
  const finalWords = selectedWords.slice(40);
  for (let i = 0; i < 10 && i < finalWords.length; i++) {
    const word = finalWords[i];
    
    // Use synonyms if available, otherwise use antonyms
    const relationships = word.synonyms && word.synonyms.length > 0
      ? word.synonyms.slice(0, 3)
      : word.antonyms?.slice(0, 3) || [];

    if (relationships.length === 0) {
      // If no synonyms/antonyms, create a simple matching question
      const distractors = shuffled
        .filter(w => w.wordId !== word.wordId)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(w => w.lemma);

      questions.push({
        questionId: `q${41 + i}`,
        wordId: word.wordId,
        type: 'synonym_antonym',
        question: `Which word is most similar to "${word.lemma}"?`,
        options: [word.lemma, ...distractors].sort(() => Math.random() - 0.5),
        correctAnswer: word.lemma,
      });
    } else {
      // Get actual synonym/antonym words from database
      const relationshipWords = await Promise.all(
        relationships.map(async (rel: string) => {
          const wordDoc = await db.collection('words')
            .where('lemma', '==', rel)
            .limit(1)
            .get();
          return wordDoc.empty ? null : wordDoc.docs[0].data().lemma;
        })
      );

      const validRelationships = relationshipWords.filter(Boolean);
      const distractors = shuffled
        .filter(w => w.wordId !== word.wordId && !validRelationships.includes(w.lemma))
        .sort(() => Math.random() - 0.5)
        .slice(0, 3 - validRelationships.length)
        .map(w => w.lemma);

      const options = [validRelationships[0] || word.lemma, ...distractors].sort(
        () => Math.random() - 0.5
      );

      questions.push({
        questionId: `q${41 + i}`,
        wordId: word.wordId,
        type: 'synonym_antonym',
        question: `Which word is most similar to "${word.lemma}"?`,
        options,
        correctAnswer: validRelationships[0] || word.lemma,
      });
    }
  }

  return questions;
}









