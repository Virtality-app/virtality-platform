import { ORPCError } from '@orpc/server'
import { z } from 'zod/v4'
import type { Prisma } from '@virtality/db'
import { PatientSchema, MedicalHistorySchema } from '@virtality/db/definitions'
import { authed } from '../middleware/auth.ts'
import { deleteStoredPhoto, saveWithPhoto } from '../stored-image.ts'

// Only what the console sends. A Prisma filter from the caller could reach
// other clinicians' rows through relations, one yes/no answer at a time.
const PatientListInputSchema = z
  .strictObject({
    orderBy: z.strictObject({ updatedAt: z.enum(['asc', 'desc']) }).optional(),
  })
  .optional()

const patientNotFound = () =>
  new ORPCError('NOT_FOUND', { message: 'Patient not found' })

const CombinedPatientSchema = z.object({
  data: z.object({
    patient: PatientSchema.omit({ userId: true, image: true }).extend({
      image: z.instanceof(File).or(z.string()).nullable().optional(),
    }),
    medicalHistory: MedicalHistorySchema,
  }),
})

// Sessions that count as clinical history: matches the patient profile Sessions tab.
const clinicalHistorySessionWhere = {
  deletedAt: null,
  status: { in: ['COMPLETED', 'INTERRUPTED'] as const },
} satisfies Prisma.PatientSessionWhereInput

const listPatients = authed
  .route({ path: '/patient/list', method: 'GET' })
  .input(PatientListInputSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    const patients = await prisma.patient.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: input?.orderBy,
      include: {
        _count: {
          select: { patientSession: { where: clinicalHistorySessionWhere } },
        },
        patientSession: {
          where: clinicalHistorySessionWhere,
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true, completedAt: true },
        },
        patientProgram: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { name: true },
        },
      },
    })

    return patients.map(
      ({ _count, patientSession, patientProgram, ...patient }) => ({
        ...patient,
        totalSessions: _count.patientSession,
        lastSessionAt:
          patientSession[0]?.completedAt ??
          patientSession[0]?.createdAt ??
          null,
        activeProgramName: patientProgram[0]?.name ?? null,
      }),
    )
  })

const findPatient = authed
  .route({ path: '/patient/:id', method: 'GET' })
  .input(PatientSchema.pick({ id: true }))
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    const patient = await prisma.patient.findUnique({
      where: { id: input.id, userId: user.id },
    })
    return patient
  })

const createPatient = authed
  .route({ path: '/patient', method: 'POST' })
  .input(CombinedPatientSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user, s3 } = context
    const { data } = input

    const newMedicalHistory = {
      ...data.medicalHistory,
      patientId: data.patient.id,
    }

    // TODO#1
    // After the refactor handle potential error cases.

    const patient = await saveWithPhoto({
      s3,
      resource: 'patient',
      input: data.patient.image,
      previousUrl: null,
      save: (image) =>
        prisma.patient.create({
          data: { ...data.patient, userId: user.id, image: image ?? null },
        }),
    })
    await prisma.medicalHistory.create({ data: newMedicalHistory })

    return patient
  })

const deletePatient = authed
  .route({ path: '/patient/:id', method: 'DELETE' })
  .input(PatientSchema.pick({ id: true }))
  .handler(async ({ context, input }) => {
    const { prisma, user, s3 } = context
    const { id } = input
    const patient = await prisma.patient.findUnique({
      where: { id, userId: user.id },
    })
    if (!patient) throw patientNotFound()

    await prisma.patient.delete({ where: { id, userId: user.id } })
    await deleteStoredPhoto(s3, 'patient', patient.image)
    return patient
  })

const updatePatient = authed
  .route({ path: '/patient/:id', method: 'PUT' })
  .input(CombinedPatientSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user, s3 } = context
    const { data } = input

    // Retrieve the previous patient to compare current and new images
    const prevPatient = await prisma.patient.findUnique({
      where: { id: data.patient.id, userId: user.id },
    })

    if (!prevPatient) throw patientNotFound()

    // The history must already belong to this patient, and stays with it.
    if (data.medicalHistory) {
      const history = await prisma.medicalHistory.findFirst({
        where: { id: data.medicalHistory.id, patientId: prevPatient.id },
        select: { id: true },
      })
      if (!history) {
        throw new ORPCError('NOT_FOUND', {
          message: 'Medical history not found',
        })
      }
    }

    const { image: imageInput, ...patientFields } = data.patient

    await saveWithPhoto({
      s3,
      resource: 'patient',
      input: imageInput,
      previousUrl: prevPatient.image,
      save: (image) =>
        prisma.patient.update({
          where: { id: prevPatient.id, userId: user.id },
          data: { ...patientFields, image },
        }),
    })

    if (data.medicalHistory) {
      await prisma.medicalHistory.update({
        where: { id: data.medicalHistory.id },
        data: { ...data.medicalHistory, patientId: prevPatient.id },
      })
    }
  })

const SetPatientPinnedSchema = z.object({
  id: z.string(),
  pinned: z.boolean(),
})

// Pinning is a per-clinician shortcut on the console home dashboard, not
// clinical data, so it lives beside the patient rather than in its form.
const setPatientPinned = authed
  .route({ path: '/patient/:id/pinned', method: 'PUT' })
  .input(SetPatientPinnedSchema)
  .handler(async ({ context, input }) => {
    const { prisma, user } = context
    const where = { id: input.id, userId: user.id, deletedAt: null }
    const { count } = await prisma.patient.updateMany({
      where,
      data: { pinnedAt: input.pinned ? new Date() : null },
    })
    if (count === 0) throw patientNotFound()
    return prisma.patient.findFirstOrThrow({ where })
  })

export const patient = {
  list: listPatients,
  find: findPatient,
  create: createPatient,
  delete: deletePatient,
  update: updatePatient,
  setPinned: setPatientPinned,
}
