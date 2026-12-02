"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/* Redirect no cliente (T-020): o site é estático, então o redirect() do servidor vira um replace
   no navegador, sem passar pela página de origem no histórico. */
export function Redirecionar({ para }: { para: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(para);
  }, [router, para]);
  return null;
}
