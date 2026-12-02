import { describe, expect, test } from 'vitest';
import type { Questao } from '../jogo/tipos';
import { dataBR, montarProva, nomeArquivoProva } from './montar';
import { pedidoQuestoesCaso } from './pedidoIA';
import { importarQuestoes } from '../jogo/importar';
import { EXEMPLO_CASO } from './pedidoIA';
import type { Prova } from './tipos';

const q = (id: string, correta: number, tipo: Questao['tipo'] = 'multipla'): Questao => ({
  id,
  usuario_id: null,
  criado_em: '2026-01-01T00:00:00Z',
  atualizado_em: '2026-01-01T00:00:00Z',
  excluido_em: null,
  tipo,
  enunciado: `Caso ${id}. Sobre o caso, assinale a alternativa correta:`,
  alternativas: tipo === 'vf' ? ['Verdadeiro', 'Falso'] : [`${id}-a`, `${id}-b`, `${id}-c`, `${id}-d`],
  correta,
  tempo: 30,
  explicacao: '',
  fundamento: '',
  pasta: '',
  etiquetas: [],
});

const prova = (extra: Partial<Prova> = {}): Prova => ({
  id: 'prova-1',
  nome: 'Prova final',
  grau: 'A',
  codigoTurma: '110-0546NT',
  professor: 'André da Fonseca Brandão',
  data: '2026-10-06',
  criterios: 'Pontuação Objetiva',
  valorTotal: '7.0',
  questoes: ['q1', 'q2', 'q3', 'q4', 'q5', 'vf'],
  formativas: ['f2', 'f1', 'apagada'],
  instrucaoFormativas: 'Selecione abaixo a avaliação formativa que deseja ver corrigida pelo professor:',
  duasVersoes: true,
  embaralharAlternativas: true,
  folhaRespostas: true,
  criado_em: '',
  atualizado_em: '',
  ...extra,
});

const banco = [q('q1', 2), q('q2', 0), q('q3', 1), q('q4', 3), q('q5', 2), q('vf', 0, 'vf')];
const formativas = [
  { id: 'f1', titulo: 'Avaliação 1-A', itens: ['Diferencie decisão e jurisprudência.'] },
  { id: 'f2', titulo: 'Avaliação 2-A', itens: ['Explique a inércia.'] },
];

describe('montarProva', () => {
  test('a Versão 1 segue a ordem escolhida e deixa de fora o que não é de alternativas', () => {
    const c = montarProva(prova(), banco, formativas, { unidade: 'Direito Processual Civil I', periodo: '2026.2' });
    expect(c.versoes[0].questoes.map((x) => x.alternativas[0])).toEqual(['q1-a', 'q2-a', 'q3-a', 'q4-a', 'q5-a']);
    expect(c.cabecalho.periodo).toBe('2026/2');
    expect(c.cabecalho.data).toBe('06/10/2026');
    expect(c.formativas.map((f) => f.titulo)).toEqual(['Avaliação 2-A', 'Avaliação 1-A']);
  });

  test('a Versão 2 muda a ordem das questões e das alternativas, mantendo a correta certa', () => {
    const c = montarProva(prova(), banco, formativas, { unidade: 'X', periodo: '2026.2' });
    const [v1, v2] = c.versoes;
    expect(v2.rotulo).toBe('Versão 2');
    expect(v2.questoes.map((x) => x.enunciado)).not.toEqual(v1.questoes.map((x) => x.enunciado));
    for (const x of v2.questoes) {
      const original = v1.questoes.find((y) => y.enunciado === x.enunciado)!;
      expect(x.alternativas[x.correta]).toBe(original.alternativas[original.correta]);
      expect([...x.alternativas].sort()).toEqual([...original.alternativas].sort());
    }
    // A mesma prova embaralha sempre igual.
    const de_novo = montarProva(prova(), banco, formativas, { unidade: 'X', periodo: '2026.2' });
    expect(de_novo.versoes[1]).toEqual(v2);
  });

  test('sem embaralhar alternativas, a Versão 2 só muda a ordem das questões', () => {
    const c = montarProva(prova({ embaralharAlternativas: false }), banco, formativas, { unidade: 'X', periodo: '2026.2' });
    for (const x of c.versoes[1].questoes) expect(x.alternativas[0]).toMatch(/-a$/);
  });

  test('uma versão só, sem rótulo', () => {
    const c = montarProva(prova({ duasVersoes: false }), banco, formativas, { unidade: 'X', periodo: '2026.2' });
    expect(c.versoes).toHaveLength(1);
    expect(c.versoes[0].rotulo).toBe('');
  });

  test('datas e nomes de arquivo', () => {
    expect(dataBR('2026-10-06')).toBe('06/10/2026');
    expect(dataBR('')).toBe('');
    const c = montarProva(prova(), banco, formativas, { unidade: 'X', periodo: '2026.2' });
    expect(nomeArquivoProva('PC1', 'Prova final', c.versoes[1], true, 'pdf')).toBe('PC1 - Prova final - Versão 2 - Gabarito.pdf');
  });
});

describe('pedido para a IA', () => {
  test('leva os temas, a quantidade e o formato de importação', () => {
    const p = pedidoQuestoesCaso({ temas: 'litisconsórcio\nassistência', quantidade: 12, disciplina: 'Direito Processual Civil I', lei: 'CPC' });
    expect(p).toContain('12 questões');
    expect(p).toContain('litisconsórcio\nassistência');
    expect(p).toContain('Sobre o caso, assinale a alternativa correta:');
    expect(p).not.toContain('NÃO REPITA');
    expect(p).toContain('minúcias sobre o texto literal da lei');
    expect(p).toContain('compreensão dos institutos processuais');
    expect(p).toContain('Resposta: B');
  });

  test('o exemplo do pedido é entendido pelo "Colar várias de uma vez"', () => {
    const r = importarQuestoes(EXEMPLO_CASO);
    expect(r.erros).toEqual([]);
    expect(r.questoes).toHaveLength(1);
    expect(r.questoes[0].correta).toBe(1);
    expect(r.questoes[0].fundamento).toBe('110');
    expect(r.questoes[0].alternativas).toHaveLength(4);
  });
});
