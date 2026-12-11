import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import { AddedToCartProvider } from './context/AddedToCartProvider'
import { CartProvider } from './context/CartProvider'
import { AccountLayout } from './layouts/AccountLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { CheckoutLayout } from './layouts/CheckoutLayout'
import { MainLayout } from './layouts/MainLayout'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import Homepage from './pages/Homepage'
import LoginPage from './pages/LoginPage'
import OrdersPage from './pages/OrdersPage'
import ProductPage from './pages/ProductPage'
import RegisterPage from './pages/RegisterPage'
import StorePage from './pages/StorePage'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AddedToCartProvider>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Homepage />} />
                <Route path="/store" element={<StorePage />} />
                <Route path="/product/:id" element={<ProductPage />} />
              </Route>
              <Route element={<AccountLayout />}>
                <Route path="/orders" element={<OrdersPage />} />
              </Route>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
              {/* Checkout steps. The keys give each step its own layout, so a step change on one page never carries over. */}
              <Route element={<CheckoutLayout key="cart" step={1} />}>
                <Route path="/cart" element={<CartPage />} />
              </Route>
              <Route element={<CheckoutLayout key="payment" step={2} />}>
                <Route path="/checkout" element={<CheckoutPage />} />
              </Route>
            </Routes>
          </AddedToCartProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
