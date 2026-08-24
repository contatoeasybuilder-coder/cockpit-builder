// ---------------------------------------------------------------------------
// O FLYWHEEL — o arsenal por setor
// ---------------------------------------------------------------------------
// 6 fases do ciclo, cada uma com os "tijolos" que vivem nela. Um tijolo pode
// aparecer em mais de uma fase — aparece onde agrega, e isso é de propósito
// (cada aparição é uma linha própria, com o próprio `id`; editar uma não
// mexe na outra).
//
// O CONTEÚDO (as 6 fases e os tijolos) saiu daqui em 24/08/2026 e foi morar
// em `dados/tijolos.json`, editável pela UI do Motor (`PODE_EDITAR`) — mesma
// virada que `dados/passo-entregaveis.json` fez pra Obra. O que fica NESTE
// arquivo é só vocabulário fixo: os tipos, os ícones e os rótulos, que não
// fazem sentido editar por tela porque mudam o CÓDIGO que desenha, não o
// conteúdo que ele mostra.
// ---------------------------------------------------------------------------

/** Natureza do tijolo: o ícone diz O QUE ele é; a cor, em que fase vive. */
export type Natureza =
  | "ia" | "tool" | "setup" | "curso"
  | "comunidade" | "mentoria" | "suporte" | "bonus" | "processo";

/** Pilar de origem do tijolo (`passos.ts`). `0` = não nasceu de passo nenhum. */
export type Pilar = 0 | 1 | 2 | 3 | 4;

export type Tijolo = {
  id: string;
  n: string;
  t: Natureza;
  note?: string;
  loop?: boolean;
  /**
   * De ONDE o tijolo vem. O setor diz onde ele é usado; o pilar, de onde saiu.
   *
   * O cruzamento foi feito pelo rótulo, porque é só isso que existe hoje: os
   * mesmos entregáveis estão escritos duas vezes, à mão, aqui e em `passos.ts`
   * ("IA 05 Estrutura de Sites" lá, "05 · Estrutura de Sites" aqui). De 40
   * entregáveis, 5 batem por nome. Enquanto não houver id ligando os dois, esta
   * coluna é curadoria — e desincroniza sozinha na próxima edição.
   *
   * `0` não é erro: é item de plataforma (bônus, comunidade, acervo) que não
   * nasceu de passo nenhum. A tela mostra a contagem em vez de fingir cobertura.
   */
  p?: Pilar;

  /**
   * O MESMO entregável, do lado da Obra: `"<id-do-passo>:<vaga>"`.
   *
   * A Obra e o Motor mostram o mesmo arsenal por eixos diferentes — lá por
   * andar, aqui por fase do ciclo. Até agora os dois guardavam o item pelo
   * rótulo escrito à mão, e o mesmo entregável tinha dois nomes: "IA 05
   * Estrutura de Sites" no `passos.ts`, "05 · Estrutura de Sites" aqui. Este
   * campo é a costura: quem tem `ref` deixa de ser texto solto e passa a
   * apontar pra vaga real, com URL, plataforma e marcação 80/20 já resolvidas
   * do outro lado.
   *
   * 41 dos 67 tijolos têm par. Os 26 sem `ref` não são erro — são acervo e
   * bônus (PageBox, +800 seções, Licenças Elementor) que não nascem de passo
   * nenhum. Enquanto não tiverem, não abrem: link que não leva a lugar nenhum
   * é pior que ausência de link.
   */
  ref?: string;

  /**
   * Link EXTERNO do tijolo, pra quando o destino não é um andar da Obra.
   *
   * `ref` cobre o caso comum: o mesmo entregável existe dos dois lados, e o
   * tijolo aponta pro andar que o guarda. Não cobre o item que só existe aqui
   * — "Meus Recursos" e "Compartilhamento de recursos" são da plataforma, não
   * nascem de passo nenhum (`p:0`), e mandar o aluno pra Obra não o levaria a
   * lugar nenhum. Sem este campo a única saída seria inventar um passo só pra
   * pendurar a URL.
   *
   * `ref` continua ganhando quando os dois existem: a Obra é a casa do
   * entregável, o link externo é o atalho de quem não tem casa.
   */
  url?: string;
};

export const PILARES: Record<Pilar, { n: string; c: string }> = {
  1: { n: "Pilar 01 · Entrega de alto valor", c: "var(--c-p1)" },
  2: { n: "Pilar 02 · Valor percebido", c: "var(--c-p2)" },
  3: { n: "Pilar 03 · Gestão e eficiência", c: "var(--c-p3)" },
  4: { n: "Pilar 04 · Ambiente e mentalidade", c: "var(--c-p4)" },
  0: { n: "Extras", c: "var(--texto-3)" },
};

export type Fase = {
  key: string;
  name: string;
  /** variável CSS da cor do setor */
  varc: string;
  role: string;
  bricks: Tijolo[];
};

/** Caminhos SVG dos ícones, 24×24. */
export const ICONS={
  ia:'M8 8h8v8H8z M10 4.5v3.5 M14 4.5v3.5 M10 16v3.5 M14 16v3.5 M4.5 10h3.5 M4.5 14h3.5 M16 10h3.5 M16 14h3.5',
  tool:'M4 5h6.5v6.5H4z M13.5 12.5H20V19h-6.5z M13.5 5H20v5h-6.5z M4 14.5h6.5V19H4z',
  setup:'M9 4.5h6v3H9z M7 6h2 M15 6h2 M7 6v14h10V6 M9.5 11h5 M9.5 14.5h5',
  curso:'M3 17.5h18 M6 17.5v-2.2a6 6 0 0 1 12 0v2.2 M11 6v3 M13 6v3 M9 9h6',
  comunidade:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M15.5 10.5a2.4 2.4 0 1 0 0-4.8 M4 19a5 5 0 0 1 10 0 M14.5 15a4.6 4.6 0 0 1 5.5 4',
  mentoria:'M12 4l2.3 4.8 5.2.6-3.8 3.6 1 5.2-4.7-2.6-4.7 2.6 1-5.2-3.8-3.6 5.2-.6z',
  suporte:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z M7 7l2.6 2.6 M17 7l-2.6 2.6 M7 17l2.6-2.6 M17 17l-2.6-2.6',
  bonus:'M4.5 11h15v8.5h-15z M4 8h16v3H4z M12 8v11.5 M12 8C10.5 4 7.5 4.5 7.5 6.4S10 9 12 8 M12 8c1.5-4 4.5-3.5 4.5-1.6S14 9 12 8z',
  processo:'M4 12a8 8 0 0 1 13.5-5.8L20 8 M20 4v4h-4 M20 12a8 8 0 0 1-13.5 5.8L4 16 M4 20v-4h4'
} as Record<Natureza, string>;

export const NAT={ia:'IA',tool:'Ferramenta',setup:'Setup',curso:'Curso',comunidade:'Comunidade',mentoria:'Mentoria',suporte:'Suporte',bonus:'Bônus',processo:'Processo'} as Record<Natureza, string>;

/**
 * As 6 fases, só o metadado estrutural — sem os tijolos.
 *
 * É pro nó em miniatura do board (`canvas/animacoes/Flywheel.tsx`): ele não
 * lista tijolo nem edita nada, só orienta pra fase certa no Motor cheio
 * (clique manda pra `?fase=`). Fica em código porque nome/cor/ordem das 6
 * fases não é o que este trabalho tornou editável — só o CONTEÚDO dentro
 * delas (`dados/tijolos.json`, lido por `motor/Motor.tsx`) é. Se um dia esse
 * nó também precisar do total de tijolos por fase, ele passa a exigir dado
 * assíncrono — hoje não vale a complicação pra um número decorativo.
 */
export const FASES_META: { key: string; name: string; varc: string }[] = [
  { key: "atracao", name: "Atração", varc: "--c-atracao" },
  { key: "venda", name: "Venda", varc: "--c-venda" },
  { key: "gestao", name: "Gestão", varc: "--c-gestao" },
  { key: "execucao", name: "Execução", varc: "--c-execucao" },
  { key: "qualidade", name: "Qualidade", varc: "--c-qualidade" },
  { key: "posicionamento", name: "Posicionamento", varc: "--c-posicionamento" },
];

/** A base que sustenta as 6 fases — não gira, sustenta. */
export const FOUNDATION=[
  {g:'Mentalidade',t:'curso',items:['Mentalidade Builder']},
  {g:'Comunidade',t:'comunidade',items:['WhatsApp','Discord','Community Manager','Monitoria 2×/sem','Networking','Rede de contratação','Arena Builder','Black Builders']},
  {g:'Mentoria',t:'mentoria',items:['Ao vivo','Gravadas (14+)','Mensal c/ especialista','Execução Lorenzi']},
  {g:'Suporte',t:'suporte',items:['Suporte normal','Com desenvolvedores']},
  {g:'Infra & Bônus',t:'bonus',items:['Figma Education','Hospedagem VPS','Licenças Elementor']}
] as { g: string; t: Natureza; items: string[] }[];
