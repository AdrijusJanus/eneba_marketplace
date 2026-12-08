import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CartIcon } from './icons'
import { LocaleIndicator } from './LocaleIndicator'
import { Logo } from './Logo'
import { SearchBar } from './SearchBar'
import './Header.css'

interface HeaderProps {
  /** Content for the second (lower) part of the header. Not shown when empty. */
  bottom?: ReactNode
}

export function Header({ bottom }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header__top">
        <Link to="/" className="site-header__logo" aria-label="Go to homepage">
          <Logo />
        </Link>

        <SearchBar />

        <div className="site-header__actions">
          <LocaleIndicator />

          <Link to="/cart" className="header-button header-button--icon" aria-label="Cart">
            <CartIcon />
          </Link>

          <Link to="/login" className="header-button">
            Log in
          </Link>
          <Link to="/register" className="header-button header-button--primary">
            Register
          </Link>
        </div>
      </div>

      {bottom && <div className="site-header__bottom">{bottom}</div>}
    </header>
  )
}
