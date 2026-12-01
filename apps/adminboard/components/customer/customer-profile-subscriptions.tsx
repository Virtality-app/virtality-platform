'use client'

import EmptyState from '@/components/shared/empty-state'
import { useAssignablePlanVariants } from '@virtality/react-query'
import type { AdminCustomerProfile } from '@virtality/shared/utils'
import {
  DataTableBody,
  DataTableFooter,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { createCustomerSubscriptionColumns } from './customer-subscription-columns'

type CustomerProfileSubscriptionsProps = {
  profile: AdminCustomerProfile
}

export function CustomerProfileSubscriptions({
  profile,
}: CustomerProfileSubscriptionsProps) {
  const variantsQuery = useAssignablePlanVariants()
  const columns = createCustomerSubscriptionColumns(
    variantsQuery.data?.productName,
  )
  const { table } = useResourceTable({
    tableId: 'customer-subscriptions',
    data: profile.subscriptionHistory,
    columns,
    getRowId: (subscription) => subscription.id,
  })

  return (
    <section className='grid gap-3'>
      <h3 className='text-lg font-semibold'>Subscription history</h3>
      <div>
        <DataTableBody
          table={table}
          columns={columns}
          emptyState={
            <EmptyState
              className='rounded-none border-0'
              title='No subscriptions synced.'
              description='Stripe subscriptions appear here once the customer starts one.'
            />
          }
        />
        <DataTableFooter table={table} />
      </div>
    </section>
  )
}
