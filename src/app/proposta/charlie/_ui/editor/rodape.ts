/* Notas de rodapé (lote G, item 5). A página de vendas promete ("Modo leitura", "Marque, edite") e nem o zip tinha:
   desenho nosso, na linguagem editorial do editor. Inserir no cursor põe a chamada (o número sobrescrito, em verde de
   destaque); a nota entra no pé do documento, depois de um fio curto, como num livro. A numeração é automática pela
   ordem das chamadas; apagar a chamada apaga a nota. Clicar no número vai à nota; o ↩︎ volta ao texto.
   Tudo é HTML do documento: vai junto ao trocar de aba, exportar (.html com âncoras) e imprimir. */

export const novoIdRodape = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export const htmlChamada = (id: string) =>
  `<sup class="nr-ref" contenteditable="false"><a href="#nota-${id}" id="ref-${id}" data-nr="${id}" aria-label="Nota de rodapé">*</a></sup>`;

function novaNota(id: string, editavel: boolean) {
  const li = document.createElement("li");
  li.id = `nota-${id}`;
  li.dataset.nr = id;
  li.innerHTML = `<div class="nr-texto" contenteditable="${editavel}"></div><a class="nr-volta" href="#ref-${id}" aria-label="Voltar ao texto" title="Voltar ao texto">↩︎</a>`;
  return li;
}

/** Numera as chamadas, põe as notas na mesma ordem, cria as que faltam e apaga as órfãs. Só mexe no que mudou
    (mover o item que está sendo editado tiraria o cursor dele). */
export function sincronizarRodape(doc: HTMLElement, editavel: boolean) {
  const chamadas = [...doc.querySelectorAll<HTMLAnchorElement>(".nr-ref a[data-nr]")];
  let secao = doc.querySelector<HTMLElement>(":scope > .rodape-notas");
  if (!chamadas.length) {
    secao?.remove();
    return;
  }
  if (!secao) {
    secao = document.createElement("section");
    secao.className = "rodape-notas";
    secao.setAttribute("contenteditable", "false");
    secao.setAttribute("aria-label", "Notas de rodapé");
    secao.innerHTML = "<ol></ol>";
    doc.append(secao);
  } else if (secao !== doc.lastElementChild) doc.append(secao);
  const ol = secao.querySelector("ol") ?? secao.appendChild(document.createElement("ol"));
  const existentes = new Map([...ol.querySelectorAll<HTMLLIElement>(":scope > li[data-nr]")].map((li) => [li.dataset.nr!, li]));
  const vistos = new Set<string>();
  chamadas.forEach((a, i) => {
    let id = a.dataset.nr!;
    if (vistos.has(id)) {
      // chamada colada duas vezes: a cópia ganha a sua própria nota
      id = novoIdRodape();
      a.dataset.nr = id;
      a.id = `ref-${id}`;
      a.href = `#nota-${id}`;
    }
    vistos.add(id);
    const n = String(i + 1);
    if (a.textContent !== n) a.textContent = n;
    const li = existentes.get(id) ?? novaNota(id, editavel);
    if (li.dataset.n !== n) li.dataset.n = n;
    if (ol.children[i] !== li) ol.insertBefore(li, ol.children[i] ?? null);
  });
  existentes.forEach((li, id) => !vistos.has(id) && li.remove());
}

/** Rola até o alvo e pisca (o mesmo realce do resto do editor). */
export function irPara(el: HTMLElement | null) {
  if (!el) return;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  el.classList.remove("piscar");
  void el.offsetWidth;
  el.classList.add("piscar");
  el.addEventListener("animationend", () => el.classList.remove("piscar"), { once: true });
}
