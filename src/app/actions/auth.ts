'use server'

import { createSession, deleteSession } from '@/lib/session'
import { allowLoginAttempt, clearLoginAttempts } from '@/lib/rateLimit'
import { sameSecret } from '@/lib/sameSecret'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

// LESSON: 'use server' marks this entire file as Server Actions.
// Functions here ONLY run on the server — the browser never sees this code.
// This is why it's safe to check passwords here!

export async function login(
  prevState: { error: string } | undefined,
  formData: FormData
) {
  const username = formData.get('username')
  const password = formData.get('password')
  const requestHeaders = await headers()

  // Without a limit, a program could guess passwords all day.
  try {
    if (!(await allowLoginAttempt(requestHeaders))) {
      return { error: 'Too many tries. Please wait 15 minutes, then sign in again.' }
    }
  } catch (error) {
    console.error('[login]', error)
    return { error: "Sign-in isn't working right now. Please try again in a minute." }
  }

  // LESSON: We compare against environment variables, NOT a database.
  // For a single-user admin panel, this is perfectly secure and much simpler.
  const validUsername = process.env.ADMIN_USERNAME
  const validPassword = process.env.ADMIN_PASSWORD

  // Both are always checked, so the answer never hints at which one was wrong.
  const usernameOk = sameSecret(username, validUsername)
  const passwordOk = sameSecret(password, validPassword)
  if (!usernameOk || !passwordOk) {
    // Return an error message to display on the login form
    return { error: "That username and password don't match. Check both and try again." }
  }

  // Credentials are correct — create the session cookie and redirect
  await clearLoginAttempts(requestHeaders).catch((error) => console.error('[login]', error))
  await createSession()
  redirect('/admin')
}

export async function logout() {
  await deleteSession()
  redirect('/admin/login')
}
