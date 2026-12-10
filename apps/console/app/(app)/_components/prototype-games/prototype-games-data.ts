// PROTOTYPE — throwaway. Fake Game catalog for the Session Picker prototype.

export type PrototypeGame = {
  id: string
  title: string
  description: string
  thumbnailUrl: string
  needsRoomScan: boolean
}

export const PROTOTYPE_GAMES: PrototypeGame[] = [
  {
    id: 'PlankObjectCatcher',
    title: 'Plank Object Catcher',
    description: 'Hold a plank and move cubes into the zone with each hand.',
    thumbnailUrl: '/prototype-games/plank-object-catcher.jpg',
    needsRoomScan: true,
  },
]

export type PrototypeActivity = 'program' | 'game'

export const PROTOTYPE_VARIANTS = [
  { key: 'A', name: 'Tabs in the What step' },
  { key: 'B', name: 'Kind first, then choose' },
  { key: 'C', name: 'One list, games on top' },
]
