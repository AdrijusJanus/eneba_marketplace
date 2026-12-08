import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import './AuthForm.css'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string
}

export function TextField({ label, error, ...input }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-field__label">
        {label}
      </label>
      <input
        id={id}
        className="auth-field__input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...input}
      />
      {error && (
        <p id={errorId} className="auth-field__error">
          {error}
        </p>
      )}
    </div>
  )
}

interface AuthFormShellProps {
  title: string
  subtitle: ReactNode
  formError: string | null
  submitting: boolean
  submitLabel: string
  onSubmit: () => void
  children: ReactNode
}

export function AuthFormShell({ title, subtitle, formError, submitting, submitLabel, onSubmit, children }: AuthFormShellProps) {
  return (
    <form
      className="auth-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <h1 className="auth-form__title">{title}</h1>
      <p className="auth-form__subtitle">{subtitle}</p>

      {formError && (
        <p className="auth-form__error" role="alert">
          {formError}
        </p>
      )}

      {children}

      <button type="submit" className="auth-form__submit" disabled={submitting}>
        {submitting ? 'Please wait…' : submitLabel}
      </button>
    </form>
  )
}
