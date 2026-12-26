import type { LinkProps } from '@tanstack/react-router'
import type { NotificationTarget } from './notification-requests'

type PageLink = Pick<LinkProps, 'to' | 'params' | 'search'>

export function pageOf({
  kind,
  source_id,
  person_name,
  summary_day,
}: NotificationTarget): PageLink {
  const q = person_name ?? ''
  const sourceId = source_id ?? ''
  switch (kind) {
    case 'daily_summary':
      return { to: '/daily-summary', search: { day: summary_day ?? '' } }
    case 'pay_adjustment_recorded':
      return { to: '/pay-adjustments', search: { q } }
    case 'pay_adjustment_voided':
      return { to: '/pay-adjustments', search: { q, status: 'voided' } }
    case 'salary_adjustment_recorded':
      return { to: '/salary-adjustments', search: { q } }
    case 'salary_adjustment_voided':
      return { to: '/salary-adjustments', search: { q, status: 'voided' } }
    case 'wage_payment_undone':
    case 'wage_payment_voided':
      return { to: '/payroll/slips/$slipId', params: { slipId: sourceId } }
    case 'salary_payment_voided':
      return { to: '/salaries/slips/$slipId', params: { slipId: sourceId } }
    case 'problem_report_done':
      return { to: '/problem-reports/$reportId', params: { reportId: sourceId } }
  }
}
