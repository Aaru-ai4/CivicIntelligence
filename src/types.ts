export interface CommunityMetric {
  id: string;
  name: string;
  value: number; // base value (0-100)
  unit: string;
  description: string;
  trend: "up" | "down" | "stable";
  color: string;
}

export interface District {
  id: string;
  name: string;
  description: string;
  sustainability: number;
  mobility: number;
  safety: number;
  wellness: number;
  economicGrowth: number;
  activePrograms: string[];
  anomalies?: string[];
  population: string;
  budgetSpent: string;
}

export interface SimulationResult {
  predictedMetrics: {
    sustainability: number;
    mobility: number;
    safety: number;
    wellness: number;
    economicGrowth: number;
  };
  executiveSummary: string;
  pros: string[];
  cons: string[];
  risks: {
    risk: string;
    mitigation: string;
  }[];
  financialRoi: number; // 0-100
  socialRoi: number; // 0-100
  recommendedActions: string[];
  sdgsAligned: string[];
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  district: string;
  budget: number;
  goals: string[];
  variables: {
    citizenFeedbackWeight: number;
    implementationSpeed: "Slow" | "Medium" | "Fast";
    stakeholderInvolvement: boolean;
  };
  result?: SimulationResult;
  createdAt: string;
  status: "Draft" | "Simulated" | "Approved" | "Archived";
  comments: Comment[];
  likes: number;
}

export interface Comment {
  id: string;
  author: string;
  role: "Citizen" | "Stakeholder" | "Council Member" | "Planner";
  text: string;
  createdAt: string;
  sentiment: "positive" | "neutral" | "negative";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
