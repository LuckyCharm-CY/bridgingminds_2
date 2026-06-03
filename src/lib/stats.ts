export interface AppStats {
  totalSessions: number
  totalScore: number
  bestScore: number
  streakDays: number
  lastActiveDate: string | null
  totalMinutes: number
  sessionsToday: number
  recentScores: number[]
}

const KEY = 'speakai_stats'

const DEFAULT: AppStats = {
  totalSessions: 0,
  totalScore: 0,
  bestScore: 0,
  streakDays: 0,
  lastActiveDate: null,
  totalMinutes: 0,
  sessionsToday: 0,
  recentScores: [],
}

export function loadStats(): AppStats {
  if (typeof window === 'undefined') return DEFAULT
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT
  } catch {
    return DEFAULT
  }
}

export function saveSession(score: number, durationMinutes: number): AppStats {
  const today = new Date().toISOString().slice(0, 10)
  const stats = loadStats()

  const isNewDay = stats.lastActiveDate !== today
  const isConsecutive =
    stats.lastActiveDate === new Date(Date.now() - 86400000).toISOString().slice(0, 10)

  const updated: AppStats = {
    totalSessions: stats.totalSessions + 1,
    totalScore: stats.totalScore + score,
    bestScore: Math.max(stats.bestScore, score),
    streakDays: isNewDay ? (isConsecutive || stats.streakDays === 0 ? stats.streakDays + 1 : 1) : stats.streakDays,
    lastActiveDate: today,
    totalMinutes: stats.totalMinutes + Math.round(durationMinutes),
    sessionsToday: isNewDay ? 1 : stats.sessionsToday + 1,
    recentScores: [...stats.recentScores.slice(-9), score],
  }

  localStorage.setItem(KEY, JSON.stringify(updated))
  return updated
}

export function getAvgScore(stats: AppStats): number {
  if (stats.recentScores.length === 0) return 0
  return Math.round(stats.recentScores.reduce((a, b) => a + b, 0) / stats.recentScores.length)
}
