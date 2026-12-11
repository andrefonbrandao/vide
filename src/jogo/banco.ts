// Guarda e lê questões, questionários e resultados no banco local do navegador.
import { pertenceConteudo, pertenceTurma, vinculoConteudoNovo, vinculoTurmaNovo } from '../turmas/filtro';
import { db } from '../dados/db';
import { agoraISO, novoId } from '../dados/modelo';
import type { QuestaoJogo, Questao, Questionario, ResultadoJogo, ResultadoPergunta } from './tipos';

function base() {
  const agora = agoraISO();
  return { id: novoId(), usuario_id: null, criado_em: agora, atualizado_em: agora, excluido_em: null };
}

export function avisarMudanca(): void {
  window.dispatchEvent(new Event('vide-questoes-mudou'));
}

export async function listarQuestoes(): Promise<Questao[]> {
  const todas = await db.questoes.toArray();
  return todas.filter((q) => !q.excluido_em && pertenceConteudo(q)).sort((a, b) => a.criado_em.localeCompare(b.criado_em));
}

export async function listarQuestionarios(): Promise<Questionario[]> {
  const todos = await db.questionarios.toArray();
  return todos.filter((q) => !q.excluido_em && pertenceConteudo(q)).sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em));
}

export async function listarResultados(): Promise<ResultadoJogo[]> {
  const todos = await db.jogos.toArray();
  return todos.filter((r) => !r.excluido_em && pertenceTurma(r)).sort((a, b) => b.em.localeCompare(a.em));
}

export async function salvarQuestao(
  dados: QuestaoJogo & { pasta: string; etiquetas: string[] },
  existente?: Questao,
): Promise<Questao> {
  const q: Questao = existente ? { ...existente, ...dados, atualizado_em: agoraISO() } : { ...base(), ...vinculoConteudoNovo(), ...dados };
  await db.questoes.put(q);
  avisarMudanca();
  return q;
}

/** Adiciona várias questões (importação) e, se pedido, cria um questionário com elas. */
export async function adicionarQuestoes(
  lista: (QuestaoJogo & { assuntos?: string[] })[],
  extra: { pasta: string; etiquetas: string[]; questionario?: string },
): Promise<{ questoes: Questao[]; questionario: Questionario | null }> {
  // Assuntos de cada questão (do texto colado) + os assuntos escolhidos para todas.
  // Cada uma com um milésimo de segundo a mais: a lista segue a ordem do texto colado.
  const inicio = Date.now();
  const questoes = lista.map(({ assuntos = [], ...q }, i) => ({
    ...base(),
    criado_em: new Date(inicio + i).toISOString(),
    atualizado_em: new Date(inicio + i).toISOString(),
    ...vinculoConteudoNovo(),
    ...q,
    pasta: extra.pasta,
    etiquetas: [...new Set([...extra.etiquetas, ...assuntos])],
  }));
  let questionario: Questionario | null = null;
  await db.transaction('rw', db.questoes, db.questionarios, async () => {
    await db.questoes.bulkAdd(questoes);
    if (extra.questionario?.trim()) {
      questionario = { ...base(), ...vinculoConteudoNovo(), nome: extra.questionario.trim(), questoes: questoes.map((q) => q.id) };
      await db.questionarios.add(questionario);
    }
  });
  avisarMudanca();
  return { questoes, questionario };
}

export async function excluirQuestao(id: string): Promise<void> {
  const q = await db.questoes.get(id);
  if (!q) return;
  const agora = agoraISO();
  await db.questoes.put({ ...q, excluido_em: agora, atualizado_em: agora });
  avisarMudanca();
}

export async function salvarQuestionario(nome: string, questoes: string[], existente?: Questionario, soTurma?: boolean): Promise<Questionario> {
  const q: Questionario = existente
    ? { ...existente, nome, questoes, ...(soTurma === undefined ? {} : soTurma ? vinculoConteudoNovo(true) : { turmaId: null }), atualizado_em: agoraISO() }
    : { ...base(), ...vinculoConteudoNovo(soTurma), nome, questoes };
  await db.questionarios.put(q);
  avisarMudanca();
  return q;
}

export async function excluirQuestionario(id: string): Promise<void> {
  const q = await db.questionarios.get(id);
  if (!q) return;
  const agora = agoraISO();
  await db.questionarios.put({ ...q, excluido_em: agora, atualizado_em: agora });
  avisarMudanca();
}

/** Questões de um questionário, na ordem (ignora as excluídas). */
export async function questoesDo(questionario: Questionario): Promise<Questao[]> {
  const lista = await db.questoes.bulkGet(questionario.questoes);
  return lista.filter((q): q is Questao => !!q && !q.excluido_em);
}

export async function guardarResultado(dados: {
  questionario: string;
  participantes: number;
  ranking: boolean;
  perguntas: ResultadoPergunta[];
}): Promise<void> {
  await db.jogos.add({ ...base(), ...vinculoTurmaNovo(), em: agoraISO(), ...dados });
  avisarMudanca();
}

export async function excluirResultado(id: string): Promise<void> {
  const r = await db.jogos.get(id);
  if (!r) return;
  const agora = agoraISO();
  await db.jogos.put({ ...r, excluido_em: agora, atualizado_em: agora });
  avisarMudanca();
}

/** Planilha dos resultados (sem nomes): uma linha por pergunta. */
export function resultadoCsv(r: ResultadoJogo): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const linhas = ['questão;enunciado;correta;acertos (%);respostas A;respostas B;respostas C;respostas D;sem resposta'];
  r.perguntas.forEach((p, i) => {
    if (!p) return;
    const total = p.respostas.reduce((s, n) => s + n, 0) + p.semResposta;
    const pct = total ? Math.round((p.respostas[p.correta] / total) * 100) : 0;
    const resp = [0, 1, 2, 3].map((k) => (k < p.respostas.length ? String(p.respostas[k]) : ''));
    linhas.push([i + 1, esc(p.enunciado), 'ABCD'[p.correta], pct, ...resp, p.semResposta].join(';'));
  });
  return '﻿' + linhas.join('\r\n');
}

/** Assuntos usados nas questões, com quantas questões há em cada um (mais usados primeiro). */
export function assuntosDasQuestoes(questoes: Pick<Questao, 'etiquetas'>[]): { assunto: string; total: number }[] {
  const c = new Map<string, number>();
  for (const q of questoes) for (const a of q.etiquetas ?? []) c.set(a, (c.get(a) ?? 0) + 1);
  return [...c.entries()]
    .map(([assunto, total]) => ({ assunto, total }))
    .sort((a, b) => b.total - a.total || a.assunto.localeCompare(b.assunto, 'pt-BR'));
}

/** Sorteia até `quantas` questões do assunto (null = de todos), em ordem aleatória. */
export type FiltroTipo = 'todos' | 'alternativas' | 'conceito';

export function sortearQuestoes<T extends Pick<Questao, 'etiquetas'> & { tipo?: Questao['tipo'] }>(
  questoes: T[],
  assunto: string | null,
  quantas: number,
  aleatorio = Math.random,
  tipo: FiltroTipo = 'todos',
): T[] {
  const lista = questoes.filter(
    (q) =>
      (!assunto || (q.etiquetas ?? []).includes(assunto)) &&
      (tipo === 'todos' || (tipo === 'conceito') === (q.tipo === 'conceito')),
  );
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista.slice(0, Math.max(0, quantas));
}

/**
 * "Aceitar nas próximas": acrescenta um texto digitado pelos alunos às respostas aceitas
 * do conceito (vale para os próximos jogos e treinos; os pontos já dados não mudam).
 */
export async function aceitarRespostaDigitada(resultado: ResultadoJogo, iPergunta: number, iTentativa: number): Promise<string | null> {
  const p = resultado.perguntas[iPergunta];
  const t = p?.tentativas?.[iTentativa];
  if (!p || !t) return 'Resposta não encontrada.';
  const q = p.questaoId ? await db.questoes.get(p.questaoId) : undefined;
  if (!q || q.excluido_em) return 'A questão deste conceito não está mais no banco.';
  const aceitas = q.aceitas ?? [];
  if (!aceitas.some((a) => a.trim().toLowerCase() === t.texto.trim().toLowerCase())) {
    await db.questoes.put({ ...q, aceitas: [...aceitas, t.texto], atualizado_em: agoraISO() });
  }
  const perguntas = resultado.perguntas.map((pp, i) =>
    i !== iPergunta ? pp : { ...pp, tentativas: pp.tentativas!.map((tt, k) => (k === iTentativa ? { ...tt, incluida: true } : tt)) },
  );
  await db.jogos.put({ ...resultado, perguntas, atualizado_em: agoraISO() });
  avisarMudanca();
  return null;
}

const semAcentoMinusculo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Os assuntos organizados para escolher: os mais usados e todos em ordem alfabética,
 *  agrupados pela primeira palavra ("cumulação alternativa", "cumulação eventual"… ficam juntos). */
export interface GrupoAssuntos {
  /** A primeira palavra comum ("cumulação"); vazio quando o grupo tem um assunto só. */
  titulo: string;
  itens: { assunto: string; total: number }[];
}
export function organizarAssuntos(assuntos: { assunto: string; total: number }[], maisUsados = 6): { topo: { assunto: string; total: number }[]; grupos: GrupoAssuntos[] } {
  const chave = (s: string) => semAcentoMinusculo(s.trim().split(/[\s:—–-]+/)[0] ?? '');
  const ordem = [...assuntos].sort((a, b) => a.assunto.localeCompare(b.assunto, 'pt-BR', { sensitivity: 'base' }));
  const mapa = new Map<string, { assunto: string; total: number }[]>();
  for (const a of ordem) {
    const k = chave(a.assunto);
    mapa.set(k, [...(mapa.get(k) ?? []), a]);
  }
  const grupos: GrupoAssuntos[] = [...mapa.values()].map((itens) => ({ titulo: itens.length > 1 ? (itens[0].assunto.trim().split(/[\s:—–-]+/)[0] ?? '') : '', itens }));
  const topo = [...assuntos].sort((a, b) => b.total - a.total || a.assunto.localeCompare(b.assunto, 'pt-BR')).slice(0, assuntos.length > maisUsados * 2 ? maisUsados : 0);
  return { topo, grupos };
}

// ---------- Juntar assuntos parecidos ----------
const PALAVRAS_VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'por', 'com', 'em', 'no', 'na', 'para']);
/** Palavras que, a mais num assunto, não mudam o tema ("extinção sem [resolução de] mérito"). */
const PALAVRAS_DE_ENCHIMENTO = new Set(['pedido', 'pedidos', 'resolucao', 'processo', 'processual', 'acao']);
function palavrasDoAssunto(s: string): string[] {
  return semAcentoMinusculo(s)
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !PALAVRAS_VAZIAS.has(p))
    .map((p) => (p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p));
}

/** Grupos de assuntos que parecem ser o mesmo (para sugerir juntar). O primeiro de cada grupo é o mais usado. */
export function assuntosParecidos(assuntos: { assunto: string; total: number }[]): { assunto: string; total: number }[][] {
  const pal = assuntos.map((a) => ({ a, p: palavrasDoAssunto(a.assunto) }));
  const mesmo = (x: string[], y: string[]) => {
    if (!x.length || !y.length || x[0] !== y[0]) return false;
    const [menor, maior] = x.length <= y.length ? [x, y] : [y, x];
    const resto = [...maior];
    for (const w of menor) {
      const i = resto.indexOf(w);
      if (i < 0) return false;
      resto.splice(i, 1);
    }
    return resto.every((w) => PALAVRAS_DE_ENCHIMENTO.has(w) || PALAVRAS_DE_ENCHIMENTO.has(`${w}s`));
  };
  // Junta em grupos (se A ~ B e B ~ C, ficam os três juntos).
  const grupo = pal.map((_, i) => i);
  const raiz = (i: number): number => (grupo[i] === i ? i : (grupo[i] = raiz(grupo[i])));
  for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) if (mesmo(pal[i].p, pal[j].p)) grupo[raiz(i)] = raiz(j);
  const mapa = new Map<number, { assunto: string; total: number }[]>();
  pal.forEach((x, i) => mapa.set(raiz(i), [...(mapa.get(raiz(i)) ?? []), x.a]));
  return [...mapa.values()]
    .filter((g) => g.length > 1)
    .map((g) => g.sort((a, b) => b.total - a.total || a.assunto.length - b.assunto.length))
    .sort((a, b) => a[0].assunto.localeCompare(b[0].assunto, 'pt-BR'));
}

/** Troca os assuntos `de` por `para` em todas as questões. Devolve quantas questões mudaram. */
export async function juntarAssuntos(de: string[], para: string): Promise<number> {
  const alvo = para.trim();
  if (!alvo) return 0;
  const tirar = new Set(de);
  const todas = await db.questoes.toArray();
  const agora = agoraISO();
  const mudadas = todas
    .filter((q) => !q.excluido_em && (q.etiquetas ?? []).some((e) => tirar.has(e)))
    .map((q) => ({ ...q, etiquetas: [...new Set((q.etiquetas ?? []).map((e) => (tirar.has(e) ? alvo : e)))], atualizado_em: agora }));
  if (mudadas.length) {
    await db.questoes.bulkPut(mudadas);
    avisarMudanca();
  }
  return mudadas.length;
}
