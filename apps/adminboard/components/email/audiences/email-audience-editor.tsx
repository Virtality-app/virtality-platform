'use client'

import { Form, FormField, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { Badge } from '@virtality/ui/components/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'
import { Save } from 'lucide-react'
import { EmailAudienceDeleteButton } from './email-audience-delete-button'
import { EmailAudiencePinsField } from './email-audience-pins-field'
import { EmailAudiencePreviewCard } from './email-audience-preview-card'
import { EmailAudienceRuleFields } from './email-audience-rule-fields'
import { useEmailAudienceEditor } from './use-email-audience-editor'

type EmailAudienceEditorProps = Parameters<typeof useEmailAudienceEditor>[0]

export const EmailAudienceEditor = (props: EmailAudienceEditorProps) => {
  const editor = useEmailAudienceEditor(props)
  const audience = props.audience
  const canDelete = audience !== null && audience.attachedDraftCount === 0

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div>
              <CardTitle>
                {audience ? 'Edit audience' : 'New audience'}
              </CardTitle>
              <CardDescription>
                A dynamic rule plus static include and exclude pins. Never shown
                to recipients.
              </CardDescription>
            </div>
            {editor.isDirty ? (
              <Badge variant='outline'>Unsaved changes</Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          <Form form={editor.form} onSubmit={editor.save} className='space-y-4'>
            <FormInput
              control={editor.form.control}
              name='name'
              label='Name'
              placeholder='e.g. Active clinicians'
              required
            />
            <FormInput
              control={editor.form.control}
              name='description'
              label='Description'
              description='Optional. Who this reaches and why.'
              placeholder='Who this reaches and why'
            />
            <FormField
              control={editor.form.control}
              name='rule'
              label='Dynamic rule'
            >
              {(field) => (
                <EmailAudienceRuleFields
                  rule={field.value}
                  onChange={field.onChange}
                />
              )}
            </FormField>

            <div className='grid gap-4 md:grid-cols-2'>
              <EmailAudiencePinsField
                name='includeText'
                label='Always include'
              />
              <EmailAudiencePinsField
                name='excludeText'
                label='Always exclude'
              />
            </div>

            <div className='flex flex-wrap gap-2'>
              <FormSubmitButton
                disabled={!editor.isDirty}
                pendingLabel='Saving…'
              >
                <Save className='size-4' />
                {audience ? 'Save audience' : 'Create audience'}
              </FormSubmitButton>
              {audience ? (
                <EmailAudienceDeleteButton
                  audienceName={audience.name}
                  canDelete={canDelete}
                  onDelete={editor.remove}
                />
              ) : null}
            </div>
          </Form>
        </CardContent>
      </Card>

      <EmailAudiencePreviewCard
        input={editor.previewInput}
        result={editor.previewResult}
        isPending={editor.isPreviewing}
        onEvaluate={() => void editor.preview()}
      />
    </div>
  )
}
