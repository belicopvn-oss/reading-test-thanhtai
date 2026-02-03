
export type PracticeType = 'matching' | 'mcq' | 'gap-fill' | 'open-cloze' | 'word-formation';

export interface Question {
  number: number;
  text: string;
  options?: {
    [key: string]: string;
  };
  sections?: string[];
  answer: string;
  clue?: string; // For word formation
}

export interface Practice {
  practiceId: string;
  title: string;
  type: PracticeType;
  passage: string | null;
  questions: Question[];
}

export interface QuizState {
  currentPracticeId: string;
  userAnswers: { [practiceId: string]: { [questionNumber: number]: string } };
  checked: { [practiceId: string]: boolean };
}
