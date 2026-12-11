import { expect, test } from 'vitest';
import { assuntosDasQuestoes, assuntosParecidos, organizarAssuntos, sortearQuestoes } from './banco';

const qs = Array.from({ length: 15 }, (_, i) => ({ id: `q${i}`, etiquetas: i < 12 ? ['sentença'] : ['recursos', 'sentença'].slice(0, i === 14 ? 1 : 2).reverse() }));

test('assuntos com contagem', () => {
  expect(assuntosDasQuestoes([{ etiquetas: ['a', 'b'] }, { etiquetas: ['a'] }, { etiquetas: [] }])).toEqual([
    { assunto: 'a', total: 2 },
    { assunto: 'b', total: 1 },
  ]);
});

test('sorteia 10 do assunto, sem repetir, em ordem aleatória', () => {
  let s = 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const r = sortearQuestoes(qs, 'sentença', 10, rnd);
  expect(r).toHaveLength(10);
  expect(new Set(r.map((q) => q.id)).size).toBe(10);
  expect(r.every((q) => q.etiquetas.includes('sentença'))).toBe(true);
  expect(r.map((q) => q.id)).not.toEqual(qs.slice(0, 10).map((q) => q.id));
});

test('se há menos que o pedido, vêm todas as do assunto', () => {
  expect(sortearQuestoes(qs, 'recursos', 10)).toHaveLength(qs.filter((q) => q.etiquetas.includes('recursos')).length);
  expect(sortearQuestoes(qs, null, 100)).toHaveLength(15);
});

test('organiza os assuntos: mais usados e grupos pela primeira palavra', () => {
  const lista = [
    ['sentença', 19], ['cumulação subsidiária', 4], ['cumulação eventual', 3], ['Citação', 3], ['citação por hora certa', 1],
    ['ação', 10], ['competência', 1], ['petição inicial', 21], ['prazos', 3], ['inépcia', 4], ['emenda', 5], ['pedido', 4], ['cumulação de pedidos', 21],
  ].map(([assunto, total]) => ({ assunto: assunto as string, total: total as number }));
  const { topo, grupos } = organizarAssuntos(lista, 3);
  expect(topo.map((a) => a.assunto)).toEqual(['cumulação de pedidos', 'petição inicial', 'sentença']);
  const cumulacao = grupos.find((g) => g.titulo === 'cumulação');
  expect(cumulacao?.itens.map((a) => a.assunto)).toEqual(['cumulação de pedidos', 'cumulação eventual', 'cumulação subsidiária']);
  // "Citação" e "citação por hora certa" ficam juntas, sem ligar para maiúscula.
  expect(grupos.find((g) => g.itens.some((a) => a.assunto === 'Citação'))?.itens).toHaveLength(2);
  // Os sozinhos não têm título; a ordem é alfabética.
  expect(grupos[0].itens[0].assunto).toBe('ação');
  expect(grupos.find((g) => g.itens[0].assunto === 'prazos')?.titulo).toBe('');
  // Poucos assuntos: sem a parte dos "mais usados".
  expect(organizarAssuntos(lista.slice(0, 4), 3).topo).toEqual([]);
});

test('sugere juntar assuntos parecidos (e não junta os diferentes)', () => {
  const l = (s: [string, number][]) => s.map(([assunto, total]) => ({ assunto, total }));
  const g = assuntosParecidos(
    l([
      ['citação com hora certa', 2], ['citação por hora certa', 1], ['citação', 3],
      ['extinção sem resolução do mérito', 2], ['extinção sem mérito', 1], ['extinção sem resolução de mérito', 1], ['extinção com resolução de mérito', 1],
      ['cumulação subsidiária', 4], ['cumulação subsidiária de pedidos', 2],
      ['competência internacional', 1], ['competência internacional concorrente', 1],
      ['prescrição', 2], ['Prescrição', 1],
      ['coisa julgada', 1], ['coisa julgada material', 3],
    ]),
  );
  const nomes = g.map((x) => x.map((a) => a.assunto));
  expect(nomes).toContainEqual(['citação com hora certa', 'citação por hora certa']);
  expect(nomes).toContainEqual(['extinção sem resolução do mérito', 'extinção sem mérito', 'extinção sem resolução de mérito']);
  expect(nomes).toContainEqual(['cumulação subsidiária', 'cumulação subsidiária de pedidos']);
  expect(nomes).toContainEqual(['prescrição', 'Prescrição']);
  const juntos = nomes.flat();
  for (const nao of ['citação', 'extinção com resolução de mérito', 'competência internacional', 'competência internacional concorrente', 'coisa julgada', 'coisa julgada material']) expect(juntos).not.toContain(nao);
});
