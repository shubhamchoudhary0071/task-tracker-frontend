import apiClient from '@/utils/apiClient'

export const APPLICATION_STATUSES = [
  'applied',
  'viewed',
  'assessment',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'expired',
  'not_submitted',
] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export type Application = {
  _id: string
  company: string
  role: string
  roleRaw: string
  location: string
  dateApplied: string
  lastUpdate: string
  source: string
  url: string
  status: ApplicationStatus
  statusRaw: string
  notes: string
}

export type WeeklyApplications = { week: string; applied: number; rejected: number }

export type ApplicationStats = {
  total: number
  submitted: number
  rejected: number
  rejectionRate: number
  inProgress: number
  activePipeline: number
  offers: number
  closedNoReply: number
  byStatus: Record<ApplicationStatus, number>
  weekly: WeeklyApplications[]
}

export async function fetchApplications(): Promise<{ applications: Application[]; stats: ApplicationStats }> {
  const { data } = await apiClient.get('/task/applications')
  return {
    applications: Array.isArray(data?.data?.applications) ? data.data.applications : [],
    stats: data?.data?.stats,
  }
}

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  viewed: 'Viewed',
  assessment: 'Assessment',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  expired: 'Expired',
  not_submitted: 'Not submitted',
}

export const STATUS_TONE: Record<ApplicationStatus, string> = {
  applied: 'border-sky-600/25 bg-sky-500/10 text-sky-800 dark:border-sky-400/25 dark:text-sky-300',
  viewed: 'border-indigo-600/25 bg-indigo-500/10 text-indigo-800 dark:border-indigo-400/25 dark:text-indigo-300',
  assessment: 'border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:text-amber-300',
  interview: 'border-violet-600/25 bg-violet-500/10 text-violet-800 dark:border-violet-400/25 dark:text-violet-300',
  offer: 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/25 dark:text-emerald-300',
  rejected: 'border-rose-600/25 bg-rose-500/10 text-rose-800 dark:border-rose-400/25 dark:text-rose-300',
  withdrawn: 'border-border bg-muted text-muted-foreground',
  expired: 'border-border bg-muted text-muted-foreground',
  not_submitted: 'border-border bg-muted text-muted-foreground',
}
