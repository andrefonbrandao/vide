// Escolher o assunto para filtrar as questões: um botão "Assunto ▾" que abre a lista organizada
// (os mais usados no alto; depois todos em ordem alfabética, agrupados pela primeira palavra),
// com uma caixa para procurar.
import { useEffect, useMemo, useRef, useState } from 'react';
import { avisar, confirmar } from '../comum/avisos';
import { assuntosParecidos, juntarAssuntos, organizarAssuntos } from '../jogo/banco';

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function FiltroAssunto({ assuntos, valor, aoMudar }: { assuntos: { assunto: string; total: number }[]; valor: string | null; aoMudar: (a: string | null) => void }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [juntando, setJuntando] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setAberto(false);
    };
    window.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc, true);
    return () => {
      window.removeEventListener('mousedown', fora);
      window.removeEventListener('keydown', esc, true);
    };
  }, [aberto]);
  if (!assuntos.length) return null;

  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  const filtrados = termos.length ? assuntos.filter((a) => termos.every((t) => semAcento(a.assunto).includes(t))) : assuntos;
  const { topo, grupos } = organizarAssuntos(filtrados);
  const escolher = (a: string | null) => {
    aoMudar(a);
    setAberto(false);
    setBusca('');
  };
  const opcao = (a: { assunto: string; total: number }, recuo = false) => (
    <button key={a.assunto} type="button" role="option" aria-selected={valor === a.assunto} className={`fa-opcao${valor === a.assunto ? ' atual' : ''}${recuo ? ' recuo' : ''}`} onClick={() => escolher(a.assunto)}>
      <span>{a.assunto}</span>
      <span className="total">{a.total}</span>
    </button>
  );
  const total = assuntos.reduce((s, a) => s + a.total, 0);
  return (
    <div className="fa" ref={ref}>
      <button type="button" className={`botao pequeno fa-gatilho${valor ? ' escuro' : ''}`} aria-haspopup="listbox" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        {valor ? `Assunto: ${valor}` : `Assunto (${assuntos.length})`} <span className="seta-menu">▾</span>
      </button>
      {valor && (
        <button type="button" className="link-discreto" onClick={() => aoMudar(null)}>
          limpar
        </button>
      )}
      {aberto && (
        <div className="fa-painel">
          <input autoFocus type="search" className="fa-busca" placeholder={`Procurar entre ${assuntos.length} assuntos…`} value={busca} onChange={(e) => setBusca(e.target.value)} />
          <div className="fa-lista" role="listbox" aria-label="Assuntos" data-rolavel>
            {!termos.length && (
              <button type="button" role="option" aria-selected={!valor} className={`fa-opcao${!valor ? ' atual' : ''}`} onClick={() => escolher(null)}>
                <span>Todos os assuntos</span>
                <span className="total">{total}</span>
              </button>
            )}
            {topo.length > 0 && !termos.length && (
              <>
                <div className="fa-titulo">Mais usados</div>
                {topo.map((a) => opcao(a))}
                <div className="fa-titulo">Todos, de A a Z</div>
              </>
            )}
            {grupos.map((g) =>
              g.titulo ? (
                <div key={`g-${g.titulo}`} className="fa-grupo">
                  <div className="fa-grupo-nome">{g.titulo}…</div>
                  {g.itens.map((a) => opcao(a, true))}
                </div>
              ) : (
                opcao(g.itens[0])
              ),
            )}
            {termos.length > 0 && !filtrados.length && <p className="ajuda" style={{ margin: 8 }}>Nenhum assunto com "{busca.trim()}".</p>}
          </div>
          <button
            type="button"
            className="fa-rodape"
            onClick={() => {
              setAberto(false);
              setJuntando(true);
            }}
          >
            Juntar assuntos repetidos ou parecidos…
          </button>
        </div>
      )}
      {juntando && (
        <JuntarAssuntos
          assuntos={assuntos}
          aoFechar={() => setJuntando(false)}
          aoJuntar={(de, para) => valor && de.includes(valor) && aoMudar(para)}
        />
      )}
    </div>
  );
}

/** Janela para juntar assuntos: as sugestões (parecidos) e a escolha à mão. */
function JuntarAssuntos({ assuntos, aoFechar, aoJuntar }: { assuntos: { assunto: string; total: number }[]; aoFechar: () => void; aoJuntar: (de: string[], para: string) => void }) {
  const sugestoes = useMemo(() => assuntosParecidos(assuntos), [assuntos]);
  const [ignoradas, setIgnoradas] = useState<string[]>([]);
  const [nomes, setNomes] = useState<Record<string, string>>({});
  const [marcados, setMarcados] = useState<string[]>([]);
  const [nomeMao, setNomeMao] = useState('');
  const [busca, setBusca] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.confirmacao') && aoFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aoFechar]);

  const total = (lista: string[]) => assuntos.filter((a) => lista.includes(a.assunto)).reduce((s, a) => s + a.total, 0);
  const juntar = async (de: string[], para: string) => {
    const alvo = para.trim();
    if (!alvo || de.length < 1) return;
    const outros = de.filter((d) => d !== alvo);
    if (!outros.length) return;
    if (
      !(await confirmar({
        titulo: `Juntar em "${alvo}"?`,
        texto: `${de.map((d) => `"${d}"`).join(', ')} passam a ser um assunto só: "${alvo}". As questões continuam as mesmas; só o nome do assunto muda (até ${total(de)} marcações).`,
        botao: 'Juntar',
      }))
    )
      return;
    setOcupado(true);
    try {
      const n = await juntarAssuntos(de, alvo);
      aoJuntar(de, alvo);
      avisar(`Assuntos juntados: ${n} ${n === 1 ? 'questão atualizada' : 'questões atualizadas'}.`);
      setMarcados([]);
      setNomeMao('');
    } catch (err) {
      avisar((err as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  };

  const visiveis = sugestoes.filter((g) => !ignoradas.includes(g[0].assunto));
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  const lista = [...assuntos]
    .sort((a, b) => a.assunto.localeCompare(b.assunto, 'pt-BR', { sensitivity: 'base' }))
    .filter((a) => termos.every((t) => semAcento(a.assunto).includes(t)) || marcados.includes(a.assunto));
  const sugeridoMao = [...assuntos].filter((a) => marcados.includes(a.assunto)).sort((a, b) => b.total - a.total)[0]?.assunto ?? '';

  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="modal ja" role="dialog" aria-label="Juntar assuntos">
        <div className="ja-cab">
          <h2>Juntar assuntos</h2>
          <button type="button" className="botao pequeno" onClick={aoFechar}>
            Fechar
          </button>
        </div>
        <p className="ajuda" style={{ marginTop: 0 }}>
          Assuntos repetidos com nomes diferentes viram um só. As questões não mudam; só o nome do assunto.
        </p>

        <h3>Sugestões {visiveis.length > 0 && <span className="ajuda">({visiveis.length})</span>}</h3>
        {!visiveis.length && <p className="ajuda">Nenhum assunto parecido encontrado.</p>}
        <div className="ja-sugestoes">
          {visiveis.map((g) => {
            const chave = g[0].assunto;
            const nome = nomes[chave] ?? chave;
            return (
              <div key={chave} className="ja-sugestao">
                <ul>
                  {g.map((a) => (
                    <li key={a.assunto}>
                      <button type="button" className={`ja-nome${nome === a.assunto ? ' atual' : ''}`} title="Usar este nome" onClick={() => setNomes({ ...nomes, [chave]: a.assunto })}>
                        {a.assunto}
                      </button>{' '}
                      <span className="ajuda">{a.total}</span>
                    </li>
                  ))}
                </ul>
                <div className="ja-acoes">
                  <label className="ja-campo">
                    Fica como
                    <input value={nome} onChange={(e) => setNomes({ ...nomes, [chave]: e.target.value })} />
                  </label>
                  <button type="button" className="botao pequeno escuro" disabled={ocupado || !nome.trim()} onClick={() => void juntar(g.map((a) => a.assunto), nome)}>
                    Juntar
                  </button>
                  <button type="button" className="link-discreto" onClick={() => setIgnoradas([...ignoradas, chave])}>
                    não são iguais
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <h3>Escolher à mão</h3>
        <input type="search" className="fa-busca" placeholder="Procurar assunto…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="ja-lista" data-rolavel>
          {lista.map((a) => (
            <label key={a.assunto} className="ja-item">
              <input type="checkbox" checked={marcados.includes(a.assunto)} onChange={(e) => setMarcados(e.target.checked ? [...marcados, a.assunto] : marcados.filter((m) => m !== a.assunto))} />
              <span>{a.assunto}</span>
              <span className="ajuda">{a.total}</span>
            </label>
          ))}
        </div>
        <div className="ja-acoes">
          <label className="ja-campo">
            Juntar os {marcados.length} marcados em
            <input value={nomeMao || sugeridoMao} placeholder="nome do assunto" onChange={(e) => setNomeMao(e.target.value)} />
          </label>
          <button type="button" className="botao pequeno escuro" disabled={ocupado || marcados.length < 2 || !(nomeMao || sugeridoMao).trim()} onClick={() => void juntar(marcados, nomeMao || sugeridoMao)}>
            Juntar
          </button>
        </div>
      </div>
    </div>
  );
}
