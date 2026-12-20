export type Language = 'ko' | 'en' | 'vi';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'adaptive';

export type QuestionDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type QuestionCategory =
  | 'vocab'
  | 'grammar'
  | 'particle'
  | 'spelling'
  | 'synonym'
  | 'conversation'
  | 'idiom'
  | 'honorific';

export type CharacterId = 'nabi' | 'tori' | 'mungchi' | 'kongi';

export type SkinId = 'default' | 'hanbok' | 'school' | 'chef';

export type QuizMode = 'revival' | 'boss' | 'review' | 'practice' | 'dungeon';

export type AppView =
  | 'home'
  | 'game'
  | 'worldmap'
  | 'wrongnote'
  | 'dungeon'
  | 'report'
  | 'shop'
  | 'achievements'
  | 'mypage';

export type MasteryStatus = 'critical' | 'reviewing' | 'almost' | 'mastered';

export type ItemId = 'potion' | 'shield' | 'timeExtend' | 'hint' | 'doubleCoin';

export interface MultilingualText {
  ko: string;
  en: string;
  vi: string;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface GrammarComparisonRow {
  form: string;
  meaning: MultilingualText;
  example: string;
}

export interface QuizExample {
  ko: string;
  en: string;
  vi: string;
}

export interface QuizQuestion {
  questionId: string;
  question: string;
  promptContext?: string;
  options: QuizOption[];
  correctOptionId: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  tags: string[];
  explanation: MultilingualText;
  wrongExplanations: Record<string, MultilingualText>;
  learningTip: MultilingualText;
  examples: QuizExample[];
  comparison?: GrammarComparisonRow[];
  stageIds: string[];
}

export interface UserInventory {
  potion: number;
  shield: number;
  timeExtend: number;
  hint: number;
  doubleCoin: number;
}

export interface UserSettings {
  quizTimerEnabled: boolean;
  bgmVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  muted: boolean;
}

export interface DailyRewardTracker {
  date: string; // YYYY-MM-DD
  rewardedQuestionIds: string[];
  dailyReviewBonusClaimed: boolean;
}

export interface UserProfile {
  userId: string;
  isGuest: boolean;
  nickname: string;
  language: Language;
  difficulty: Difficulty;
  characterId: CharacterId;
  activeSkin: SkinId;
  ownedSkins: SkinId[];
  level: number;
  exp: number;
  coins: number;
  unlockedStages: string[];
  inventory: UserInventory;
  settings: UserSettings;
  onboardingComplete: boolean;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  grammarStreak: number;
  revivalSuccessCount: number;
  gameOverRetryCount: number;
  totalPlayTimeSec: number;
  defeatedDungeonMonsters: string[];
  dailyRewards: DailyRewardTracker;
  createdAt: string;
  lastLogin: string;
}

export interface AnswerHistoryEntry {
  historyId: string;
  userId: string;
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  isTimeout: boolean;
  responseTime: number; // seconds
  stageId: string;
  mode: QuizMode;
  answeredAt: string;
}

export interface ReviewProgress {
  userId: string;
  questionId: string;
  wrongCount: number;
  reviewCount: number;
  correctStreak: number;
  lastSelectedOptionId: string | null;
  lastStageId: string;
  lastWrongAt: string;
  lastReviewedAt: string | null;
  nextReviewAt: string;
  masteryStatus: MasteryStatus;
  isFavorite: boolean;
}

export interface GameHistoryEntry {
  gameId: string;
  userId: string;
  stageId: string;
  score: number;
  collectedCoins: number;
  totalCoins: number;
  revivalCount: number;
  quizTotal: number;
  quizCorrect: number;
  playTime: number; // seconds
  isCleared: boolean;
  stars: number; // 0..3
  playedAt: string;
}

export interface StageDefinition {
  id: string;
  number: string;
  name: MultilingualText;
  topic: MultilingualText;
  obstacles: MultilingualText;
  playable: boolean;
  theme: 'campus' | 'mart' | 'alley' | 'subway' | 'hospital' | 'office' | 'palace' | 'castle';
  bossName: MultilingualText;
  bossSprite: 'boss_owl' | 'boss_barcode' | 'boss_pot';
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  totalCoinsTarget: number;
  expectedTime: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: MultilingualText;
  species: MultilingualText;
  description: MultilingualText;
  accentColor: string;
}

export interface ShopItemDef {
  id: ItemId | `skin_${SkinId}`;
  kind: 'consumable' | 'skin';
  itemId?: ItemId;
  skinId?: SkinId;
  name: MultilingualText;
  effect: MultilingualText;
  price: number;
  color: string;
}

export interface AchievementDef {
  id: string;
  name: MultilingualText;
  condition: MultilingualText;
  target: number;
  badgeColor: string;
}

export interface DungeonMonsterDef {
  id: string;
  spriteKey:
    | 'dungeon_slime'
    | 'dungeon_dokkaebi'
    | 'dungeon_ghost'
    | 'dungeon_bat'
    | 'dungeon_wizard'
    | 'dungeon_dragon';
  name: MultilingualText;
  categories: QuestionCategory[];
  topicLabel: MultilingualText;
  accentColor: string;
}

export interface AppDataBundle {
  user: UserProfile;
  answerHistory: AnswerHistoryEntry[];
  reviewProgress: Record<string, ReviewProgress>;
  gameHistory: GameHistoryEntry[];
}
