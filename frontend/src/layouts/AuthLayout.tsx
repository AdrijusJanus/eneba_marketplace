import { Link, Outlet } from 'react-router-dom'
import { Footer } from '../components/Footer/Footer'
import { Logo } from '../components/Header/Logo'
import './AuthLayout.css'

/** Login and registration: logo instead of the header, greeting on the left, form on the right. */
export function AuthLayout() {
  return (
    <div className="auth-page">
      <div className="auth-page__top">
        <Link to="/" className="auth-page__logo" aria-label="Go to homepage">
          <Logo />
        </Link>
      </div>

      <main className="auth-page__main">
        <p className="auth-page__greeting">Hi! It&rsquo;s nice to see you!</p>
        <div className="auth-card">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  )
}
