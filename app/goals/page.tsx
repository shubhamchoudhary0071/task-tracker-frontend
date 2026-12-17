'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarCheck, ChevronLeft, ChevronRight, CircleHelp, Clock, ExternalLink, RotateCcw, Target } from 'lucide-react'
import { toast } from 'sonner'

import AppShell from '@/components/app-shell'
import StatusButton from '@/components/status-button'
import { apiMessage } from '@/lib/api-error'
import {
  DEFAULT_GOAL_ID,
  TOPIC_COLOR,
  TYPE_LABEL,
  confusedFollowUp,
  countStatuses,
  fetchGoal,
  planPosition,
  reviewMatches,
  saveItemStatus,
  stillConfused,
  type Goal,
  type PlanItem,
  type PlanStatus,
} from '@/lib/goals'
import { todayKey } from '@/lib/tasks'
import { cn } from '@/lib/utils'

const STATUSES: Array<{ value: PlanStatus; label: string }> = [
  { value: 'done', label: 'Done' },
  { value: 'pending', label: 'Pending' },
  { value: 'confused', label: 'Confused' },
]

export default function GoalsPage() {
  const [goal, setGoal] = useState<Goal | null>(null)
  const [items, setItems] = useState<PlanItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchGoal(DEFAULT_GOAL_ID)
      setGoal(result.goal)
      setItems(result.items)
    } catch (err) {
      setError(apiMessage(err, 'Could not load the study plan'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const today = todayKey()
  const position = goal ? planPosition(goal.startDate, goal.totalDays, today) : null
  const day = selectedDay ?? position?.day ?? 1

  useEffect(() => {
    const chip = stripRef.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)
    chip?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [day, goal])

  const byDay = useMemo(() => {
    const map = new Map<number, PlanItem[]>()
    for (const item of items) map.set(item.day, [...(map.get(item.day) ?? []), item])
    return map
  }, [items])

  const dayItems = byDay.get(day) ?? []
  const leftovers = useMemo(() => stillConfused(items, day), [items, day])
  const dayMinutes = dayItems.reduce((sum, item) => sum + item.estimatedMinutes, 0)
  const overall = countStatuses(items)
  const topics = useMemo(() => {
    const map = new Map<string, PlanItem[]>()
    for (const item of items) map.set(item.topic, [...(map.get(item.topic) ?? []), item])
    return Array.from(map.entries())
      .map(([topic, list]) => ({ topic, ...countStatuses(list) }))
      .sort((a, b) => b.total - a.total)
  }, [items])

  const setStatus = useCallback(
    async (item: PlanItem, status: PlanStatus) => {
      if (!goal || item.status === status) return
      const previous = item.status
      setItems((list) => list.map((entry) => (entry.id === item.id ? { ...entry, status } : entry)))
      try {
        const saved = await saveItemStatus(goal.id, item.id, status)
        setItems((list) =>
          list.map((entry) =>
            entry.id === item.id ? { ...entry, confusedAt: saved.confusedAt, confusedReviewDates: saved.confusedReviewDates } : entry,
          ),
        )
      } catch (err) {
        setItems((list) => list.map((entry) => (entry.id === item.id ? { ...entry, status: previous } : entry)))
        toast.error(apiMessage(err, 'Could not save that status'))
      }
    },
    [goal],
  )

  const totalDays = goal?.totalDays ?? 60
  const first = dayItems[0]

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Goals</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {goal ? goal.title : 'Study plan'}
            {goal ? ` · ${format(parseISO(goal.startDate), 'MMM d')} – ${format(parseISO(goal.endDate), 'MMM d, yyyy')}` : ''}
          </p>
        </div>
        {position ? (
          <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
            {position.phase === 'before'
              ? `Starts in ${position.daysUntil} day${position.daysUntil === 1 ? '' : 's'}`
              : position.phase === 'after'
                ? 'Plan finished · showing the last day'
                : `Today is day ${position.day} of ${totalDays}`}
          </div>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-600/30 bg-rose-500/10 px-4 py-3 text-sm">
          <p>{error}</p>
          <button type="button" className="inline-flex min-h-11 items-center font-medium underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      {loading && !goal ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-2xl border border-border bg-card" />
          <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      ) : goal ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-4">
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="Previous day"
                  disabled={day <= 1}
                  onClick={() => setSelectedDay(Math.max(1, day - 1))}
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-border disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="min-w-0 text-center">
                  <div className="text-lg font-semibold">Day {day}</div>
                  <div className="text-xs text-muted-foreground">
                    {first ? format(parseISO(first.date), 'EEEE, MMM d') : ''}
                    {first && first.date === today ? ' · Today' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Next day"
                  disabled={day >= totalDays}
                  onClick={() => setSelectedDay(Math.min(totalDays, day + 1))}
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-border disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div ref={stripRef} className="mt-4 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Plan days">
                {Array.from({ length: totalDays }, (_, index) => index + 1).map((value) => {
                  const list = byDay.get(value) ?? []
                  const counts = countStatuses(list)
                  const complete = counts.total > 0 && counts.done === counts.total
                  const isToday = position?.phase === 'during' && position.day === value
                  return (
                    <button
                      key={value}
                      type="button"
                      data-day={value}
                      aria-pressed={value === day}
                      aria-label={`Day ${value}${isToday ? ', today' : ''}`}
                      onClick={() => setSelectedDay(value)}
                      className={cn(
                        'relative inline-flex min-h-11 min-w-11 shrink-0 flex-col items-center justify-center rounded-lg border text-xs font-medium tabular-nums',
                        value === day
                          ? 'border-ring bg-accent text-accent-foreground'
                          : complete
                            ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                            : 'border-border text-muted-foreground hover:text-foreground',
                        isToday && value !== day && 'ring-2 ring-primary/60',
                      )}
                    >
                      {value}
                      {counts.confused > 0 ? <span className="absolute right-1 top-1 size-1.5 rounded-full bg-amber-500" /> : null}
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} /> {dayMinutes} min planned
                </span>
                <span>{dayItems.length} items</span>
                <span>{countStatuses(dayItems).done} done</span>
                {position && position.phase === 'during' && day !== position.day ? (
                  <button type="button" onClick={() => setSelectedDay(null)} className="inline-flex min-h-9 items-center gap-1 font-medium text-foreground underline">
                    <CalendarCheck size={13} /> Jump to today
                  </button>
                ) : null}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-5">
                <h2 className="text-sm font-semibold">Day {day} plan</h2>
                <span className="text-xs text-muted-foreground">Total {dayMinutes} min</span>
              </div>
              <ul className="divide-y divide-border">
                {dayItems.map((item) => (
                  <li key={item.id} className="px-4 py-4 sm:px-5">
                    <PlanRow item={item} onStatus={setStatus} />
                    {item.review ? <ReviewSlot slot={item} items={items} onStatus={setStatus} /> : null}
                  </li>
                ))}
              </ul>
            </section>

            {leftovers.length ? (
              <StillConfused items={leftovers} onDate={first?.date ?? today} onStatus={setStatus} />
            ) : null}
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Target size={16} className="text-primary" />
                <h2 className="text-sm font-semibold">Overall progress</h2>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{goal.description}</p>
              <div className="mt-4 text-2xl font-semibold tabular-nums">
                {overall.total ? Math.round((overall.done / overall.total) * 100) : 0}%
              </div>
              <ProgressBar counts={overall} />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <Count label="Done" value={overall.done} tone="text-emerald-700 dark:text-emerald-300" />
                <Count label="Pending" value={overall.pending} tone="text-muted-foreground" />
                <Count label="Confused" value={overall.confused} tone="text-amber-800 dark:text-amber-300" />
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-sm font-semibold">By topic</h2>
              <ul className="mt-3 space-y-3">
                {topics.map((topic) => (
                  <li key={topic.topic}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ backgroundColor: TOPIC_COLOR[topic.topic] ?? '#a8a29e' }} />
                        {topic.topic}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {topic.done}/{topic.total}
                        {topic.confused ? ` · ${topic.confused} confused` : ''}
                      </span>
                    </div>
                    <ProgressBar counts={topic} slim />
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      ) : null}
    </AppShell>
  )
}

function PlanRow({ item, onStatus, compact }: { item: PlanItem; onStatus: (item: PlanItem, status: PlanStatus) => void; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 font-medium"
            style={{ borderColor: `${TOPIC_COLOR[item.topic] ?? '#a8a29e'}55` }}
          >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: TOPIC_COLOR[item.topic] ?? '#a8a29e' }} />
            {item.topic}
          </span>
          <span className="text-muted-foreground">{TYPE_LABEL[item.type] ?? item.type}</span>
          {compact ? <span className="text-muted-foreground">· Day {item.day}</span> : null}
          {item.status === 'confused' ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-800 dark:text-amber-300">Confused</span>
          ) : null}
        </div>
        <div className={cn('mt-1.5 text-sm font-medium', item.status === 'done' && 'text-muted-foreground line-through decoration-1')}>
          {item.url ? (
            <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 hover:underline">
              {item.title}
              <ExternalLink size={12} className="mt-1 shrink-0 text-muted-foreground" />
            </a>
          ) : (
            item.title
          )}
        </div>
        {!compact ? (
          <div className="mt-1 text-xs text-muted-foreground">
            {[item.pattern, item.difficulty, `${item.estimatedMinutes} min`].filter(Boolean).join(' · ')}
          </div>
        ) : null}
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-1.5 md:w-64" role="group" aria-label={`Status for ${item.title}`}>
        {STATUSES.map((option) => (
          <StatusButton key={option.value} label={option.label} pressed={item.status === option.value} onClick={() => onStatus(item, option.value)} />
        ))}
      </div>
    </div>
  )
}

function ReviewSlot({ slot, items, onStatus }: { slot: PlanItem; items: PlanItem[]; onStatus: (item: PlanItem, status: PlanStatus) => void }) {
  const review = slot.review!
  const matches = reviewMatches(slot, items)
  const range = review.fromDay === review.toDay ? `Day ${review.fromDay}` : `Days ${review.fromDay}-${review.toDay}`
  const what = review.include.includes('pending') ? 'pending or confused' : 'marked confused'
  return (
    <div className="mt-3 rounded-xl border border-dashed border-border bg-muted/40 p-3">
      <div className="flex items-center gap-1.5 text-xs font-medium">
        <RotateCcw size={13} className="text-primary" />
        {review.catchUp ? 'Catch-up' : 'Back for review'}: {review.catchUp ? 'stack and system design' : review.topics.join(', ')} items {what} from {range}
      </div>
      {matches.length === 0 ? (
        <p className="mt-1.5 text-xs text-muted-foreground">Review slot is clear. Nothing {what} from {range}.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {matches.map((item) => (
            <li key={item.id} className="rounded-lg bg-card p-3">
              <PlanRow item={item} onStatus={onStatus} compact />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StillConfused({ items, onDate, onStatus }: { items: PlanItem[]; onDate: string; onStatus: (item: PlanItem, status: PlanStatus) => void }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-amber-600/30 bg-card" aria-labelledby="still-confused-heading">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-4 sm:px-5">
        <h2 id="still-confused-heading" className="flex items-center gap-1.5 text-sm font-semibold">
          <CircleHelp size={15} className="text-amber-600" /> Still confused
        </h2>
        <span className="text-xs text-muted-foreground">
          {items.length} from earlier days · no review slot left
        </span>
      </div>
      <ul className="divide-y divide-border">
        {items.map((item) => {
          const followUp = confusedFollowUp(item, onDate)
          return (
            <li key={item.id} className="px-4 py-4 sm:px-5">
              <PlanRow item={item} onStatus={onStatus} compact />
              <p className="mt-2 text-xs text-muted-foreground">
                {followUp.due ? <span className="mr-1.5 rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-800 dark:text-amber-300">Review due</span> : null}
                {item.confusedAt ? `Marked confused ${format(parseISO(item.confusedAt), 'MMM d')}` : 'Marked confused'}
                {followUp.next ? ` · next review ${format(parseISO(followUp.next), 'MMM d')}` : ''}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ProgressBar({ counts, slim }: { counts: { done: number; confused: number; total: number }; slim?: boolean }) {
  const pct = (value: number) => (counts.total ? (value / counts.total) * 100 : 0)
  return (
    <div className={cn('mt-2 flex overflow-hidden rounded-full bg-muted', slim ? 'h-1.5' : 'h-2')}>
      <div className="h-full bg-emerald-500" style={{ width: `${pct(counts.done)}%` }} />
      <div className="h-full bg-amber-500" style={{ width: `${pct(counts.confused)}%` }} />
    </div>
  )
}

function Count({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl bg-muted/60 px-2 py-2">
      <div className={cn('text-base font-semibold tabular-nums', tone)}>{value}</div>
      <div className="text-muted-foreground">{label}</div>
    </div>
  )
}
