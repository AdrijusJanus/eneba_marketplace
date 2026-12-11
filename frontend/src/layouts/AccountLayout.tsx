import { Link, Outlet } from 'react-router-dom'
import { Footer } from '../components/Footer/Footer'
import { AccountMenu } from '../components/Header/AccountMenu'
import { Logo } from '../components/Header/Logo'
import { useAuth } from '../hooks/useAuth'
import '../components/Header/Header.css'
import './AccountLayout.css'

/** Account pages (order history): logo on the left; the profile menu on the right (the email shows inside it). */
export function AccountLayout() {
  const { user } = useAuth()

  return (
    <>
      <header className="account-header">
        <Link to="/" className="account-header__logo" aria-label="Go to homepage">
          <Logo />
        </Link>
        {user && (
          <div className="account-header__user">
            <AccountMenu showOrderHistory={false} />
          </div>
        )}
      </header>
      <Outlet />
      <Footer />
    </>
  )
}
