// Monta o conteúdo de uma prova (sem desenhar): as questões de cada versão, já na ordem, com a
// alternativa correta de cada uma, e as avaliações formativas escolhidas.
import type { Questao } from '../jogo/tipos';
import type { AvaliacaoFormativa, Prova } from './tipos';

export interface QuestaoProva {
  enunciado: string;
  alternativas: string[];
  /** Posição da correta (0 = a). */
  correta: number;
}

export interface CabecalhoProva {
  unidade: string;
  codigoTurma: string;
  professor: string;
  periodo: string;
  /** "06/10/2026" ou vazio. */
  data: string;
  criterios: string;
  valorTotal: string;
  grau: Prova['grau'];
}

export interface VersaoProva {
  /** 1 ou 2. */
  numero: number;
  /** "Versão 1" — só aparece quando há duas versões. */
  rotulo: string;
  questoes: QuestaoProva[];
}

export interface ConteudoProva {
  cabecalho: CabecalhoProva;
  versoes: VersaoProva[];
  formativas: AvaliacaoFormativa[];
  instrucaoFormativas: string;
  folhaRespostas: boolean;
}

/** Números pseudoaleatórios a partir de um texto: a mesma prova embaralha sempre do mesmo jeito. */
function sorteador(semente: string): () => number {
  let h = 2166136261;
  for (const ch of semente) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralhar<T>(l: T[], aleatorio: () => number): T[] {
  const n = [...l];
  for (let i = n.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [n[i], n[j]] = [n[j], n[i]];
  }
  return n;
}

/** Embaralha sem deixar nada no mesmo lugar, quando dá (para a Versão 2 não parecer igual à 1). */
function embaralharDiferente<T>(l: T[], aleatorio: () => number): T[] {
  if (l.length < 2) return [...l];
  let melhor = embaralhar(l, aleatorio);
  let iguais = melhor.filter((x, i) => x === l[i]).length;
  for (let k = 0; k < 20 && iguais > 0; k++) {
    const t = embaralhar(l, aleatorio);
    const n = t.filter((x, i) => x === l[i]).length;
    if (n < iguais) [melhor, iguais] = [t, n];
  }
  return melhor;
}

/** "06/10/2026" a partir de "2026-10-06". */
export function dataBR(iso: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
}

/** Só as questões de alternativas servem para a prova escrita. */
export function servePraProva(q: Pick<Questao, 'tipo' | 'alternativas'>): boolean {
  return q.tipo === 'multipla' && q.alternativas.length >= 2;
}

export function montarProva(
  prova: Prova,
  questoes: Questao[],
  formativasDisciplina: AvaliacaoFormativa[],
  extra: { unidade: string; periodo: string },
): ConteudoProva {
  const porId = new Map(questoes.map((q) => [q.id, q]));
  const base: QuestaoProva[] = prova.questoes
    .map((id) => porId.get(id))
    .filter((q): q is Questao => !!q && servePraProva(q))
    .map((q) => ({ enunciado: q.enunciado, alternativas: q.alternativas, correta: q.correta }));
  const versoes: VersaoProva[] = [{ numero: 1, rotulo: prova.duasVersoes ? 'Versão 1' : '', questoes: base }];
  if (prova.duasVersoes) {
    const aleatorio = sorteador(prova.id);
    const ordem = embaralharDiferente(
      base.map((_, i) => i),
      aleatorio,
    );
    const v2 = ordem.map((i) => {
      const q = base[i];
      if (!prova.embaralharAlternativas) return q;
      const pos = embaralharDiferente(
        q.alternativas.map((_, k) => k),
        aleatorio,
      );
      return { enunciado: q.enunciado, alternativas: pos.map((k) => q.alternativas[k]), correta: pos.indexOf(q.correta) };
    });
    versoes.push({ numero: 2, rotulo: 'Versão 2', questoes: v2 });
  }
  const porIdF = new Map(formativasDisciplina.map((f) => [f.id, f]));
  return {
    cabecalho: {
      unidade: extra.unidade,
      codigoTurma: prova.codigoTurma,
      professor: prova.professor,
      periodo: extra.periodo.replace('.', '/'),
      data: dataBR(prova.data),
      criterios: prova.criterios,
      valorTotal: prova.valorTotal,
      grau: prova.grau,
    },
    versoes,
    formativas: prova.formativas.map((id) => porIdF.get(id)).filter((f): f is AvaliacaoFormativa => !!f),
    instrucaoFormativas: prova.instrucaoFormativas,
    folhaRespostas: prova.folhaRespostas,
  };
}

export const LETRAS_PROVA = ['a', 'b', 'c', 'd', 'e', 'f'];

/** Nome do arquivo: "PC1 - Prova final - Versão 2 - Gabarito.docx". */
export function nomeArquivoProva(sigla: string, nome: string, versao: VersaoProva, gabarito: boolean, ext: 'docx' | 'pdf'): string {
  const limpo = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '-').trim();
  return [limpo(sigla), limpo(nome) || 'Prova', versao.rotulo, gabarito ? 'Gabarito' : ''].filter(Boolean).join(' - ') + `.${ext}`;
}
