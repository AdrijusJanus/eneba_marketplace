import type { Bank } from '../../types/checkout'

interface BankListProps {
  banks: Bank[]
  selected: string | null
  disabled: boolean
  onSelect: (key: string) => void
}

/** Initials for the bank's badge, e.g. "Šiaulių bankas" → "ŠB". */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

/** The banks as a group of radio buttons styled as cards. */
export function BankList({ banks, selected, disabled, onSelect }: BankListProps) {
  return (
    <fieldset className="bank-list" disabled={disabled}>
      <legend className="visually-hidden">Bank</legend>
      {banks.map((bank) => (
        <label key={bank.key} className="bank-option" data-selected={bank.key === selected}>
          <input
            type="radio"
            name="payment-method"
            className="bank-option__input"
            value={bank.key}
            checked={bank.key === selected}
            onChange={() => onSelect(bank.key)}
          />
          <span className="bank-option__badge" aria-hidden="true">
            {initials(bank.name)}
          </span>
          <span className="bank-option__name">{bank.name}</span>
          <span className="bank-option__check" aria-hidden="true" />
        </label>
      ))}
    </fieldset>
  )
}
