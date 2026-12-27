import type { UserStudyState } from '../types/digest';

const STORAGE_KEY = 'saifi_css_digest_study_v1';

const DEFAULT_STATE: UserStudyState = {
  readUrls: [],
  bookmarkedUrls: [],
  masteredWords: [],
  reviewWords: [],
  savedNotes: {},
  personalNotes: {},
  quizHistory: [],
  digestQueueUrls: [],
};

export function loadStudyState(): UserStudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserStudyState>;
    return {
      readUrls: Array.isArray(parsed.readUrls) ? parsed.readUrls : [],
      bookmarkedUrls: Array.isArray(parsed.bookmarkedUrls) ? parsed.bookmarkedUrls : [],
      masteredWords: Array.isArray(parsed.masteredWords) ? parsed.masteredWords : [],
      reviewWords: Array.isArray(parsed.reviewWords) ? parsed.reviewWords : [],
      savedNotes: parsed.savedNotes && typeof parsed.savedNotes === 'object' ? parsed.savedNotes : {},
      personalNotes:
        parsed.personalNotes && typeof parsed.personalNotes === 'object' ? parsed.personalNotes : {},
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
      digestQueueUrls: Array.isArray(parsed.digestQueueUrls) ? parsed.digestQueueUrls : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveStudyState(state: UserStudyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or restricted browsing context
  }
}

export const EDITORIAL_IMAGES = {
  heroDesk: '/src/assets/images/hero_broadsheet_desk_1798352413328.jpg',
  pakistanAffairs: '/src/assets/images/topic_pakistan_affairs_1798352413472.jpg',
  international: '/src/assets/images/topic_international_1798352414588.jpg',
  economyEnv: '/src/assets/images/topic_economy_env_1798352414961.jpg',
};
