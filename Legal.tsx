import { Link } from 'react-router-dom'
import { PageHead } from '../components/Layout'
import { PARTNER_PRICE_EUR } from '../lib/partners'
import { INFO_DISCLAIMER, LEGAL_IDENTITY } from '../lib/legal'

function LegalIdentity() {
  return (
    <>
      <h2>Identificação da entidade responsável</h2>
      <p>Entidade: {LEGAL_IDENTITY.entityName}<br />Identificação fiscal: {LEGAL_IDENTITY.taxId}<br />Sede: {LEGAL_IDENTITY.address}<br />Email oficial: {LEGAL_IDENTITY.contactEmail}<br />Telefone: {LEGAL_IDENTITY.contactPhone}</p>
    </>
  )
}

export function TermsPage() {
  return (
    <main className="page narrow legal-page">
      <PageHead eyebrow="CONDIÇÕES" title={<>Termos de utilização e <em>parceria.</em></>} />
      <LegalIdentity />
      <h2>1. Natureza da plataforma</h2>
      <p>A MIGRAÇÃO LEGAL disponibiliza informação geral, guias com ligação a fontes oficiais, um diretório de parceiros e uma área de oportunidades. {INFO_DISCLAIMER} Também não substitui aconselhamento fiscal ou profissional individual.</p>
      <h2>2. Contas e dados verdadeiros</h2>
      <p>Cada utilizador é responsável pela veracidade dos dados da conta e pela guarda da palavra-passe. Parceiros devem manter credenciais, contactos e descrição atualizados.</p>
      <h2>3. Candidatura e aprovação de parceiros</h2>
      <p>A candidatura de parceiro é analisada pela equipa e pode ser aprovada, rejeitada ou suspensa. A aprovação não garante clientes, receitas ou qualquer resultado comercial.</p>
      <h2>4. Mensalidade do convénio de parceiro</h2>
      <p>Após aprovação e conclusão do perfil (foto e Instagram), o parceiro pode ativar o convénio por <b>{PARTNER_PRICE_EUR} € por mês</b>, com renovação automática através do Stripe. O perfil só é publicado enquanto a candidatura estiver aprovada e a mensalidade ativa.</p>
      <p>O parceiro pode cancelar a renovação no portal de pagamento. O cancelamento produz efeitos no fim do período já pago, salvo indicação diferente apresentada no checkout. Se um pagamento falhar, o perfil pode ser ocultado até regularização.</p>
      <h2>5. Chat interno e documentos</h2>
      <p>O contacto inicial com parceiros deve ser feito pelo chat interno. Mensagens e documentos enviados ficam registados na plataforma e não podem ser apagados pelos participantes, para segurança, prova do atendimento e resolução de disputas.</p>
      <p>É proibido usar o chat para desviar o atendimento para fora da plataforma, partilhar contactos externos ou pedir pagamentos por fora. Mensagens com esses dados podem ser bloqueadas e registadas; reincidências podem levar à suspensão do parceiro ou da conta.</p>
      <h2>6. Vagas e candidaturas</h2>
      <p>Empresas e recrutadores aprovados e com mensalidade ativa podem submeter vagas para análise. A plataforma pode recusar ou remover conteúdos enganosos, discriminatórios ou contrários à lei.</p>
      <h2>7. Conduta e suspensão</h2>
      <p>É proibido publicar informação falsa, fazer-se passar por outra pessoa ou entidade, ou usar a plataforma para fins ilícitos. O incumprimento pode levar à suspensão ou remoção da conta e do perfil.</p>
      <p className="fineprint">Regras fiscais, faturação e reembolsos: {LEGAL_IDENTITY.billingAndRefunds}. Estas condições devem ser revistas pela entidade responsável antes da exploração comercial em produção.</p>
      <Link className="button" to="/parceiros/pagamento">Ir ao setor de pagamento</Link>
    </main>
  )
}

export function PrivacyPage() {
  return (
    <main className="page narrow legal-page">
      <PageHead eyebrow="PRIVACIDADE" title={<>Política de <em>privacidade.</em></>} />
      <LegalIdentity />
      <p>Contacto de proteção de dados: {LEGAL_IDENTITY.dataProtectionContact}<br />Prazos de conservação: {LEGAL_IDENTITY.retentionPeriods}<br />Subcontratantes: {LEGAL_IDENTITY.subprocessors}</p>
      <h2>Autorização na criação da conta — LGPD e RGPD</h2>
      <p>Ao criar uma conta, a pessoa confirma expressamente que autoriza a Migração Legal a tratar os seus dados pessoais e a partilhá-los apenas quando necessário para criar e gerir a conta, prestar os serviços solicitados, ligá-la aos parceiros que escolher e utilizar fornecedores essenciais ao funcionamento da plataforma. A versão da autorização e a data/hora da confirmação ficam registadas no perfil.</p>
      <p>Não vendemos dados pessoais. A partilha com um parceiro deve limitar-se aos dados necessários ao atendimento ou serviço pedido pela pessoa. O consentimento pode ser revogado através do contacto oficial da plataforma; a revogação não afeta tratamentos já realizados nem registos que devam ser conservados por obrigação legal, segurança ou prova.</p>
      <h2>Dados tratados</h2>
      <p>Tratamos os dados de conta e perfil que forneces, candidaturas a vagas, tarefas da jornada, mensagens e documentos do chat interno e, para parceiros, dados do negócio, foto, Instagram, contacto interno e estado da mensalidade.</p>
      <h2>Pagamentos</h2>
      <p>Os pagamentos de parceiros são processados pelo Stripe. Não recebemos nem guardamos o número completo do cartão. Guardamos apenas identificadores técnicos da subscrição e o seu estado, para ativar ou ocultar o perfil.</p>
      <h2>Perfil público do parceiro</h2>
      <p>Quando aprovado e com mensalidade ativa, podem ser publicados o nome do negócio, tipo de parceiro, país, descrição e foto. Email, telefone, website interno e Instagram não são publicados no diretório; o contacto inicial é feito pelo chat interno. Comerciais/vendedores e stands de carros aprovados podem publicar um link de produtos, planos ou do stand.</p>
      <h2>Chat e documentos</h2>
      <p>As conversas e os documentos anexados ficam guardados em área privada. Só os participantes podem aceder normalmente; a administração pode aceder para moderação, segurança e resolução de disputas. Tentativas bloqueadas de partilhar contactos externos ou pagamentos por fora também podem ficar registadas.</p>
      <h2>Medição de acessos</h2>
      <p>Registamos páginas visitadas com um identificador anónimo guardado no navegador, sem guardar o endereço IP nessa contagem. Administradores e a área reservada não são contados.</p>
      <h2>Currículo</h2>
      <p>Os dados do criador de currículo ficam guardados apenas no navegador do utilizador e podem ser apagados com o botão “Limpar”.</p>
      <h2>Partilha e fornecedores</h2>
      <p>Para funcionar, a plataforma pode recorrer a fornecedores de alojamento e base de dados, autenticação, pagamentos, email e inteligência artificial, apenas na medida necessária para prestar o serviço. Quando a pessoa inicia uma conversa ou pede um serviço, os dados que decidir enviar podem ser acedidos pelo parceiro escolhido. Transferências internacionais, quando existam, devem respeitar a LGPD, o RGPD e as salvaguardas aplicáveis.</p>
      <h2>Direitos</h2>
      <p>Podes pedir confirmação do tratamento, acesso, correção, portabilidade quando aplicável, eliminação, limitação ou oposição e revogação do consentimento através do contacto oficial da plataforma. Alguns registos de faturação, segurança e auditoria podem ter de ser conservados por obrigação legal.</p>
      <p className="fineprint">Os campos de identificação acima devem ser completados pela entidade responsável antes da produção.</p>
    </main>
  )
}
