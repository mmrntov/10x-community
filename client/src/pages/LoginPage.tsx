import { login, loginWithGoogle } from '../api/client'
import { useMe } from '../api/meContext'
import { AuthForm } from '../auth/AuthForm'
import { useTitle } from '../useTitle'

export function LoginPage() {
  useTitle('התחברות')
  const { expired } = useMe()
  return (
    <AuthForm title="התחברות" submitLabel="התחברות"
      notice={expired ? 'פג תוקף ההתחברות. התחברו שוב.' : undefined}
      fields={[
        { name: 'email', label: 'דואר', type: 'email', autoComplete: 'email', maxLength: 254 },
        { name: 'password', label: 'סיסמה', type: 'password', autoComplete: 'current-password' },
      ]}
      onSubmit={({ email, password }) => login(email, password)}
      google={{ text: 'signin_with', send: (credential) => loginWithGoogle(credential) }}
      footer={{ text: 'אין לך חשבון?', link: 'הרשמה', to: '/register' }} />
  )
}
