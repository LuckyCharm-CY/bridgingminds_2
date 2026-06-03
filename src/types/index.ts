// ─── Scenario / Simulation ───────────────────────────────────────────────────

export type ScenarioType =
  | 'job_interview'
  | 'angry_customer'
  | 'university_professor'
  | 'debate_opponent'
  | 'networking'
  | 'presentation'

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Scenario {
  id: string
  type: ScenarioType
  title: string
  description: string
  difficulty: Difficulty
  aiPersona: AIPersona
  contextPrompt: string
}

export interface AIPersona {
  name: string
  role: string
  personality: string
  communicationStyle: string
  triggers: string[]
}

// ─── Speech & Scoring ────────────────────────────────────────────────────────

export interface SpeechScore {
  clarity: number        // 0–100
  confidence: number     // 0–100
  persuasion: number     // 0–100
  emotionalTone: number  // 0–100
  fillerWords: number    // 0–100 (higher = fewer fillers = better)
  overall: number        // weighted average
  feedback: string
  fillerWordsList: string[]
  wordCount: number
  wordsPerMinute: number
  // Spin challenge specific
  contentSummary?: string   // 1–2 sentence summary of what the user actually covered
  suggestions?: string[]    // 3–5 bullet points: things they could have mentioned
}

export interface SpeechSession {
  id: string
  userId: string
  scenarioType: ScenarioType | 'spin_challenge' | 'debate'
  transcript: string
  score: SpeechScore
  emotionData?: EmotionSnapshot[]
  durationMs: number
  createdAt: string
}

// ─── Emotion Detection ───────────────────────────────────────────────────────

export type EmotionLabel =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'fearful'
  | 'disgusted'
  | 'surprised'
  | 'confident'
  | 'nervous'

export interface EmotionSnapshot {
  timestamp: number
  dominant: EmotionLabel
  scores: Record<EmotionLabel, number>
  voicePitch?: number
  speechRate?: number
}

export interface EmotionAnalysis {
  snapshots: EmotionSnapshot[]
  dominantOverall: EmotionLabel
  averageConfidence: number
  nervousnessLevel: number  // 0–100
  energyLevel: number       // 0–100
}

// ─── Spin Challenge ──────────────────────────────────────────────────────────

export interface SpinTopic {
  id: string
  text: string
  category: 'opinion' | 'persuasion' | 'creative' | 'factual' | 'personal'
  difficulty: Difficulty
}

export interface SpinChallengeSession {
  id: string
  topic: SpinTopic
  durationSeconds: number
  transcript: string
  score?: SpeechScore
  completedAt?: string
}

// ─── Debate Arena ────────────────────────────────────────────────────────────

export type DebateStatus = 'waiting' | 'matched' | 'in_progress' | 'completed'
export type DebateSide = 'for' | 'against'

export interface DebateRoom {
  id: string
  topic: string
  status: DebateStatus
  participants: DebateParticipant[]
  rounds: DebateRound[]
  createdAt: string
  endsAt?: string
}

export interface DebateParticipant {
  userId: string
  username: string
  side: DebateSide
  score: number
  isAI: boolean
}

export interface DebateRound {
  roundNumber: number
  speakerId: string
  transcript: string
  score?: SpeechScore
  durationMs: number
}

export interface LeaderboardEntry {
  rank: number
  userId: string
  username: string
  totalScore: number
  debates: number
  wins: number
  winRate: number
  avgScore: number
}

// ─── User / Session ──────────────────────────────────────────────────────────

export interface UserProfile {
  id: string
  email: string
  username: string
  avatarUrl?: string
  level: number
  totalXp: number
  streakDays: number
  createdAt: string
}

export interface UserStats {
  totalSessions: number
  avgOverallScore: number
  bestScore: number
  totalMinutesPracticed: number
  scenariosCompleted: Record<ScenarioType, number>
  spinChallengesCompleted: number
  debatesWon: number
  recentSessions: SpeechSession[]
}

// ─── API Responses ───────────────────────────────────────────────────────────

export interface APIResponse<T = unknown> {
  data?: T
  error?: string
  message?: string
}

export interface AIResponsePayload {
  message: string
  emotion: EmotionLabel
  difficulty: Difficulty
  followUpQuestions?: string[]
}
