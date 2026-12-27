export const IMAGE_TYPE = {
  'image/jpeg': '.jpeg',
  'image/png': '.png',
  'image/webp': '.webp',
} as const

export type ImageType = keyof typeof IMAGE_TYPE

/** `accept` for photo and screenshot pickers. */
export const IMAGE_UPLOAD_ACCEPT = Object.keys(IMAGE_TYPE).join(',')

export const IMAGE_UPLOAD_MAX_MB = 10
export const IMAGE_UPLOAD_MAX_BYTES = IMAGE_UPLOAD_MAX_MB * 1024 * 1024

/** Screenshots one bug report can carry. */
export const BUG_REPORT_MAX_IMAGES = 5
