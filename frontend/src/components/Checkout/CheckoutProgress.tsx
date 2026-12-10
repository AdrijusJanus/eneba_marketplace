const CHECKOUT_STEPS = ['Cart', 'Payment', 'Get your product'] as const

interface CheckoutProgressProps {
  /** 1-based number of the current step. */
  current: number
}

export function CheckoutProgress({ current }: CheckoutProgressProps) {
  return (
    <nav className="checkout-progress" aria-label="Checkout progress">
      <ol className="checkout-progress__steps">
        {CHECKOUT_STEPS.map((label, index) => {
          const number = index + 1
          const state = number < current ? 'done' : number === current ? 'current' : 'upcoming'

          return (
            <li
              key={label}
              className="checkout-progress__step"
              data-state={state}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span className="checkout-progress__number" aria-hidden="true">
                {state === 'done' ? '✓' : number}
              </span>
              <span className="checkout-progress__label">
                <span className="visually-hidden">Step {number}: </span>
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
