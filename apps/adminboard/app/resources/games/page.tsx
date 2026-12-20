import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import GamesWorkspace from '@/components/resources/games/games-workspace'

export const dynamic = 'force-dynamic'

const GamesPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Games'
        description='Games physios can load on a headset from the Console, and the guide videos that walk them through it. A game ships inside the headset build, so the catalog only decides which ones physios see.'
      />
      <GamesWorkspace />
    </PageContainer>
  )
}

export default GamesPage
