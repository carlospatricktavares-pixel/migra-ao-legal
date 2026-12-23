import { useMemo, useState, type FormEvent } from 'react'
import { FileDown } from 'lucide-react'
import { PageHead } from '../components/Layout'
import { buildContractPdf, contractClauses, validateContract, DESTINOS, PAGAMENTOS, type ContractData } from '../lib/contract'

const empty: ContractData = { nome: '', documento: '', email: '', whatsapp: '', destino: 'Portugal', servico: '', valor: '', pagamento: 'Pix', aceitouContrato: false, autorizouInicio: false }

export default function ContractPage() {
  const [d, setD] = useState<ContractData>(empty)
  const [errors, setErrors] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const set = (k: keyof ContractData, v: string | boolean) => { setD(prev => ({ ...prev, [k]: v })); setDone(false) }
  const preview = useMemo(() => contractClauses({ ...d, nome: d.nome || '[seu nome]', documento: d.documento || '[documento]', email: d.email || '[e-mail]', whatsapp: d.whatsapp || '[WhatsApp]', servico: d.servico || '[serviço contratado]', valor: d.valor || '[valor]' }, new Date()), [d])

  function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateContract(d)
    setErrors(errs)
    if (errs.length) return
    const blob = buildContractPdf(d)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'contrato-migracao-legal.pdf'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    setDone(true)
  }

  return (
    <main className="page">
      <PageHead eyebrow="CONTRATO DE SERVIÇO" title="Formulário e contrato">
        <p>Preencha os dados, leia o contrato, aceite e baixe o PDF. Simples, em menos de 2 minutos.</p>
      </PageHead>
      <form className="contract-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <label>Nome completo<input autoComplete="name" value={d.nome} onChange={e => set('nome', e.target.value)} required /></label>
          <label>CPF ou passaporte<input value={d.documento} onChange={e => set('documento', e.target.value)} required /></label>
          <label>E-mail<input type="email" autoComplete="email" value={d.email} onChange={e => set('email', e.target.value)} required /></label>
          <label>WhatsApp (com DDD/país)<input type="tel" autoComplete="tel" placeholder="+55 11 90000-0000" value={d.whatsapp} onChange={e => set('whatsapp', e.target.value)} required /></label>
          <label>País de destino<select value={d.destino} onChange={e => set('destino', e.target.value)}>{DESTINOS.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Forma de pagamento<select value={d.pagamento} onChange={e => set('pagamento', e.target.value)}>{PAGAMENTOS.map(x => <option key={x}>{x}</option>)}</select></label>
          <label className="span2">Serviço contratado<input placeholder="Ex.: orientação e organização documental para visto de residência" value={d.servico} onChange={e => set('servico', e.target.value)} required /></label>
          <label>Valor combinado<input inputMode="decimal" placeholder="Ex.: 500 ou 250,00 €" value={d.valor} onChange={e => set('valor', e.target.value)} required /></label>
        </div>

        <h2>Leia o contrato</h2>
        <div className="contract-text" tabIndex={0} aria-label="Texto completo do contrato">
          {preview.map((l, i) => l ? <p key={i}>{l}</p> : <br key={i} />)}
        </div>

        <label className="terms-check">
          <input type="checkbox" checked={d.aceitouContrato} onChange={e => set('aceitouContrato', e.target.checked)} />
          <span>Li e aceito o contrato acima.</span>
        </label>
        <label className="terms-check">
          <input type="checkbox" checked={d.autorizouInicio} onChange={e => set('autorizouInicio', e.target.checked)} />
          <span>Autorizo o início imediato do serviço após o pagamento e reconheço que, feito o pagamento e iniciado o processo/serviço, não há devolução dos valores pagos pelos serviços já prestados/iniciados e custos incorridos, nos termos da cláusula 3 e dos direitos legais irrenunciáveis.</span>
        </label>

        {errors.length > 0 && (
          <div className="notice" role="alert"><ul>{errors.map(e => <li key={e}>{e}</li>)}</ul></div>
        )}
        <button className="button" type="submit"><FileDown size={17} /> Baixar contrato em PDF</button>
        {done && <p className="notice" role="status">PDF gerado e baixado. Guarde uma cópia e envie outra para a Migração Legal pelo canal combinado (WhatsApp/e-mail). Este formulário não envia e-mail automaticamente.</p>}
      </form>
    </main>
  )
}
