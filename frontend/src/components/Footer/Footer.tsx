import { useEffect, useState } from 'react'
import { getFooter } from '../../services/footer'
import type { FooterLink } from '../../types/footer'
import { ApiStatus } from './ApiStatus'
import './Footer.css'

export function Footer() {
  const [links, setLinks] = useState<FooterLink[]>([])

  useEffect(() => {
    const controller = new AbortController()

    getFooter(controller.signal)
      .then((data) => setLinks(data.links))
      .catch(() => {
        // Without the backend the footer simply shows no links.
      })

    return () => controller.abort()
  }, [])

  return (
    <footer className="site-footer">
      {links.length > 0 && (
        <nav aria-label="Footer">
          <ul className="site-footer__links">
            {links.map((link) => (
              <li key={link.key}>
                {/* Placeholder for now: looks like a link but goes nowhere. */}
                <span className="site-footer__link">{link.label}</span>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="site-footer__meta">
        <ApiStatus />
      </div>
    </footer>
  )
}
