import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import UserForm from '@/components/shared/user-form'

const CreateUserPage = () => {
  return (
    <PageContainer width='narrow'>
      <PageHeader
        title='Create user'
        description='Create an account directly, without a sign-up code. The admin role opens Adminboard, so give it to Virtality staff only.'
      />
      <UserForm />
    </PageContainer>
  )
}

export default CreateUserPage
