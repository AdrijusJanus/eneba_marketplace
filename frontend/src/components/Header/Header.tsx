import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AccountButtons } from './AccountButtons'
import { CartButton } from './CartButton'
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

          <CartButton />

          <AccountButtons />
        </div>
      </div>

      {bottom && <div className="site-header__bottom">{bottom}</div>}
    </header>
  )
}
