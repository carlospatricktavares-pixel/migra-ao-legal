import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './supabase'
import { rolePriority, type AppRole } from './types'
import { PENDING_PRIVACY_CONSENT_KEY, PRIVACY_CONSENT_VERSION } from './privacy'

interface AuthState {
  user: User | null
  roles: AppRole[]
  role: AppRole
  loading: boolean
  signOut: () => Promise<void>
  reloadRoles: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [sessionChecked, setSessionChecked] = useState(!isSupabaseConfigured)
  const [roles, setRoles] = useState<AppRole[]>([])
  const [rolesFor, setRolesFor] = useState<string | null>(null)
  const uid = user?.id ?? null

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setSessionChecked(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const reloadRoles = useCallback(async () => {
    if (!supabase || !uid) { setRoles([]); setRolesFor(null); return }
    const { data } = await supabase.from('user_roles').select('role').eq('user_id', uid)
    setRoles((data ?? []).map(r => r.role as AppRole))
    setRolesFor(uid)
  }, [uid])

  useEffect(() => { void reloadRoles() }, [reloadRoles])

  useEffect(() => {
    if (!supabase || !uid) return
    if (window.localStorage.getItem(PENDING_PRIVACY_CONSENT_KEY) !== PRIVACY_CONSENT_VERSION) return
    void supabase.rpc('record_privacy_consent', { p_version: PRIVACY_CONSENT_VERSION }).then(({ error }) => {
      if (!error) window.localStorage.removeItem(PENDING_PRIVACY_CONSENT_KEY)
    })
  }, [uid])

  const value = useMemo<AuthState>(() => ({
    user,
    roles,
    role: rolePriority.find(r => roles.includes(r)) ?? 'immigrant',
    loading: !sessionChecked || (Boolean(uid) && rolesFor !== uid),
    signOut: async () => { await supabase?.auth.signOut() },
    reloadRoles
  }), [user, roles, sessionChecked, uid, rolesFor, reloadRoles])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
