import { Question } from "@/types/quiz";

export const question: Question = {
  id: 8,

  subject: "Physics",

  chapter: "Newton's Laws",

  difficulty: "medium",

  title: "Physics: Newton's Laws of Motion",

  description: "A block of mass m = 5kg is resting on a rough horizontal surface...",

  options: [
    {
      id: "1",
      label: "A",
      text: "18.52 N",
    },
    {
      id: "2",
      label: "B",
      text: "19.24 N",
    },
    {
      id: "3",
      label: "C",
      text: "22.10 N",
    },
    {
      id: "4",
      label: "D",
      text: "15.45 N",
    },
  ],

  correctAnswer: "2",

  selectedAnswer: "2",

  bookmarked: false,

  flagged: false,

  explanation: "",

  aiHint: "Resolve the vertical component before calculating friction.",

  marks: 4,

  timeLimit: 120,
};
