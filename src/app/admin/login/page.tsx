'use client'

import { useActionState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { login } from '@/app/actions/auth'
import { overpass } from '@/components/fonts'
import styles from './login.module.css'

// LESSON: useActionState is a React 19 hook that connects a form to a Server Action.
// It tracks the state returned by the action (like our error message)
// and gives us a `pending` flag while the server is processing.

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined)
  const hasError = Boolean(state?.error)

  return (
    <div className={`${overpass.variable} ${styles.page}`}>
      <main className={styles.column}>
        {/* The Dashboard's own green sign, so signing in lands under the same one. */}
        <header className={styles.sign}>
          <div className={styles.signFrame}>
            <Image
              src="/img/EVClogo.png"
              alt="Evergreen Valley College logo"
              className={styles.logo}
              width={400}
              height={300}
              priority
            />
            <p className={styles.kicker}>EVC Tutor Schedule</p>
            <h1 className={styles.title}>Admin Panel</h1>
            <p className={styles.lede}>Sign in to manage tutors and publish the schedule.</p>
          </div>
        </header>

        {/* LESSON: The form's action prop is set to our Server Action directly.
            When submitted, Next.js sends formData to the login() function on the server. */}
        <form action={action} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="username" className={styles.label}>
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'login-error' : undefined}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'login-error' : undefined}
              className={styles.input}
            />
          </div>

          {/* Error message returned from the Server Action */}
          {state?.error && (
            <p id="login-error" role="alert" className={styles.error}>
              <AlertTriangle size={18} aria-hidden="true" />
              {state.error}
            </p>
          )}

          <button id="login-submit-btn" type="submit" disabled={pending} className={styles.button}>
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className={styles.away}>
          Looking for a tutor?{' '}
          <Link href="/" className={styles.awayLink}>
            See the tutor schedule
          </Link>
        </p>
      </main>
    </div>
  )
}
