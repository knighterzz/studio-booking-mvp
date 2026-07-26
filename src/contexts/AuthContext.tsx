import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { AuthContext, type AuthContextValue } from './auth'

const DEMO_KEY = 'studio-booking.demo-auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !isSupabaseConfigured && window.sessionStorage.getItem(DEMO_KEY) === 'true',
  )
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    supabase.auth.getSession().then(({ data }) => {
      setIsAuthenticated(Boolean(data.session))
      setIsLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session))
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated,
      isLoading,
      isDemoMode: !isSupabaseConfigured,
      async login(email, password) {
        if (!isSupabaseConfigured || !supabase) {
          if (email !== 'admin@studio.local' || password !== 'admin123') {
            throw new Error('Email atau password demo salah.')
          }
          window.sessionStorage.setItem(DEMO_KEY, 'true')
          setIsAuthenticated(true)
          return
        }

        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      },
      async logout() {
        if (!isSupabaseConfigured || !supabase) {
          window.sessionStorage.removeItem(DEMO_KEY)
          setIsAuthenticated(false)
          return
        }
        const { error } = await supabase.auth.signOut()
        if (error) throw error
      },
    }),
    [isAuthenticated, isLoading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
