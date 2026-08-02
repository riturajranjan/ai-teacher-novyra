export interface JourneyStep {
  id: number;
  title: string;
  status: "completed" | "current" | "locked";
}
