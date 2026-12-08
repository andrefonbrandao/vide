// Modelo de página do Vide: o título e as ações à direita (o caminho e a descrição ficam de fora, para a tela ficar limpa).
import type { ReactNode } from 'react';
import { FaixaFiltroTurma } from './FaixaTurma';

/** Modelo de página: caminho, título, uma linha de descrição e as ações à direita. */
export function Pagina({ titulo, descricao, acoes, filtravel = false, children }: { caminho?: string; titulo: string; descricao?: ReactNode; acoes?: ReactNode; filtravel?: boolean; children: ReactNode }) {
  return (
    <div className="pagina">
      <header className="pag-cab">
        <div className="pag-cab-texto">
          {/* Só o título: a barra lateral e as abas já dizem onde se está; a explicação fica na tela vazia
              (e no título, ao parar o mouse em cima). */}
          <h1 title={typeof descricao === 'string' ? descricao : undefined}>{titulo}</h1>
        </div>
        {acoes && <div className="pag-acoes">{acoes}</div>}
      </header>
      {filtravel && <FaixaFiltroTurma />}
      {children}
    </div>
  );
}
