import { z } from 'zod/v4'
import { authed } from '../middleware/auth.ts'

const findMedicalHistory = authed
  .route({ path: '/medicalHistory/find', method: 'GET' })
  .input(z.strictObject({ patientId: z.string() }))
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    const medicalHistory = await prisma.medicalHistory.findFirst({
      where: {
        patientId: input.patientId,
        patient: { userId: user.id },
      },
    })
    return medicalHistory
  })

// Created and updated with its patient, through `patient.create` and
// `patient.update`.
export const medicalHistory = {
  find: findMedicalHistory,
}
