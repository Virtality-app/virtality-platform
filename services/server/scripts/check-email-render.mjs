// Renders one email with the image's own production dependencies. The server
// swallows email errors (sign-up still answers 200), so a dependency mix that
// cannot render, such as mismatched react and react-dom versions, would
// otherwise only show up as emails that never arrive.
import EmailVerification from '@virtality/ui/components/email/email-verification'
import { reactToHTML } from '@virtality/ui/components/email/react-to-html'

const url = 'https://example.com/verify'
const html = await reactToHTML(EmailVerification({ url }))

if (!html.includes(url)) {
  throw new Error('The rendered email does not contain its link')
}

console.log('Email rendering works')
