import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

interface Stats {
  total_views: number; total_visitors: number; today_views: number; today_visitors: number
  daily: { day: string; views: number; visitors: number }[]
  top_pages: { path: string; views: number }[]
}

const nf = new Intl.NumberFormat('pt-PT')

export default function Visits() {
  const [days, setDays] = useState(30)
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    setError('')
    supabase.rpc('visit_stats', { p_days: days }).then(({ data, error: err }) => {
      if (err) { setError('Não foi possível carregar os acessos. Confirma que executaste a migração 0003.'); return }
      setStats(data as Stats)
    })
  }, [days])

  const max = Math.max(1, ...(stats?.daily.map(d => d.views) ?? [1]))
  return (
    <div>
      <div className="chips">
        {[7, 30, 90].map(d => <button key={d} className={days === d ? 'chip active' : 'chip'} onClick={() => setDays(d)}>{d} dias</button>)}
      </div>
      {error && <div className="notice">{error}</div>}
      {stats && (
        <>
          <div className="stat-grid">
            <div className="stat"><b>{nf.format(stats.total_views)}</b><small>Acessos (total)</small></div>
            <div className="stat"><b>{nf.format(stats.total_visitors)}</b><small>Pessoas diferentes (total)</small></div>
            <div className="stat"><b>{nf.format(stats.today_views)}</b><small>Acessos hoje</small></div>
            <div className="stat"><b>{nf.format(stats.today_visitors)}</b><small>Pessoas hoje</small></div>
          </div>
          <h3 className="sub-h">Acessos por dia</h3>
          {stats.daily.length === 0 ? <div className="empty-state">Ainda sem acessos registados neste período.</div> : (
            <div className="bars" role="img" aria-label="Acessos por dia">
              {stats.daily.map(d => (
                <div className="bar" key={d.day} title={`${d.day}: ${d.views} acessos, ${d.visitors} pessoas`}>
                  <span style={{ height: `${Math.max(4, (d.views / max) * 100)}%` }} />
                  <small>{d.day.slice(8)}</small>
                </div>
              ))}
            </div>
          )}
          <h3 className="sub-h">Páginas mais vistas</h3>
          <table className="cv-table stat-table"><tbody>
            {stats.top_pages.map(p => <tr key={p.path}><td>{p.path}</td><td>{nf.format(p.views)}</td></tr>)}
          </tbody></table>
          <p className="fineprint">Cada abertura de página conta como um acesso. “Pessoas diferentes” usa um identificador anónimo guardado no navegador (sem IP nem dados pessoais). Dias em hora UTC.</p>
        </>
      )}
    </div>
  )
}
