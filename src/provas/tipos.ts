// Arquivos exportáveis: provas montadas a partir do banco de questões, no modelo da instituição.

/** Uma avaliação formativa que o aluno pode escolher na última página da prova ("Avaliação 1-A"). Fica na disciplina. */
export interface AvaliacaoFormativa {
  id: string;
  /** "Avaliação 1-A". */
  titulo: string;
  /** As perguntas, na ordem ("Diferencie uma decisão judicial e uma jurisprudência."). */
  itens: string[];
}

/** Uma prova da turma: o que vai no cabeçalho, as questões escolhidas e as formativas oferecidas. */
export interface Prova {
  id: string;
  /** Só para a lista do professor: "Prova final", "Revisão Grau A". */
  nome: string;
  grau: 'A' | 'B' | 'C' | '';
  /** Código da turma na instituição ("110-0546NT"). */
  codigoTurma: string;
  professor: string;
  /** "AAAA-MM-DD"; vazio = sem data. */
  data: string;
  criterios: string;
  valorTotal: string;
  /** Ids das questões do banco, na ordem da Versão 1. */
  questoes: string[];
  /** Ids das avaliações formativas da disciplina (vazio = sem a página de seleção). */
  formativas: string[];
  /** Texto antes das formativas. */
  instrucaoFormativas: string;
  /** Gera também a Versão 2 (questões e alternativas em outra ordem). */
  duasVersoes: boolean;
  /** Na Versão 2, embaralha também as alternativas (além da ordem das questões). */
  embaralharAlternativas: boolean;
  /** Acrescenta a folha de respostas no fim da prova (e preenchida no gabarito). */
  folhaRespostas: boolean;
  criado_em: string;
  atualizado_em: string;
}
