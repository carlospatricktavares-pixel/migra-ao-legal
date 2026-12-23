import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { trackVisit } from '../lib/track'

/** Regista um acesso por cada página aberta. Não conta administradores nem a área reservada. */
export default function TrackVisits() {
  const { pathname } = useLocation()
  const { loading, roles } = useAuth()
  const last = useRef('')
  const isAdmin = roles.includes('admin')
  useEffect(() => {
    if (loading || isAdmin || pathname.startsWith('/painel') || last.current === pathname) return
    last.current = pathname
    trackVisit(pathname)
  }, [pathname, loading, isAdmin])
  return null
}
