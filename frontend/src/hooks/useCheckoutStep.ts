import { useOutletContext } from 'react-router-dom'

export interface CheckoutOutletContext {
  /** Move the progress bar to another step, e.g. to "Get your product" after paying. */
  setStep: (step: number) => void
}

export function useCheckoutStep(): CheckoutOutletContext['setStep'] {
  return useOutletContext<CheckoutOutletContext>().setStep
}
