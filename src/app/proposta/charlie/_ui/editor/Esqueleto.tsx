/* O esqueleto do editor (T-040, performance.md item 6): o HTML exportado não tem o texto (ele vem do IndexedDB no
   cliente), então até aqui a rota abria em branco e o maior elemento só pintava depois da hidratação e da carga. Agora
   o servidor já entrega a folha com a altura final (barra do alto + título + três linhas), e o Editor entra no lugar
   sem salto. Sem hooks: serve de fallback do Suspense e do "carregando" do EditorDaUrl. */
export function EsqueletoEditor() {
  return (
    <div className="editor-charlie flex min-h-dvh flex-col" data-tema="papel" aria-busy="true" aria-label="Carregando o editor" role="status">
      <div className="h-12 shadow-[inset_0_-1px_0_var(--linha-sutil)] md:h-[130px]" />
      <div className="doc-charlie relative flex flex-1 flex-col md:flex-row" data-tema="papel">
        <div className="hidden w-16 shrink-0 md:block" />
        <div className="min-w-0 flex-1 px-5 pt-6 pb-24 sm:px-8 md:pt-8 lg:px-12">
          <div className="mx-auto flex max-w-[34em] flex-col gap-4">
            <span className="esqueleto-linha h-10 w-4/5" />
            <span className="esqueleto-linha mt-3 h-4 w-full" />
            <span className="esqueleto-linha h-4 w-11/12" />
            <span className="esqueleto-linha h-4 w-3/5" />
          </div>
        </div>
      </div>
    </div>
  );
}
