import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import TrialRedeemCodeTable from '@/components/trial-redeem-code/trial-redeem-code-table'

export const dynamic = 'force-dynamic'

type TrialRedeemCodesPageProps = {
  /** `?search=GO-…` opens the table searched for that code. */
  searchParams?: Promise<{ search?: string }>
}

const TrialRedeemCodesPage = async ({
  searchParams,
}: TrialRedeemCodesPageProps) => {
  const search = (await searchParams)?.search ?? ''
  // Keyed, so a new `?search=` link reopens the table on that search.
  return (
    <PageContainer>
      <PageHeader
        title='Access Codes'
        description='One-time GO- codes that give Free or Trial access at sign-up. A code can carry headsets, which pass to the clinician who redeems it. Unused codes expire after a week.'
      />
      <TrialRedeemCodeTable key={search} initialSearch={search} />
    </PageContainer>
  )
}

export default TrialRedeemCodesPage
