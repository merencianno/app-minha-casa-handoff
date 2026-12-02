"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Bookmark, Check, CircleUserRound, LogOut, Moon, Pencil, Settings, Sun, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { IconeVivo, type AnimIcone } from "./IconeVivo";
import { AVATARES, AvatarPadrao, nomeDoAvatar, type IdAvatar } from "./AvatarPadrao";
import { useGuardado } from "./partes";
import { avisar } from "./AvisoNotch";

/* Menu da bolinha do perfil (T-024, pedido 73). Desktop: menu suspenso (Radix: Esc e clique fora fecham, o foco
   entra no menu e volta à bolinha). Celular (< 768): folha de baixo (Radix Dialog, mesmo comportamento).
   Cabeçalho com avatar, nome e @; Perfil, Salvos, Configurações; o tema, só onde há dois (o Fórum); e Sair, que
   por ora não faz nada (protótipo). */

export type Conta = { nome: string; arroba: string };

type Item = { id: string; nome: string; href?: string; icone: LucideIcon; anim: AnimIcone; aoEscolher?: () => void; contagem?: number };

function useCelular() {
  const [celular, setCelular] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 47.99rem)");
    const ver = () => setCelular(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return celular;
}

/* A gravura escolhida aparece no lugar da inicial; a inicial fica para o leitor de tela.
   A escolha mora em "casa:avatar" e muda na hora quando se escolhe outra (evento storage). */
function Bolinha({ inicial, ativo, tamanho = 32 }: { inicial: string; ativo?: boolean; tamanho?: number }) {
  const [avatar] = useGuardado("casa:avatar", "1", AVATARES);
  return (
    <Avatar className={cn("transition-shadow", ativo && "ring-2 ring-destaque ring-offset-2 ring-offset-background")} style={{ width: tamanho, height: tamanho }}>
      <AvatarFallback className="bg-transparent">
        <AvatarPadrao id={avatar} tamanho={tamanho} />
        <span className="sr-only">{inicial}</span>
      </AvatarFallback>
    </Avatar>
  );
}

/* Cabeçalho do menu: avatar, nome e @, e o lápis à direita para trocar o avatar ali mesmo. O lápis é
   cinza e discreto; abre uma fileira com as cinco gravuras, e escolher uma troca na hora (casa:avatar). As
   teclas dentro da fileira não vão para o menu, para as setas não pularem para os itens de baixo. */
function Cabecalho({ conta, inicial }: { conta?: Conta; inicial: string }) {
  const [editando, setEditando] = useState(false);
  const [avatar, setAvatar] = useGuardado("casa:avatar", "1", AVATARES);
  if (!conta) return null;
  const escolher = (id: IdAvatar) => {
    if (id === avatar) return;
    setAvatar(id);
    try {
      window.localStorage.setItem("casa:avatar", id);
      window.dispatchEvent(new StorageEvent("storage", { key: "casa:avatar", newValue: id }));
    } catch {}
    avisar("Avatar atualizado"); // o notch verde de confirmação (§J55)
  };
  return (
    <div className="px-2 pt-1.5 pb-2.5">
      <div className="flex items-center gap-3">
        <Bolinha inicial={inicial} tamanho={40} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] font-semibold text-foreground">{conta.nome}</span>
          <span className="truncate text-[13px] text-muted-foreground">@{conta.arroba}</span>
        </div>
        <button
          type="button"
          aria-label="Trocar o avatar"
          aria-expanded={editando}
          onClick={() => setEditando((v) => !v)}
          onKeyDown={(e) => e.stopPropagation()}
          className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-transparent text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:text-foreground"
        >
          <Pencil size={15} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      {editando && (
        <p className="mt-3 text-[12.5px] text-muted-foreground">Escolha o seu avatar</p>
      )}
      {editando && (
        <div role="radiogroup" aria-label="Avatar" className="mt-2 flex justify-between gap-1" onKeyDown={(e) => e.stopPropagation()}>
          {AVATARES.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={avatar === id}
              aria-label={nomeDoAvatar(id)}
              onClick={() => escolher(id)}
              className={cn(
                "inline-flex size-10 items-center justify-center rounded-full bg-transparent transition-[box-shadow,transform] outline-none hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring",
                avatar === id && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-transparent",
              )}
            >
              <span className="relative inline-flex">
                <AvatarPadrao id={id} tamanho={34} />
                {/* o escolhido (§J55): véu escuro e check branco por cima, além do anel */}
                {avatar === id && (
                  <span aria-hidden className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white">
                    <Check size={16} strokeWidth={2.75} />
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const LINHA =
  "group/item flex h-10 w-full cursor-pointer items-center gap-3 rounded-controle px-2.5 text-[14.5px] text-foreground outline-none transition-colors hover:bg-item-hover focus-visible:bg-item-hover data-[highlighted]:bg-item-hover";

export function MenuConta({
  inicial,
  conta,
  hrefs,
  ativo,
  tema,
  avisos,
}: {
  inicial: string;
  conta?: Conta;
  hrefs: { perfil: string; salvos: string; configuracoes: string };
  ativo: boolean;
  /** o tema claro/escuro, quando a frente tem os dois (o Fórum) */
  tema?: { escuro: boolean; aoTrocar: () => void };
  /** T-040 (B2-a): no celular o sino não cabe no topo; os Avisos entram no sheet, com a contagem, e o avatar ganha o
      pontinho. Só a instância do celular passa isto; o computador segue com o sino ao lado. */
  avisos?: { href: string; contagem: number };
}) {
  const celular = useCelular();
  const [aberto, setAberto] = useState(false);

  const itens: Item[] = [
    { id: "perfil", nome: "Perfil", href: hrefs.perfil, icone: CircleUserRound, anim: "tracar" },
    { id: "salvos", nome: "Salvos", href: hrefs.salvos, icone: Bookmark, anim: "subir" },
    ...(avisos ? [{ id: "avisos", nome: "Notificações", href: avisos.href, icone: Bell, anim: "balancar" as AnimIcone, contagem: avisos.contagem }] : []),
    { id: "config", nome: "Configurações", href: hrefs.configuracoes, icone: Settings, anim: "girar" },
  ];
  const fim: Item[] = [
    ...(tema ? [{ id: "tema", nome: "Modo escuro", icone: tema.escuro ? Sun : Moon, anim: "girar" as AnimIcone, aoEscolher: tema.aoTrocar }] : []),
    { id: "sair", nome: "Sair", icone: LogOut, anim: "deslocar" },
  ];

  /* O anel de story em volta do avatar (Figma, §J68): degradê linear nas cores da casa (dourado, âmbar e um toque do
     laranja da paleta), 2 px com 2 px de folga; no Perfil, o anel fica mais aceso (ui-casa.css, .anel-story).
     `isolate` prende ali o mix-blend do fio do Avatar (shadcn): sem ele, o Chromium isola o topo inteiro e o vidro do
     menu deixa de enxergar a página por trás (o desfoque e a lente somem). */
  const gatilho = (
    <button
      type="button"
      aria-label={avisos && avisos.contagem > 0 ? `Menu da conta, ${avisos.contagem} avisos novos` : "Menu da conta"}
      data-ativo={ativo ? "" : undefined}
      className="anel-story alvo relative isolate inline-flex size-10 items-center justify-center rounded-full outline-offset-2"
    >
      <Bolinha inicial={inicial} />
      {avisos && avisos.contagem > 0 && (
        <span className="num absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground ring-2 ring-background" aria-hidden>
          {avisos.contagem}
        </span>
      )}
    </button>
  );

  const miolo = (it: Item) => (
    <>
      <IconeVivo icone={it.icone} tamanho={18} anim={it.anim} className="text-ink-body transition-colors group-hover/item:text-destaque group-data-[highlighted]/item:text-destaque" />
      <span className="flex-1">{it.nome}</span>
      {it.contagem ? (
        <span className="num inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] leading-none font-semibold text-primary-foreground" aria-label={`${it.contagem} novos`}>
          {it.contagem}
        </span>
      ) : null}
      {it.id === "tema" && tema && (
        <span aria-hidden className={cn("relative h-5 w-9 rounded-full transition-colors", tema.escuro ? "bg-destaque" : "bg-controle-sec-hover")}>
          <span className={cn("absolute top-0.5 size-4 rounded-full bg-card shadow-suave transition-[left]", tema.escuro ? "left-[18px]" : "left-0.5")} />
        </span>
      )}
    </>
  );

  if (celular)
    return (
      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetTrigger asChild>{gatilho}</SheetTrigger>
        <SheetContent
          side="bottom"
          onOpenAutoFocus={(e) => {
            // o foco entra no primeiro item (não no botão de fechar da folha)
            e.preventDefault();
            (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("nav a")?.focus();
          }}
          className="vidro-casa-espesso gap-0 rounded-t-painel-lg border-0 px-3 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetTitle className="sr-only">Menu da conta</SheetTitle>
          <SheetDescription className="sr-only">Perfil, Salvos e Configurações</SheetDescription>
          <Cabecalho conta={conta} inicial={inicial} />
          <div className="my-1 h-px bg-linha-sutil" />
          <nav className="flex flex-col gap-0.5" aria-label="Conta">
            {itens.map((it) => (
              <Link key={it.id} href={it.href!} onClick={() => setAberto(false)} className={cn(LINHA, "h-12")}>
                {miolo(it)}
              </Link>
            ))}
            <div className="my-1 h-px bg-linha-sutil" />
            {fim.map((it) => (
              <button
                key={it.id}
                type="button"
                {...(it.id === "tema" ? { role: "switch", "aria-checked": tema?.escuro } : {})}
                onClick={() => (it.aoEscolher ? it.aoEscolher() : setAberto(false))}
                className={cn(LINHA, "h-12 text-left")}
              >
                {miolo(it)}
              </button>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    );

  return (
    <DropdownMenu open={aberto} onOpenChange={setAberto}>
      <DropdownMenuTrigger asChild>{gatilho}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="vidro-casa w-64 rounded-painel-lg p-1.5 shadow-none ring-0">
        <Cabecalho conta={conta} inicial={inicial} />
        <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
        {itens.map((it) => (
          <DropdownMenuItem key={it.id} asChild className={LINHA}>
            <Link href={it.href!}>{miolo(it)}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
        {fim.map((it) => (
          <DropdownMenuItem
            key={it.id}
            className={LINHA}
            {...(it.id === "tema" ? { role: "menuitemcheckbox", "aria-checked": tema?.escuro } : {})}
            onSelect={(e) => {
              if (it.aoEscolher) {
                e.preventDefault(); // o tema troca e o menu fica aberto, para ver a troca
                it.aoEscolher();
              }
            }}
          >
            {miolo(it)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
