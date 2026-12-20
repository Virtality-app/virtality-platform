'use client'

/** The Game Guide video on how to scan the room, in the tour's card. */
export function RoomScanTourVideo({ src }: { src: string }) {
  return (
    <video
      src={src}
      controls
      autoPlay
      playsInline
      controlsList='nodownload'
      className='aspect-video w-full rounded-lg bg-black'
    />
  )
}
