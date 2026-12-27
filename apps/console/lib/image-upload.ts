import {
  IMAGE_TYPE,
  IMAGE_UPLOAD_MAX_BYTES,
  IMAGE_UPLOAD_MAX_MB,
} from '@virtality/shared/types'
import { notify } from '@/lib/notify'

/**
 * Whether the server will take this image. Shows a toast when it won't, so
 * the file is refused when picked and not after the whole form is sent.
 */
export const acceptImageFile = (file: File): boolean => {
  if (
    Object.hasOwn(IMAGE_TYPE, file.type) &&
    file.size <= IMAGE_UPLOAD_MAX_BYTES
  ) {
    return true
  }
  notify.error(
    {
      key: 'toast.imageNotAccepted',
      options: { maxMb: IMAGE_UPLOAD_MAX_MB },
    },
    { toastId: 'image-not-accepted' },
  )
  return false
}
