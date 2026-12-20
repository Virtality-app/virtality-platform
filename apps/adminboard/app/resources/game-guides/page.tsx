import PageContainer from '@/components/layout/page-container'
import GameGuidesDashboard from '@/components/game-guides/game-guides-dashboard'

export const dynamic = 'force-dynamic'

const GameGuidesPage = () => {
  return (
    <PageContainer>
      <GameGuidesDashboard />
    </PageContainer>
  )
}

export default GameGuidesPage
