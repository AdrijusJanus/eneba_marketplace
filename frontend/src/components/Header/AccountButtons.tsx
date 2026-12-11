import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { AccountMenu } from './AccountMenu'

/** "Log in" and "Register", or the signed-in user's profile menu (the email shows inside it). */
export function AccountButtons() {
  const { user, checking } = useAuth()
  const location = useLocation()

  if (checking) {
    // Keep the space while a saved login is confirmed, so the header doesn't jump.
    return <span className="account-buttons__placeholder" aria-hidden="true" />
  }

  if (user) {
    return <AccountMenu />
  }

  // After logging in, come back to the page the user was on.
  const from = `${location.pathname}${location.search}${location.hash}`

  return (
    <>
      <Link to="/login" state={{ from }} className="header-button">
        Log in
      </Link>
      <Link to="/register" className="header-button header-button--primary">
        Register
      </Link>
    </>
  )
}
