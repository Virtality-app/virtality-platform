import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import GameTable from '@/components/resources/games/game-table'

export const dynamic = 'force-dynamic'

const GamesPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Games'
        description='Games physios can load on a headset from the Console. A game ships inside the headset build, so the catalog only decides which ones physios see.'
      />
      <GameTable />
    </PageContainer>
  )
}

export default GamesPage
