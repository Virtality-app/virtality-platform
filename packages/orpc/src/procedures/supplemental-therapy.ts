import { PatientSessionSchema } from '@virtality/shared/types'
import { authed } from '../middleware/auth.ts'
import { z } from 'zod'
import { generateUUID } from '@virtality/shared/utils'
import { requireOwnedSession } from './caller-scope.ts'
import { buildSupplementalTherapyRelRows } from './supplemental-therapy-rows.ts'

const listSupplementalTherapies = authed
  .route({ path: '/supplemental-therapy/list', method: 'GET' })
  .handler(async ({ context }) => {
    const { prisma } = context
    const supplementalTherapies = await prisma.supplementalTherapy.findMany()
    return supplementalTherapies
  })

const createSupplementalTherapyRel = authed
  .route({ path: '/supplemental-therapy/create-rel', method: 'POST' })
  .input(PatientSessionSchema.extend({ patientSessionId: z.string() }))
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    const { patientSessionId } = input
    await requireOwnedSession(prisma, user.id, patientSessionId)
    // Consoles before the therapies moved into patientSession.complete still
    // call this.
    const data = buildSupplementalTherapyRelRows(
      patientSessionId,
      input,
      generateUUID,
    )

    await prisma.patientSessionSupplementalTherapyRel.createMany({ data })
  })

export const supplementalTherapy = {
  list: listSupplementalTherapies,
  createRel: createSupplementalTherapyRel,
}
