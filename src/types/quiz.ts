export type Difficulty = "easy" | "medium" | "hard";

export interface Option {
  id: string;
  label: "A" | "B" | "C" | "D";
  text: string;
}

export interface Question {
  id: number;
  subject: string;
  chapter: string;
  difficulty: Difficulty;

  title: string;

  description: string;

  options: Option[];

  correctAnswer: string;

  selectedAnswer?: string;

  bookmarked?: boolean;

  flagged?: boolean;

  image?: string;

  explanation?: string;

  aiHint?: string;

  timeLimit: number;

  marks: number;
}
