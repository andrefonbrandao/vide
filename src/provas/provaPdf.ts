// PDF da prova, com o mesmo desenho do Word: logotipos e quadro dos Graus, quadro de identificação,
// questões em duas colunas (cada questão fica inteira numa coluna quando cabe), seleção da avaliação
// formativa e, se pedida, a folha de respostas. No gabarito, a correta sai destacada em verde.
import type { PDFFont, PDFPage } from 'pdf-lib';
import { LETRAS_PROVA } from './montar';
import { VERDE_GABARITO, type EntradaProvaArquivo } from './provaDocx';

const CM = 28.3465;
const A4 = { w: 595.28, h: 841.89 };
const ESQ = 1.4 * CM;
const DIR = A4.w - 1.4 * CM;
const LARG = DIR - ESQ;
const TOPO = A4.h - 1.3 * CM;
const BASE = 1.6 * CM;
const VAO = 1.0 * CM;
const COL = (LARG - VAO) / 2;
const TAM = 10.5;
const ALT = TAM * 1.32;

type Palavra = { t: string; b: boolean; tam: number };

export async function gerarProvaPdf(e: EntradaProvaArquivo): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const { conteudo: c, versao: v, gabarito } = e;
  const h = c.cabecalho;
  const cor = (x: string) => rgb(parseInt(x.slice(0, 2), 16) / 255, parseInt(x.slice(2, 4), 16) / 255, parseInt(x.slice(4, 6), 16) / 255);
  const CINZA = cor('D9D9D9');
  const VERDE = cor(VERDE_GABARITO);
  const PRETO = rgb(0, 0, 0);
  const VERMELHO = cor('C00000');
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${h.unidade}${v.rotulo ? ` - ${v.rotulo}` : ''}${gabarito ? ' - Gabarito' : ''}`);
  pdf.setCreator('Vide');
  const fn = await pdf.embedFont(StandardFonts.Helvetica);
  const fb = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonte = (b: boolean): PDFFont => (b ? fb : fn);
  const logos = e.logos ? await pdf.embedPng(e.logos) : null;
  const seguro = (s: string) => s.replace(/[‐‑‒]/g, '-').replace(/[^\x20-\x7e¡-ÿ–—‘’“”•…ªº]/g, '?');
  // Largura letra a letra: o widthOfTextAtSize do pdf-lib desconta o "kerning" (pares como AV),
  // mas o drawText não o aplica, e as palavras acabariam encostadas umas nas outras.
  const medir = (f: PDFFont, t: string, tam: number) => [...t].reduce((s, ch) => s + f.widthOfTextAtSize(ch, tam), 0);
  const larg = (w: Palavra) => medir(fonte(w.b), w.t, w.tam);
  const espaco = (tam: number) => fn.widthOfTextAtSize(' ', tam);

  let pg!: PDFPage;
  const novaPagina = () => {
    pg = pdf.addPage([A4.w, A4.h]);
    pg.drawText('Revisão 00', { x: DIR - medir(fn, 'Revisão 00', 9), y: 0.8 * CM, size: 9, font: fn, color: PRETO });
  };

  /** Quebra em linhas (palavras longas demais são partidas). */
  const quebrar = (pedacos: { t: string; b?: boolean; tam?: number }[], max: number): Palavra[][] => {
    const palavras: Palavra[] = [];
    for (const pd of pedacos)
      for (const t of seguro(pd.t).split(/\s+/).filter(Boolean)) {
        const w = { t, b: !!pd.b, tam: pd.tam ?? TAM };
        if (larg(w) <= max) palavras.push(w);
        else {
          let atual = '';
          for (const ch of t) {
            if (medir(fonte(w.b), atual + ch, w.tam) > max) {
              palavras.push({ ...w, t: atual });
              atual = ch;
            } else atual += ch;
          }
          if (atual) palavras.push({ ...w, t: atual });
        }
      }
    const linhas: Palavra[][] = [];
    let linha: Palavra[] = [];
    let l = 0;
    for (const w of palavras) {
      const sp = linha.length ? espaco(TAM) : 0;
      if (linha.length && l + sp + larg(w) > max) {
        linhas.push(linha);
        linha = [w];
        l = larg(w);
      } else {
        linha.push(w);
        l += sp + larg(w);
      }
    }
    if (linha.length) linhas.push(linha);
    return linhas;
  };
  const natural = (l: Palavra[]) => l.reduce((s, w, k) => s + larg(w) + (k ? espaco(TAM) : 0), 0);
  /** Desenha uma linha justificada (ou à esquerda) e devolve a largura ocupada. */
  const desenhar = (l: Palavra[], x: number, y: number, max: number, justificar: boolean, cor0 = PRETO): number => {
    const nat = natural(l);
    const extra = justificar && l.length > 1 ? (max - nat) / (l.length - 1) : 0;
    let xx = x;
    for (const w of l) {
      pg.drawText(w.t, { x: xx, y, size: w.tam, font: fonte(w.b), color: cor0 });
      xx += larg(w) + espaco(TAM) + extra;
    }
    return justificar && l.length > 1 ? max : nat;
  };

  // ---------------- Cabeçalho (primeira página) ----------------
  novaPagina();
  let y = TOPO;
  if (logos) {
    const w = 8.4 * CM;
    const hh = (w * logos.height) / logos.width;
    pg.drawImage(logos, { x: DIR - w, y: y - hh, width: w, height: hh });
    y -= hh + 10;
  }
  // Quadro dos Graus (à direita) e, à esquerda, a versão e o "GABARITO".
  const gx = DIR - 2.9 * CM;
  ['A', 'B', 'C'].forEach((g, k) => {
    const yy = y - k * 13;
    pg.drawRectangle({ x: gx, y: yy - 11, width: 11, height: 11, borderColor: PRETO, borderWidth: 0.7 });
    if (h.grau === g) pg.drawText('X', { x: gx + 2.6, y: yy - 9, size: 9, font: fb });
    pg.drawRectangle({ x: gx + 14, y: yy - 11, width: 1.8 * CM, height: 11, color: CINZA });
    pg.drawText(`Grau ${g}`, { x: gx + 17, y: yy - 8.5, size: 7, font: fb });
  });
  let mx = ESQ;
  if (v.rotulo) {
    pg.drawText(v.rotulo.toUpperCase(), { x: mx, y: y - 12, size: 12, font: fb });
    mx += medir(fb, v.rotulo.toUpperCase(), 12) + 14;
  }
  if (gabarito) pg.drawText('GABARITO', { x: mx, y: y - 12, size: 12, font: fb, color: VERMELHO });
  y -= 3 * 13 + 12;

  // Quadro de identificação: rótulos em cinza, valores ao lado.
  const c1 = 4.1 * CM;
  const c3 = 2.7 * CM;
  const c4 = 2.65 * CM;
  const c2 = LARG - c1 - c3 - c4;
  const xs = [ESQ, ESQ + c1, ESQ + c1 + c2, ESQ + c1 + c2 + c3];
  const ws = [c1, c2, c3, c4];
  const celula = (i: number, t: string, alt: number, rotulo: boolean, w = ws[i]) => {
    if (rotulo) pg.drawRectangle({ x: xs[i], y: y - alt, width: w - 1.5, height: alt - 1.5, color: CINZA });
    // Uma linha só: se não couber, a letra diminui (até 7).
    const f = fonte(rotulo);
    const txt = seguro(t);
    let tam = 10;
    while (tam > 7 && medir(f, txt, tam) > w - 8) tam -= 0.5;
    pg.drawText(txt, { x: xs[i] + 4, y: y - alt / 2 - 3.5, size: tam, font: f });
  };
  const linha = (alt: number, campos: [string, string, string?, string?]) => {
    celula(0, campos[0], alt, true);
    if (campos[2] === undefined) celula(1, campos[1], alt, false, c2 + c3 + c4);
    else {
      celula(1, campos[1], alt, false);
      celula(2, campos[2], alt, true);
      celula(3, campos[3] ?? '', alt, false);
    }
    y -= alt;
  };
  linha(17, ['Unidade curricular:', seguro(h.unidade), 'Turma:', seguro(h.codigoTurma)]);
  linha(17, ['Professor (a):', seguro(h.professor), 'Ano/semestre:', seguro(h.periodo)]);
  linha(24, ['Aluno(a):', '', 'Data:', h.data]);
  y -= 9;
  linha(17, ['Critérios de Avaliação:', seguro(h.criterios)]);
  linha(20, ['Valor total:', seguro(h.valorTotal), 'Nota:', '']);
  y -= 14;

  // ---------------- Corpo em duas colunas ----------------
  const topoCorpo = y;
  let col = 0;
  let topoColuna = topoCorpo;
  const xCol = () => ESQ + col * (COL + VAO);
  const proximaColuna = () => {
    if (col === 0) col = 1;
    else {
      novaPagina();
      col = 0;
      topoColuna = TOPO;
    }
    y = topoColuna;
  };
  const noTopo = () => Math.abs(y - topoColuna) < 0.5;

  /** Um bloco = linhas que preferem ficar juntas; "destaque" pinta o fundo de verde. */
  type Linha = { l: Palavra[]; x: number; max: number; just: boolean; destaque?: boolean; antes?: number; caixa?: boolean };
  const desenharBloco = (linhas: Linha[], depois: number, inteiro = false) => {
    // A questão começa na próxima coluna se aqui não couberem nem as 4 primeiras linhas (ou o bloco inteiro, quando pedido).
    const minimo = inteiro ? linhas.length : Math.min(4, linhas.length);
    const altura = linhas.slice(0, minimo).reduce((s, l) => s + ALT + (l.antes ?? 0), 0);
    if (!noTopo() && y - altura < BASE) proximaColuna();
    linhas.forEach((l, k) => {
      y -= l.antes ?? 0;
      // Não deixa uma linha sozinha no fim da coluna.
      const restam = linhas.length - k;
      if (y - ALT < BASE || (restam === 2 && k > 0 && y - 2 * ALT < BASE)) proximaColuna();
      const x = xCol() + l.x;
      if (l.destaque) pg.drawRectangle({ x: x - 1, y: y - ALT + 1, width: (l.just && l.l.length > 1 ? l.max : natural(l.l)) + 2, height: ALT, color: VERDE });
      if (l.caixa) pg.drawRectangle({ x: x - 13, y: y - TAM - 0.5, width: 8.5, height: 8.5, borderColor: PRETO, borderWidth: 0.7 });
      desenhar(l.l, x, y - TAM, l.max, l.just);
      y -= ALT;
    });
    y -= depois;
  };
  const paragrafo = (pedacos: { t: string; b?: boolean; tam?: number }[], o: { x?: number; destaque?: boolean } = {}): Linha[] => {
    const x = o.x ?? 0;
    const ls = quebrar(pedacos, COL - x);
    return ls.map((l, k) => ({ l, x, max: COL - x, just: k < ls.length - 1, destaque: o.destaque }));
  };

  v.questoes.forEach((q, i) => {
    const enunc = paragrafo([{ t: `${i + 1}.`, b: true, tam: 14 }, { t: q.enunciado }]);
    if (enunc[0]) enunc[0].antes = 2;
    const alts = q.alternativas.flatMap((a, k) => paragrafo([{ t: `${LETRAS_PROVA[k]}) ${a}` }], { destaque: gabarito && k === q.correta }));
    desenharBloco([...enunc, ...alts], 12);
  });

  if (c.formativas.length) {
    y -= 12;
    const intro: Linha[] = [...paragrafo([{ t: 'SELEÇÃO DE AVALIAÇÃO FORMATIVA:', b: true }])];
    if (c.instrucaoFormativas.trim()) {
      const ins = paragrafo([{ t: c.instrucaoFormativas.trim() }]);
      ins[0].antes = 8;
      intro.push(...ins);
    }
    // O título da seleção fica junto da primeira avaliação.
    c.formativas.forEach((f, n) => {
      const tit = paragrafo([{ t: `${f.titulo}:`, b: true }], { x: 18 });
      tit[0].caixa = true;
      const itens = f.itens
        .filter((t) => t.trim())
        .flatMap((t, k) => {
          const ls = paragrafo([{ t: t.trim() }], { x: 46 });
          if (ls[0]) ls[0] = { ...ls[0], l: [{ t: `${k + 1}.`, b: false, tam: TAM }, ...ls[0].l], x: 32, max: COL - 32 };
          return ls;
        });
      desenharBloco(n === 0 ? [...intro, ...tit.map((l, k) => (k === 0 ? { ...l, antes: 10 } : l)), ...itens] : [...tit, ...itens], 10, true);
    });
  }

  // ---------------- Folha de respostas ----------------
  if (c.folhaRespostas && v.questoes.length) {
    novaPagina();
    let yy = TOPO - 10;
    const titulo = `FOLHA DE RESPOSTAS${v.rotulo ? ` - ${v.rotulo.toUpperCase()}` : ''}`;
    pg.drawText(titulo, { x: ESQ + (LARG - medir(fb, titulo, 13)) / 2, y: yy, size: 13, font: fb });
    yy -= 30;
    pg.drawText('Aluno(a):', { x: ESQ, y: yy, size: 11, font: fb });
    pg.drawLine({ start: { x: ESQ + 52, y: yy - 2 }, end: { x: DIR, y: yy - 2 }, thickness: 0.6, color: PRETO });
    yy -= 22;
    const instr = gabarito ? 'Gabarito: a alternativa correta de cada questão está preenchida.' : 'Preencha completamente, a caneta, a letra da alternativa escolhida em cada questão.';
    pg.drawText(seguro(instr), { x: ESQ, y: yy, size: 9, font: fn, color: cor('595959') });
    yy -= 22;
    const nAlt = Math.max(4, ...v.questoes.map((x) => x.alternativas.length));
    const cq = 1.9 * CM;
    const ca = 1.2 * CM;
    const lg = 0.68 * CM;
    const largGrade = cq + nAlt * ca;
    const metade = v.questoes.length > 15 ? Math.ceil(v.questoes.length / 2) : v.questoes.length;
    const grades = metade === v.questoes.length ? [[0, metade, ESQ + (LARG - largGrade) / 2]] : [[0, metade, ESQ], [metade, v.questoes.length, DIR - largGrade]];
    const cinzaBorda = cor('7F7F7F');
    for (const [de, ate, x0] of grades) {
      let y0 = yy;
      const caixa = (x: number, w: number, fundo?: ReturnType<typeof cor>) =>
        pg.drawRectangle({ x, y: y0 - lg, width: w, height: lg, borderColor: cinzaBorda, borderWidth: 0.5, ...(fundo ? { color: fundo } : {}) });
      caixa(x0, cq, CINZA);
      pg.drawText('Questão', { x: x0 + (cq - medir(fb, 'Questão', 9)) / 2, y: y0 - lg + 6, size: 9, font: fb });
      for (let a = 0; a < nAlt; a++) {
        caixa(x0 + cq + a * ca, ca, CINZA);
        pg.drawText(LETRAS_PROVA[a], { x: x0 + cq + a * ca + ca / 2 - 2.5, y: y0 - lg + 6, size: 9, font: fb });
      }
      y0 -= lg;
      for (let n = de; n < ate; n++) {
        const q = v.questoes[n];
        caixa(x0, cq);
        const num = String(n + 1);
        pg.drawText(num, { x: x0 + (cq - medir(fb, num, 10)) / 2, y: y0 - lg + 6, size: 10, font: fb });
        for (let a = 0; a < nAlt; a++) {
          const certa = gabarito && a === q.correta;
          caixa(x0 + cq + a * ca, ca, certa ? VERDE : undefined);
          if (a < q.alternativas.length)
            pg.drawCircle({ x: x0 + cq + a * ca + ca / 2, y: y0 - lg / 2, size: 5.5, borderColor: PRETO, borderWidth: 0.7, ...(certa ? { color: PRETO } : {}) });
        }
        y0 -= lg;
      }
    }
  }

  return new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' });
}
