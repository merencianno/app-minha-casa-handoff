"use client";

import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { chaveDaLinha, chaveDoMapa, guardarLinha, guardarMapa, linhaDe, mapaDe } from "../../_dados/mapas";
import { geradorDaLinha, geradorDeExemplo } from "./gerar";
import { LinhaDoTempo } from "./LinhaDoTempo";
import { MapaMental, type ItemExtra, type Voltar } from "./MapaMental";
import { avisarGeracaoDeExemplo, DICA_SELO, SeletorVista, SeloExemplo, type VistaEstudo } from "./pecas";

/* O mapa de um estudo em três vistas (§146, o "Map view ▾" do MindMeister): Mapa, Tópicos (a mesma árvore em lista) e
   Linha do tempo. Antes (T-024, lote G, item 7) eram dois modos num alternador no alto; agora a troca mora na ilha de
   baixo à direita, junto do zoom. Mapa e Tópicos são o mesmo editor (o mesmo histórico); a linha do tempo segue a
   dela. `id` é o do mapa (`mapa:<id>`, `linha:<id>`): o do estudo, no painel do editor, ou o de "Meus mapas". */
export function FerramentaDoEstudo({
  id,
  titulo,
  lerHtml,
  vista,
  aoVista,
  aoFechar,
  voltar,
  extras,
  soLeitura = false,
  gerarAoAbrir = false,
  acaoIlha,
}: {
  id: string;
  titulo: string;
  /** O texto do estudo (para "Gerar do texto"); sem estudo, não há geração. */
  lerHtml?: () => string;
  vista: VistaEstudo;
  aoVista: (v: VistaEstudo) => void;
  /** No painel do editor do estudo: o X fecha o painel. */
  aoFechar?: () => void;
  /** Na tela do mapa: a seta volta a "Meus mapas". */
  voltar?: Voltar;
  extras?: ItemExtra[];
  soLeitura?: boolean;
  /** No editor: o mapa vazio do estudo começa a ser gerado do texto ao abrir (T-025, tarefa 7). */
  gerarAoAbrir?: boolean;
  /** Botão a mais na ilha do título (no editor: "Meus mapas"). */
  acaoIlha?: React.ReactNode;
}) {
  const selo = <SeloExemplo titulo={DICA_SELO} />;
  const sair: Voltar | undefined = voltar ?? (aoFechar ? { rotulo: "Fechar o mapa mental", aoClicar: aoFechar, fechar: true } : undefined);
  if (vista === "linha") {
    const g = lerHtml ? geradorDaLinha(lerHtml) : null;
    return (
      <LinhaDoTempo
        key={`linha-${id}`}
        titulo={titulo}
        inicial={linhaDe(id)}
        aoMudar={(l) => guardarLinha(id, l)}
        gerar={g?.gerar}
        lerTexto={g?.lerTexto}
        aoGerar={() => avisarGeracaoDeExemplo("linha")}
        soLeitura={soLeitura}
        seloGerar={selo}
        alternador={
          <span className="mmvolta-linha">
            {sair &&
              (sair.href ? (
                <Link href={sair.href} className="mmib" title={sair.rotulo} aria-label={sair.rotulo}>
                  <ArrowLeft size={18} aria-hidden />
                </Link>
              ) : (
                <button type="button" className="mmib" title={sair.rotulo} aria-label={sair.rotulo} onClick={sair.aoClicar}>
                  {sair.fechar ? <X size={18} aria-hidden /> : <ArrowLeft size={18} aria-hidden />}
                </button>
              ))}
            <strong className="mmtitulo-linha">{titulo}</strong>
          </span>
        }
        ilhaVista={<SeletorVista vista={vista} aoMudar={aoVista} />}
      />
    );
  }
  const g = lerHtml ? geradorDeExemplo(lerHtml, titulo) : null;
  return (
    <MapaMental
      key={`mapa-${id}`}
      titulo={titulo}
      inicial={mapaDe(id)}
      aoMudar={(n) => guardarMapa(id, n)}
      gerar={g?.gerar}
      lerTexto={g?.lerTexto}
      aoGerar={() => avisarGeracaoDeExemplo("mapa")}
      soLeitura={soLeitura}
      seloGerar={selo}
      vista={vista}
      aoVista={aoVista}
      voltar={sair}
      extras={extras}
      chavesSalvo={[chaveDoMapa(id), chaveDaLinha(id)]}
      gerarAoAbrir={gerarAoAbrir}
      acaoIlha={acaoIlha}
    />
  );
}
