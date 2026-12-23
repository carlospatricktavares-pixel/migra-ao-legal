import { Link, Navigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Brand, ConfigNotice, MobileTabs } from '../components/Layout'
import { useAuth } from '../lib/auth'
import { roleLabels } from '../lib/types'
import AdminPanel from './dashboard/Admin'
import CompanyJobs from './dashboard/CompanyJobs'
import Journey from './dashboard/Journey'
import PartnerStatusCard from './dashboard/PartnerStatus'
import Profile from './dashboard/Profile'

export default function Dashboard() {
  const { user, roles, role, loading, signOut } = useAuth()
  if (loading) return <div className="dashboard"><main className="dash-main"><p className="muted">A carregar…</p></main></div>
  if (!user) return <Navigate to="/entrar" replace />
  const name = (user.user_metadata?.full_name as string | undefined)?.split(' ')[0]
  const canPostJobs = roles.includes('company') || roles.includes('recruiter')

  return (
    <div className="dashboard">
      <header className="dash-header">
        <Brand />
        <nav className="dash-nav">
          <Link to="/guias">Guias</Link><Link to="/parceiros">Parceiros</Link><Link to="/painel/conversas">Conversas</Link><Link to="/parceiros/pagamento">Pagamento parceiro</Link><Link to="/empregos">Empregos</Link><Link to="/curriculo">Currículo</Link>
          <button className="button button-outline button-small" onClick={() => void signOut()}>Sair</button>
        </nav>
      </header>
      <main className="dash-main">
        <span className="eyebrow">ÁREA RESERVADA</span>
        <h1>Olá{name ? `, ${name}` : ''}.</h1>
        <div className="dash-role"><ShieldCheck /> Perfil: <b>{roleLabels[role]}</b></div>
        <ConfigNotice />
        {role === 'admin' && <AdminPanel userId={user.id} />}
        {canPostJobs && <CompanyJobs userId={user.id} />}
        <section className="panel"><div className="panel-head"><h2>Conversas registadas</h2></div><p className="muted">Fala com parceiros dentro da plataforma e mantém mensagens e documentos no histórico.</p><Link className="button button-small" to="/painel/conversas">Abrir conversas</Link></section>
        <PartnerStatusCard userId={user.id} />
        <section className="panel"><div className="panel-head"><h2>Currículo Europass</h2></div><p className="muted">Cria o teu currículo e descarrega-o em PDF.</p><Link className="button button-small" to="/curriculo">Abrir criador de currículo</Link></section>
        <Journey userId={user.id} />
        <Profile userId={user.id} email={user.email ?? ''} />
      </main>
      <MobileTabs />
    </div>
  )
}
