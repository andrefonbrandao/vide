// Turma › Arquivos exportáveis: provas montadas com as questões do banco, no modelo da instituição.
// Cada prova fica na turma (cabeçalho, questões escolhidas, formativas oferecidas); as avaliações
// formativas ficam na disciplina. Baixa a prova e o gabarito em Word e PDF (e a Versão 2, se pedida).
import { useEffect, useMemo, useRef, useState } from 'react';
import { avisar, confirmar } from '../comum/avisos';
import { zip } from '../orientacao/preProjetoDocx';
import { listarQuestionarios } from '../jogo/banco';
import { LETRAS, type Questao, type Questionario } from '../jogo/tipos';
import { rotuloTurma } from '../turmas/banco';
import type { Disciplina, Turma } from '../turmas/tipos';
import { excluirProva, formativaNova, provaNova, questoesDaTurma, salvarFormativas, salvarProva } from '../provas/banco';
import { montarProva, nomeArquivoProva, servePraProva, type VersaoProva } from '../provas/montar';
import type { AvaliacaoFormativa, Prova } from '../provas/tipos';
import { Pagina } from './Pagina';
import { useTurmas } from './TurmasDados';
import { useTurmaAtiva } from './FaixaTurma';

async function baixarArquivo(blob: Blob, nome: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
const buscar = (url: string) => fetch(url).then(async (r) => (r.ok ? new Uint8Array(await r.arrayBuffer()) : undefined)).catch(() => undefined);
const trocar = <T,>(l: T[], k: number, d: -1 | 1) => {
  const n = [...l];
  [n[k], n[k + d]] = [n[k + d], n[k]];
  return n;
};
const resumo = (t: string, n = 140) => (t.length > n ? `${t.slice(0, n)}…` : t);

export function ArquivosExportaveis() {
  const { disciplinas, turmas, carregado } = useTurmas();
  const { ativa } = useTurmaAtiva();
  const abertas = turmas.filter((t) => !t.arquivada);
  const [turmaId, setTurmaId] = useState<string>('');
  const [abrindo, setAbrindo] = useState<string | null>(null);
  useEffect(() => {
    if (turmaId || !carregado) return;
    setTurmaId(ativa?.turmaId ?? abertas[0]?.id ?? '');
  }, [carregado, ativa, abertas, turmaId]);
  const turma = turmas.find((t) => t.id === turmaId);
  const disciplina = disciplinas.find((d) => d.id === turma?.disciplinaId);
  const provas = [...(turma?.provas ?? [])].sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em));
  const aberta = provas.find((p) => p.id === abrindo);

  const nova = async (base?: Prova) => {
    if (!turma || !disciplina) return;
    const p: Prova = base ? { ...base, id: provaNova(disciplina).id, nome: `${base.nome} (cópia)` } : provaNova(disciplina, provas[0]);
    await salvarProva(turma, p);
    setAbrindo(p.id);
  };

  return (
    <Pagina
      caminho="Turma"
      titulo="Arquivos exportáveis"
      descricao="Provas montadas com as questões do banco, no modelo da instituição: prova e gabarito em Word e PDF."
      acoes={
        turma && (
          <button className="botao com-icone escuro" onClick={() => void nova()}>
            + Nova prova
          </button>
        )
      }
    >
      {!carregado ? null : !abertas.length ? (
        <div className="cartao">
          <p className="ajuda">Crie uma turma em <strong>Minhas turmas</strong>: a prova usa o nome da disciplina, o semestre e as questões dela.</p>
        </div>
      ) : (
        <>
          <div className="campo" style={{ maxWidth: 360 }}>
            <label htmlFor="exp-turma">Turma</label>
            <select id="exp-turma" className="seletor" value={turmaId} onChange={(e) => setTurmaId(e.target.value)}>
              {abertas.map((t) => (
                <option key={t.id} value={t.id}>
                  {rotuloTurma(
                    disciplinas.find((d) => d.id === t.disciplinaId),
                    t,
                  )}
                </option>
              ))}
            </select>
          </div>
          {turma && disciplina && (
            <>
              <section className="cartao">
                <h2 style={{ marginTop: 0 }}>Provas</h2>
                {!provas.length ? (
                  <p className="ajuda">Nenhuma prova ainda. Clique em <strong>Nova prova</strong>, escolha as questões e baixe os arquivos.</p>
                ) : (
                  <ul className="lista-simples exp-provas">
                    {provas.map((p) => (
                      <li key={p.id}>
                        <button className="link-discreto" style={{ fontWeight: 700 }} onClick={() => setAbrindo(p.id)}>
                          {p.nome || 'Prova sem nome'}
                        </button>
                        <span className="ajuda">
                          {' '}
                          · {p.grau ? `Grau ${p.grau} · ` : ''}
                          {p.questoes.length} {p.questoes.length === 1 ? 'questão' : 'questões'}
                          {p.duasVersoes ? ' · 2 versões' : ''}
                        </span>{' '}
                        <button className="link-discreto" onClick={() => void nova(p)}>
                          duplicar
                        </button>{' '}
                        <button
                          className="link-discreto"
                          onClick={async () => {
                            if (!(await confirmar({ titulo: `Apagar "${p.nome}"?`, texto: 'As questões continuam no banco; só a montagem desta prova é apagada.', botao: 'Apagar', perigo: true }))) return;
                            await excluirProva(turma, p.id);
                          }}
                        >
                          apagar
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <Formativas disciplina={disciplina} />
            </>
          )}
        </>
      )}
      {aberta && turma && disciplina && <EditorProva key={aberta.id} prova={aberta} turma={turma} disciplina={disciplina} aoFechar={() => setAbrindo(null)} />}
    </Pagina>
  );
}

// ---------------------------------------------------------------------------
// Avaliações formativas da disciplina

function Formativas({ disciplina }: { disciplina: Disciplina }) {
  const [lista, setLista] = useState<AvaliacaoFormativa[]>(disciplina.formativas ?? []);
  const discRef = useRef(disciplina);
  const tempo = useRef<number | null>(null);
  useEffect(() => {
    discRef.current = disciplina;
  }, [disciplina]);
  const mudar = (l: AvaliacaoFormativa[]) => {
    setLista(l);
    if (tempo.current) window.clearTimeout(tempo.current);
    tempo.current = window.setTimeout(() => void salvarFormativas(discRef.current, l).then((d) => (discRef.current = d)), 600);
  };
  const mudarUma = (k: number, f: Partial<AvaliacaoFormativa>) => mudar(lista.map((x, i) => (i === k ? { ...x, ...f } : x)));
  return (
    <section className="cartao">
      <h2 style={{ marginTop: 0 }}>Avaliações formativas de {disciplina.sigla || disciplina.nome}</h2>
      <p className="ajuda">Ficam na disciplina e servem para todas as provas: em cada prova, você marca quais aparecem na página de seleção. Tudo é salvo sozinho.</p>
      {lista.map((f, k) => (
        <div key={f.id} className="exp-formativa">
          <div className="linha-opcoes" style={{ alignItems: 'center' }}>
            <input type="text" aria-label="Título da avaliação formativa" value={f.titulo} onChange={(e) => mudarUma(k, { titulo: e.target.value })} style={{ fontWeight: 700, flex: '1 1 220px' }} />
            <button type="button" className="botao pequeno" disabled={k === 0} onClick={() => mudar(trocar(lista, k, -1))} aria-label="Subir">
              ↑
            </button>
            <button type="button" className="botao pequeno" disabled={k === lista.length - 1} onClick={() => mudar(trocar(lista, k, 1))} aria-label="Descer">
              ↓
            </button>
            <button
              type="button"
              className="ori-link"
              onClick={async () => {
                if (await confirmar({ titulo: `Apagar "${f.titulo}"?`, texto: 'Ela sai das provas que a ofereciam.', botao: 'Apagar', perigo: true })) mudar(lista.filter((_, i) => i !== k));
              }}
            >
              apagar
            </button>
          </div>
          <ol className="exp-itens">
            {f.itens.map((t, j) => (
              <li key={j}>
                <textarea rows={2} aria-label={`${f.titulo}, pergunta ${j + 1}`} value={t} onChange={(e) => mudarUma(k, { itens: f.itens.map((x, i) => (i === j ? e.target.value : x)) })} />
                <button type="button" className="ori-link" disabled={f.itens.length <= 1} onClick={() => mudarUma(k, { itens: f.itens.filter((_, i) => i !== j) })}>
                  tirar
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="ori-link" onClick={() => mudarUma(k, { itens: [...f.itens, ''] })}>
            + pergunta
          </button>
        </div>
      ))}
      <button type="button" className="botao pequeno" onClick={() => mudar([...lista, formativaNova(lista.length + 1, '')])}>
        + Avaliação formativa
      </button>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Editor de uma prova (janela inteira)

type Arquivo = { versao: VersaoProva; gabarito: boolean; ext: 'docx' | 'pdf' };

function EditorProva({ prova: inicial, turma, disciplina, aoFechar }: { prova: Prova; turma: Turma; disciplina: Disciplina; aoFechar: () => void }) {
  const [prova, setProva] = useState<Prova>(inicial);
  const [banco, setBanco] = useState<Questao[]>([]);
  const [questionarios, setQuestionarios] = useState<Questionario[]>([]);
  const [busca, setBusca] = useState('');
  const [assunto, setAssunto] = useState('');
  const [ocupado, setOcupado] = useState('');
  const turmaRef = useRef(turma);
  const tempo = useRef<number | null>(null);
  useEffect(() => {
    const carregar = () => {
      void questoesDaTurma(turma).then(setBanco);
      void listarQuestionarios().then(setQuestionarios);
    };
    carregar();
    window.addEventListener('vide-questoes-mudou', carregar);
    return () => window.removeEventListener('vide-questoes-mudou', carregar);
  }, [turma]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.modal-fundo') && aoFechar();
    window.addEventListener('keydown', tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', tecla);
      document.body.style.overflow = antes;
    };
  }, [aoFechar]);

  // Guarda sozinho, um instante depois de cada mudança.
  const mudar = (p: Partial<Prova>) => {
    const novo = { ...prova, ...p };
    setProva(novo);
    if (tempo.current) window.clearTimeout(tempo.current);
    tempo.current = window.setTimeout(() => void salvarProva(turmaRef.current, novo).then((t) => (turmaRef.current = t)), 500);
  };

  const porId = useMemo(() => new Map(banco.map((q) => [q.id, q])), [banco]);
  const escolhidas = prova.questoes.map((id) => porId.get(id)).filter((q): q is Questao => !!q);
  const sumidas = prova.questoes.length - escolhidas.length;
  const disponiveis = banco.filter(servePraProva);
  const assuntos = useMemo(() => [...new Set(disponiveis.flatMap((q) => q.etiquetas))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [disponiveis]);
  const filtradas = disponiveis.filter((q) => {
    if (prova.questoes.includes(q.id)) return false;
    if (assunto && !q.etiquetas.includes(assunto)) return false;
    const b = busca.trim().toLowerCase();
    return !b || q.enunciado.toLowerCase().includes(b) || q.alternativas.some((a) => a.toLowerCase().includes(b));
  });
  const formativas = disciplina.formativas ?? [];
  const pronta = escolhidas.length > 0;

  const gerar = async (a: Arquivo) => {
    const logos = await buscar('/plano-aula/logos-prova.png');
    const conteudo = montarProva(prova, banco, formativas, { unidade: disciplina.nome, periodo: turma.periodo });
    const versao = conteudo.versoes.find((v) => v.numero === a.versao.numero) ?? conteudo.versoes[0];
    const e = { conteudo, versao, gabarito: a.gabarito, logos };
    if (a.ext === 'docx') {
      const { gerarProvaDocx } = await import('../provas/provaDocx');
      return gerarProvaDocx(e);
    }
    const { gerarProvaPdf } = await import('../provas/provaPdf');
    return gerarProvaPdf(e);
  };
  const nome = (a: Arquivo) => nomeArquivoProva(disciplina.sigla || disciplina.nome, prova.nome, a.versao, a.gabarito, a.ext);
  const baixarUm = async (a: Arquivo) => {
    const chave = `${a.versao.numero}${a.gabarito}${a.ext}`;
    setOcupado(chave);
    try {
      await baixarArquivo(await gerar(a), nome(a));
    } catch (err) {
      avisar(`Não foi possível montar o arquivo: ${(err as Error).message}`, 'erro');
    } finally {
      setOcupado('');
    }
  };
  const versoes = montarProva(prova, banco, formativas, { unidade: disciplina.nome, periodo: turma.periodo }).versoes;
  const baixarTudo = async () => {
    setOcupado('tudo');
    try {
      const enc: { nome: string; dados: Uint8Array }[] = [];
      for (const versao of versoes)
        for (const gabarito of [false, true])
          for (const ext of ['docx', 'pdf'] as const) {
            const a = { versao, gabarito, ext };
            enc.push({ nome: nome(a), dados: new Uint8Array(await (await gerar(a)).arrayBuffer()) });
          }
      const pasta = nomeArquivoProva(disciplina.sigla || disciplina.nome, prova.nome, { numero: 1, rotulo: '', questoes: [] }, false, 'docx').replace(/\.docx$/, '.zip');
      await baixarArquivo(new Blob([zip(enc) as BlobPart], { type: 'application/zip' }), pasta);
    } catch (err) {
      avisar(`Não foi possível montar os arquivos: ${(err as Error).message}`, 'erro');
    } finally {
      setOcupado('');
    }
  };

  const botoes = (versao: VersaoProva, gabarito: boolean) => (
    <span className="exp-baixar">
      <strong>{gabarito ? 'Gabarito' : 'Prova'}</strong>
      {(['pdf', 'docx'] as const).map((ext) => {
        const k = `${versao.numero}${gabarito}${ext}`;
        return (
          <button key={ext} type="button" className={`botao pequeno${ext === 'docx' ? ' escuro' : ''}`} disabled={!pronta || !!ocupado} onClick={() => void baixarUm({ versao, gabarito, ext })}>
            {ocupado === k ? 'Montando…' : ext === 'pdf' ? 'PDF' : 'Word'}
          </button>
        );
      })}
    </span>
  );

  return (
    <div className="ori-foco pa" role="dialog" aria-label="Prova">
      <header className="ori-foco-topo">
        <div className="ori-foco-titulo">
          {prova.nome || 'Prova'} <span>· {disciplina.nome} · {turma.periodo}</span>
        </div>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="botao pequeno escuro" disabled={!pronta || !!ocupado} onClick={() => void baixarTudo()} title="Prova e gabarito de cada versão, em Word e PDF, num arquivo .zip">
            {ocupado === 'tudo' ? 'Montando…' : 'Baixar tudo (.zip)'}
          </button>
          <button type="button" className="botao pequeno" onClick={aoFechar}>
            Fechar
          </button>
        </span>
      </header>
      <div className="pa-corpo">
        <p className="ajuda pa-nota">Tudo é salvo sozinho. A prova sai no modelo da instituição; no gabarito, a correta aparece em verde.</p>

        <section className="cartao pa-secao">
          <h3>Baixar</h3>
          {!pronta && <p className="ajuda">Escolha pelo menos uma questão (abaixo) para baixar.</p>}
          {versoes.map((v) => (
            <div key={v.numero} className="exp-linha-baixar">
              {v.rotulo && <span className="exp-versao">{v.rotulo}</span>}
              {botoes(v, false)}
              {botoes(v, true)}
            </div>
          ))}
        </section>

        <section className="cartao pa-secao">
          <h3>Cabeçalho</h3>
          <div className="pa-grade">
            <div className="campo">
              <label htmlFor="pv-nome">Nome (só para você)</label>
              <input id="pv-nome" type="text" value={prova.nome} onChange={(e) => mudar({ nome: e.target.value })} placeholder="ex.: Prova final" />
            </div>
            <div className="campo">
              <label htmlFor="pv-grau">Grau</label>
              <select id="pv-grau" className="seletor" value={prova.grau} onChange={(e) => mudar({ grau: e.target.value as Prova['grau'] })}>
                <option value="A">Grau A</option>
                <option value="B">Grau B</option>
                <option value="C">Grau C</option>
                <option value="">Nenhum (atividade)</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="pv-turma">Turma (código da instituição)</label>
              <input id="pv-turma" type="text" value={prova.codigoTurma} onChange={(e) => mudar({ codigoTurma: e.target.value })} placeholder="ex.: 110-0546NT" />
            </div>
            <div className="campo">
              <label htmlFor="pv-prof">Professor(a)</label>
              <input id="pv-prof" type="text" value={prova.professor} onChange={(e) => mudar({ professor: e.target.value })} />
            </div>
            <div className="campo">
              <label htmlFor="pv-data">Data</label>
              <input id="pv-data" type="date" value={prova.data} onChange={(e) => mudar({ data: e.target.value })} />
            </div>
            <div className="campo">
              <label htmlFor="pv-crit">Critérios de avaliação</label>
              <input id="pv-crit" type="text" value={prova.criterios} onChange={(e) => mudar({ criterios: e.target.value })} />
            </div>
            <div className="campo">
              <label htmlFor="pv-valor">Valor total</label>
              <input id="pv-valor" type="text" value={prova.valorTotal} onChange={(e) => mudar({ valorTotal: e.target.value })} placeholder="ex.: 7.0" />
            </div>
          </div>
          <p className="ajuda" style={{ marginBottom: 0 }}>
            Unidade curricular e ano/semestre vêm da turma: <strong>{disciplina.nome}</strong> · <strong>{turma.periodo.replace('.', '/')}</strong>.
          </p>
        </section>

        <section className="cartao pa-secao">
          <h3>Versões e folha de respostas</h3>
          <label className="exp-opcao">
            <input type="checkbox" checked={prova.duasVersoes} onChange={(e) => mudar({ duasVersoes: e.target.checked })} />
            <span>
              <strong>Duas versões</strong> — a Versão 2 traz as mesmas questões em outra ordem, cada uma com o seu gabarito. (Chamadas de "Versão 1" e "Versão 2" para não confundir com o Grau A.)
            </span>
          </label>
          {prova.duasVersoes && (
            <label className="exp-opcao" style={{ marginLeft: 26 }}>
              <input type="checkbox" checked={prova.embaralharAlternativas} onChange={(e) => mudar({ embaralharAlternativas: e.target.checked })} />
              <span>Na Versão 2, embaralhar também as alternativas</span>
            </label>
          )}
          <label className="exp-opcao">
            <input type="checkbox" checked={prova.folhaRespostas} onChange={(e) => mudar({ folhaRespostas: e.target.checked })} />
            <span>
              <strong>Folha de respostas</strong> no fim da prova (a grade das letras); no gabarito, ela vem preenchida para corrigir por sobreposição.
            </span>
          </label>
        </section>

        <section className="cartao pa-secao">
          <h3>Avaliações formativas oferecidas</h3>
          {!formativas.length ? (
            <p className="ajuda">Nenhuma cadastrada na disciplina. Cadastre em <strong>Arquivos exportáveis</strong>, abaixo da lista de provas.</p>
          ) : (
            <>
              <p className="ajuda">As marcadas aparecem na página "Seleção de avaliação formativa", nesta ordem. Sem nenhuma marcada, a página não sai.</p>
              {formativas.map((f) => (
                <label key={f.id} className="exp-opcao">
                  <input
                    type="checkbox"
                    checked={prova.formativas.includes(f.id)}
                    onChange={(e) => mudar({ formativas: e.target.checked ? formativas.filter((x) => x.id === f.id || prova.formativas.includes(x.id)).map((x) => x.id) : prova.formativas.filter((x) => x !== f.id) })}
                  />
                  <span>
                    <strong>{f.titulo}</strong>
                    <span className="ajuda"> · {f.itens.filter((t) => t.trim()).map((t, k) => `${k + 1}. ${resumo(t, 70)}`).join('  ')}</span>
                  </span>
                </label>
              ))}
              <div className="campo" style={{ marginTop: 10 }}>
                <label htmlFor="pv-instr">Texto antes das formativas</label>
                <input id="pv-instr" type="text" value={prova.instrucaoFormativas} onChange={(e) => mudar({ instrucaoFormativas: e.target.value })} />
              </div>
            </>
          )}
        </section>

        <section className="cartao pa-secao">
          <h3>
            Questões da prova ({escolhidas.length})
          </h3>
          {sumidas > 0 && <p className="digitar-msg erro" style={{ padding: 0 }}>{sumidas} {sumidas === 1 ? 'questão escolhida foi apagada do banco e ficou de fora' : 'questões escolhidas foram apagadas do banco e ficaram de fora'}.</p>}
          {!escolhidas.length ? (
            <p className="ajuda">Escolha as questões na lista abaixo. Servem as de múltipla escolha do banco desta disciplina.</p>
          ) : (
            <ol className="exp-escolhidas">
              {escolhidas.map((q, k) => (
                <li key={q.id}>
                  <span className="exp-enunciado">
                    {resumo(q.enunciado)} <span className="ajuda">· correta {LETRAS[q.correta]}</span>
                  </span>
                  <span className="pe-item-botoes">
                    <button type="button" className="botao pequeno" disabled={k === 0} onClick={() => mudar({ questoes: trocar(escolhidas.map((x) => x.id), k, -1) })} aria-label="Subir">
                      ↑
                    </button>
                    <button type="button" className="botao pequeno" disabled={k === escolhidas.length - 1} onClick={() => mudar({ questoes: trocar(escolhidas.map((x) => x.id), k, 1) })} aria-label="Descer">
                      ↓
                    </button>
                    <button type="button" className="ori-link" onClick={() => mudar({ questoes: prova.questoes.filter((id) => id !== q.id) })}>
                      tirar
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="cartao pa-secao">
          <h3>Escolher questões do banco</h3>
          <div className="pa-grade">
            <div className="campo">
              <label htmlFor="pv-busca">Procurar</label>
              <input id="pv-busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="palavra do enunciado ou das alternativas" />
            </div>
            <div className="campo">
              <label htmlFor="pv-assunto">Assunto</label>
              <select id="pv-assunto" className="seletor" value={assunto} onChange={(e) => setAssunto(e.target.value)}>
                <option value="">Todos</option>
                {assuntos.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            {questionarios.length > 0 && (
              <div className="campo">
                <label htmlFor="pv-qz">Acrescentar um questionário inteiro</label>
                <select
                  id="pv-qz"
                  className="seletor"
                  value=""
                  onChange={(e) => {
                    const qz = questionarios.find((x) => x.id === e.target.value);
                    if (!qz) return;
                    const novas = qz.questoes.filter((id) => !prova.questoes.includes(id) && porId.get(id) && servePraProva(porId.get(id)!));
                    mudar({ questoes: [...prova.questoes, ...novas] });
                    avisar(novas.length ? `${novas.length} ${novas.length === 1 ? 'questão acrescentada' : 'questões acrescentadas'}.` : 'As questões de alternativas desse questionário já estão na prova.');
                  }}
                >
                  <option value="">Escolha…</option>
                  {questionarios.map((qz) => (
                    <option key={qz.id} value={qz.id}>
                      {qz.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {!disponiveis.length ? (
            <p className="ajuda">
              Ainda não há questões de múltipla escolha nesta disciplina. Em <strong>Questões › Adicionar questões › Pedir à IA (caso concreto)</strong>, o Vide monta o pedido para gerar questões no
              formato da prova.
            </p>
          ) : (
            <>
              <p className="ajuda">
                {filtradas.length} {filtradas.length === 1 ? 'questão disponível' : 'questões disponíveis'}
                {filtradas.length > 1 && (
                  <>
                    {' '}
                    ·{' '}
                    <button type="button" className="ori-link" onClick={() => mudar({ questoes: [...prova.questoes, ...filtradas.map((q) => q.id)] })}>
                      acrescentar todas as {filtradas.length}
                    </button>
                  </>
                )}
              </p>
              <ul className="exp-banco">
                {filtradas.map((q) => (
                  <li key={q.id}>
                    <button type="button" className="botao pequeno" onClick={() => mudar({ questoes: [...prova.questoes, q.id] })}>
                      + Incluir
                    </button>
                    <details>
                      <summary>{resumo(q.enunciado)}</summary>
                      <ol type="a" className="exp-alts">
                        {q.alternativas.map((a, k) => (
                          <li key={k} className={k === q.correta ? 'exp-correta' : undefined}>
                            {a}
                          </li>
                        ))}
                      </ol>
                      {q.etiquetas.length > 0 && <p className="ajuda">Assuntos: {q.etiquetas.join(', ')}</p>}
                    </details>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
