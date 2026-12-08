// A "casca" do app: barra lateral com as seções, topo com a busca e o "+ Criar",
// o modelo de página (caminho, título, descrição e ações) e a página de Ajustes.
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { CamadaAvisos } from '../comum/avisos';
import {
  IcAjustes,
  IcTurmas,
  IcBusca,
  IcCasos,
  IcInicio,
  IcLei,
  IcLink,
  IcMais,
  IcOrientacao,
  IcPasta,
  IcPerguntas,
  IcProcesso,
  IcProjecao,
} from '../comum/Icones';
import { Logo } from '../comum/Logo';
import { MenuMais } from '../comum/MenuMais';
import { acaoDaNavegacao, irPara, useRota, type Acao, type Rota } from '../comum/navegacao';
import { SecaoLeis, SecaoTestes } from './Acervo';
import { Aula } from './Aula';
import { Busca } from './Busca';
import { Casos } from './Casos';
import { Figura } from './ConsultaTela';
import { Inicio } from './Inicio';
import { AdicionarMaterial, ListaMateriais } from './Materiais';
import { BotaoDrive } from './PainelDrive';
import { Processos } from './Processos';
import { AdicionarQuestoes, ListaQuestoes } from './Questoes';
import { Registro } from './Registro';
import { Pagina } from './Pagina';
import { AvisoAula, MinhasTurmas, SeletorTurma } from './Turmas';
import { useTurmaAtiva } from './FaixaTurma';
import { SinalVencidas, useVencidas } from './AlertaOrientacao';

// A orientação só é baixada quando aberta (não pesa na aula).
const Orientacoes = lazy(() => import('./Orientacoes').then((m) => ({ default: m.Orientacoes })));
// As provas (e os geradores de Word e PDF) também só são baixados quando abertos.
const ArquivosExportaveis = lazy(() => import('./ArquivosExportaveis').then((m) => ({ default: m.ArquivosExportaveis })));

interface Secao {
  /** Página que abre ao clicar na seção. */
  rota: Rota;
  rotulo: string;
  icone: ReactNode;
  /** As páginas da seção, que aparecem como abas no alto (quando há mais de uma). */
  abas: { rota: Rota; rotulo: string }[];
}

/** A barra lateral: poucas seções; as páginas de cada uma viram abas no alto. */
const SECOES: Secao[] = [
  { rota: 'inicio', rotulo: 'Início', icone: <IcInicio />, abas: [{ rota: 'inicio', rotulo: 'Início' }] },
  { rota: 'aula', rotulo: 'Aula', icone: <IcProjecao />, abas: [{ rota: 'aula', rotulo: 'Aula' }] },
  {
    rota: 'leis',
    rotulo: 'Biblioteca',
    icone: <IcLei />,
    abas: [
      { rota: 'leis', rotulo: 'Leis' },
      { rota: 'materiais', rotulo: 'Materiais' },
    ],
  },
  {
    rota: 'questoes',
    rotulo: 'Atividades',
    icone: <IcPerguntas />,
    abas: [
      { rota: 'questoes', rotulo: 'Questões' },
      { rota: 'casos', rotulo: 'Casos' },
      { rota: 'processos', rotulo: 'Processos' },
    ],
  },
  {
    rota: 'turmas',
    rotulo: 'Turmas',
    icone: <IcTurmas />,
    abas: [
      { rota: 'turmas', rotulo: 'Minhas turmas' },
      { rota: 'resultados', rotulo: 'Resultados' },
      { rota: 'registro', rotulo: 'Registro das aulas' },
      { rota: 'exportaveis', rotulo: 'Arquivos exportáveis' },
    ],
  },
  { rota: 'orientacoes', rotulo: 'Orientandos', icone: <IcOrientacao />, abas: [{ rota: 'orientacoes', rotulo: 'Orientandos' }] },
];

const secaoDe = (rota: Rota) => SECOES.find((s) => s.abas.some((a) => a.rota === rota));

/** Itens do "+ Criar". */
const CRIAR: { rota: Rota; acao: Acao; rotulo: string; desc: string; icone: ReactNode; cor: string }[] = [
  { rota: 'questoes', acao: 'novas-questoes', rotulo: 'Questões', desc: 'escrever, colar ou pedir à IA', icone: <IcPerguntas />, cor: '#dfe9e3' },
  { rota: 'casos', acao: 'novo-caso', rotulo: 'Caso', desc: 'para o jogo Consulta', icone: <IcCasos />, cor: '#e8e2ee' },
  { rota: 'processos', acao: 'novo-processo', rotulo: 'Processo', desc: 'em branco ou colado em texto', icone: <IcProcesso />, cor: '#e3e8ee' },
  { rota: 'questoes', acao: 'novo-treino', rotulo: 'Treino em casa', desc: 'link e QR para a turma', icone: <IcLink />, cor: '#fbe3dc' },
  { rota: 'materiais', acao: 'novo-material', rotulo: 'Material', desc: 'PDF ou imagem', icone: <IcPasta />, cor: '#efe9d9' },
  { rota: 'leis', acao: 'nova-lei', rotulo: 'Lei', desc: 'importar do Planalto', icone: <IcLei />, cor: '#e4ebe6' },
];

function MenuCriar({ aoFechar }: { aoFechar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fora = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && aoFechar();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('mousedown', fora);
      window.removeEventListener('keydown', esc);
    };
  }, [aoFechar]);
  return (
    <div ref={ref} className="menu-criar" role="menu" aria-label="Criar">
      {CRIAR.map((c) => (
        <button
          key={c.acao}
          type="button"
          role="menuitem"
          className="menu-criar-op"
          onClick={() => {
            aoFechar();
            irPara(c.rota, c.acao);
          }}
        >
          <span className="menu-criar-ic" style={{ background: c.cor }}>
            {c.icone}
          </span>
          <span>
            <strong>{c.rotulo}</strong>
            <span>{c.desc}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function BotaoAcao({ children, onClick, principal = false }: { children: ReactNode; onClick: () => void; principal?: boolean }) {
  return (
    <button className={`botao com-icone${principal ? ' escuro' : ''}`} onClick={onClick}>
      {principal && <IcMais tamanho={18} />}
      {children}
    </button>
  );
}

function PaginaLeis({ acao }: { acao: Acao | null }) {
  const [importando, setImportando] = useState(acao === 'nova-lei');
  return (
    <Pagina
      titulo="Leis"
      descricao="As leis do acervo, para projetar e citar na aula. Ficam neste computador e no seu Google Drive."
      acoes={!importando && <BotaoAcao principal onClick={() => setImportando(true)}>Importar lei</BotaoAcao>}
    >
      <SecaoLeis importando={importando} setImportando={setImportando} />
    </Pagina>
  );
}

function PaginaMateriais({ acao }: { acao: Acao | null }) {
  const [adicionando, setAdicionando] = useState(acao === 'novo-material');
  return (
    <Pagina
      titulo="Materiais"
      filtravel
      descricao="Slides e PDFs para projetar na aula."
      acoes={!adicionando && <BotaoAcao principal onClick={() => setAdicionando(true)}>Adicionar material</BotaoAcao>}
    >
      {adicionando ? <AdicionarMaterial aoVer={() => setAdicionando(false)} /> : <ListaMateriais aoAdicionar={() => setAdicionando(true)} />}
    </Pagina>
  );
}

function PaginaQuestoes({ acao }: { acao: Acao | null }) {
  const [adicionando, setAdicionando] = useState(acao === 'novas-questoes');
  const [chave, setChave] = useState(0);
  /** Abre a lista numa seção, já com um formulário aberto (questionário ou treino). */
  const abrirEm = (secao: 'questionarios' | 'treinos', marca: string) => {
    try {
      sessionStorage.setItem('vide.secaoQuestoes', secao);
      sessionStorage.setItem(marca, '1');
    } catch {
      /* ignore */
    }
    setAdicionando(false);
    setChave((n) => n + 1);
  };
  useState(() => {
    if (acao === 'novo-treino') abrirEm('treinos', 'vide.criarTreino');
  });
  return (
    <Pagina
      titulo="Questões"
      filtravel
      descricao="Questões e questionários para os jogos em sala e os treinos em casa."
      acoes={
        !adicionando && (
          <MenuMais
            classe="botao com-icone escuro"
            titulo="Adicionar"
            rotulo={
              <>
                <IcMais tamanho={18} /> Adicionar <span className="seta-menu">▾</span>
              </>
            }
            opcoes={[
              { rotulo: 'Questões', desc: 'escrever, colar várias ou pedir à IA', aoClicar: () => setAdicionando(true) },
              { rotulo: 'Questionário', desc: 'uma sequência de questões para um jogo', aoClicar: () => abrirEm('questionarios', 'vide.novoQuestionario') },
              { rotulo: 'Treino em casa', desc: 'link e QR para a turma treinar', aoClicar: () => abrirEm('treinos', 'vide.criarTreino') },
            ]}
          />
        )
      }
    >
      {adicionando ? <AdicionarQuestoes aoVer={() => setAdicionando(false)} /> : <ListaQuestoes key={chave} aoAdicionar={() => setAdicionando(true)} />}
    </Pagina>
  );
}

function PaginaCasos({ acao }: { acao: Acao | null }) {
  const [chave, setChave] = useState(0);
  const abrirAdicionar = () => {
    try {
      sessionStorage.setItem('vide.secaoCasos', 'adicionar');
    } catch {
      /* ignore */
    }
    setChave((n) => n + 1);
  };
  // "+ Criar › Caso": a seção de casos já abre em "Adicionar casos".
  useState(() => {
    if (acao !== 'novo-caso') return;
    try {
      sessionStorage.setItem('vide.secaoCasos', 'adicionar');
    } catch {
      /* ignore */
    }
  });
  return (
    <Pagina titulo="Casos" filtravel descricao="Casos com personagens para o jogo Consulta e para o treino em casa." acoes={<BotaoAcao principal onClick={abrirAdicionar}>Adicionar casos</BotaoAcao>}>
      <Casos key={chave} />
    </Pagina>
  );
}

function PaginaProcessos({ acao }: { acao: Acao | null }) {
  const [pedido, setPedido] = useState<{ acao: Acao | null; n: number }>({ acao, n: 0 });
  return (
    <Pagina
      titulo="Processos da turma"
      filtravel
      descricao="Processos fictícios que a turma acompanha ao longo do semestre."
      acoes={
        <>
          <BotaoAcao onClick={() => setPedido((p) => ({ acao: 'colar-processo', n: p.n + 1 }))}>Colar processo</BotaoAcao>
          <BotaoAcao principal onClick={() => setPedido((p) => ({ acao: 'novo-processo', n: p.n + 1 }))}>
            Novo processo
          </BotaoAcao>
        </>
      }
    >
      <Processos key={pedido.n} acao={pedido.acao} />
    </Pagina>
  );
}

function Ajustes() {
  return (
    <Pagina titulo="Ajustes" descricao="Google Drive, conferência das leis e informações do app.">
      <section className="cartao ajustes-bloco">
        <h2>Google Drive</h2>
        <p className="ajuda">Guarda e sincroniza o acervo (leis, materiais, questões, casos, processos e registros das aulas) numa pasta "Vide" do seu Drive.</p>
        <div>
          <BotaoDrive />
        </div>
      </section>
      <section className="cartao ajustes-bloco">
        <h2>Lei principal da aula</h2>
        <p className="ajuda">É a lei usada quando você cita um artigo sem dizer qual ("artigo 70"). Escolha em Biblioteca › Leis.</p>
        <div>
          <button className="botao" onClick={() => irPara('leis')}>
            Ir para Leis
          </button>
        </div>
      </section>
      <details className="ajustes-bloco ajustes-avancado">
        <summary>Avançado · conferência das leis e teste do detector</summary>
        <SecaoTestes />
      </details>
      <p className="ajuda">Vide · versão {__VERSAO__.replace(/\.0$/, '')} (protótipo de teste)</p>
    </Pagina>
  );
}

function BarraLateral({ rota, recolhida }: { rota: Rota; recolhida: boolean }) {
  const vencidas = useVencidas();
  const atual = secaoDe(rota);
  return (
    <aside className={`lateral${recolhida ? ' recolhida' : ''}`} aria-label="Seções do Vide" data-ui>
      <button className="lateral-logo" onClick={() => irPara('inicio')} aria-label="Início">
        <Logo altura={recolhida ? 30 : 28} soSimbolo={recolhida} />
      </button>
      <SeletorTurma recolhido={recolhida} />
      <nav className="lateral-nav">
        {SECOES.map((it) => (
          <a
            key={it.rota}
            href={`#${it.rota}`}
            className="lateral-item"
            aria-current={atual === it ? 'page' : undefined}
            title={recolhida ? it.rotulo : undefined}
            onClick={(e) => {
              // Clicar na página em que já está: volta ao começo dela.
              e.preventDefault();
              irPara(it.rota);
            }}
          >
            {it.icone}
            {!recolhida && <span>{it.rotulo}</span>}
            {it.rota === 'orientacoes' && <SinalVencidas n={vencidas} ponto={recolhida} />}
          </a>
        ))}
      </nav>
      <div className="lateral-rodape">
        <a
          href="#ajustes"
          className="lateral-item"
          aria-current={rota === 'ajustes' ? 'page' : undefined}
          title={recolhida ? 'Ajustes' : undefined}
          onClick={(e) => (e.preventDefault(), irPara('ajustes'))}
        >
          <IcAjustes />
          {!recolhida && <span>Ajustes</span>}
        </a>
        {/* O Google Drive: a nuvem com a luz da situação (verde: sincronizado). */}
        <span className="lateral-drive">
          <BotaoDrive compacto />
        </span>
      </div>
    </aside>
  );
}

/** As páginas da seção aberta, como abas no alto (no computador e no celular). */
function AbasGrupo({ rota }: { rota: Rota }) {
  const secao = secaoDe(rota);
  if (!secao || secao.abas.length < 2) return null;
  return (
    <nav className="abas-grupo" aria-label={secao.rotulo} data-ui>
      {secao.abas.map((i) => (
        <a key={i.rota} href={`#${i.rota}`} aria-current={i.rota === rota ? 'page' : undefined} onClick={(e) => (e.preventDefault(), irPara(i.rota))}>
          {i.rotulo}
        </a>
      ))}
    </nav>
  );
}

/** A aula é conduzida no computador; no celular, explica como usá-lo como controle. */
function AulaNoCelular() {
  return (
    <div className="pagina aula-no-celular">
      <div className="vazio-guia">
        <Figura id="juiz-m" expressao="feliz" className="vazio-guia-figura" />
        <div>
          <h2>A aula é conduzida no computador</h2>
          <p className="ajuda">
            Abra o Vide no computador ligado ao projetor. Lá, na <strong>Aula</strong>, toque em <strong>Celular</strong> › <strong>Gerar QR code</strong> e leia o QR
            com a câmera deste celular: ele vira microfone e controle remoto.
          </p>
        </div>
      </div>
    </div>
  );
}

function BarraCelular({ rota }: { rota: Rota }) {
  const vencidas = useVencidas();
  const itens: [Rota, string, ReactNode, Rota[]][] = [
    // No celular, a aula não é conduzida (ele vira controle pelo QR da tela do computador):
    // a Orientação ocupa o lugar da Aula na barra.
    ['inicio', 'Início', <IcInicio key="i" />, ['inicio', 'aula']],
    ['materiais', 'Biblioteca', <IcPasta key="b" />, ['leis', 'materiais']],
    ['questoes', 'Atividades', <IcPerguntas key="q" />, ['questoes', 'casos', 'processos']],
    ['turmas', 'Turmas', <IcTurmas key="t" />, ['turmas', 'resultados', 'registro', 'exportaveis']],
    ['orientacoes', 'Orientação', <IcOrientacao key="o" />, ['orientacoes']],
  ];
  return (
    <nav className="barra-celular" aria-label="Seções" data-ui>
      {itens.map(([r, rot, ic, grupo]) => (
        <a key={r} href={`#${r}`} aria-current={grupo.includes(rota) ? 'page' : undefined}>
          {ic}
          <span>{rot}</span>
          {r === 'orientacoes' && <SinalVencidas n={vencidas} ponto />}
        </a>
      ))}
    </nav>
  );
}

export function Casca() {
  const { rota, versao } = useRota();
  const [criar, setCriar] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const naAula = rota === 'aula';

  // Ctrl + K (ou ⌘ K) abre a busca de qualquer lugar.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBuscando(true);
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  const { ativa, tudo } = useTurmaAtiva();
  // Trocar de turma (ou "mostrar tudo") recarrega a página aberta.
  const chave = `${rota}:${versao}:${ativa?.turmaId ?? ''}:${tudo}`;
  const a = acaoDaNavegacao(versao);
  return (
    <div className={`casca${naAula ? ' na-aula' : ''}`}>
      <BarraLateral rota={rota} recolhida={naAula} />
      <div className="casca-principal">
        <AvisoAula />
        {!naAula && (
          <header className="casca-topo" data-ui>
            <a href="#inicio" className="topo-logo" onClick={(e) => (e.preventDefault(), irPara('inicio'))} aria-label="Início">
              <Logo altura={24} />
            </a>
            <button className="busca-gatilho" onClick={() => setBuscando(true)}>
              <IcBusca tamanho={18} />
              <span>Buscar artigo, material, questão, caso, processo…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <span className="espaco" />
            <span className="topo-drive-caixa">
              <BotaoDrive compacto />
            </span>
            <a href="#ajustes" className="topo-ajustes" onClick={(e) => (e.preventDefault(), irPara('ajustes'))} aria-label="Ajustes">
              <IcAjustes />
            </a>
            <div className="criar-caixa">
              <button className="botao-criar" onClick={() => setCriar(!criar)} aria-expanded={criar}>
                <IcMais tamanho={18} /> Criar
              </button>
              {criar && <MenuCriar aoFechar={() => setCriar(false)} />}
            </div>
          </header>
        )}
        <main className={`casca-conteudo${naAula ? ' aula-conteudo' : ''}`}>
          {/* A aula continua montada (e ouvindo) mesmo em outra página. */}
          <div className="aula-caixa" style={{ display: naAula ? 'block' : 'none', height: '100%' }}>
            <Aula ativa={naAula} />
          </div>
          {naAula && <AulaNoCelular />}
          {!naAula && <AbasGrupo rota={rota} />}
          {rota === 'inicio' && <Inicio key={chave} />}
          {rota === 'leis' && <PaginaLeis key={chave} acao={a} />}
          {rota === 'materiais' && <PaginaMateriais key={chave} acao={a} />}
          {rota === 'questoes' && <PaginaQuestoes key={chave} acao={a} />}
          {rota === 'casos' && <PaginaCasos key={chave} acao={a} />}
          {rota === 'processos' && <PaginaProcessos key={chave} acao={a} />}
          {rota === 'resultados' && (
            <Pagina key={chave} titulo="Resultados" filtravel descricao="Os números de cada jogo, sem nomes de alunos.">
              <ListaQuestoes aoAdicionar={() => irPara('questoes', 'novas-questoes')} secaoFixa="resultados" />
            </Pagina>
          )}
          {rota === 'registro' && (
            <Pagina key={chave} titulo="Registro das aulas" filtravel descricao="Cada aula vira uma sessão, com a transcrição e o que foi projetado.">
              <Registro />
            </Pagina>
          )}
          {rota === 'ajustes' && <Ajustes key={chave} />}
          {rota === 'turmas' && <MinhasTurmas key={chave} />}
          {rota === 'exportaveis' && (
            <Suspense fallback={<p className="ajuda pagina">Carregando…</p>}>
              <ArquivosExportaveis key={chave} />
            </Suspense>
          )}
          {rota === 'orientacoes' && (
            <Suspense fallback={<p className="ajuda pagina">Carregando…</p>}>
              <Orientacoes key={chave} />
            </Suspense>
          )}
        </main>
      </div>
      <BarraCelular rota={rota} />
      {buscando && <Busca aoFechar={() => setBuscando(false)} />}
      <CamadaAvisos />
    </div>
  );
}
