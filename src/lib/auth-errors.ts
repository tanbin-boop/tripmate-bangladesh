const knownMessages: Record<string, string> = {
  'Invalid login credentials': 'Email or password is incorrect.',
  'Email not confirmed': 'Confirm your email address before logging in.',
  'User already registered': 'An account with this email already exists. Try logging in.',
  'Password should be at least 6 characters': 'Use a password with at least 6 characters.',
  'Signup requires a valid password': 'Choose a stronger password.',
  'Unable to validate email address: invalid format': 'Enter a valid email address.',
  'Email rate limit exceeded': 'Too many attempts. Wait a minute and try again.',
  'For security purposes, you can only request this after 60 seconds.':
    'Please wait a minute before trying again.',
}

export function authErrorMessage(message: string) {
  const direct = knownMessages[message]
  if (direct) return direct

  const lower = message.toLowerCase()

  if (lower.includes('invalid login credentials')) {
    return 'Email or password is incorrect.'
  }
  if (lower.includes('already registered')) {
    return 'An account with this email already exists. Try logging in.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirm your email address before logging in.'
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Wait a minute and try again.'
  }
  if (lower.includes('password')) {
    return 'Check your password and try again.'
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Could not reach the server. Check your connection and try again.'
  }

  return 'Something went wrong. Please try again.'
}
