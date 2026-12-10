// Escolher o assunto para filtrar as questões: um botão "Assunto ▾" que abre a lista organizada
// (os mais usados no alto; depois todos em ordem alfabética, agrupados pela primeira palavra),
// com uma caixa para procurar.
import { useEffect, useRef, useState } from 'react';
import { organizarAssuntos } from '../jogo/banco';

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function FiltroAssunto({ assuntos, valor, aoMudar }: { assuntos: { assunto: string; total: number }[]; valor: string | null; aoMudar: (a: string | null) => void }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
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
        </div>
      )}
    </div>
  );
}
