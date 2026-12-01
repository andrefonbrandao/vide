// Guarda as provas (na turma) e as avaliações formativas (na disciplina). Turmas e disciplinas já vão
// para o Google Drive pela sincronização, e as provas vão junto.
import { db } from '../dados/db';
import { agoraISO, novoId } from '../dados/modelo';
import { pertenceConteudo } from '../turmas/filtro';
import { avisarMudancaTurmas } from '../turmas/banco';
import type { Disciplina, Turma } from '../turmas/tipos';
import type { Questao } from '../jogo/tipos';
import type { AvaliacaoFormativa, Prova } from './tipos';

export const INSTRUCAO_FORMATIVAS = 'Selecione abaixo a avaliação formativa que deseja ver corrigida pelo professor:';

export function provaNova(d: Disciplina, anterior?: Prova): Prova {
  const agora = agoraISO();
  return {
    id: novoId(),
    nome: 'Nova prova',
    grau: 'A',
    // O que costuma se repetir vem da última prova da turma.
    codigoTurma: anterior?.codigoTurma ?? '',
    professor: anterior?.professor || d.planoEnsino?.professor || d.planoAula?.professor || '',
    data: '',
    criterios: anterior?.criterios ?? 'Pontuação Objetiva',
    valorTotal: anterior?.valorTotal ?? '',
    questoes: [],
    formativas: [],
    instrucaoFormativas: anterior?.instrucaoFormativas ?? INSTRUCAO_FORMATIVAS,
    duasVersoes: anterior?.duasVersoes ?? false,
    embaralharAlternativas: anterior?.embaralharAlternativas ?? true,
    folhaRespostas: anterior?.folhaRespostas ?? false,
    criado_em: agora,
    atualizado_em: agora,
  };
}

export async function salvarProva(t: Turma, prova: Prova): Promise<Turma> {
  const atual = (await db.turmas.get(t.id)) ?? t;
  const p = { ...prova, atualizado_em: agoraISO() };
  const lista = atual.provas ?? [];
  const provas = lista.some((x) => x.id === p.id) ? lista.map((x) => (x.id === p.id ? p : x)) : [...lista, p];
  const novo = { ...atual, provas, atualizado_em: agoraISO() };
  await db.turmas.put(novo);
  avisarMudancaTurmas();
  return novo;
}

export async function excluirProva(t: Turma, id: string): Promise<Turma> {
  const atual = (await db.turmas.get(t.id)) ?? t;
  const novo = { ...atual, provas: (atual.provas ?? []).filter((x) => x.id !== id), atualizado_em: agoraISO() };
  await db.turmas.put(novo);
  avisarMudancaTurmas();
  return novo;
}

export async function salvarFormativas(d: Disciplina, formativas: AvaliacaoFormativa[]): Promise<Disciplina> {
  const atual = (await db.disciplinas.get(d.id)) ?? d;
  const novo = { ...atual, formativas, atualizado_em: agoraISO() };
  await db.disciplinas.put(novo);
  avisarMudancaTurmas();
  return novo;
}

export function formativaNova(n: number, grau: string): AvaliacaoFormativa {
  return { id: novoId(), titulo: `Avaliação ${n}${grau ? `-${grau}` : ''}`, itens: ['', ''] };
}

/** As questões da disciplina da turma (inclusive as "só desta turma"), mesmo fora do modo da turma. */
export async function questoesDaTurma(t: Turma): Promise<Questao[]> {
  const f = { turmaId: t.id, disciplinaId: t.disciplinaId, rotulo: '', cor: '' };
  return (await db.questoes.toArray()).filter((q) => !q.excluido_em && pertenceConteudo(q, f)).sort((a, b) => a.criado_em.localeCompare(b.criado_em));
}
