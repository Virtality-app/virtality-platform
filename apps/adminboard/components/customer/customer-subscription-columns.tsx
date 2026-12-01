'use client'

import {
  formatCustomerPlanLabel,
  formatCustomerSubscriptionDate,
} from '@/lib/admin-customer-display'
import type { ColumnDef } from '@tanstack/react-table'
import type { AdminCustomerSubscriptionHistoryItem } from '@virtality/shared/utils'
import startCase from 'lodash.startcase'

export const createCustomerSubscriptionColumns = (
  productName: string | undefined,
): ColumnDef<AdminCustomerSubscriptionHistoryItem>[] => [
  {
    id: 'plan',
    header: 'Plan',
    accessorFn: (subscription) =>
      formatCustomerPlanLabel(subscription.plan, productName),
  },
  {
    id: 'status',
    header: 'Status',
    accessorFn: (subscription) => startCase(subscription.status),
  },
  {
    id: 'interval',
    header: 'Interval',
    accessorFn: (subscription) => subscription.billingInterval ?? '-',
  },
  {
    id: 'trialEnd',
    header: 'Trial end',
    accessorFn: (subscription) =>
      formatCustomerSubscriptionDate(subscription.trialEnd),
  },
  {
    id: 'periodEnd',
    header: 'Period end',
    accessorFn: (subscription) =>
      formatCustomerSubscriptionDate(subscription.periodEnd),
  },
  {
    id: 'stripeSubscription',
    header: 'Stripe sub',
    accessorFn: (subscription) => subscription.stripeSubscriptionId ?? '-',
    meta: { cellClassName: 'font-mono text-xs' },
  },
]
