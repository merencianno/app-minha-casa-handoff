/* Página-slot de uma frente que ainda não tem tela: deixa a casca navegável sem 404. */
export function SlotDaFrente({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="pilha-pagina">
      <header className="flex flex-col gap-2">
        <h1 className="t-titulo">{titulo}</h1>
        <p className="t-legenda">{texto}</p>
      </header>
      <div className="flex h-56 items-center justify-center rounded-painel border border-dashed border-foreground/15">
        <span className="t-legenda">{titulo} (slot)</span>
      </div>
    </div>
  );
}
