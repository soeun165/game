import { ADVANCED_QUESTIONS } from './questionsAdvanced';
import { BEGINNER_QUESTIONS } from './questionsBeginner';
import { INTERMEDIATE_QUESTIONS } from './questionsIntermediate';
import { QuizQuestion } from '../types';

export const ALL_QUESTIONS: QuizQuestion[] = [
  ...BEGINNER_QUESTIONS,
  ...INTERMEDIATE_QUESTIONS,
  ...ADVANCED_QUESTIONS,
];

export const QUESTION_BY_ID: Record<string, QuizQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.questionId, q])
);
