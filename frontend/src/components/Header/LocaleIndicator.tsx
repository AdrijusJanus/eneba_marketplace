import { useEffect, useState } from 'react'
import { getLocale } from '../../services/locale'
import type { LocaleResponse } from '../../types/locale'

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(undefined, { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

function currencySymbol(code: string): string {
  try {
    return (
      new Intl.NumberFormat(undefined, { style: 'currency', currency: code })
        .formatToParts(0)
        .find((part) => part.type === 'currency')?.value ?? code
    )
  } catch {
    return code
  }
}

export function LocaleIndicator() {
  const [locale, setLocale] = useState<LocaleResponse | null>(null)
  const [flagFailed, setFlagFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    getLocale(controller.signal)
      .then(setLocale)
      .catch(() => {
        // Leave the indicator empty if the backend is unreachable.
      })

    return () => controller.abort()
  }, [])

  if (locale === null) {
    return <span className="locale-indicator locale-indicator--loading" aria-hidden="true" />
  }

  const name = countryName(locale.country.code)
  const symbol = currencySymbol(locale.currency.code)

  return (
    <span className="locale-indicator" title={`${name} · ${locale.currency.code}`}>
      {flagFailed ? (
        <span className="locale-indicator__code">{locale.country.code}</span>
      ) : (
        <img
          className="locale-indicator__flag"
          src={locale.country.flag_url}
          alt={name}
          onError={() => setFlagFailed(true)}
        />
      )}
      <span>
        {locale.currency.code}
        {symbol !== locale.currency.code && ` ${symbol}`}
      </span>
    </span>
  )
}
