import { Link, useLocation } from 'react-router-dom'
import { useHomepage } from '../../hooks/useHomepage'
import { sectionId } from '../../services/homepage'

export function CategoryNav() {
  const page = useHomepage()
  const location = useLocation()

  const blocks = page.state === 'ready' ? page.blocks : []
  const activeHash = location.pathname === '/' ? location.hash.slice(1) : ''

  return (
    <nav className="category-nav" aria-label="Categories">
      <ul className="category-nav__list">
        <li>
          <Link
            to="/store"
            className="category-nav__link"
            aria-current={location.pathname === '/store' ? 'page' : undefined}
          >
            Store
          </Link>
        </li>
        {blocks.map((block) => {
          const id = sectionId(block.key)

          return (
            <li key={block.key}>
              <Link
                to={{ pathname: '/', hash: id }}
                className="category-nav__link"
                aria-current={activeHash === id ? 'location' : undefined}
              >
                {block.title}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
