"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileText, Play, Plus, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EU, LUGARES, LUGARES_CHAMADA, lotado, novoId, ocupados, type Clube, type Material } from "../../_dados/clube";
import { urlDoArquivo } from "../../_dados/guardado";
import { btn, vidroDialogo } from "../ui";
import { useClube } from "./Clube";
import { Campo, campo } from "./pecas";

/* As ações do clube, como no zip (e o que a página acrescentou): entrar num clube público, abrir à comunidade, arquivar
   e reativar, sair, convidar por @, criar sala e adicionar material. Moravam no "clube aberto"; no formato Discord
   (pedido 122) e no bento (pedido 126) são chamadas do menu do clube, do bloco das salas e da sala. As regras não
   mudaram. */

export function useAcoesDoClube(c: Clube) {
  const { painel, mudar, ir } = useClube();

  /* Da página: entrar num clube público (enquanto houver lugar) e abrir o seu à comunidade. */
  const entrar = () => {
    if (lotado(c)) return;
    mudar((p) => {
      const i = p.comunidade.findIndex((x) => x.id === c.id);
      if (i < 0) return;
      const [cl] = p.comunidade.splice(i, 1);
      cl.membros.push({ id: EU, papel: null });
      cl.meuPapel = "participante";
      p.clubes.push(cl);
    });
    toast(`Você entrou em “${c.nome}”`); // proposta de texto
  };
  const alternarVisibilidade = () => {
    const novo = c.visibilidade === "publico" ? "privado" : "publico";
    mudar((p) => {
      const cl = p.clubes.find((x) => x.id === c.id);
      if (cl) cl.visibilidade = novo;
    });
    toast(novo === "publico" ? "Clube aberto à comunidade" : "Clube privado: só por convite"); // proposta de texto
  };

  /* Arquivar e reativar (só o criador) e sair (quem não é o criador), como no zip. */
  const estado = (novo: Clube["estado"]) => {
    mudar((p) => {
      const cl = p.clubes.find((x) => x.id === c.id);
      if (cl) cl.estado = novo;
    });
    toast(novo === "arquivado" ? "Clube arquivado: fica só para leitura" : "Clube reativado"); // proposta de texto
  };
  const sair = () => {
    mudar((p) => {
      p.clubes = p.clubes.filter((x) => x.id !== c.id);
    });
    toast(`Você saiu de “${c.nome}”`); // proposta de texto
    ir({ clube: null });
  };

  /* Convite por @ (zip: o nome é o @ sem a arroba). Quem já está ou já foi convidado não recebe outro (nosso). */
  const convidar = (bruto: string) => {
    const arroba = "@" + bruto.trim().replace(/^@+/, "");
    if (arroba === "@") return false;
    if (lotado(c)) {
      toast(`O clube chegou a ${LUGARES} pessoas.`); // proposta de texto
      return false;
    }
    const conhecida = Object.values(painel.pessoas).find((p) => p.arroba.toLowerCase() === arroba.toLowerCase());
    if (conhecida && c.membros.some((m) => m.id === conhecida.id)) {
      toast(`${conhecida.nome} já participa deste clube.`); // proposta de texto
      return false;
    }
    if (conhecida && c.convitesEnviados.some((x) => x.para === conhecida.id)) {
      toast(`${conhecida.nome} já tem um convite pendente.`); // proposta de texto
      return false;
    }
    const pessoa = conhecida ?? { id: novoId("p"), nome: arroba.slice(1), arroba };
    mudar((p) => {
      p.pessoas[pessoa.id] = pessoa;
      p.clubes.find((x) => x.id === c.id)?.convitesEnviados.push({ id: novoId("a"), para: pessoa.id });
    });
    toast(`Convite enviado para ${pessoa.arroba}`); // proposta de texto
    return true;
  };

  const criarSala = (nomeBruto: string) => {
    const id = novoId("b");
    const nome = nomeBruto.trim() || "Nova sala";
    mudar((p) => p.clubes.find((x) => x.id === c.id)?.salas.push({ id, nome, descricao: "", materiais: [] }));
    toast(`Sala “${nome}” criada`); // proposta de texto
    ir({ clube: c.id, sala: id });
  };

  return { entrar, alternarVisibilidade, estado, sair, convidar, criarSala };
}

/** É do clube (está nos seus clubes, não só visitando). */
export function useMembro(c: Clube) {
  const { painel } = useClube();
  return painel.clubes.some((x) => x.id === c.id);
}

/** A chamada em grupo da sala (da página: "Discutam ao-vivo"; "leitura e vídeo com até oito pessoas"). SIMULADA. Quem
    é do clube começa ou entra; num clube público, quem visita também entra enquanto houver lugar. */
export function BotaoChamada({ clube: c, salaId, materialId, className, compacto = false }: { clube: Clube; salaId: string; materialId?: string; className?: string; compacto?: boolean }) {
  const { ir } = useClube();
  const membro = useMembro(c);
  if (c.estado === "arquivado" || (!membro && c.visibilidade !== "publico")) return null;
  const aqui = c.chamada?.salaId === salaId ? c.chamada.pessoas.length : 0;
  const abrir = () => ir(materialId ? { clube: c.id, material: materialId, chamada: true } : { clube: c.id, sala: salaId, chamada: true });
  if (aqui > 0)
    return (
      <button
        type="button"
        onClick={abrir}
        className={cn(
          "pressionar alvo inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[rgb(212_64_47/0.1)] px-3 text-[12.5px] font-medium text-[#c2402f] transition-colors hover:bg-[rgb(212_64_47/0.16)] dark:text-[#ff8a7a]",
          className,
        )}
        data-chamada-agora={aqui}
      >
        <span className="pulso-gravando size-1.5 rounded-full bg-[#d4402f]" aria-hidden />
        {compacto ? "Entrar" : "Chamada agora"} · <span className="num">{aqui >= LUGARES_CHAMADA ? `${aqui} de ${LUGARES_CHAMADA}` : aqui}</span> {/* proposta de texto */}
      </button>
    );
  if (c.chamada) return null; // uma chamada por clube: ela está em outra sala
  return (
    <button type="button" onClick={abrir} className={cn(btn.secundario, "h-9 px-3 text-[13px]", className)} data-comecar-chamada>
      <Video size={15} aria-hidden /> {compacto ? <span className="sr-only sm:not-sr-only">Chamada</span> : "Chamada"} {/* proposta de texto */}
    </button>
  );
}

export function TipoMaterial({ tipo, tamanho = 32 }: { tipo: Material["tipo"]; tamanho?: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[9px]",
        tipo === "pdf" ? "bg-destaque-suave text-destaque" : "bg-[rgb(212_64_47/0.1)] text-[#c2402f] dark:text-[#ff8a7a]",
      )}
      style={{ width: tamanho, height: tamanho }}
    >
      {tipo === "pdf" ? <FileText size={Math.round(tamanho / 2)} strokeWidth={1.75} /> : <Play size={Math.round(tamanho * 0.46)} strokeWidth={2} />}
    </span>
  );
}

/** O formulário de material do zip ("Título", "Link do YouTube", "Arquivo PDF", "Adicionar"), num diálogo. */
export function AdicionarMaterial({ clubeId, salaId, aberto, aoFechar }: { clubeId: string; salaId: string; aberto: boolean; aoFechar: () => void }) {
  const { mudar } = useClube();
  const [titulo, setTitulo] = useState("");
  const [link, setLink] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const pronto = !!link.trim() || !!arquivo;
  const fechar = () => {
    setTitulo("");
    setLink("");
    setArquivo(null);
    aoFechar();
  };
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && fechar()}>
      <DialogContent className={vidroDialogo}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">Adicionar material {/* proposta de texto */}</DialogTitle>
          <DialogDescription className="t-legenda">Um PDF ou um link do YouTube. Fica fixado no alto da sala. {/* proposta de texto */}</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pronto) return;
            const m: Material = arquivo
              ? { id: novoId("d"), titulo: titulo.trim() || arquivo.name, tipo: "pdf", url: urlDoArquivo(arquivo), comentarios: [] }
              : { id: novoId("d"), titulo: titulo.trim() || "Vídeo", tipo: "youtube", url: link.trim(), comentarios: [] };
            mudar((p) =>
              p.clubes
                .find((x) => x.id === clubeId)
                ?.salas.find((x) => x.id === salaId)
                ?.materiais.push(m),
            );
            toast(`“${m.titulo}” adicionado à sala`); // proposta de texto
            fechar();
          }}
        >
          <Campo rotulo="Título">
            <input aria-label="Título do material" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título" className={campo} />
          </Campo>
          <Campo rotulo="Link do YouTube">
            <input aria-label="Link do YouTube" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link do YouTube" className={campo} />
          </Campo>
          <Campo rotulo="Arquivo PDF">
            <input
              aria-label="Arquivo PDF"
              type="file"
              accept="application/pdf"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              className="t-legenda min-h-10 w-full file:mr-3 file:h-9 file:rounded-controle file:border-0 file:bg-controle-sec file:px-3 file:text-[13px] file:text-foreground hover:file:bg-controle-sec-hover"
            />
          </Campo>
          <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
            <button type="button" onClick={fechar} className={btn.fantasma}>
              Cancelar
            </button>
            <button type="submit" disabled={!pronto} className={btn.primario}>
              Adicionar
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Os 8 lugares do clube (da página: "Convide até 8 amigos", "até oito pessoas"): cheios para quem participa,
    tracejados para os convites pendentes. */
export function Lugares({ clube: c }: { clube: Clube }) {
  const livres = LUGARES - ocupados(c);
  return (
    <div className="flex items-center gap-2.5" data-lugares={`${ocupados(c)}/${LUGARES}`}>
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: LUGARES }, (_, i) => (
          <span
            key={i}
            className={cn("size-2.5 rounded-full", i < c.membros.length ? "bg-primary" : i < ocupados(c) ? "border border-dashed border-primary" : "bg-controle-sec")}
          />
        ))}
      </span>
      <span className="t-legenda num text-[12px]">
        {livres > 0 ? `${ocupados(c)} de ${LUGARES} lugares` : "Lotado"} {/* proposta de texto */}
      </span>
    </div>
  );
}

/** Botão "+" pequeno, das colunas. */
export function BotaoMais({ rotulo, aoClicar }: { rotulo: string; aoClicar: () => void }) {
  return (
    <button type="button" onClick={aoClicar} aria-label={rotulo} title={rotulo} className="alvo inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground">
      <Plus size={15} aria-hidden />
    </button>
  );
}
