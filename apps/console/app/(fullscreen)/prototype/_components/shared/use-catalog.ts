// PROTOTYPE: throwaway. Everything that can be started, from real data.
import { useMemo } from 'react'
import {
  useDeviceVideosForUser,
  useExercise,
  useGameList,
  useImmersiveVideoList,
  useReusablePrograms,
} from '@virtality/react-query'
import type { Activity, ActivityKind } from './types'

export function useCatalog() {
  const programs = useReusablePrograms()
  const exercises = useExercise()
  const videos = useImmersiveVideoList()
  const games = useGameList()
  const deviceVideos = useDeviceVideosForUser()

  const byKind = useMemo(() => {
    const known = new Map(exercises.data?.map((e) => [e.id, e]) ?? [])
    const downloaded = new Set(
      deviceVideos.data?.devices.flatMap(
        (d) =>
          d.report?.videos
            .filter((v) => v.status === 'ready')
            .map((v) => v.videoId) ?? [],
      ),
    )
    const all: Record<ActivityKind, Activity[]> = {
      exercise: (programs.data ?? [])
        .filter((p) => p.exercises.length > 0)
        .map((p) => ({
          kind: 'exercise',
          id: p.id,
          title: p.name,
          meta:
            p.exercises.length === 1
              ? '1 exercise'
              : `${p.exercises.length} exercises`,
          thumbnailUrl: null,
          ready: true,
          steps: p.exercises.map((e, i) => ({
            name: known.get(e.exerciseId)?.displayName ?? `Exercise ${i + 1}`,
            sets: e.sets,
            reps: e.reps,
            image: known.get(e.exerciseId)?.image,
          })),
        })),
      video: (videos.data?.videos ?? [])
        .map((v) => ({
          kind: 'video' as const,
          id: v.id,
          title: v.title,
          meta: v.activity === 'CYCLING' ? 'Cycling' : 'Walking',
          thumbnailUrl: v.thumbnailUrl,
          ready: downloaded.has(v.id),
          steps: [],
        }))
        .sort((a, b) => Number(b.ready) - Number(a.ready)),
      game: (games.data?.games ?? []).map((g) => ({
        kind: 'game',
        id: g.id,
        title: g.title,
        meta: 'Ready to play',
        needsRoomScan: g.needsRoomScan,
        thumbnailUrl: g.thumbnailUrl,
        ready: true,
        steps: [],
      })),
    }
    return all
  }, [
    programs.data,
    exercises.data,
    videos.data,
    games.data,
    deviceVideos.data,
  ])

  return {
    byKind,
    isLoading: programs.isPending || videos.isPending || games.isPending,
  }
}
