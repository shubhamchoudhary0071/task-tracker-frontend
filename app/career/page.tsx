'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  Ban,
  Briefcase,
  ChevronDown,
  CircleCheck,
  Clock,
  ExternalLink,
  Percent,
  Search,
  Send,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react'

import AppShell from '@/components/app-shell'
import { ApplicationsPerWeekChart, RejectionTimelineChart } from '@/components/charts/ApplicationsChart'
import { apiMessage } from '@/lib/api-error'
import {
  APPLICATION_STATUSES,
  STATUS_LABEL,
  STATUS_TONE,
  fetchApplications,
  type Application,
  type ApplicationStats,
  type ApplicationStatus,
} from '@/lib/career'
import { cn } from '@/lib/utils'

const fmt = (date: string) => (date ? format(parseISO(date), 'MMM d, yyyy') : '—')

export default function CareerPage() {
  const [applications, setApplications] = useState<Application[]>([])
  const [stats, setStats] = useState<ApplicationStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<ApplicationStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchApplications()
      setApplications(result.applications)
      setStats(result.stats)
    } catch (err) {
      setError(apiMessage(err, 'Could not load applications'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return applications.filter(
      (app) =>
        (status === 'all' || app.status === status) &&
        (!q || app.company.toLowerCase().includes(q) || app.roleRaw.toLowerCase().includes(q)),
    )
  }, [applications, query, status])

  const lastSync = useMemo(
    () => applications.reduce((max, app) => (app.lastUpdate > max ? app.lastUpdate : max), ''),
    [applications],
  )

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Career</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {stats ? `${stats.total} applications logged` : 'Job applications'}
          {lastSync ? ` · latest status update ${fmt(lastSync)}` : ''}
        </p>
      </div>

      {error ? (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-600/30 bg-rose-500/10 px-4 py-3 text-sm">
          <p>{error}</p>
          <button type="button" className="inline-flex min-h-11 items-center font-medium underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      {loading && !stats ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric icon={Briefcase} label="Total logged" value={stats.total} detail="every row in the log" />
            <Metric icon={Send} label="Submitted" value={stats.submitted} detail={`${stats.byStatus.not_submitted} not submitted`} />
            <Metric icon={XCircle} label="Rejected" value={stats.rejected} detail="closed by the company" />
            <Metric icon={Percent} label="Rejection rate" value={`${stats.rejectionRate}%`} detail={`${stats.rejected} of ${stats.submitted} submitted`} />
            <Metric icon={Clock} label="In progress" value={stats.inProgress} detail={`${stats.byStatus.applied} applied · ${stats.byStatus.viewed} viewed`} />
            <Metric icon={Zap} label="Active pipeline" value={stats.activePipeline} detail={`${stats.byStatus.assessment} assessment · ${stats.byStatus.interview} interview`} />
            <Metric icon={Trophy} label="Offers" value={stats.offers} detail="so far" />
            <Metric icon={Ban} label="Closed, no reply" value={stats.closedNoReply} detail="expired postings" />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ApplicationsPerWeekChart weekly={stats.weekly} />
            <RejectionTimelineChart weekly={stats.weekly} />
          </div>

          <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Applications</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Showing {visible.length} of {applications.length}. Notes are private to your account.
                  </p>
                </div>
                <label className="relative block sm:w-72">
                  <span className="sr-only">Search by company or role</span>
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search company or role"
                    className="min-h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
                <FilterChip label="All" count={applications.length} active={status === 'all'} onClick={() => setStatus('all')} />
                {APPLICATION_STATUSES.map((value) => (
                  <FilterChip
                    key={value}
                    label={STATUS_LABEL[value]}
                    count={stats.byStatus[value] ?? 0}
                    active={status === value}
                    onClick={() => setStatus(value)}
                  />
                ))}
              </div>
            </div>

            {applications.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">No applications yet. The Career bot syncs these daily.</p>
            ) : visible.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">No applications match these filters.</p>
            ) : (
              <div className="divide-y divide-border">
                <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_7rem_minmax(0,0.9fr)_7.5rem_6.5rem_2.75rem] gap-3 px-5 py-2 text-[11px] uppercase tracking-wide text-muted-foreground lg:grid">
                  <span>Company</span>
                  <span>Role</span>
                  <span>Applied</span>
                  <span>Source</span>
                  <span>Status</span>
                  <span>Updated</span>
                  <span className="sr-only">Details</span>
                </div>
                {visible.map((app) => {
                  const expanded = open === app._id
                  return (
                    <div key={app._id} className="px-4 py-3 lg:px-5">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_7rem_minmax(0,0.9fr)_7.5rem_6.5rem_2.75rem] lg:items-center">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium">{app.company}</span>
                            {/^https?:\/\//i.test(app.url) ? (
                              <a
                                href={app.url}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open ${app.company} posting`}
                                className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                              >
                                <ExternalLink size={13} />
                              </a>
                            ) : null}
                          </div>
                        </div>
                        <div className="lg:hidden">
                          <StatusBadge status={app.status} />
                        </div>
                        <div className="col-span-2 min-w-0 lg:col-span-1">
                          <div className="truncate text-sm" title={app.roleRaw}>{app.role}</div>
                          {app.location ? <div className="truncate text-xs text-muted-foreground">{app.location}</div> : null}
                        </div>
                        <div className="col-span-2 text-xs text-muted-foreground lg:col-span-1 lg:text-sm lg:text-foreground">
                          <span className="lg:hidden">Applied </span>
                          {fmt(app.dateApplied)}
                          <span className="lg:hidden"> · {app.source || '—'} · updated {fmt(app.lastUpdate)}</span>
                        </div>
                        <div className="hidden truncate text-sm text-muted-foreground lg:block" title={app.source}>{app.source || '—'}</div>
                        <div className="hidden lg:block">
                          <StatusBadge status={app.status} />
                        </div>
                        <div className="hidden text-sm text-muted-foreground lg:block">{fmt(app.lastUpdate)}</div>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-label={expanded ? 'Hide details' : 'Show details'}
                          onClick={() => setOpen(expanded ? null : app._id)}
                          className="col-span-2 inline-flex min-h-9 items-center gap-1 justify-self-start rounded-lg text-xs text-muted-foreground hover:text-foreground lg:col-span-1 lg:size-9 lg:justify-center lg:justify-self-end"
                        >
                          <span className="lg:sr-only">Details</span>
                          <ChevronDown size={14} className={cn('transition-transform', expanded && 'rotate-180')} />
                        </button>
                      </div>
                      {expanded ? (
                        <dl className="mt-3 grid gap-2 rounded-xl bg-muted/60 p-3 text-xs sm:grid-cols-2">
                          <div>
                            <dt className="text-muted-foreground">Status as logged</dt>
                            <dd>{app.statusRaw || '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Role as logged</dt>
                            <dd>{app.roleRaw}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-muted-foreground">Notes</dt>
                            <dd className="whitespace-pre-wrap break-words">{app.notes || 'No notes.'}</dd>
                          </div>
                        </dl>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </AppShell>
  )
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium', STATUS_TONE[status])}>
      {STATUS_LABEL[status]}
    </span>
  )
}

function FilterChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium',
        active ? 'border-ring bg-accent text-accent-foreground' : 'border-border text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
      <span className="tabular-nums opacity-70">{count}</span>
    </button>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof CircleCheck
  label: string
  value: string | number
  detail: string
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <Icon size={16} className="text-primary" />
      <div className="mt-3 text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-sm">{label}</div>
      <div className="text-xs text-muted-foreground">{detail}</div>
    </div>
  )
}
