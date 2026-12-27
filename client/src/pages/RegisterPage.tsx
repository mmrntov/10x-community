import { loginWithGoogle, register } from '../api/client'
import { AuthForm } from '../auth/AuthForm'
import { useTitle } from '../useTitle'

export function RegisterPage() {
  useTitle('הרשמה')
  return (
    <AuthForm title="הרשמה" submitLabel="הרשמה"
      fields={[
        { name: 'name', label: 'שם', type: 'text', autoComplete: 'name' },
        { name: 'email', label: 'דואר', type: 'email', autoComplete: 'email', maxLength: 254 },
        {
          name: 'password', label: 'סיסמה', type: 'password', autoComplete: 'new-password',
          hint: 'לפחות 8 תווים. מומלץ סיסמה ארוכה, 15 תווים לפחות, כמו משפט קצר.',
        },
        { name: 'inviteCode', label: 'קוד הזמנה', type: 'text', autoComplete: 'off', maxLength: 64, hint: 'הקוד שקיבלתם מהמרצה. צריך אותו גם להצטרפות עם Google.' },
      ]}
      onSubmit={({ name, email, password, inviteCode }) => register({ name, email, password, inviteCode })}
      // A new Google user joins with the invite code typed above (specs/stage-3.md).
      google={{ text: 'signup_with', send: (credential, { inviteCode }) => loginWithGoogle(credential, inviteCode.trim() || undefined) }}
      footer={{ text: 'כבר יש לך חשבון?', link: 'התחברות', to: '/login' }} />
  )
}
