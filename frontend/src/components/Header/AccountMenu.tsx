import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { UserIcon } from './icons'

interface AccountMenuProps {
  /** Show the "Order history" link (hidden on the order history page itself). */
  showOrderHistory?: boolean
}

/** The signed-in user's icon; opens a menu with "Order history" and "Log out". */
export function AccountMenu({ showOrderHistory = true }: AccountMenuProps) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const menuId = useId()

  // Close on a click outside the menu or on Escape.
  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (user === null) return null

  const logOut = async () => {
    setOpen(false)
    await logout()
  }

  return (
    <div className="account-menu" ref={root}>
      <button
        type="button"
        className="header-button header-button--icon account-menu__toggle"
        aria-label={`Account: ${user.email}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <UserIcon />
      </button>

      {open && (
        <div id={menuId} className="account-menu__panel">
          <p className="account-menu__email" title={user.email}>
            {user.email}
          </p>
          {showOrderHistory && (
            <Link to="/orders" className="account-menu__item" onClick={() => setOpen(false)}>
              Order history
            </Link>
          )}
          <button type="button" className="account-menu__item" onClick={() => void logOut()}>
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
