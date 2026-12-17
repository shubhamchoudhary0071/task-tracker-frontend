'use client'

import { format, parseISO } from 'date-fns'
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { ChartFrame, ChartTooltip, useChartTheme } from '@/components/charts/chart-frame'
import type { WeeklyApplications } from '@/lib/career'

function useData(weekly: WeeklyApplications[]) {
  let cumulative = 0
  return weekly.map((week) => {
    cumulative += week.rejected
    return {
      label: format(parseISO(week.week), 'MMM d'),
      Applied: week.applied,
      Rejected: week.rejected,
      Total: cumulative,
    }
  })
}

export function ApplicationsPerWeekChart({ weekly }: { weekly: WeeklyApplications[] }) {
  const theme = useChartTheme()
  const data = useData(weekly)
  return (
    <ChartFrame title="Applications per week" subtitle="Submitted applications, by week applied (Mon start)">
      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No applications yet.</p>
      ) : (
        <div className="h-56 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barSize={18} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fill: theme.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: theme.tick, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={36} />
              <Tooltip
                cursor={{ fill: theme.cursor }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <ChartTooltip label={`Week of ${label}`} rows={[{ name: 'Applied', value: Number(payload[0].value ?? 0), color: theme.line }]} />
                  ) : null
                }
              />
              <Bar dataKey="Applied" fill={theme.line} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartFrame>
  )
}

export function RejectionTimelineChart({ weekly }: { weekly: WeeklyApplications[] }) {
  const theme = useChartTheme()
  const data = useData(weekly)
  return (
    <ChartFrame
      title="Rejection timeline"
      subtitle="Rejections per week (by last status update) and running total"
      legend={
        <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
          <span>Per week</span>
          <span>Running total</span>
        </div>
      }
    >
      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No rejections yet.</p>
      ) : (
        <div className="h-56 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fill: theme.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: theme.tick, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={36} />
              <Tooltip
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <ChartTooltip
                      label={`Week of ${label}`}
                      rows={payload.map((item) => ({
                        name: item.name === 'Total' ? 'Running total' : 'This week',
                        value: Number(item.value ?? 0),
                        color: String(item.color ?? theme.tick),
                      }))}
                    />
                  ) : null
                }
              />
              <Line type="monotone" dataKey="Rejected" stroke={theme.missed} strokeWidth={2} dot={{ r: 2 }} />
              <Line type="monotone" dataKey="Total" stroke={theme.tick} strokeWidth={2} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartFrame>
  )
}
