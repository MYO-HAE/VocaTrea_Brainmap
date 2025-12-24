/**
 * Error Translation Utilities
 * 
 * Maps Firebase and API error codes to user-friendly messages in Korean/English
 */

export interface ErrorMessage {
  en: string;
  ko: string;
}

const errorMessages: Record<string, ErrorMessage> = {
  AUTH_INVALID_CREDENTIALS: {
    en: 'Incorrect email or password. Please try again.',
    ko: '이메일 또는 비밀번호가 일치하지 않습니다.',
  },
  AUTH_ACCOUNT_LOCKED: {
    en: 'Account locked. Please ask your parent to reset your PIN.',
    ko: '계정이 잠겼습니다. 부모님께 PIN 재설정을 요청하세요.',
  },
  AUTH_USER_NOT_FOUND: {
    en: 'User not found. Please check your credentials.',
    ko: '사용자를 찾을 수 없습니다. 정보를 확인해주세요.',
  },
  AUTH_EMAIL_ALREADY_EXISTS: {
    en: 'This email is already registered.',
    ko: '이미 등록된 이메일입니다.',
  },
  AUTH_WEAK_PASSWORD: {
    en: 'Password is too weak. Please use a stronger password.',
    ko: '비밀번호가 너무 약합니다. 더 강한 비밀번호를 사용해주세요.',
  },
  NETWORK_ERROR: {
    en: 'Network error. Please check your internet connection.',
    ko: '네트워크 오류. 인터넷 연결을 확인해주세요.',
  },
  AI_SERVICE_UNAVAILABLE: {
    en: 'AI service temporarily unavailable. Please try again later.',
    ko: 'AI 평가 서비스가 일시적으로 사용 불가합니다.',
  },
  TRIAL_EXPIRED: {
    en: 'Your trial has ended. Please subscribe to continue learning.',
    ko: '무료 체험 기간이 종료되었습니다. 구독하고 계속 학습하세요.',
  },
  DAILY_LIMIT_REACHED: {
    en: 'Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!',
    ko: '일일 한도에 도달했습니다 (체험 5회/일). 프리미엄으로 업그레이드하고 무제한 AI 피드백을 받으세요!',
  },
  FIRESTORE_QUOTA_EXCEEDED: {
    en: 'Service temporarily overloaded. Please try again in a few minutes.',
    ko: '서비스가 일시적으로 과부하 상태입니다. 잠시 후 다시 시도해주세요.',
  },
};

/**
 * Translate Firebase error code to user-friendly message
 */
export function translateFirebaseError(
  error: any,
  language: 'en' | 'ko' = 'ko'
): string {
  if (!error) return errorMessages.NETWORK_ERROR[language];

  const errorCode = error.code || error.message || 'UNKNOWN_ERROR';

  // Map Firebase Auth error codes
  const errorMap: Record<string, keyof typeof errorMessages> = {
    'auth/wrong-password': 'AUTH_INVALID_CREDENTIALS',
    'auth/user-not-found': 'AUTH_USER_NOT_FOUND',
    'auth/email-already-in-use': 'AUTH_EMAIL_ALREADY_EXISTS',
    'auth/weak-password': 'AUTH_WEAK_PASSWORD',
    'auth/too-many-requests': 'AUTH_ACCOUNT_LOCKED',
    'auth/invalid-credential': 'AUTH_INVALID_CREDENTIALS',
    'auth/invalid-email': 'AUTH_INVALID_CREDENTIALS',
    'unavailable': 'NETWORK_ERROR',
    'resource-exhausted': 'FIRESTORE_QUOTA_EXCEEDED',
  };

  const messageKey = errorMap[errorCode] || 'NETWORK_ERROR';
  return errorMessages[messageKey]?.[language] || errorMessages.NETWORK_ERROR[language];
}

/**
 * Get error message by key
 */
export function getErrorMessage(key: keyof typeof errorMessages, language: 'en' | 'ko' = 'ko'): string {
  return errorMessages[key]?.[language] || errorMessages.NETWORK_ERROR[language];
}









