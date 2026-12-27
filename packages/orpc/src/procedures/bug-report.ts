import { z } from 'zod/v4'
import { BugReportSchema } from '@virtality/db/definitions'
import type { Platform } from '@virtality/db'
import { authed } from '../middleware/auth.ts'
import { generateUUID } from '@virtality/shared/utils'
import { BUG_REPORT_MAX_IMAGES } from '@virtality/shared/types'
import { prepareImage, saveWithImages } from '../stored-image.ts'
import { createAppLogger } from '@virtality/shared/observability'

const bugReportLogger = createAppLogger({
  serviceName: 'server',
  defaultAttributes: {
    component: 'bug-report',
  },
})

const CreateBugReportInput = BugReportSchema.pick({
  title: true,
  platform: true,
  description: true,
}).extend({
  images: z
    .array(z.instanceof(File))
    .max(BUG_REPORT_MAX_IMAGES)
    .optional()
    .default([]),
})

type NewBugReport = {
  id: string
  title: string
  description: string
  platform: Platform
  createdAt: Date
}

async function notifyDiscord(bugReport: NewBugReport): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim()

  if (!webhookUrl) {
    bugReportLogger.warn('bug_report.discord_webhook_missing')
    return
  }

  const message = {
    username: 'Bug Reporter 🐞',
    embeds: [
      {
        title: '🐛 New Bug Report',
        color: 0xff0000,
        fields: [
          { name: 'Title', value: bugReport.title, inline: false },
          {
            name: 'Description',
            value: bugReport.description,
            inline: false,
          },
          { name: 'Platform', value: bugReport.platform, inline: false },
          {
            name: 'Created At',
            value: bugReport.createdAt.toLocaleString(),
            inline: true,
          },
        ],
      },
    ],
  }

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    })
  } catch (error) {
    bugReportLogger.error(
      'bug_report.discord_notify_failed',
      { bugReportId: bugReport.id, error },
      'Failed to send Discord webhook',
    )
  }
}

const createBugReport = authed
  .route({ path: '/bug-report/create', method: 'POST' })
  .input(CreateBugReportInput)
  .handler(async ({ context, input }) => {
    const { prisma, s3 } = context
    const { title, description, platform, images } = input

    const files = await Promise.all(
      images.map((image) => prepareImage(image, 'BugReport')),
    )

    const newBugReport: NewBugReport = {
      id: generateUUID(),
      title,
      description,
      platform,
      createdAt: new Date(),
    }

    await saveWithImages(s3, files, () =>
      prisma.bugReport.create({
        data: {
          ...newBugReport,
          updatedAt: newBugReport.createdAt,
          bugReportImage: {
            create: files.map((file) => ({
              id: generateUUID(),
              image: file.key,
            })),
          },
        },
      }),
    )
    await notifyDiscord(newBugReport)

    return { id: newBugReport.id }
  })

export const bugReport = {
  create: createBugReport,
}
