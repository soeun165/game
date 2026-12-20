import { AchievementDef } from '../types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_step',
    name: { ko: '첫걸음', en: 'First Step', vi: 'Bước đầu tiên' },
    condition: { ko: '첫 번째 문제 정답', en: 'Answer 1 question correctly', vi: 'Trả lời đúng 1 câu hỏi' },
    target: 1,
    badgeColor: '#A8E6CF',
  },
  {
    id: 'revival_master',
    name: { ko: '부활의 달인', en: 'Revival Master', vi: 'Bậc thầy hồi sinh' },
    condition: { ko: '부활 퀴즈 10회 성공', en: 'Win 10 revival quizzes', vi: 'Thắng 10 câu đố hồi sinh' },
    target: 10,
    badgeColor: '#FFB5B5',
  },
  {
    id: 'grammar_genius',
    name: { ko: '문법 천재', en: 'Grammar Genius', vi: 'Thiên tài ngữ pháp' },
    condition: { ko: '문법 문제 20회 연속 정답', en: '20 grammar answers in a row', vi: 'Đúng 20 câu ngữ pháp liên tiếp' },
    target: 20,
    badgeColor: '#C8B6FF',
  },
  {
    id: 'note_conqueror',
    name: { ko: '오답 극복자', en: 'Mistake Conqueror', vi: 'Chinh phục lỗi sai' },
    condition: { ko: '오답 문제 10개 학습 완료', en: 'Master 10 reviewed wrong notes', vi: 'Thành thạo 10 câu trong sổ tay' },
    target: 10,
    badgeColor: '#FFE58A',
  },
  {
    id: 'consistency',
    name: { ko: '꾸준함의 힘', en: 'Power of Habit', vi: 'Sức mạnh kiên trì' },
    condition: { ko: '7일 연속 학습', en: '7-day study streak', vi: 'Chuỗi học tập 7 ngày' },
    target: 7,
    badgeColor: '#A8D8FF',
  },
  {
    id: 'korean_master',
    name: { ko: '한국어 마스터', en: 'Korean Master', vi: 'Bậc thầy tiếng Hàn' },
    condition: { ko: '플레이 가능한 모든 스테이지 클리어', en: 'Clear all playable stages', vi: 'Hoàn thành mọi màn có thể chơi' },
    target: 3,
    badgeColor: '#FFE58A',
  },
  {
    id: 'never_give_up',
    name: { ko: '포기하지 않는 자', en: 'Never Give Up', vi: 'Không bao giờ bỏ cuộc' },
    condition: { ko: '게임 오버 후 10회 재도전', en: 'Retry 10 times after Game Over', vi: 'Thử lại 10 lần sau khi thua' },
    target: 10,
    badgeColor: '#FFB5B5',
  },
];
