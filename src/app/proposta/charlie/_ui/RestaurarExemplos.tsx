"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apagarTudo } from "../_dados/guardado";
import { btn, vidroDialogo } from "./ui";

/* "Restaurar exemplos" do Charlie inteiro (T-024, lote G item 9): apaga o que este navegador guardou e volta ao estado
   de exemplo. O texto segue o "Restaurar exemplos" da biblioteca de vídeos do zip; o resto é proposta de texto. */
export function RestaurarExemplos({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const [indo, setIndo] = useState(false);
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && !indo && aoFechar()}>
      <DialogContent className={vidroDialogo} showCloseButton={false}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">Restaurar os exemplos do Charlie?</DialogTitle>
          <DialogDescription className="t-corpo">
            {/* proposta de texto */}
            A biblioteca, os vídeos, os mapas e os clubes voltam aos exemplos. Tudo o que você criou ou mudou neste navegador é apagado: textos, PDFs, notas, marcações e posições de leitura. Não dá para desfazer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="-mx-6 -mb-6 flex-row justify-end gap-2 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
          <button type="button" className={btn.fantasma} onClick={aoFechar} disabled={indo}>
            Cancelar
          </button>
          <button
            type="button"
            data-restaurar-exemplos
            disabled={indo}
            className={cn(btn.primario, "bg-destructive text-white hover:bg-destructive/90")}
            onClick={() => {
              setIndo(true);
              void apagarTudo();
            }}
          >
            Restaurar exemplos
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
