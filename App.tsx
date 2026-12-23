import { Suspense, lazy } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { PublicLayout } from './components/Layout'
import TrackVisits from './components/TrackVisits'

const Home = lazy(() => import('./pages/Home'))
const GuidesPage = lazy(() => import('./pages/Guides').then(m => ({ default: m.GuidesPage })))
const GuideDetail = lazy(() => import('./pages/Guides').then(m => ({ default: m.GuideDetail })))
const JobsPage = lazy(() => import('./pages/Jobs'))
const PartnersPage = lazy(() => import('./pages/Partners'))
const PartnerPaymentPage = lazy(() => import('./pages/PartnerPayment'))
const TermsPage = lazy(() => import('./pages/Legal').then(m => ({ default: m.TermsPage })))
const PrivacyPage = lazy(() => import('./pages/Legal').then(m => ({ default: m.PrivacyPage })))
const AuthPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.AuthPage })))
const ForgotPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.ForgotPage })))
const ResetPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.ResetPage })))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ChatPage = lazy(() => import('./pages/Chat'))
const CvPage = lazy(() => import('./pages/Cv'))
const DoutorLegalPage = lazy(() => import('./pages/DoutorLegal'))
const SimulatorPage = lazy(() => import('./pages/Simulator'))
const DocumentarySpainPage = lazy(() => import('./pages/DocumentarySpain'))
const ContractPage = lazy(() => import('./pages/Contract'))

export default function App() {
  return (
    <>
      <TrackVisits />
      <Suspense fallback={<main className="page"><p className="muted">A carregar…</p></main>}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/guias" element={<GuidesPage />} />
            <Route path="/guias/:slug" element={<GuideDetail />} />
            <Route path="/parceiros" element={<PartnersPage />} />
            <Route path="/parceiros/pagamento" element={<PartnerPaymentPage />} />
            <Route path="/empregos" element={<JobsPage />} />
            <Route path="/curriculo" element={<CvPage />} />
            <Route path="/doutor-legal" element={<DoutorLegalPage />} />
            <Route path="/simulador" element={<SimulatorPage />} />
            <Route path="/documentario-espanha" element={<DocumentarySpainPage />} />
            <Route path="/contrato" element={<ContractPage />} />
            <Route path="/termos" element={<TermsPage />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
            <Route path="/entrar" element={<AuthPage />} />
            <Route path="/registar" element={<AuthPage register />} />
            <Route path="/recuperar" element={<ForgotPage />} />
            <Route path="/nova-palavra-passe" element={<ResetPage />} />
            <Route path="*" element={<main className="not-found"><h1>Página não encontrada</h1><Link to="/">Voltar ao início</Link></main>} />
          </Route>
          <Route path="/painel" element={<Dashboard />} />
          <Route path="/painel/conversas" element={<ChatPage />} />
          <Route path="/painel/conversas/:id" element={<ChatPage />} />
        </Routes>
      </Suspense>
    </>
  )
}
