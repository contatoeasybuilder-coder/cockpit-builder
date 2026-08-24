"use client";

import { memo, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Handle, NodeResizer, Position, type NodeProps } from "@xyflow/react";
import type { NoBoard } from "@/lib/model";
import { ID_MOTOR } from "@/lib/passos";
import { ANIMACOES } from "./animacoes";
import PortaoDeAnimacao from "./PortaoDeAnimacao";

/** Só a roda do Motor de Tijolos tem página cheia pra linkar quando o portão
    de animação está fechado (ver `PortaoDeAnimacao`) — as outras 7 peças
    (timeline, esquetes) não têm destino próprio. */
const FALLBACK_POR_COMPONENTE: Record<string, string> = {
  Flywheel: `/p/${ID_MOTOR}`,
};

// ---------------------------------------------------------------------------
// Um nó do board
// ---------------------------------------------------------------------------
// Nó do React Flow é `div`. É por isso que ele foi o motor escolhido: iframe
// vivo e `<canvas>` animado continuam funcionando dentro do nó — o requisito
// que eliminou Excalidraw e canvas 2D na avaliação (BLUEPRINT.md §8).
//
// Um componente só, N formas: o vocabulário é CSS (`globals.css`), então
// acrescentar uma forma é acrescentar uma classe, não um componente.
// ---------------------------------------------------------------------------

const LADOS = [
  ["t", Position.Top],
  ["b", Position.Bottom],
  ["l", Position.Left],
  ["r", Position.Right],
] as const;

/** Formas do fluxograma: rótulo curto dentro da forma. */
const FORMAS = new Set([
  "term",
  "act",
  "doc",
  "reg",
  "in",
  "dec",
  "db",
  "copy",
]);

export type DadosNo = {
  no: NoBoard;
  editando?: boolean;
  /** o nó tem algum item na gaveta — é o que decide o contorno tracejado */
  temConteudo?: boolean;
  /**
   * Persiste os tamanhos dos gestos feitos nas alças ou pelas setas.
   *
   * Recebe o `id` porque a função em si é a MESMA referência pros 137 nós —
   * é o `redimensionarNo` já memoizado do canvas, não uma arrow fechada por
   * nó. Fechar uma por nó (`() => redimensionarNo(n.id, ...)`) quebrava a
   * estabilidade de `data` a cada render e anulava qualquer memo.
   */
  aoRedimensionar?: (
    id: string,
    largura: number,
    altura: number,
    x?: number,
    y?: number,
  ) => void;
  /** Nó `iframe`: abre o conteúdo num modal por cima do board, em vez de
   * deixar o iframe embutido roubar o scroll/zoom do canvas. */
  aoAbrirIframe?: (src: string, label: string) => void;
};

function NoDoBoardBase({ data, selected }: NodeProps) {
  const { no, editando, temConteudo, aoRedimensionar, aoAbrirIframe } = data as unknown as DadosNo;

  return (
    <>
      {/* Alças de redimensionar: só editando e só no nó selecionado, senão o
          board vira um campo de quadradinhos. O tamanho vai pro banco quando a
          alça é solta — não a cada pixel. */}
      <NodeResizer
        isVisible={!!editando && !!selected}
        minWidth={40}
        minHeight={28}
        lineClassName="!border-azul"
        lineStyle={{ borderWidth: 2 }}
        handleClassName="!h-3 !w-3 !rounded-[4px] !border-2 !border-fundo !bg-azul shadow-[0_0_0_1px_rgba(78,125,246,.7)]"
        handleStyle={{ width: 12, height: 12 }}
        onResizeEnd={(_, p) => {
          // O `p.width`/`p.height` que a alça devolve são do box que o
          // BoardCanvas já multiplicou por `escala` (ver `nodesBase`) — sem
          // desfazer aqui, cada arrasto multiplicaria de novo, e o nó
          // cresceria em espiral a cada solta de alça.
          const escala = no.escala ?? 1;
          aoRedimensionar?.(no.id, p.width / escala, p.height / escala, p.x, p.y);
        }}
      />

      {/* Uma âncora por lado — não duas. Chegou a ter uma `target` e uma
          `source` empilhadas no mesmo ponto (pro lado servir de origem OU
          destino), mas o React Flow escolhe o alvo de uma conexão pelo
          elemento que está por cima daquele pixel, e as duas ocupavam o
          MESMO pixel: a de cima vencia sempre, não importa qual o gesto
          precisava. Com `connectionMode="loose"` (BoardCanvas) um handle só,
          de qualquer tipo, serve pros dois sentidos — sem colisão porque só
          existe UM elemento ali. O `id` (t/b/l/r puro, sem prefixo) é o que
          vira `ladoDe`/`ladoPara` direto, sem precisar tirar `t-`/`s-` depois.

          SEMPRE existem, editando ou não — o React Flow lê a posição do
          handle no DOM pra desenhar a seta, então tirar o elemento fora do
          modo de edição derruba TODA seta da página (foi exatamente o que
          aconteceu ao gatear isto por `editando`: as 44 setas desta página
          sumiam fora do modo Editar, porque não havia em que ancorar).
          `nodesConnectable` no BoardCanvas já barra a interação fora do modo;
          o hover-reveal em `.react-flow__handle` no globals.css é que fica
          restrito a editando, pela classe no `<ReactFlow>`. */}
      {LADOS.map(([lado, pos]) => (
        <Handle key={lado} type="source" id={lado} position={pos} />
      ))}

      <Corpo no={no} selecionado={!!selected} temConteudo={!!temConteudo} aoAbrirIframe={aoAbrirIframe} />
    </>
  );
}

/**
 * Memoizado: são 137 instâncias no board da esteira, e sem isto qualquer
 * mudança de estado no canvas (arrastar UM nó, selecionar UM nó) re-renderiza
 * as 137. Só funciona porque `data` no BoardCanvas agora reaproveita o mesmo
 * objeto quando nada daquele nó específico mudou — ver o cache em
 * `BoardCanvas.tsx`.
 */
const NoDoBoard = memo(NoDoBoardBase);
export default NoDoBoard;

function Corpo({
  no,
  selecionado,
  temConteudo,
  aoAbrirIframe,
}: {
  no: NoBoard;
  selecionado: boolean;
  temConteudo: boolean;
  aoAbrirIframe?: (src: string, label: string) => void;
}) {
  const anel = selecionado ? "outline outline-2 outline-azul" : "";
  const guardaRef = useRef<HTMLDivElement>(null);

  /**
   * `escala` (model.ts) NUNCA vai no mesmo elemento que `anel`. `outline` é
   * desenhado no próprio elemento — se o `transform` está ali junto, o
   * outline cresce com o conteúdo, e o resultado são DUAS molduras azuis
   * quando o nó está selecionado: o `NodeResizer` do React Flow, que mede o
   * `w`/`h` verdadeiro do nó, e este `outline`, inflado pela escala e
   * ancorado no canto errado. Por isso o transform sempre entra num filho —
   * nunca no elemento que carrega `anel`.
   *
   * O box que o React Flow desenha (moldura, alças) já vem multiplicado por
   * `escala` — `nodesBase` em BoardCanvas.tsx faz essa conta. Se este filho
   * também herdasse `h-full w-full` (100% de um pai já maior), a escala
   * aplicaria duas vezes: uma no tamanho herdado, outra no `transform`. Por
   * isso os ramos que usam `html`/`txt` fixam a largura/altura NO TAMANHO
   * VERDADEIRO (`no.w`/`no.h`) antes de escalar — o `transform` cresce esse
   * tamanho pro mesmo valor que a moldura já está mostrando, não o dobro.
   */
  const estiloEscala: React.CSSProperties = no.escala
    ? { transform: `scale(${no.escala})`, transformOrigin: "top left" }
    : {};
  const estiloEscalaTexto: React.CSSProperties = no.escala
    ? { ...estiloEscala, width: no.w ?? undefined, height: no.h ?? undefined }
    : {};

  /**
   * Som do vídeo — estado do React, não só um `.muted = false` na hora do
   * clique. O conteúdo do vídeo é HTML cru (`dangerouslySetInnerHTML`), e
   * qualquer re-render deste nó (por exemplo, selecionar/desselecionar, que
   * já muda a classe do `anel`) faz o React recriar aquele pedaço do DOM —
   * o `<video>` some e entra outro no lugar, sempre com o `muted` do HTML
   * original. Guardar em `useState` e reaplicar em todo render (`useEffect`
   * sem lista de dependências) é o que faz o som permanecer ligado depois
   * do clique, não só até o próximo re-render.
   */
  const somRef = useRef<HTMLDivElement>(null);
  const [comSom, setComSom] = useState(false);
  useEffect(() => {
    if (no.tipo !== "video") return;
    const raiz = somRef.current;
    if (!raiz) return;
    const video = raiz.querySelector("video");
    if (!video) return;
    video.muted = !comSom;
    if (comSom) void video.play().catch(() => {});
    const icone = raiz.querySelector(".rmute");
    if (icone) icone.textContent = comSom ? "🔊" : "🔇";
  });

  if (FORMAS.has(no.tipo)) {
    const conteudo = (
      // `whitespace-pre-line`: o rótulo do Figma quebra em duas linhas, e a
      // quebra veio do legado como \n. Sem isto as palavras grudam.
      <span className="whitespace-pre-line">{no.txt}</span>
    );
    // Tracejado = buraco conhecido. Antes olhava `no.url`; agora olha a gaveta,
    // que é onde o destino passou a morar — senão um nó com três entregáveis
    // continuaria desenhado como vazio.
    const classe = clsx("fx", `fx-${no.tipo}`, !temConteudo && "todo", anel);

    // Estilo do inspetor (migration 007).
    //
    // Campo nulo vira `undefined`, não uma propriedade CSS vazia — é isso que
    // faz quem nunca foi editado continuar herdando o vocabulário `fx-*`
    // inteiro. Gravar `null` no inspetor é, literalmente, voltar ao padrão.
    const estilo: React.CSSProperties = {
      background: no.cor ?? undefined,
      color: no.corTxt ?? undefined,
      fontSize: no.fs ? `${no.fs}px` : undefined,
      fontWeight: no.fw ?? undefined,
      textAlign: no.ta ?? undefined,
      outline:
        no.contorno === "nenhum"
          ? "none"
          : no.contorno
            ? `1.5px ${no.contorno === "tracejado" ? "dashed" : "solid"} currentColor`
            : undefined,
      outlineOffset:
        no.contorno && no.contorno !== "nenhum" ? "2px" : undefined,
      // Raio SUBSTITUI o do tipo (migration 012). O `term` é pílula por
      // `border-radius: 999px`; sem o `!important` do inline, um raio de 8
      // gravado nele não teria efeito nenhum e pareceria botão quebrado.
      borderRadius: no.raio === null ? undefined : `${no.raio}px`,
      opacity: no.opacidade ?? undefined,
    };

    // O nó NÃO é mais âncora. Clicar nele abre a gaveta, e o destino virou
    // item dela (migration 010). Enquanto era `<a target="_blank">`, clicar
    // levava embora — ou seja, metade dos nós nunca abriria.
    return (
      <div
        className={classe}
        style={estilo}
        title={temConteudo ? undefined : "nada mapeado nesta etapa ainda"}
      >
        {/* `.fx` centraliza por grid — a escala cresce do centro daqui, não
            do canto, senão o rótulo passeia pra fora da forma. */}
        <div style={no.escala ? { ...estiloEscala, transformOrigin: "center" } : undefined}>
          {conteudo}
        </div>
      </div>
    );
  }

  if (no.tipo === "lane") {
    // A faixa também obedece ao estilo do nó (migration 007). O board oficial
    // usa duas espécies de raia: a de APROVAÇÃO, amarela, e a que emoldura um
    // bloco inteiro da esteira, neutra. Sem isto as duas sairiam amarelas — e a
    // do bloco, que é enorme, engoliria a tela de amarelo.
    const estilo: React.CSSProperties = {
      ...(no.cor
        ? { background: no.cor, borderColor: no.cor, color: no.corTxt ?? undefined }
        : {}),
      borderRadius: no.raio === null ? undefined : `${no.raio}px`,
      opacity: no.opacidade ?? undefined,
    };
    return (
      <div className={clsx("fx fx-lane", anel)} style={estilo}>
        <span className="ll">{no.txt}</span>
      </div>
    );
  }

  if (no.tipo === "anim") {
    const Anim = no.comp ? ANIMACOES[no.comp] : undefined;
    if (!Anim) return <Reservado nome={no.comp ?? "animação"} />;
    // Nunca renderize a animação direto: são 8 no board, cada uma com o próprio
    // requestAnimationFrame. O portão desmonta as que não estão sendo vistas.
    return (
      <PortaoDeAnimacao
        Anim={Anim}
        largura={no.w ?? 400}
        altura={no.h ?? 300}
        nome={no.comp ?? "animação"}
        hrefFallback={no.comp ? FALLBACK_POR_COMPONENTE[no.comp] : undefined}
      />
    );
  }

  if (no.tipo === "shot") {
    return (
      <figure className={clsx("fxshot m-0 flex h-full w-full flex-col", anel)}>
        {no.txt && (
          <span className="flex-none border-b border-fio px-2.5 py-1.5 text-[10px] font-semibold text-texto-2">
            {no.txt}
          </span>
        )}
        {no.img && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={no.img}
            alt={no.txt ?? ""}
            loading="lazy"
            className="min-h-0 flex-1 object-cover object-top"
          />
        )}
        {/* A legenda diz o que o print prova — é conteúdo, não rodapé. */}
        {no.legenda && (
          <figcaption className="flex-none border-t border-fio px-2.5 py-1.5 font-mono text-[9px] leading-snug text-texto-3">
            {no.legenda}
          </figcaption>
        )}
      </figure>
    );
  }

  if (no.tipo === "iframe") {
    // O conteúdo veio do legado já montado (janela, barra, proporção). Ver
    // nota sobre `html` na migration 003.
    //
    // `.ifr-guard` (globals.css) cobre o iframe inteiro: sem ele, passar o
    // mouse ou dar scroll em cima do nó entrega o evento pro DOCUMENTO DE
    // DENTRO do iframe, não pro board — e como o board só faz zoom com
    // Ctrl/Cmd+scroll, o gesto vira "zoom da página embutida" (ou nem chega
    // no canvas nenhum), e ninguém consegue navegar por cima de um nó. Um
    // clique na guarda abre o mesmo conteúdo grande, num modal por cima do
    // board (ver `iframeAberto` no BoardCanvas) — aí sim dá pra rolar/
    // interagir com a página de dentro sem brigar com o pan/zoom do canvas.
    return (
      <div ref={guardaRef} className={clsx("relative h-full w-full", anel)}>
        <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: no.html ?? "" }} />
        <div
          className="ifr-guard"
          onClick={() => {
            const ifr = guardaRef.current?.querySelector("iframe");
            const src = ifr?.getAttribute("src");
            if (!src) return;
            aoAbrirIframe?.(src, ifr?.getAttribute("title") ?? no.txt ?? "");
          }}
        />
      </div>
    );
  }

  if (no.tipo === "video") {
    // Mudo por padrão (o dado já vem `muted`) — sem isso são vários vídeos
    // com `autoplay` na mesma tela, cada um tocando o próprio áudio ao entrar
    // na página. Clique em qualquer ponto do nó liga o som DESTE vídeo; quem
    // aplica de fato é o `useEffect` lá em cima — aqui só marca a intenção.
    return (
      <div
        ref={somRef}
        className={clsx("h-full w-full", anel)}
        dangerouslySetInnerHTML={{ __html: no.html ?? "" }}
        onClick={() => setComSom(true)}
      />
    );
  }

  const estiloTexto: React.CSSProperties = {
    color: no.corTxt ?? undefined,
    fontSize: no.fs ? `${no.fs}px` : undefined,
    fontWeight: no.fw ?? undefined,
    textAlign: no.ta ?? undefined,
    opacity: no.opacidade ?? undefined,
  };

  // texto com `html`: veio pronto do IMPORT do board legado (migration 003),
  // não de digitação — é o mesmo dado confiável que os ramos `iframe`/`video`
  // acima já tratam com `dangerouslySetInnerHTML`. Sem este ramo, todo nó
  // migrado que carrega `html` em vez de `txt` (as placas dos 4 pilares, os
  // depoimentos, os prints com moldura) rendia um `<div>` vazio — clicável,
  // selecionável, sem nada dentro.
  //
  // `dangerouslySetInnerHTML` não convive com filho JSX no mesmo elemento —
  // é por isso que `escala` mora num `<div>` à parte, e não junto do `anel`
  // aqui fora (ver o comentário de `estiloEscala` lá em cima).
  if (no.html) {
    return (
      <div className={clsx("h-full w-full", anel)} style={estiloTexto}>
        <div style={estiloEscalaTexto} dangerouslySetInnerHTML={{ __html: no.html }} />
      </div>
    );
  }

  // texto solto — no.txt vem de <input> comum (só .trim() no servidor), não
  // HTML confiável. JSX escapa por padrão; nada de dangerouslySetInnerHTML
  // pra este campo.
  return (
    <div className={clsx("h-full w-full", anel)} style={estiloTexto}>
      <div className="whitespace-pre-line" style={estiloEscalaTexto}>
        {no.txt}
      </div>
    </div>
  );
}

/** Nó animado ainda não portado — aparece tracejado, como todo espaço reservado. */
function Reservado({ nome }: { nome: string }) {
  return (
    <div className="grid h-full w-full place-items-center rounded-xl border border-dashed border-fio-2 bg-painel/40 px-4 text-center">
      <span>
        <b className="block text-[12px] font-bold text-texto-2">{nome}</b>
        <span className="text-[10.5px] text-texto-3">animação a portar</span>
      </span>
    </div>
  );
}
