import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { clearSession, decodeToken, getIdToken, signOut as cognitoSignOut } from '../lib/auth'

const AuthContext = createContext(null)

function userFromToken(idToken) {
  const claims = decodeToken(idToken)
  return { username: claims['cognito:username'], role: claims['custom:role'] }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore a saved session on page load.
  useEffect(() => {
    getIdToken()
      .then((token) => {
        const saved = token && userFromToken(token)
        if (saved?.role === 'admin') setUser(saved)
      })
      .finally(() => setLoading(false))
  }, [])

  // Only admins may use the portal.
  const startSession = useCallback((session) => {
    const next = userFromToken(session.idToken)
    if (next.role !== 'admin') {
      clearSession()
      throw new Error('not_admin')
    }
    setUser(next)
  }, [])

  const signOut = useCallback(async () => {
    setUser(null)
    await cognitoSignOut()
  }, [])

  const value = useMemo(() => ({ user, loading, startSession, signOut }), [user, loading, startSession, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
