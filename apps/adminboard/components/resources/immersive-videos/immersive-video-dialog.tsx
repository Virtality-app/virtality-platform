'use client'

import { ImmersiveVideoFileSection } from '@/components/resources/immersive-videos/immersive-video-file-section'
import type { ImmersiveVideoFileRequest } from '@/components/resources/immersive-videos/immersive-video-file-section'
import { ImmersiveVideoDetailsFields } from '@/components/resources/immersive-videos/immersive-video-details-fields'
import { ImmersiveVideoThumbnailSection } from '@/components/resources/immersive-videos/immersive-video-thumbnail-section'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ImmersiveVideoAdminRow } from '@/lib/immersive-video-admin-row'
import { publishPreconditionLabel } from '@/lib/immersive-video-admin-row'
import type { ImmersiveVideoUploadController } from '@/hooks/use-immersive-video-upload'
import { usePublishImmersiveVideo } from '@virtality/react-query'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@virtality/ui/components/tooltip'
import type { ExerciseThumbnailVideoSource } from '@/lib/exercise-wizard-thumbnail'
import { immersiveVideoFileKindOf } from '@/lib/immersive-video-file-kind'
import { notify } from '@/lib/notify'

export function ImmersiveVideoDialog({
  open,
  row,
  pendingFile,
  upload,
  onOpenChange,
  onFile,
}: {
  open: boolean
  row: ImmersiveVideoAdminRow | null
  pendingFile: File | null
  upload: ImmersiveVideoUploadController
  onOpenChange: (open: boolean) => void
  onFile: (request: ImmersiveVideoFileRequest) => void
}) {
  const publish = usePublishImmersiveVideo()

  // Bundles are opaque to the browser: no frame can be grabbed from them, so
  // the thumbnail can only be an uploaded image. The row's stored filename
  // decides when no file is pending.
  const fileKind = immersiveVideoFileKindOf(
    pendingFile?.name ?? row?.filename ?? '',
  )
  const videoSource: ExerciseThumbnailVideoSource | null =
    pendingFile && fileKind === 'video'
      ? { kind: 'file', file: pendingFile }
      : null

  const precondition = row
    ? publishPreconditionLabel(row)
    : 'Upload a file to publish'
  const canPublish =
    row &&
    (row.state === 'Draft' || row.state === 'Unpublished') &&
    !precondition

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {row?.title.trim() ? row.title : 'Immersive Video'}
          </DialogTitle>
        </DialogHeader>
        {row ? (
          <div className='space-y-4'>
            {row.verifyFailedAt ? (
              <p className='text-destructive text-sm'>
                The uploaded file failed verification. Upload it again.
              </p>
            ) : null}
            <ImmersiveVideoDetailsFields key={row.id} row={row} />
            <ImmersiveVideoThumbnailSection
              videoId={row.id}
              thumbnailUrl={row.thumbnailUrl}
              videoSource={videoSource}
              imageOnly={fileKind === 'bundle'}
            />
            <ImmersiveVideoFileSection
              row={row}
              upload={upload}
              onPickedFile={onFile}
            />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button
                      type='button'
                      disabled={!canPublish || publish.isPending}
                      onClick={() =>
                        publish.mutate(
                          { id: row.id },
                          {
                            onError: (error) =>
                              notify.error('Failed to publish', error),
                          },
                        )
                      }
                    >
                      Publish
                    </Button>
                  </span>
                </TooltipTrigger>
                {precondition ? (
                  <TooltipContent>{precondition}</TooltipContent>
                ) : null}
              </Tooltip>
            </TooltipProvider>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
