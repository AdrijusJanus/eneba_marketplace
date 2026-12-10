import { useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { CheckoutHeader } from '../components/Checkout/CheckoutHeader'
import { Footer } from '../components/Footer/Footer'
import type { CheckoutOutletContext } from '../hooks/useCheckoutStep'
import './CheckoutLayout.css'

interface CheckoutLayoutProps {
  /** The step the page starts on; the page can move it with useCheckoutStep(). */
  step: number
}

export function CheckoutLayout({ step }: CheckoutLayoutProps) {
  const [current, setCurrent] = useState<number | null>(null)
  const context = useMemo<CheckoutOutletContext>(() => ({ setStep: setCurrent }), [])

  return (
    <>
      <CheckoutHeader step={current ?? step} />
      <Outlet context={context} />
      <Footer />
    </>
  )
}
