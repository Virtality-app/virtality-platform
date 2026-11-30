import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import TranslationsTable from '@/components/translations/translations-table'

export const dynamic = 'force-dynamic'

const TranslationsPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Translations'
        description='Console text in English and Greek. Saved edits reach the Console without a deploy. Greek drafts show until someone approves or edits them.'
      />
      <TranslationsTable />
    </PageContainer>
  )
}

export default TranslationsPage
