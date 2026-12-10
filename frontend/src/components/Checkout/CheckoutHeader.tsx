import { Link } from 'react-router-dom'
import { LocaleIndicator } from '../Header/LocaleIndicator'
import { Logo } from '../Header/Logo'
import { CheckoutProgress } from './CheckoutProgress'

interface CheckoutHeaderProps {
  step: number
}

/** The checkout's own header: logo, progress through the steps, country and currency. */
export function CheckoutHeader({ step }: CheckoutHeaderProps) {
  return (
    <header className="checkout-header">
      <Link to="/" className="checkout-header__logo" aria-label="Go to homepage">
        <Logo />
      </Link>
      <CheckoutProgress current={step} />
      <div className="checkout-header__locale">
        <LocaleIndicator />
      </div>
    </header>
  )
}
