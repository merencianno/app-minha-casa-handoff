"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { IconeVivo } from "./IconeVivo";

/* ---------- Estado de página ---------- */

/* true depois de rolar `limite` px: o topo vira vidro sobre o conteúdo. */
export function useRolou(limite = 8) {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const ver = () => setRolou(window.scrollY > limite);
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, [limite]);
  return rolou;
}

/* Estado persistido no navegador, com try/catch (aba anônima ou armazenamento bloqueado). */
export function useGuardado<T extends string>(chave: string, inicial: T, validos: readonly T[]) {
  const [valor, setValor] = useState<T>(inicial);
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(chave) as T | null;
      if (v && validos.includes(v)) setValor(v);
    } catch {}
    /* Outra parte da casa (ou outra aba) mudou a mesma chave: segue na hora (T-024). O evento "storage" chega de
       outras abas sozinho; na mesma aba, quem guarda o dispara (abaixo e nas Configurações). */
    const ouvir = (e: StorageEvent) => {
      if (e.key !== chave) return;
      const v = e.newValue as T | null;
      if (v && validos.includes(v)) setValor(v);
    };
    window.addEventListener("storage", ouvir);
    return () => window.removeEventListener("storage", ouvir);
    // validos é constante por chamada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  const guardar = useCallback(
    (v: T) => {
      setValor(v);
      try {
        window.localStorage.setItem(chave, v);
        window.dispatchEvent(new StorageEvent("storage", { key: chave, newValue: v }));
      } catch {}
    },
    [chave],
  );
  return [valor, guardar] as const;
}

/* ⌘K no Mac, Ctrl K no resto. */
export function useAtalho() {
  const [mac, setMac] = useState(false);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);
  return mac ? "⌘K" : "Ctrl K";
}

/* ---------- Busca: cápsula discreta + paleta ⌘K ---------- */

/** Um destino que a busca acha (as frentes e a conta, por ora; aulas, textos e posts entram quando a busca existir). */
export type ItemBusca = { id: string; titulo: string; tipo: string; href: string; icone: React.ReactNode };

const sem = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* Um só por página (o atalho abre um só diálogo): cápsula a partir de 1024 px, ícone abaixo. */
/* `barra` (Figma, §J54): o campo largo da barra de baixo do celular, sem o atalho de teclado. */
/* `soIcone` (Figma, §J68): só a lupa, em qualquer largura (o topo do computador); o ⌘K continua abrindo a busca. */
export function Busca({
  placeholder = "Buscar",
  barra = false,
  soIcone = false,
  itens = [],
}: {
  placeholder?: string;
  barra?: boolean;
  soIcone?: boolean;
  itens?: ItemBusca[];
}) {
  const [aberta, setAberta] = useState(false);
  const atalho = useAtalho();

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAberta((a) => !a);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  return (
    <>
      {barra ? (
        <button
          type="button"
          onClick={() => setAberta(true)}
          className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-full px-4 text-[15px] text-muted-foreground"
        >
          <IconeVivo icone={Search} tamanho={18} anim="tracar" />
          <span className="truncate">{placeholder}</span>
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setAberta(true)}
            aria-label={`${placeholder} (${atalho})`}
            className={cn(
              "alvo inline-flex size-10 items-center justify-center rounded-full text-ink-body transition-colors hover:bg-item-hover hover:text-foreground",
              !soIcone && "xl:hidden",
            )}
          >
            <IconeVivo icone={Search} tamanho={soIcone ? 20 : 18} anim="tracar" />
          </button>
          {!soIcone && (
            <button
              type="button"
              onClick={() => setAberta(true)}
              className="alvo hidden h-9 w-56 items-center gap-2 rounded-full bg-controle-sec pr-1.5 pl-3 text-[13.5px] text-muted-foreground transition-colors hover:bg-controle-sec-hover hover:text-foreground xl:inline-flex"
            >
              <IconeVivo icone={Search} tamanho={16} anim="tracar" />
              <span className="flex-1 text-left">{placeholder}</span>
              <kbd className="kbd-casa">{atalho}</kbd>
            </button>
          )}
        </>
      )}
      <Holofote aberta={aberta} setAberta={setAberta} placeholder={placeholder} itens={itens} />
    </>
  );
}

/* A busca no jeito do Spotlight do macOS (Figma, §J68): uma barra só, larga, flutuando no terço de cima, em vidro
   fosco do tema (escuro na home, claro no Charlie e no Fórum), com a lupa e o texto grandes e os cantos bem redondos;
   sem cabeçalho nem moldura de modal, e a página por trás só um pouco escurecida. Os resultados aparecem embaixo,
   dentro do mesmo vidro, numa lista curta (ícone, título e tipo). Setas escolhem, Enter abre, Esc fecha. Entra com a
   mola da casa. Mora dentro do .ui-casa (portal), para herdar o tema. */
function Holofote({
  aberta,
  setAberta,
  placeholder,
  itens,
}: {
  aberta: boolean;
  setAberta: (v: boolean) => void;
  placeholder: string;
  itens: ItemBusca[];
}) {
  const router = useRouter();
  const [termo, setTermo] = useState("");
  const [ativo, setAtivo] = useState(0);
  const lista = useRef<HTMLUListElement>(null);
  const idLista = useId();
  useEffect(() => {
    if (!aberta) {
      setTermo("");
      setAtivo(0);
    }
  }, [aberta]);
  const q = sem(termo.trim());
  const achados = q ? itens.filter((it) => sem(it.titulo).split(/\s+/).some((p) => p.startsWith(q)) || sem(it.titulo).startsWith(q)) : [];
  const ir = (it: ItemBusca | undefined) => {
    if (!it) return;
    setAberta(false);
    router.push(it.href);
  };
  useEffect(() => {
    lista.current?.querySelector<HTMLElement>(`[data-i="${ativo}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ativo]);
  const raiz = aberta && typeof document !== "undefined" ? document.querySelector<HTMLElement>(".ui-casa") : null;
  return (
    <DialogPrimitive.Root open={aberta} onOpenChange={setAberta}>
      <DialogPrimitive.Portal container={raiz ?? undefined}>
        <DialogPrimitive.Overlay className="holofote-veu fixed inset-0 z-[70]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="holofote fixed inset-x-0 top-[18vh] z-[70] mx-auto w-[min(680px,calc(100vw-2rem))] outline-none"
        >
          <DialogPrimitive.Title className="sr-only">{placeholder}</DialogPrimitive.Title>
          <div className="holofote-vidro overflow-hidden rounded-[26px]">
            <label className="flex h-[64px] items-center gap-3.5 pr-5 pl-[22px]">
              <Search size={24} strokeWidth={1.8} className="shrink-0 text-muted-foreground" aria-hidden />
              <input
                autoFocus
                data-sem-anel
                role="combobox"
                aria-expanded={achados.length > 0}
                aria-controls={idLista}
                aria-activedescendant={achados.length ? `${idLista}-${ativo}` : undefined}
                aria-autocomplete="list"
                value={termo}
                onChange={(e) => {
                  setTermo(e.target.value);
                  setAtivo(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" && achados.length) {
                    e.preventDefault();
                    setAtivo((a) => (a + 1) % achados.length);
                  } else if (e.key === "ArrowUp" && achados.length) {
                    e.preventDefault();
                    setAtivo((a) => (a - 1 + achados.length) % achados.length);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    ir(achados[ativo]);
                  }
                }}
                placeholder={placeholder}
                className="h-full min-w-0 flex-1 bg-transparent text-[21px] font-normal tracking-[-0.01em] text-foreground outline-none placeholder:text-muted-foreground"
              />
            </label>
            {q && (
              <div className="holofote-resultados px-2 pt-1.5 pb-2">
                {achados.length > 0 ? (
                  <ul ref={lista} id={idLista} role="listbox" aria-label="Resultados" className="flex max-h-[min(52vh,420px)] flex-col gap-0.5 overflow-y-auto">
                    {achados.map((it, i) => (
                      <li
                        key={it.id}
                        id={`${idLista}-${i}`}
                        data-i={i}
                        role="option"
                        aria-selected={i === ativo}
                        onPointerMove={() => setAtivo(i)}
                        onClick={() => ir(it)}
                        className="holofote-item flex h-11 cursor-pointer items-center gap-3 rounded-[14px] px-3"
                      >
                        <span className="holofote-icone inline-flex size-7 shrink-0 items-center justify-center rounded-[9px] text-foreground">{it.icone}</span>
                        <span className="min-w-0 flex-1 truncate text-[15px] text-foreground">{it.titulo}</span>
                        <span className="shrink-0 text-[12.5px] text-muted-foreground">{it.tipo}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-3 t-legenda">Resultados (slot)</p>
                )}
              </div>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* ---------- Sino com contagem ---------- */

export function Sino({ contagem = 0 }: { contagem?: number }) {
  /* Figma (§J44): na primeira vez que a casa abre na sessão, se há aviso novo, o sino balança para chamar o olhar
     (data-chamar; a animação está no ui-casa.css e respeita "reduzir movimento"). */
  const [chamar, setChamar] = useState(false);
  useEffect(() => {
    if (!contagem) return;
    try {
      if (window.sessionStorage.getItem("casa:sino-chamou")) return;
      window.sessionStorage.setItem("casa:sino-chamou", "1");
    } catch {}
    setChamar(true);
    const t = window.setTimeout(() => setChamar(false), 3200);
    return () => window.clearTimeout(t);
  }, [contagem]);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-chamar={chamar ? "" : undefined}
          aria-label={contagem ? `Notificações, ${contagem} novas` : "Notificações"}
          className="alvo relative inline-flex size-10 items-center justify-center rounded-full text-ink-body transition-colors hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-ativo data-[state=open]:text-foreground"
        >
          <IconeVivo icone={Bell} tamanho={22} anim="balancar" />
          {contagem > 0 && (
            <span className="num absolute top-1 right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground">
              {contagem}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="vidro-casa w-[min(20rem,calc(100vw-2rem))] rounded-painel-lg p-2">
        <p className="px-2 pt-1 t-card">Notificações</p>
        <p className="px-2 pb-2 t-legenda">Lista de notificações (slot)</p>
      </PopoverContent>
    </Popover>
  );
}

/* ---------- Avatar: leva ao Perfil (um perfil só: conta e Fórum) ---------- */

export function AvatarPerfil({ inicial = "M", href = "#", ativo = false }: { inicial?: string; href?: string; ativo?: boolean }) {
  return (
    <Link
      href={href}
      aria-label="Perfil"
      aria-current={ativo ? "page" : undefined}
      className="alvo inline-flex size-10 items-center justify-center rounded-full"
    >
      <Avatar className={cn("size-8 transition-shadow", ativo && "ring-2 ring-destaque ring-offset-2 ring-offset-background")}>
        <AvatarFallback className="bg-primary text-[13px] font-semibold text-primary-foreground">{inicial}</AvatarFallback>
      </Avatar>
    </Link>
  );
}

/* ---------- Pular para o conteúdo ---------- */

export function PularParaConteudo() {
  return (
    <a
      href="#conteudo"
      className={cn(
        "sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-controle focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:shadow-flutua",
      )}
    >
      Pular para o conteúdo
    </a>
  );
}
