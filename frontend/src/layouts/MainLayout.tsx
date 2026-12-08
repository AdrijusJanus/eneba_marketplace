import { Outlet } from 'react-router-dom'
import { Footer } from '../components/Footer/Footer'
import { CategoryNav } from '../components/Header/CategoryNav'
import { Header } from '../components/Header/Header'

/** Header, page, footer: the layout of every regular page. */
export function MainLayout() {
  return (
    <>
      <Header bottom={<CategoryNav />} />
      <Outlet />
      <Footer />
    </>
  )
}
