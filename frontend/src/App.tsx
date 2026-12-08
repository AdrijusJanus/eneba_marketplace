import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Footer } from './components/Footer/Footer'
import { CategoryNav } from './components/Header/CategoryNav'
import { Header } from './components/Header/Header'
import Homepage from './pages/Homepage'
import ProductPage from './pages/ProductPage'
import StorePage from './pages/StorePage'

function App() {
  return (
    <BrowserRouter>
      <Header bottom={<CategoryNav />} />
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/product/:id" element={<ProductPage />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}

export default App
