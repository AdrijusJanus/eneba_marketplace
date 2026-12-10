import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthFormShell, TextField } from '../components/Auth/AuthForm'
import { useAuth } from '../hooks/useAuth'
import { ValidationError } from '../services/auth'
import { validateEmail } from '../utils/validation'

interface Errors {
  email?: string
  password?: string
}

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Send the user back to the page they came from, if any.
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user && !submitting) {
    return <Navigate to={from} replace />
  }

  const submit = async () => {
    const found: Errors = {
      email: validateEmail(email),
      password: password === '' ? 'Enter your password.' : undefined,
    }
    setErrors(found)
    setFormError(null)
    if (found.email || found.password) return

    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      navigate(from, { replace: true })
    } catch (error) {
      if (error instanceof ValidationError) {
        // A wrong email or password is reported for the whole form.
        setFormError(error.errors.email?.[0] ?? error.errors.password?.[0] ?? error.message)
      } else {
        setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
      }
      setSubmitting(false)
    }
  }

  return (
    <AuthFormShell
      title="Log in"
      subtitle={
        <>
          New here? <Link to="/register" state={location.state}>Create an account</Link>
        </>
      }
      formError={formError}
      submitting={submitting}
      submitLabel="Log in"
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
        autoComplete="current-password"
        placeholder="Your password"
        value={password}
        error={errors.password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </AuthFormShell>
  )
}
