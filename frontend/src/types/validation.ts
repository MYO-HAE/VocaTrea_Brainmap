/**
 * Zod Validation Schemas
 * 
 * Form and API validation schemas for authentication and data entry
 */

import { z } from 'zod';

// Parent Signup
export const parentSignupSchema = z.object({
  email: z.string().email('유효한 이메일 주소를 입력해주세요'),
  password: z.string()
    .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
    .regex(/[A-Z]/, '비밀번호에 대문자가 포함되어야 합니다')
    .regex(/[a-z]/, '비밀번호에 소문자가 포함되어야 합니다')
    .regex(/[0-9]/, '비밀번호에 숫자가 포함되어야 합니다'),
  displayName: z.string().min(2, '이름은 최소 2자 이상이어야 합니다'),
  phoneNumber: z.string().regex(/^010-\d{4}-\d{4}$/, '올바른 전화번호 형식이 아닙니다 (010-1234-5678)'),
});

export type ParentSignupInput = z.infer<typeof parentSignupSchema>;

// Parent Login
export const parentLoginSchema = z.object({
  email: z.string().email('유효한 이메일 주소를 입력해주세요'),
  password: z.string().min(1, '비밀번호를 입력해주세요'),
});

export type ParentLoginInput = z.infer<typeof parentLoginSchema>;

// Child Creation (by parent)
export const childCreateSchema = z.object({
  username: z.string()
    .min(3, '사용자명은 최소 3자 이상이어야 합니다')
    .max(20, '사용자명은 최대 20자까지 가능합니다')
    .regex(/^[a-zA-Z0-9_]+$/, '사용자명은 영문, 숫자, 언더스코어만 사용 가능합니다'),
  displayName: z.string().min(2, '이름은 최소 2자 이상이어야 합니다'),
  gradeLevel: z.number().int().min(1).max(6, '초등학교 학년은 1-6학년입니다'),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '생년월일 형식이 올바르지 않습니다 (YYYY-MM-DD)'),
  pin: z.string()
    .length(4, 'PIN은 4자리 숫자여야 합니다')
    .regex(/^\d{4}$/, 'PIN은 숫자만 입력 가능합니다'),
});

export type ChildCreateInput = z.infer<typeof childCreateSchema>;

// Child Login
export const childLoginSchema = z.object({
  username: z.string().min(1, '사용자명을 입력해주세요'),
  pin: z.string()
    .length(4, 'PIN은 4자리 숫자여야 합니다')
    .regex(/^\d{4}$/, 'PIN은 숫자만 입력 가능합니다'),
});

export type ChildLoginInput = z.infer<typeof childLoginSchema>;

// Mission Schemas
export const speedChallengeSubmitSchema = z.object({
  missionId: z.string().min(1),
  answers: z.array(z.object({
    questionId: z.string(),
    answer: z.string(),
  })),
  durationSeconds: z.number().min(0).max(60),
});

export type SpeedChallengeSubmitInput = z.infer<typeof speedChallengeSubmitSchema>;

export const sentenceBuilderSubmitSchema = z.object({
  missionId: z.string().min(1),
  wordId: z.string().min(1),
  sentence: z.string()
    .min(5, 'Sentence must be at least 5 characters')
    .max(200, 'Sentence must be less than 200 characters'),
});

export type SentenceBuilderSubmitInput = z.infer<typeof sentenceBuilderSubmitSchema>;

export const connectionQuestSubmitSchema = z.object({
  missionId: z.string().min(1),
  chain: z.array(z.object({
    wordId: z.string(),
    word: z.string(),
    relationship: z.enum(['synonym', 'antonym', 'related']),
  })).min(2, 'Chain must have at least 2 words'),
});

export type ConnectionQuestSubmitInput = z.infer<typeof connectionQuestSubmitSchema>;

