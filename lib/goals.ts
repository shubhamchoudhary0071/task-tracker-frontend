import apiClient from '@/utils/apiClient'

export type PlanStatus = 'done' | 'pending' | 'confused'

export type PlanItem = {
  id: string
  day: number
  date: string
  weekday: string
  topic: string
  type: 'study' | 'practice' | 'spaced-review' | 'timed-practice' | 'revision' | 'mock' | 'project'
  title: string
  url: string
  pattern: string
  difficulty: string
  estimatedMinutes: number
  order: number
  status: PlanStatus
  /** Last later plan day whose review slot brings this item back; null when none does. */
  lastReviewDay?: number | null
  /** When it was marked confused (ISO), and its follow-up review dates (2 and 7 days later). */
  confusedAt?: string | null
  confusedReviewDates?: string[]
  review?: {
    fromDay: number
    toDay: number
    topics: string[]
    catchUp: boolean
    types: string[]
    include: PlanStatus[]
  }
}

export type ProgressCounts = { done: number; pending: number; confused: number; total: number }

export type Goal = {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
  totalDays: number
  progress: ProgressCounts
}

export const DEFAULT_GOAL_ID = 'switch-in-2-months'

export async function fetchGoal(goalId = DEFAULT_GOAL_ID): Promise<{ goal: Goal; items: PlanItem[] }> {
  const { data } = await apiClient.get(`/task/goals/${goalId}`)
  return { goal: data?.data?.goal, items: Array.isArray(data?.data?.items) ? data.data.items : [] }
}

export type SavedItemStatus = { status: PlanStatus; confusedAt: string | null; confusedReviewDates: string[] }

export async function saveItemStatus(goalId: string, itemId: string, status: PlanStatus): Promise<SavedItemStatus> {
  const { data } = await apiClient.put(`/task/goals/${goalId}/items/${itemId}`, { status })
  return {
    status: data?.data?.status ?? status,
    confusedAt: data?.data?.confusedAt ?? null,
    confusedReviewDates: Array.isArray(data?.data?.confusedReviewDates) ? data.data.confusedReviewDates : [],
  }
}

export function countStatuses(items: PlanItem[]): ProgressCounts {
  const counts: ProgressCounts = { done: 0, pending: 0, confused: 0, total: items.length }
  for (const item of items) counts[item.status] += 1
  return counts
}

/** Questions a review slot brings back: same topic, from its day range, currently in the included statuses. */
export function reviewMatches(slot: PlanItem, items: PlanItem[]): PlanItem[] {
  const review = slot.review
  if (!review) return []
  return items.filter(
    (item) =>
      item.id !== slot.id &&
      item.day >= review.fromDay &&
      item.day <= review.toDay &&
      review.topics.includes(item.topic) &&
      review.types.includes(item.type) &&
      review.include.includes(item.status),
  )
}

/**
 * Confused items from days before `day` that no review slot brings back on `day` or later.
 * Mirrors stillConfused() in the backend goal service. Sorted by next follow-up date, then plan day.
 */
export function stillConfused(items: PlanItem[], day: number): PlanItem[] {
  return items
    .filter((item) => item.status === 'confused' && item.day < day && (item.lastReviewDay == null || item.lastReviewDay < day))
    .sort((a, b) => (a.confusedReviewDates?.[0] ?? '').localeCompare(b.confusedReviewDates?.[0] ?? '') || a.day - b.day || a.order - b.order)
}

/** Follow-up state of a confused item on a given date: the next review date, or "due" once one has passed. */
export function confusedFollowUp(item: PlanItem, onDate: string): { due: boolean; next: string | null } {
  const dates = item.confusedReviewDates ?? []
  const next = dates.find((date) => date > onDate) ?? null
  return { due: dates.some((date) => date <= onDate), next }
}

/** Which plan day "today" is, clamped to the plan, plus where today sits relative to it. */
export function planPosition(startDate: string, totalDays: number, today: string) {
  const start = Date.parse(`${startDate}T00:00:00Z`)
  const now = Date.parse(`${today}T00:00:00Z`)
  const raw = Math.floor((now - start) / 86_400_000) + 1
  if (raw < 1) return { day: 1, phase: 'before' as const, daysUntil: 1 - raw }
  if (raw > totalDays) return { day: totalDays, phase: 'after' as const, daysUntil: 0 }
  return { day: raw, phase: 'during' as const, daysUntil: 0 }
}

export const TOPIC_COLOR: Record<string, string> = {
  DSA: '#8b5cf6',
  'System Design': '#0ea5e9',
  'Node.js': '#22c55e',
  'Next.js': '#64748b',
  Postgres: '#3b82f6',
  MongoDB: '#10b981',
  JavaScript: '#eab308',
  AWS: '#f97316',
  'LLM Project': '#ec4899',
  'Mock Interview': '#ef4444',
}

export const TYPE_LABEL: Record<PlanItem['type'], string> = {
  study: 'Study',
  practice: 'Practice',
  'spaced-review': 'Spaced review',
  'timed-practice': 'Timed practice',
  revision: 'Revision',
  mock: 'Mock',
  project: 'Project',
}
