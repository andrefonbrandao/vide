// Word (.docx) da prova no modelo da instituição: logotipos e quadro dos Graus no alto, quadro de
// identificação (unidade curricular, turma, professor, aluno, data, critérios, valor e nota), as
// questões em duas colunas, a seleção da avaliação formativa e, se pedida, a folha de respostas.
// No gabarito, a alternativa correta sai destacada em verde. Montado aqui (sem bibliotecas).
import { zip } from '../orientacao/preProjetoDocx';
import { LETRAS_PROVA, type ConteudoProva, type VersaoProva } from './montar';

export interface EntradaProvaArquivo {
  conteudo: ConteudoProva;
  versao: VersaoProva;
  gabarito: boolean;
  /** Logotipos da instituição (PNG, 759 × 102). */
  logos?: Uint8Array;
}

export const VERDE_GABARITO = 'C6F2B4';
const CINZA = 'D9D9D9';
const LARG = 11906 - 794 - 794;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const W =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

function run(t: string, o: { b?: boolean; sz?: number; cor?: string; fundo?: string } = {}): string {
  const rpr = `${o.b ? '<w:b/><w:bCs/>' : ''}${o.cor ? `<w:color w:val="${o.cor}"/>` : ''}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''}${o.fundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fundo}"/>` : ''}`;
  return `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
}
const par = (conteudo: string, ppr = '') => `<w:p><w:pPr>${ppr}</w:pPr>${conteudo}</w:p>`;
const esp = (antes = 0, depois = 0, linha = 252) => `<w:spacing w:before="${antes}" w:after="${depois}" w:line="${linha}" w:lineRule="auto"/>`;
const just = '<w:jc w:val="both"/>';
const centro = '<w:jc w:val="center"/>';
const lados = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
const bordas = (cor: string, sz: number) => lados.map((l) => `<w:${l} w:val="single" w:sz="${sz}" w:space="0" w:color="${cor}"/>`).join('');
const semBorda = lados.map((l) => `<w:${l} w:val="nil"/>`).join('');
const cel = (w: number, x: string, extra = '') => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${extra}</w:tcPr>${x || par('')}</w:tc>`;
const fundo = (cor: string) => `<w:shd w:val="clear" w:color="auto" w:fill="${cor}"/>`;
const tabela = (cols: number[], b: string, linhas: string[], o: { jc?: string; mar?: number } = {}) =>
  `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((s, c) => s + c, 0)}" w:type="dxa"/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}<w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${o.mar ?? 85}" w:type="dxa"/><w:right w:w="${o.mar ?? 85}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((c) => `<w:gridCol w:w="${c}"/>`).join('')}</w:tblGrid>${linhas.join('')}</w:tbl>`;
const sect = (o: { colunas?: number; tipo?: 'continuous' | 'nextPage' }) =>
  `<w:sectPr><w:footerReference w:type="default" r:id="rIdRodape"/>${o.tipo ? `<w:type w:val="${o.tipo}"/>` : ''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="737" w:right="794" w:bottom="907" w:left="794" w:header="0" w:footer="397" w:gutter="0"/>${o.colunas && o.colunas > 1 ? `<w:cols w:num="${o.colunas}" w:space="567"/>` : '<w:cols w:space="567"/>'}</w:sectPr>`;
/** Parágrafo vazio que fecha uma seção (o que vem antes fica com estas colunas). */
const fimSecao = (o: Parameters<typeof sect>[0]) => `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${sect(o)}</w:pPr></w:p>`;

/** Logotipos, quadro dos Graus e o quadro de identificação (uma coluna). */
function cabecalho(c: ConteudoProva, v: VersaoProva, gabarito: boolean, comLogos: boolean): string {
  const h = c.cabecalho;
  const partes: string[] = [];
  if (comLogos) {
    const cx = Math.round(8.4 * 360000);
    const cy = Math.round(((8.4 * 102) / 759) * 360000);
    const img = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="1" name="Logotipos"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="logos.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogos"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    partes.push(par(img, `${esp(0, 160)}<w:jc w:val="right"/>`));
  }
  // À esquerda: versão e "GABARITO"; à direita: o quadro dos Graus.
  const marca = [v.rotulo ? run(v.rotulo.toUpperCase(), { b: true, sz: 24 }) : '', gabarito ? run(`${v.rotulo ? '   ' : ''}GABARITO`, { b: true, sz: 24, cor: 'C00000' }) : ''].join('');
  const larg1 = LARG - 1000 - 340 - 80 - 900;
  const caixa = `<w:tcBorders>${['top', 'left', 'bottom', 'right'].map((l) => `<w:${l} w:val="single" w:sz="6" w:space="0" w:color="000000"/>`).join('')}</w:tcBorders><w:vAlign w:val="center"/>`;
  const grau = (g: 'A' | 'B' | 'C', k: number) =>
    `<w:tr><w:trPr><w:trHeight w:val="255" w:hRule="exact"/></w:trPr>${cel(larg1, k === 0 ? par(marca, esp(0, 0, 240)) : '')}${cel(1000, '')}${cel(340, par(run(h.grau === g ? 'X' : '', { b: true, sz: 18 }), `${esp(0, 0, 240)}${centro}`), caixa)}${cel(80, '')}${cel(900, par(run(`Grau ${g}`, { b: true, sz: 14 }), esp(0, 0, 240)), `${fundo(CINZA)}<w:vAlign w:val="center"/>`)}</w:tr>`;
  partes.push(
    tabela([larg1, 1000, 340, 80, 900], semBorda, (['A', 'B', 'C'] as const).map(grau), { mar: 40 }),
    par('', esp(0, 200)),
  );
  // Quadro de identificação.
  const r = (t: string) => run(t, { b: true });
  const lbl = (w: number, t: string) => cel(w, par(r(t), esp(30, 30)), `${fundo(CINZA)}<w:vAlign w:val="center"/>`);
  const val = (w: number, t: string, span = 1) => cel(w, par(run(t), esp(30, 30)), `${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}<w:vAlign w:val="center"/>`);
  const c1 = 2350;
  const c3 = 1700;
  const c4 = 1500;
  const c2 = LARG - c1 - c3 - c4;
  const linha = (alt: number, x: string) => `<w:tr><w:trPr><w:trHeight w:val="${alt}"/></w:trPr>${x}</w:tr>`;
  const branco = (t: string) => `<w:tcBorders><w:top w:val="single" w:sz="${t}" w:space="0" w:color="FFFFFF"/></w:tcBorders>`;
  partes.push(
    tabela(
      [c1, c2, c3, c4],
      bordas('FFFFFF', 12),
      [
        linha(340, `${lbl(c1, 'Unidade curricular:')}${val(c2, h.unidade)}${lbl(c3, 'Turma:')}${val(c4, h.codigoTurma)}`),
        linha(340, `${lbl(c1, 'Professor (a):')}${val(c2, h.professor)}${lbl(c3, 'Ano/semestre:')}${val(c4, h.periodo)}`),
        linha(480, `${lbl(c1, 'Aluno(a):')}${val(c2, '')}${lbl(c3, 'Data:')}${val(c4, h.data)}`),
        linha(160, `${cel(c1 + c2 + c3 + c4, par('', esp(0, 0, 120)), `<w:gridSpan w:val="4"/>${branco('48')}`)}`),
        linha(340, `${lbl(c1, 'Critérios de Avaliação:')}${val(c2 + c3 + c4, h.criterios, 3)}`),
        linha(400, `${lbl(c1, 'Valor total:')}${val(c2, h.valorTotal)}${lbl(c3, 'Nota:')}${val(c4, '')}`),
      ],
      { mar: 85 },
    ),
    par('', esp(0, 240)),
  );
  return partes.join('');
}

function questoes(v: VersaoProva, gabarito: boolean): string {
  const out: string[] = [];
  v.questoes.forEach((q, i) => {
    out.push(par(`${run(`${i + 1}.`, { b: true, sz: 28 })}${run(` ${q.enunciado}`)}`, `${esp(i ? 200 : 0, 40)}${just}<w:keepNext/>`));
    q.alternativas.forEach((a, k) => {
      const certa = gabarito && k === q.correta;
      out.push(par(run(`${LETRAS_PROVA[k]}) ${a}`, certa ? { fundo: VERDE_GABARITO } : {}), `${esp(0, 20)}${just}`));
    });
  });
  return out.join('');
}

function formativas(c: ConteudoProva): string {
  if (!c.formativas.length) return '';
  const out: string[] = [par(run('SELEÇÃO DE AVALIAÇÃO FORMATIVA:', { b: true }), `${esp(480, 200)}<w:keepNext/>`)];
  if (c.instrucaoFormativas.trim()) out.push(par(run(c.instrucaoFormativas.trim()), `${esp(0, 200)}${just}<w:keepNext/>`));
  for (const f of c.formativas) {
    out.push(par(`${run('☐', { sz: 26 })}${run(`  ${f.titulo}:`, { b: true })}`, `${esp(120, 60)}<w:ind w:left="284"/><w:keepNext/>`));
    f.itens
      .filter((t) => t.trim())
      .forEach((t, k, l) =>
        out.push(par(`${run(`${k + 1}.`)}<w:r><w:tab/></w:r>${run(t.trim())}`, `${esp(0, 40)}<w:tabs><w:tab w:val="left" w:pos="1134"/></w:tabs><w:ind w:left="1134" w:hanging="397"/>${k < l.length - 1 ? '<w:keepNext/>' : ''}`)),
      );
  }
  return out.join('');
}

/** Folha de respostas: uma linha por questão, com as letras para marcar; no gabarito, a correta preenchida. */
export function folhaRespostas(v: VersaoProva, gabarito: boolean): string {
  const nAlt = Math.max(4, ...v.questoes.map((q) => q.alternativas.length));
  const cq = 1100;
  const ca = 700;
  const titulo = par(run(`FOLHA DE RESPOSTAS${v.rotulo ? ` — ${v.rotulo.toUpperCase()}` : ''}`, { b: true, sz: 26 }), `${esp(0, 200)}${centro}`);
  const aluno = par(`${run('Aluno(a): ', { b: true })}${run('_______________________________________________')}`, `${esp(0, 120)}`);
  const instr = par(run(gabarito ? 'Gabarito: a alternativa correta de cada questão está preenchida.' : 'Preencha completamente, a caneta, a letra da alternativa escolhida em cada questão.', { sz: 18, cor: '595959' }), esp(0, 240));
  // Duas grades lado a lado quando há mais de 15 questões.
  const metade = v.questoes.length > 15 ? Math.ceil(v.questoes.length / 2) : v.questoes.length;
  const grade = (de: number, ate: number) => {
    const cab = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${cel(cq, par(run('Questão', { b: true, sz: 18 }), `${esp(30, 30)}${centro}`), fundo(CINZA))}${LETRAS_PROVA.slice(0, nAlt)
      .map((l) => cel(ca, par(run(l, { b: true, sz: 18 }), `${esp(30, 30)}${centro}`), fundo(CINZA)))
      .join('')}</w:tr>`;
    const linhas = v.questoes.slice(de, ate).map((q, k) => {
      const n = de + k;
      return `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="380"/></w:trPr>${cel(cq, par(run(String(n + 1), { b: true }), `${esp(30, 30)}${centro}`), '<w:vAlign w:val="center"/>')}${Array.from({ length: nAlt }, (_, a) => {
        const certa = gabarito && a === q.correta;
        const existe = a < q.alternativas.length;
        return cel(ca, par(run(existe ? (certa ? '●' : '○') : '', { sz: 26 }), `${esp(0, 0, 240)}${centro}`), `${certa ? fundo(VERDE_GABARITO) : ''}<w:vAlign w:val="center"/>`);
      }).join('')}</w:tr>`;
    });
    return tabela([cq, ...Array(nAlt).fill(ca)], bordas('7F7F7F', 4), [cab, ...linhas], { mar: 40 });
  };
  const larg = cq + nAlt * ca;
  if (metade === v.questoes.length) return `${titulo}${aluno}${instr}${par('', esp(0, 0))}${grade(0, v.questoes.length).replace('<w:tblW', '<w:jc w:val="center"/><w:tblW')}`;
  const g1 = grade(0, metade);
  const g2 = grade(metade, v.questoes.length);
  const meio = LARG - 2 * larg;
  return `${titulo}${aluno}${instr}${tabela([larg, meio, larg], semBorda, [`<w:tr>${cel(larg, `${g1}${par('')}`)}${cel(meio, '')}${cel(larg, `${g2}${par('')}`)}</w:tr>`], { mar: 0 })}`;
}

export async function gerarProvaDocx(e: EntradaProvaArquivo): Promise<Blob> {
  const { conteudo: c, versao: v, gabarito } = e;
  const corpo = [
    cabecalho(c, v, gabarito, !!e.logos),
    fimSecao({}),
    questoes(v, gabarito),
    formativas(c),
    ...(c.folhaRespostas && v.questoes.length ? [fimSecao({ colunas: 2, tipo: 'continuous' }), folhaRespostas(v, gabarito)] : []),
  ].join('');
  const ultima = c.folhaRespostas && v.questoes.length ? sect({ tipo: 'nextPage' }) : sect({ colunas: 2, tipo: 'continuous' });
  const documento = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ${W}><w:body>${corpo}${ultima}</w:body></w:document>`;
  const rodape = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:ftr ${W}>${par(run('Revisão 00', { sz: 18 }), '<w:jc w:val="right"/>')}</w:ftr>`;
  const estilos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
  const relsDoc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdEstilos" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdRodape" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${e.logos ? '<Relationship Id="rIdLogos" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logos.png"/>' : ''}</Relationships>`;
  const tipos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const enc = new TextEncoder();
  const arquivos = [
    { nome: '[Content_Types].xml', dados: enc.encode(tipos) },
    { nome: '_rels/.rels', dados: enc.encode(rels) },
    { nome: 'word/document.xml', dados: enc.encode(documento) },
    { nome: 'word/styles.xml', dados: enc.encode(estilos) },
    { nome: 'word/footer1.xml', dados: enc.encode(rodape) },
    { nome: 'word/_rels/document.xml.rels', dados: enc.encode(relsDoc) },
    ...(e.logos ? [{ nome: 'word/media/logos.png', dados: e.logos }] : []),
  ];
  return new Blob([zip(arquivos) as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
