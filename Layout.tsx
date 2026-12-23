import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, Compass, FileText, House, Menu, Scale, User, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'

export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src="/logo-icon.png" alt="" className="brand-logo" />
      <span>MIGRAÇÃO <b>LEGAL</b></span>
    </Link>
  )
}

export function Header() {
  const [open, setOpen] = useState(false)
  const { user, signOut } = useAuth()
  const close = () => setOpen(false)
  return (
    <header className="header no-print">
      <Brand />
      <button className="mobile-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open}>{open ? <X /> : <Menu />}</button>
      <nav className={open ? 'nav nav-open' : 'nav'}>
        <Link to="/guias" onClick={close}>Guias</Link>
        <Link to="/simulador" onClick={close}>Simulador</Link>
        <Link to="/parceiros" onClick={close}>Parceiros</Link>
        <Link to="/empregos" onClick={close}>Empregos</Link>
        <Link to="/curriculo" onClick={close}>Currículo</Link>
        <Link to="/doutor-legal" onClick={close}>Doutor Legal</Link>
        {user ? (
          <>
            <Link to="/painel/conversas" onClick={close}>Conversas</Link>
            <Link className="button button-small" to="/painel" onClick={close}>O meu painel <ArrowRight size={15} /></Link>
            <button className="nav-login linklike" onClick={() => { close(); void signOut() }}>Sair</button>
          </>
        ) : (
          <>
            <Link className="nav-login" to="/entrar" onClick={close}>Entrar</Link>
            <Link className="button button-small" to="/registar" onClick={close}>Criar conta <ArrowRight size={15} /></Link>
          </>
        )}
      </nav>
    </header>
  )
}

/** Barra inferior de navegação, só visível no telemóvel. */
export function MobileTabs() {
  const { user } = useAuth()
  const items = [
    { to: '/', label: 'Início', icon: House, end: true },
    { to: '/guias', label: 'Guias', icon: Compass, end: false },
    { to: '/empregos', label: 'Vagas', icon: BriefcaseBusiness, end: false },
    { to: '/curriculo', label: 'CV', icon: FileText, end: false },
    { to: '/doutor-legal', label: 'Doutor', icon: Scale, end: false },
    { to: user ? '/painel' : '/entrar', label: user ? 'Painel' : 'Entrar', icon: User, end: false }
  ]
  return (
    <nav className="tabbar no-print" aria-label="Navegação principal">
      {items.map(i => (
        <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
          <i.icon size={21} /><span>{i.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function Footer() {
  return (
    <footer className="footer no-print">
      <Brand />
      <p>Informação, orientação e ligações para a tua jornada migratória.</p>
      <nav className="footer-links" aria-label="Ligações do rodapé">
        <Link to="/parceiros">Parceiros</Link>
        <Link to="/parceiros/pagamento">Setor de pagamento</Link>
        <Link to="/doutor-legal">Doutor Legal</Link>
        <Link to="/contrato">Contrato de serviço</Link>
        <Link to="/termos">Termos</Link>
        <Link to="/privacidade">Privacidade</Link>
      </nav>
      <small>© {new Date().getFullYear()} MIGRAÇÃO LEGAL. Informação geral; não substitui aconselhamento jurídico individual.</small>
    </footer>
  )
}

export function ConfigNotice() {
  if (isSupabaseConfigured) return null
  return (
    <div className="notice notice-wide">
      A base de dados ainda não está ligada. Preenche <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no ficheiro <code>.env</code> (ver README).
    </div>
  )
}

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="page-head">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {children}
    </section>
  )
}

export function PublicLayout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
      <MobileTabs />
    </>
  )
}
