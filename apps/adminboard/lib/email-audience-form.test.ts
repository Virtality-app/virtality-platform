import { describe, expect, it } from 'vitest'
import {
  describeEmailAudienceRule,
  EMPTY_EMAIL_AUDIENCE_FORM,
  emailAudienceFormSchema,
  isEmailAudienceFormDirty,
  toEmailAudienceForm,
  toEmailAudienceInput,
  toggleEmailAudienceRole,
} from './email-audience-form'

const audience = {
  name: 'Clinics',
  description: null,
  rule: {
    includeUsers: true,
    userRoles: ['user' as const],
    includeWaitlist: false,
  },
  includeEmails: ['pin@example.com'],
  excludeEmails: [],
}

describe('email audience form', () => {
  it('round-trips an audience through the form state', () => {
    const form = toEmailAudienceForm(audience)
    expect(form.includeText).toBe('pin@example.com')
    expect(toEmailAudienceInput(form)).toEqual({
      name: 'Clinics',
      description: null,
      rule: audience.rule,
      includeEmails: ['pin@example.com'],
      excludeEmails: [],
    })
    expect(isEmailAudienceFormDirty(form, toEmailAudienceForm(audience))).toBe(
      false,
    )
  })

  it('toggles roles in and out', () => {
    expect(toggleEmailAudienceRole(['user'], 'admin')).toEqual([
      'user',
      'admin',
    ])
    expect(toggleEmailAudienceRole(['user', 'admin'], 'user')).toEqual([
      'admin',
    ])
  })

  it('summarises the rule', () => {
    expect(describeEmailAudienceRule(audience.rule, 1)).toBe(
      'Clinicians, 1 pinned',
    )
    expect(
      describeEmailAudienceRule(
        { includeUsers: true, userRoles: [], includeWaitlist: true },
        0,
      ),
    ).toBe('all registered users, waitlist')
    expect(
      describeEmailAudienceRule(
        { includeUsers: false, userRoles: [], includeWaitlist: false },
        0,
      ),
    ).toBe('No sources yet')
  })
})

describe('emailAudienceFormSchema', () => {
  const issues = (form: typeof EMPTY_EMAIL_AUDIENCE_FORM) =>
    emailAudienceFormSchema
      .safeParse(form)
      .error?.issues.map((issue) => [issue.path[0], issue.message])

  it('accepts a named audience with valid pins', () => {
    expect(
      issues({
        ...EMPTY_EMAIL_AUDIENCE_FORM,
        name: 'Clinics',
        includeText: 'a@b.co\nc@d.co',
      }),
    ).toBeUndefined()
  })

  it('asks for a name and names the bad pin', () => {
    expect(
      issues({
        ...EMPTY_EMAIL_AUDIENCE_FORM,
        name: '  ',
        excludeText: 'a@b.co, not-an-email',
      }),
    ).toEqual([
      ['name', 'Enter a name'],
      ['excludeText', 'not-an-email is not a valid email address'],
    ])
  })

  it('caps the pins', () => {
    const tooMany = Array.from({ length: 201 }, (_, i) => `p${i}@b.co`)
    expect(
      issues({
        ...EMPTY_EMAIL_AUDIENCE_FORM,
        name: 'Big',
        includeText: tooMany.join('\n'),
      }),
    ).toEqual([['includeText', 'Pin at most 200 emails']])
  })
})
