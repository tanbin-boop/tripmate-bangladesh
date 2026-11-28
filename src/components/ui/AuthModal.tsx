import { AuthForm } from '../auth/AuthForm'
import { useAuthModal } from '../../context/auth-modal'
import { Modal } from './Modal'

export function AuthModal() {
  const { mode, closeAuth } = useAuthModal()
  const isLogin = mode === 'login'

  return (
    <Modal
      open={mode !== null}
      onClose={closeAuth}
      title={isLogin ? 'Welcome back.' : 'Create your account.'}
      description={
        isLogin
          ? 'Log in to save trips, budgets, and itineraries.'
          : 'Save plans, compare trips, and return to them anytime.'
      }
    >
      {mode ? <AuthForm key={mode} mode={mode} compact onSuccess={closeAuth} /> : null}
    </Modal>
  )
}
