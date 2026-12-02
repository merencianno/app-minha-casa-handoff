"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { AVATARES, AvatarPadrao, type IdAvatar } from "@/components/casa/AvatarPadrao";
import { useGuardado } from "@/components/casa/partes";
import { PONTES } from "../../_casca/rotas";
import { AUTORES, EU_ID } from "../_dados/forum";
import { useIdentidade } from "../../perfil/_ui/identidade";
import { autor, estadoDePresenca } from "./formato";

/* Gravuras enviadas pela direção (§202). A pessoa logada vê o recorte escolhido na conta ou a foto
   que carregou; os demais perfis de demonstração recebem recortes estáveis, sem inventar rostos.
   O ponto de presença permanece: verde = ativo, âmbar = ausente há 15 min+. */
function MeuAvatar({ tamanho }: { tamanho: number }) {
  const [escolhido] = useGuardado("casa:avatar", "1", AVATARES);
  const identidade = useIdentidade();
  return identidade.foto ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={identidade.foto} alt="" width={tamanho} height={tamanho} className="size-full rounded-full object-cover" />
  ) : (
    <AvatarPadrao id={escolhido} tamanho={tamanho} />
  );
}

export function Avatar({
  id,
  tamanho = 36,
  presenca = false,
  className,
}: {
  id: string;
  tamanho?: number;
  presenca?: boolean;
  className?: string;
}) {
  const p = presenca ? estadoDePresenca(id) : null;
  const indice = Math.max(0, AUTORES.findIndex((a) => a.id === id));
  /* a gravura 1 é a da pessoa logada (o padrão da conta): os outros perfis giram nas outras quatro, para ninguém parecer
     ser a Marina na mesma conversa (T-040) */
  const gravura = AVATARES[1 + ((indice + AVATARES.length - 2) % (AVATARES.length - 1))] as IdAvatar;
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: tamanho, height: tamanho }}>
      {id === EU_ID ? <MeuAvatar tamanho={tamanho} /> : <AvatarPadrao id={gravura} tamanho={tamanho} />}
      {p && (
        <span
          className={cn(
            "absolute right-[-1px] bottom-[-1px] rounded-full ring-2 ring-card",
            p === "ativo" ? "bg-[#2f9e6a]" : "bg-[#d79b1c]",
          )}
          style={{ width: Math.max(8, tamanho * 0.26), height: Math.max(8, tamanho * 0.26) }}
          aria-label={p === "ativo" ? "Usuário online" : "Ausente"}
          role="img"
        />
      )}
    </span>
  );
}

export const rotaPerfil = (id: string) => (id === EU_ID ? PONTES.perfil() : PONTES.perfil(autor(id).arroba));

/** Nome que leva ao perfil (o perfil é um só, da casa). */
export function NomePessoa({ id, className }: { id: string; className?: string }) {
  const a = autor(id);
  return (
    <Link href={rotaPerfil(a.id)} className={cn("font-medium text-foreground hover:underline underline-offset-2", className)}>
      {a.nome}
    </Link>
  );
}
