import { UserSchema } from '@virtality/db/definitions'
import { authed } from '../../middleware/auth.ts'
import { z } from 'zod/v4'
import { auth } from '@virtality/auth'
import { saveWithPhoto } from '../../stored-image.ts'

const ExtendedUserSchema = UserSchema.extend({
  image: z.instanceof(File).or(z.string()).nullable().optional(),
}).pick({
  name: true,
  phoneNumber: true,
  image: true,
})

export const updateUserInfo = authed
  .route({ path: '/user/update', method: 'POST' })
  .input(ExtendedUserSchema)
  .handler(async ({ context, input }) => {
    const { user, s3, prisma } = context

    const image = await saveWithPhoto({
      s3,
      resource: 'user',
      input: input.image,
      previousUrl: user.image,
      save: async (image) => {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            name: input.name,
            phoneNumber: input.phoneNumber ?? null,
            ...(image !== undefined && { image }),
          },
        })
        return image
      },
    })

    // Same values again, so the session cookie picks them up.
    await auth.api.updateUser({
      headers: context.headers,
      body: {
        name: input.name,
        ...(image !== undefined && { image }),
      },
    })

    return prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        name: true,
        email: true,
        phoneNumber: true,
        image: true,
      },
    })
  })
