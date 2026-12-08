// Menu que abre de um botão ("⋯" ou "Adicionar ▾"): guarda as ações menos usadas para a tela
// ficar limpa. Fecha com Esc, com um clique fora ou ao escolher uma opção.
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface OpcaoMenu {
  rotulo: string;
  desc?: string;
  /** Ação que apaga ou desfaz algo: aparece em vermelho, no fim. */
  perigo?: boolean;
  desativada?: boolean;
  aoClicar: () => void;
}

function Lista({ opcoes, aoFechar, esquerda, acima }: { opcoes: OpcaoMenu[]; aoFechar: () => void; esquerda: boolean; acima: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fora = (e: MouseEvent) => ref.current && !ref.current.parentElement?.contains(e.target as Node) && aoFechar();
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      aoFechar();
    };
    window.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc, true);
    ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => {
      window.removeEventListener('mousedown', fora);
      window.removeEventListener('keydown', esc, true);
    };
  }, [aoFechar]);
  return (
    <div ref={ref} className={`ori-menu menu-mais${esquerda ? ' esquerda' : ''}${acima ? ' acima' : ''}`} role="menu">
      {opcoes.map((o) => (
        <button
          key={o.rotulo}
          type="button"
          role="menuitem"
          className={o.perigo ? 'perigo' : undefined}
          disabled={o.desativada}
          onClick={() => {
            aoFechar();
            o.aoClicar();
          }}
        >
          {o.rotulo}
          {o.desc && <small>{o.desc}</small>}
        </button>
      ))}
    </div>
  );
}

/** Botão que abre um menu de opções. Sem `rotulo`, é o "⋯". */
export function MenuMais({ opcoes, rotulo, classe = 'botao pequeno', titulo = 'Mais opções', esquerda = false, acima = false }: { opcoes: OpcaoMenu[]; rotulo?: ReactNode; classe?: string; titulo?: string; esquerda?: boolean; acima?: boolean }) {
  const [aberto, setAberto] = useState(false);
  if (!opcoes.length) return null;
  return (
    <span className="ori-menu-caixa">
      <button type="button" className={`${classe}${rotulo ? '' : ' menu-mais-pontos'}`} aria-label={rotulo ? undefined : titulo} title={titulo} aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        {rotulo ?? '⋯'}
      </button>
      {aberto && <Lista opcoes={opcoes} aoFechar={() => setAberto(false)} esquerda={esquerda} acima={acima} />}
    </span>
  );
}
