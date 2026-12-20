'use client'

import GameGuideTable from '@/components/resources/game-guides/game-guide-table'
import GameTable from '@/components/resources/games/game-table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

/** The Games page: the game catalog, and the guide videos the console plays. */
const GamesWorkspace = () => {
  return (
    <Tabs defaultValue='games'>
      <TabsList>
        <TabsTrigger value='games'>Games</TabsTrigger>
        <TabsTrigger value='guides'>Guides</TabsTrigger>
      </TabsList>
      <TabsContent value='games' className='mt-6'>
        <GameTable />
      </TabsContent>
      <TabsContent value='guides' className='mt-6 flex flex-col gap-4'>
        <p className='text-muted-foreground max-w-3xl text-sm text-pretty'>
          Videos the console plays to walk physios through a step, such as
          scanning the room. The console decides where each guide shows; here
          you choose its video.
        </p>
        <GameGuideTable />
      </TabsContent>
    </Tabs>
  )
}

export default GamesWorkspace
