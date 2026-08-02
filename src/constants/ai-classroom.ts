import { JourneyStep } from "@/types/ai-classroom";

export const journeySteps: JourneyStep[] = [
  {
    id: 1,
    title: "Introduction",
    status: "completed",
  },
  {
    id: 2,
    title: "Newton's 1st",
    status: "current",
  },
  {
    id: 3,
    title: "2nd Law",
    status: "locked",
  },
  {
    id: 4,
    title: "Practice",
    status: "locked",
  },
  {
    id: 5,
    title: "Quiz",
    status: "locked",
  },
];
