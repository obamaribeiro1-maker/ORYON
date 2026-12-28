import React from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import type { AppRoute, NavigateOptions } from '../../hooks/useRouter';
import { PublicFooter, PublicHeader } from './PublicLayout';

interface LegalPageProps {
  isAuthenticated: boolean;
  buttonStyle?: 'solid' | 'gradient';
  onNavigate: (to: AppRoute, options?: NavigateOptions) => void;
}

const PRIVACY_SECTIONS: { id: string; title: string; paragraphs: string[]; bullets?: string[] }[] = [
  {
    id: 'dados-recolhidos',
    title: '1. Dados recolhidos',
    paragraphs: [
      'Apenas recolhemos as informações estritamente necessárias para o funcionamento da plataforma educativa ORYON e para guardar a tua evolução entre sessões.',
    ],
    bullets: [
      'Dados de conta: nome apresentado, endereço de email e identificador único de utilizador quando crias conta ou inicias sessão através do Firebase Authentication (email/palavra-passe ou Google).',
      'Dados de aprendizagem: idiomas e níveis selecionados, lições concluídas, palavras aprendidas, exercícios errados para revisão, histórico de sessões, XP, ofensivas, moedas virtuais, medalhas e troféus.',
      'Preferências da aplicação: tema visual, velocidade de áudio, efeitos sonoros, idioma de referência e definições de privacidade e notificações.',
      'Interações sociais opcionais: pedidos de amizade, lista de amigos, mensagens enviadas a amigos, utilizadores bloqueados e denúncias de mensagens.',
      'Pedidos de tradução e Tutor Chat: quando utilizas a tradução contextual de palavras/frases ou o Tutor Chat, o texto enviado é processado no servidor para gerar a resposta solicitada.',
    ],
  },
  {
    id: 'finalidade',
    title: '2. Finalidade da recolha',
    paragraphs: [
      'Os dados recolhidos são utilizados exclusivamente para:',
    ],
    bullets: [
      'Criar, autenticar e gerir a tua conta de estudante.',
      'Guardar e sincronizar o teu progresso nos cursos, missões diárias, ofensivas e recompensas.',
      'Permitir funcionalidades sociais opcionais (amigos, mensagens, incentivos e ligas semanais), de acordo com as tuas definições de privacidade.',
      'Responder a pedidos de tradução contextual e dúvidas enviadas ao Tutor Chat.',
      'Prevenir abusos e tratar denúncias de mensagens enviadas pela própria comunidade.',
    ],
  },
  {
    id: 'armazenamento',
    title: '3. Utilização e armazenamento dos dados',
    paragraphs: [
      'O ORYON combina armazenamento local no teu dispositivo com armazenamento na nuvem quando inicias sessão com conta verificada:',
    ],
    bullets: [
      'No dispositivo (localStorage): progresso de estudo, lição em curso, preferências visuais, favoritos do dicionário, histórico do Tutor Chat e cache temporária de traduções, permitindo continuidade mesmo com ligação intermitente.',
      'Na nuvem (Firebase Authentication e Cloud Firestore, fornecidos pela Google): dados de conta, sincronização do progresso, perfil público opcional (sem email), amizades, conversas, notificações e registo de moedas virtuais.',
      'Os pedidos enviados ao Tutor Chat e ao serviço de tradução contextual são processados através do servidor da aplicação sem armazenamento permanente das conversas no servidor.',
    ],
  },
  {
    id: 'protecao',
    title: '4. Proteção das informações',
    paragraphs: [
      'Aplicamos medidas técnicas compatíveis com a arquitetura atual da plataforma para reduzir o risco de acesso indevido:',
    ],
    bullets: [
      'Comunicação cifrada via HTTPS entre o navegador, o servidor e os serviços Firebase.',
      'Regras de segurança no Cloud Firestore que restringem a leitura e escrita dos dados privados ao titular da conta autenticada e com email verificado.',
      'Separação entre dados privados da conta (como o endereço de email) e os campos opcionais apresentados no perfil público ou nas ligas semanais.',
      'Validação de palavras-passe e autenticação geridas diretamente pelo Firebase Authentication; o ORYON não guarda palavras-passe em texto simples.',
    ],
  },
  {
    id: 'cookies',
    title: '5. Cookies e tecnologias semelhantes',
    paragraphs: [
      'O ORYON utiliza armazenamento local do navegador (localStorage) e mecanismos de sessão necessários à autenticação do Firebase para manter a tua sessão iniciada, guardar o estado das lições e recordar as tuas preferências de tema e idioma.',
      'Não utilizamos cookies de publicidade comportamental nem redes de anúncios de terceiros.',
    ],
  },
  {
    id: 'partilha',
    title: '6. Partilha de dados',
    paragraphs: [
      'Não vendemos, alugamos nem comercializamos dados pessoais dos utilizadores. A partilha ocorre apenas nos casos necessários ao funcionamento da plataforma:',
    ],
    bullets: [
      'Fornecedores de infraestrutura: Google / Firebase (autenticação e base de dados Firestore) e o serviço de geração de linguagem utilizado no servidor para o Tutor Chat e tradução contextual.',
      'Outros utilizadores do ORYON: apenas as informações que autorizares nas tuas definições de privacidade (nome, avatar, estatísticas selecionadas e mensagens enviadas diretamente a amigos). O teu email nunca é exibido publicamente.',
      'Obrigação legal: quando exigido por lei ou por autoridade competente.',
    ],
  },
  {
    id: 'direitos',
    title: '7. Direitos dos utilizadores',
    paragraphs: [
      'Tens o direito de aceder, corrigir, limitar e eliminar os teus dados pessoais, bem como ajustar a visibilidade do teu perfil em qualquer momento nas Definições da plataforma:',
    ],
    bullets: [
      'Consultar e atualizar o nome, biografia, avatar e preferências de privacidade diretamente no teu perfil.',
      'Escolher se o teu perfil aparece nas pesquisas e nas ligas semanais e se aceitas mensagens de amigos.',
      'Solicitar uma cópia dos dados associados à tua conta ou a correção de informações incorretas.',
      'Retirar o consentimento ou pedir a eliminação da tua conta e dos dados associados.',
    ],
  },
  {
    id: 'eliminacao',
    title: '8. Eliminação de conta e dados',
    paragraphs: [
      'Podes limpar imediatamente o progresso local nas Definições do ORYON através da opção de reposição de dados.',
      'Para solicitar a eliminação completa da tua conta de autenticação e dos registos guardados na nuvem (perfil, progresso sincronizado, amizades e histórico associado), envia um pedido através do contacto indicado abaixo utilizando o email da conta. O pedido será analisado e processado manualmente num prazo razoável.',
    ],
  },
  {
    id: 'contactos',
    title: '9. Contactos para questões de privacidade',
    paragraphs: [
      'Se tiveres dúvidas sobre esta política, sobre a forma como os teus dados são tratados ou se pretenderes exercer algum dos teus direitos, entra em contacto connosco:',
      'Suporte técnico: obamaribeiro1@gmail.com',
      'Esta política poderá ser atualizada quando forem adicionadas novas funcionalidades relevantes à plataforma. A data da última revisão estará sempre indicada no topo desta página.',
    ],
  },
];

export const PrivacyPolicyPage: React.FC<LegalPageProps> = ({
  isAuthenticated,
  buttonStyle = 'gradient',
  onNavigate,
}) => {
  return (
    <div className="min-h-dvh flex flex-col">
      <PublicHeader
        currentRoute="/privacidade"
        isAuthenticated={isAuthenticated}
        onNavigate={onNavigate}
        buttonStyle={buttonStyle}
      />

      <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 py-12 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-sm font-medium mb-8 hover:underline cursor-pointer"
          style={{ color: 'var(--oryon-text-muted)' }}
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar à página inicial
        </button>

        <div className="grid gap-10 lg:grid-cols-[240px_1fr] items-start">
          {/* Sticky desktop TOC */}
          <aside className="hidden lg:block sticky top-24 space-y-2.5 text-xs">
            <p className="font-semibold mb-3" style={{ color: 'var(--oryon-text)' }}>
              Nesta página
            </p>
            <nav className="flex flex-col space-y-2" aria-label="Índice da política de privacidade">
              {PRIVACY_SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="hover:underline leading-snug"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  {s.title}
                </a>
              ))}
            </nav>
          </aside>

          {/* Editorial content */}
          <article className="max-w-3xl space-y-10">
            <header className="space-y-3 border-b pb-8" style={{ borderColor: 'var(--oryon-border)' }}>
              <p className="text-xs font-semibold" style={{ color: 'var(--oryon-accent-text)' }}>
                Políticas de Privacidade
              </p>
              <h1
                className="font-display font-bold tracking-tight leading-tight"
                style={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.75rem)' }}
              >
                Transparência sobre os teus dados no ORYON
              </h1>
              <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
                Última atualização: dezembro de 2026
              </p>
              <p className="text-sm sm:text-base leading-relaxed pt-2" style={{ color: 'var(--oryon-text-muted)' }}>
                Esta política explica de forma direta que informações recolhemos, como as utilizamos
                para apoiar a tua aprendizagem de idiomas e quais as opções que tens para controlar
                ou eliminar os teus dados.
              </p>
            </header>

            {PRIVACY_SECTIONS.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-3.5">
                <h2 className="font-display text-xl font-bold tracking-tight">{section.title}</h2>
                {section.paragraphs.map((p, i) => (
                  <p
                    key={i}
                    className="text-sm sm:text-[15px] leading-relaxed"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul
                    className="list-disc pl-5 space-y-2 text-sm sm:text-[15px] leading-relaxed"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    {section.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            <div
              className="oryon-surface rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold">Questões sobre privacidade?</h3>
                <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
                  Envia-nos uma mensagem direta sobre dados, acesso ou eliminação de conta.
                </p>
              </div>
              <a
                href="mailto:obamaribeiro1@gmail.com"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-accent-text)' }}
              >
                <Mail className="h-4 w-4" />
                obamaribeiro1@gmail.com
              </a>
            </div>
          </article>
        </div>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
};

export const TermsPage: React.FC<LegalPageProps> = ({
  isAuthenticated,
  buttonStyle = 'gradient',
  onNavigate,
}) => {
  const sections = [
    {
      title: '1. Objeto e acesso à plataforma',
      body: 'O ORYON é uma plataforma educativa gratuita de aprendizagem de idiomas. Podes consultar a página inicial e as políticas públicas sem conta e criar uma conta gratuita para aceder ao painel de aprendizagem, sincronizar o progresso e utilizar as funcionalidades sociais.',
    },
    {
      title: '2. Contas de utilizador',
      body: 'És responsável pela exatidão das informações indicadas no registo e pela confidencialidade das tuas credenciais de acesso. Recomenda-se utilizar uma palavra-passe forte e não a partilhar com terceiros.',
    },
    {
      title: '3. Utilização aceitável e comunidade',
      body: 'Nas funcionalidades de perfil, pedidos de amizade e mensagens privadas, deves manter uma comunicação respeitosa. É proibido publicar conteúdo ofensivo, assédio, spam ou tentar comprometer a segurança ou a disponibilidade da plataforma.',
    },
    {
      title: '4. Conteúdos educativos e tradução contextual',
      body: 'Os cursos, lições e exercícios são disponibilizados para fins de estudo pessoal. As respostas do Tutor Chat e as traduções contextuais são geradas automaticamente e devem ser utilizadas como apoio pedagógico — podendo ocorrer imprecisões ocasionais.',
    },
    {
      title: '5. Disponibilidade e alterações',
      body: 'O ORYON evolui continuamente e poderá atualizar, reorganizar ou melhorar cursos, funcionalidades e estes Termos de Serviço ao longo do tempo. O uso continuado após alterações relevantes pressupõe a aceitação da versão atualizada.',
    },
    {
      title: '6. Contacto',
      body: 'Para questões relacionadas com estes Termos de Serviço ou com a utilização da conta, escreve para obamaribeiro1@gmail.com.',
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      <PublicHeader
        currentRoute="/termos"
        isAuthenticated={isAuthenticated}
        onNavigate={onNavigate}
        buttonStyle={buttonStyle}
      />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-sm font-medium hover:underline cursor-pointer"
          style={{ color: 'var(--oryon-text-muted)' }}
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar à página inicial
        </button>

        <header className="space-y-3 border-b pb-8" style={{ borderColor: 'var(--oryon-border)' }}>
          <p className="text-xs font-semibold" style={{ color: 'var(--oryon-accent-text)' }}>
            Termos de Serviço
          </p>
          <h1
            className="font-display font-bold tracking-tight leading-tight"
            style={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.75rem)' }}
          >
            Regras simples para utilizar o ORYON
          </h1>
          <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
            Última atualização: dezembro de 2026
          </p>
        </header>

        <div className="space-y-8">
          {sections.map((s) => (
            <section key={s.title} className="space-y-2.5">
              <h2 className="font-display text-xl font-bold tracking-tight">{s.title}</h2>
              <p
                className="text-sm sm:text-[15px] leading-relaxed"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                {s.body}
              </p>
            </section>
          ))}
        </div>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
};
