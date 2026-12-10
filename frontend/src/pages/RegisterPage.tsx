import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthFormShell, TextField } from '../components/Auth/AuthForm'
import { useAuth } from '../hooks/useAuth'
import { ValidationError } from '../services/auth'
import { validateEmail } from '../utils/validation'

interface Errors {
  email?: string
  password?: string
  passwordConfirmation?: string
}

function validatePassword(password: string): string | undefined {
  if (password === '') return 'Choose a password.'
  if (password.length < 8) return 'Use at least 8 characters.'
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.'
  return undefined
}

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Send the user back to the page they came from (e.g. checkout), if any.
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user && !submitting) {
    return <Navigate to={from} replace />
  }

  const submit = async () => {
    const found: Errors = {
      email: validateEmail(email),
      password: validatePassword(password),
      passwordConfirmation:
        passwordConfirmation === ''
          ? 'Type your password again.'
          : passwordConfirmation !== password
            ? 'The passwords do not match.'
            : undefined,
    }
    setErrors(found)
    setFormError(null)
    if (found.email || found.password || found.passwordConfirmation) return

    setSubmitting(true)
    try {
      await register({ email: email.trim(), password, password_confirmation: passwordConfirmation })
      navigate(from, { replace: true })
    } catch (error) {
      if (error instanceof ValidationError) {
        setErrors({ email: error.errors.email?.[0], password: error.errors.password?.[0] })
      } else {
        setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
      }
      setSubmitting(false)
    }
  }

  return (
    <AuthFormShell
      title="Create an account"
      subtitle={
        <>
          Already have one? <Link to="/login" state={location.state}>Log in</Link>
        </>
      }
      formError={formError}
      submitting={submitting}
      submitLabel="Register"
      onSubmit={submit}
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        error={errors.email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters, letters and numbers"
        value={password}
        error={errors.password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <TextField
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="Type the same password again"
        value={passwordConfirmation}
        error={errors.passwordConfirmation}
        onChange={(event) => setPasswordConfirmation(event.target.value)}
      />
    </AuthFormShell>
  )
}
