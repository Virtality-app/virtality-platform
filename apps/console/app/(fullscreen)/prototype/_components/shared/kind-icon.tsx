// PROTOTYPE: throwaway.

import { Dumbbell, Film, Gamepad2 } from 'lucide-react'
import type { ActivityKind } from './types'

const icons = { exercise: Dumbbell, video: Film, game: Gamepad2 }

const KindIcon = ({
  kind,
  className,
}: {
  kind: ActivityKind
  className?: string
}) => {
  const Icon = icons[kind]
  return <Icon className={className} aria-hidden />
}

export default KindIcon
