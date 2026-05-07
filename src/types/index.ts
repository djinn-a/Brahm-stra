export interface TranscriptSegment {
  text: string;
  start: number;
  duration: number;
}

export interface Transcript {
  fullText: string;
  segments: TranscriptSegment[];
  youtubeUrl?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface TestQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TestResult {
  score: number;
  total: number;
  weakTopics: string[];
  strongTopics: string[];
  recommendations: string[];
}

export interface FlashCard {
  front: string;
  back: string;
}

export interface RevisionSheet {
  title: string;
  content: string;
}

export interface ConceptMastery {
  concept: string;
  coverage_depth: number;
  clarity_score: number;
}

export interface EngagementPoint {
  minute: number;
  score: number;
}

export interface LectureAnalysis {
  concept_mastery_map: ConceptMastery[];
  weak_areas: string[];
  engagement_estimate: number;
  engagement_graph: EngagementPoint[];
  pacing_analysis: string;
  overall_rating: number;
  improvement_suggestions: string[];
}
