// Pedido pronto para a IA escrever questões de caso concreto (situação hipotética, quatro
// alternativas, uma certa), já no formato que o "Colar várias de uma vez" entende.

export interface PedidoQuestoesCaso {
  /** O que as questões devem cobrir (um tema por linha ou um texto livre). */
  temas: string;
  quantidade: number;
  /** "Direito Processual Civil I". */
  disciplina?: string;
  /** "CPC" — a lei em que o fundamento deve ser buscado. */
  lei?: string;
  /** Questões que já existem no banco sobre o tema (para não repetir). */
  evitar?: string[];
}

/** Um exemplo no estilo das provas do professor, no formato de importação. */
export const EXEMPLO_CASO = `1. Marta ajuizou ação de cobrança contra Sérgio. Durante o processo, Marta faleceu, e seus dois filhos, únicos herdeiros, pediram para prosseguir no processo em seu lugar. Sobre o caso, assinale a alternativa correta:
A) Há substituição processual, porque os filhos passarão a defender, em nome próprio, um direito que pertencia a Marta.
B) Há sucessão processual, porque os filhos passarão a ocupar a posição de Marta como partes no processo.
C) Há sucessão processual, mas os filhos atuarão em nome de Marta, que continuará sendo a parte no processo.
D) Há substituição processual, porque a substituição consiste na troca de uma parte por outra durante o processo.
Resposta: B
Explicação: Com a morte da parte, os herdeiros a sucedem e passam a ser partes, em nome próprio; não se confunde com a substituição processual, em que alguém defende direito alheio em nome próprio.
Fundamento: 110
Assunto: sucessão processual`;

export function pedidoQuestoesCaso(p: PedidoQuestoesCaso): string {
  const n = Math.max(1, Math.min(30, Math.round(p.quantidade) || 10));
  const lei = p.lei?.trim() || 'CPC';
  const evitar = (p.evitar ?? []).map((e) => e.trim()).filter(Boolean).slice(0, 40);
  return `Sou professor de ${p.disciplina?.trim() || 'Direito'} na graduação e preciso de ${n} ${n === 1 ? 'questão' : 'questões'} de múltipla escolha para provas e atividades de revisão.

CONTEÚDO A COBRIR:
${p.temas.trim() || '(o conteúdo da disciplina)'}

COMO CADA QUESTÃO DEVE SER:
- Um caso concreto hipotético curto (3 a 6 linhas), com personagens de nomes comuns e inventados, que termina com "Sobre o caso, assinale a alternativa correta:".
- Quatro alternativas (A a D), só uma correta. As erradas devem ser plausíveis: erros que um aluno comete de verdade (confundir institutos parecidos, trocar a regra pela exceção, aplicar requisito inexistente), não absurdos.
- Alternativas com tamanho parecido. Sem "todas as anteriores", "nenhuma das anteriores" ou referência a outra alternativa (a ordem das alternativas pode ser embaralhada).
- A resposta correta deve variar de letra ao longo das questões.
- Distribua as questões pelos temas acima; não repita o mesmo ponto.
- Use só dispositivos que existem e se aplicam ao caso (${lei}).
- Sem pessoas reais, empresas reais conhecidas ou casos famosos.${evitar.length ? `\n\nNÃO REPITA ESTES PONTOS, QUE JÁ ESTÃO NO MEU BANCO:\n${evitar.map((e) => `- ${e}`).join('\n')}` : ''}

RESPONDA SOMENTE COM AS QUESTÕES, sem comentários antes ou depois, exatamente neste formato (uma linha em branco entre as questões; o enunciado numa linha só):

${EXEMPLO_CASO}

Regras do formato:
- "Resposta:" traz só a letra.
- "Explicação:" em 1 ou 2 frases: por que a correta está certa e onde as outras erram.
- "Fundamento:" só o número do artigo (e inciso ou parágrafo, se houver), como "485 VI" ou "1.015 parágrafo único"; se for de outra lei que não ${lei}, escreva também a sigla, como "5 CF".
- "Assunto:" um ou dois assuntos curtos, em minúsculas, separados por vírgula.`;
}
