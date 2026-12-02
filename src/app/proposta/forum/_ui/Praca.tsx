"use client";

import { cn } from "@/lib/utils";
import { BlocosLaterais, ColunaNovidades } from "./Colunas";
import { CaixaDePost } from "./Compositor";
import { Feed } from "./Feed";
import { useForum } from "./estado";
import { SO_SEM_DIREITA, TresColunas } from "./TresColunas";

/* Praça (#agora), no feed do original (Praca.jsx, Timeline.jsx; T-025, pedido 155): a caixa de post, a régua Em alta /
   Recentes e os cartões; à direita, a faixa 3 leve ("Novas discussões" / "Atualizações"), quem está online e as
   visitadas há pouco. Abaixo de 1360 a faixa 3 sai e a lista dela entra no feed depois do 5º post, num cartão. */
export function Praca() {
  const f = useForum();
  return (
    <TresColunas
      direita={
        <>
          <ColunaNovidades />
          <BlocosLaterais />
        </>
      }
    >
      <h1 className="sr-only">Feed público</h1>
      <Feed
        posts={f.posts}
        chave="praca"
        cabeca={<CaixaDePost />}
        intercalar={<ColunaNovidades className={cn("cartao-forum px-4 py-3 min-[821px]:px-5", SO_SEM_DIREITA)} />}
      />
    </TresColunas>
  );
}
