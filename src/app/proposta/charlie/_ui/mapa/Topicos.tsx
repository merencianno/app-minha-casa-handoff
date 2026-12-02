"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";
import { corLivre, coresDosRamos, raizDe } from "./arvore";
import { descendentes, filhos, novoIdNo, rgbDo, travessaoNoCampo, type No, type Tom } from "./modelo";

/* Vista "Tópicos" do mapa mental (§146; o Outline do MindMeister, S16): a mesma árvore como lista indentada e
   editável. Enter cria o tópico de baixo, Tab desce um nível (vira filho do de cima), Shift+Tab sobe um nível,
   Backspace no tópico vazio apaga, ↑/↓ andam, Ctrl+↑/↓ trocam de lugar com o irmão, a seta recolhe o ramo e
   Ctrl+Z/Ctrl+Y desfazem e refazem (o mesmo histórico do mapa). O texto vira passo do histórico ao sair do campo. */

type Linha = { no: No; nivel: number; cor: Tom; temFilhos: boolean };

export function Topicos({
  nos,
  commit,
  setNos,
  desfazer,
  refazer,
  selecionado,
  aoSelecionar,
}: {
  nos: No[];
  commit: (n: No[]) => void;
  setNos: (n: No[]) => void;
  desfazer: () => void;
  refazer: () => void;
  selecionado: string | null;
  aoSelecionar: (id: string) => void;
}) {
  const raiz = raizDe(nos);
  const campos = useRef(new Map<string, HTMLTextAreaElement>());
  const [focoPendente, setFocoPendente] = useState<{ id: string; fim?: boolean } | null>(null);
  const sujo = useRef(false);

  const linhas = useMemo(() => {
    const out: Linha[] = [];
    if (!raiz) return out;
    const cores = coresDosRamos(nos, raiz.id);
    const ir = (id: string, nivel: number, cor: Tom) =>
      filhos(nos, id).forEach((c) => {
        const k = nivel === 1 ? cores[c.id] : cor;
        const f = filhos(nos, c.id).length > 0;
        out.push({ no: c, nivel, cor: k, temFilhos: f });
        if (!c.collapsed) ir(c.id, nivel + 1, k);
      });
    out.push({ no: raiz, nivel: 0, cor: "t0", temFilhos: filhos(nos, raiz.id).length > 0 });
    ir(raiz.id, 1, "t0");
    return out;
  }, [nos, raiz]);

  useEffect(() => {
    if (!focoPendente) return;
    const el = campos.current.get(focoPendente.id);
    if (!el) return;
    el.focus();
    const n = el.value.length;
    el.setSelectionRange(focoPendente.fim ? n : 0, n);
    setFocoPendente(null);
  }, [focoPendente, linhas]);

  /** O texto digitado já mora em `nos` (sem passo no histórico); o passo é dado ao sair do campo ou ao mudar a árvore. */
  const assentar = (l = nos) => {
    if (sujo.current) {
      sujo.current = false;
      commit(l);
    }
  };
  const aplicar = (l: No[], foco?: { id: string; fim?: boolean }) => {
    sujo.current = false;
    commit(l);
    if (foco) setFocoPendente(foco);
  };

  const novoAbaixo = (n: No) => {
    if (!raiz) return;
    const nid = novoIdNo();
    if (n.id === raiz.id || (n.parentId && filhos(nos, n.id).length && !n.collapsed)) {
      /* da raiz, ou de um tópico aberto com filhos: o novo vira o primeiro filho */
      const f = filhos(nos, n.id);
      const order = f.length ? (f[0].order || 0) - 1 : 0;
      return aplicar(nos.concat({ id: nid, parentId: n.id, order, collapsed: false, text: "", x: 0, y: 0, color: "t0", sourceRef: null, ...(n.id === raiz.id ? { lado: 1 as const, cor: corLivre(nos, raiz.id) } : {}) }), { id: nid });
    }
    const irmaos = filhos(nos, n.parentId!);
    const i = irmaos.findIndex((c) => c.id === n.id);
    const viz = irmaos[i + 1];
    const order = viz ? ((n.order || 0) + (viz.order || 0)) / 2 : (n.order || 0) + 1;
    aplicar(nos.concat({ id: nid, parentId: n.parentId, order, collapsed: false, text: "", x: 0, y: 0, color: "t0", sourceRef: null, ...(n.lado ? { lado: n.lado } : {}), ...(n.parentId === raiz.id ? { cor: corLivre(nos, raiz.id) } : {}) }), { id: nid });
  };
  const descer = (n: No) => {
    if (!n.parentId) return;
    const irmaos = filhos(nos, n.parentId);
    const i = irmaos.findIndex((c) => c.id === n.id);
    const novoPai = irmaos[i - 1];
    if (!novoPai) return;
    const f = filhos(nos, novoPai.id);
    aplicar(
      nos.map((x) => {
        if (x.id === novoPai.id) return { ...x, collapsed: false };
        if (x.id !== n.id) return x;
        const r: No = { ...x, parentId: novoPai.id, order: f.length ? Math.max(...f.map((c) => c.order || 0)) + 1 : 0 };
        delete r.lado;
        delete r.cor;
        return r;
      }),
      { id: n.id, fim: true },
    );
  };
  const subir = (n: No) => {
    const pai = n.parentId ? nos.find((x) => x.id === n.parentId) : null;
    if (!pai || !pai.parentId) return;
    const tios = filhos(nos, pai.parentId);
    const i = tios.findIndex((c) => c.id === pai.id);
    const viz = tios[i + 1];
    const order = viz ? ((pai.order || 0) + (viz.order || 0)) / 2 : (pai.order || 0) + 1;
    aplicar(
      nos.map((x) => {
        if (x.id !== n.id) return x;
        const r: No = { ...x, parentId: pai.parentId, order };
        if (pai.parentId === raiz?.id) {
          r.lado = pai.lado ?? 1;
          r.cor = corLivre(nos, pai.parentId);
        }
        return r;
      }),
      { id: n.id, fim: true },
    );
  };
  const apagar = (n: No, idx: number) => {
    if (n.id === raiz?.id) return;
    const s = descendentes(nos, n.id);
    s.add(n.id);
    const antes = linhas[idx - 1]?.no.id;
    aplicar(nos.filter((x) => !s.has(x.id)), antes ? { id: antes, fim: true } : undefined);
  };
  const trocar = (n: No, dir: 1 | -1) => {
    if (!n.parentId) return;
    const irmaos = filhos(nos, n.parentId);
    const i = irmaos.findIndex((c) => c.id === n.id);
    const outro = irmaos[i + dir];
    if (!outro) return;
    aplicar(
      nos.map((x) => (x.id === n.id ? { ...x, order: outro.order } : x.id === outro.id ? { ...x, order: n.order } : x)),
      { id: n.id, fim: true },
    );
  };
  const recolher = (n: No) => aplicar(nos.map((x) => (x.id === n.id ? { ...x, collapsed: !x.collapsed } : x)));

  const tecla = (l: Linha, idx: number) => (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const n = l.no,
      mod = e.ctrlKey || e.metaKey;
    if (travessaoNoCampo(e, (v) => (setNos(nos.map((x) => (x.id === n.id ? { ...x, text: v } : x))), (sujo.current = true)))) return;
    if (mod && e.key.toLowerCase() === "z") return void (e.preventDefault(), assentar(), e.shiftKey ? refazer() : desfazer());
    if (mod && e.key.toLowerCase() === "y") return void (e.preventDefault(), assentar(), refazer());
    if (mod && (e.key === "ArrowUp" || e.key === "ArrowDown")) return void (e.preventDefault(), trocar(n, e.key === "ArrowUp" ? -1 : 1));
    if (e.key === "Enter") return void (e.preventDefault(), novoAbaixo(n));
    if (e.key === "Tab") return void (e.preventDefault(), e.shiftKey ? subir(n) : descer(n));
    if (e.key === "Backspace" && !e.currentTarget.value && n.id !== raiz?.id) return void (e.preventDefault(), apagar(n, idx));
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const alvo = linhas[idx + (e.key === "ArrowUp" ? -1 : 1)];
      if (alvo) {
        e.preventDefault();
        assentar();
        setFocoPendente({ id: alvo.no.id, fim: true });
      }
    }
  };

  return (
    <div className="mmlista" role="tree" aria-label="Tópicos do mapa">
      <ul className="mmlista-ul">
        {linhas.map((l, idx) => {
          const n = l.no;
          const rgb = rgbDo(l.cor);
          return (
            <li
              key={n.id}
              role="treeitem"
              aria-level={l.nivel + 1}
              aria-expanded={l.temFilhos ? !n.collapsed : undefined}
              aria-selected={selecionado === n.id}
              className={cn("mmlista-li", l.nivel === 0 && "mmlista-raiz", l.nivel === 1 && "mmlista-n1")}
              style={{ paddingLeft: `${Math.max(0, l.nivel - 1) * 26 + (l.nivel === 0 ? 0 : 6)}px`, ["--ramo" as string]: rgb }}
            >
              {l.nivel > 0 &&
                (l.temFilhos ? (
                  <button type="button" className="mmlista-seta" aria-label={n.collapsed ? "Expandir" : "Recolher"} onClick={() => recolher(n)}>
                    <ChevronRight size={16} className={cn("transition-transform", !n.collapsed && "rotate-90")} aria-hidden />
                  </button>
                ) : (
                  <span className="mmlista-seta" aria-hidden>
                    <i className="mmlista-ponto" />
                  </span>
                ))}
              {n.emoji && <span className="mmt-emoji">{n.emoji}</span>}
              {/* o campo cresce com o texto (quebra linha no celular): o texto invisível dá a medida */}
              <span className="mmlista-campo-caixa">
                <span className="mmlista-campo mmlista-medida" aria-hidden>
                  {(n.text || (l.nivel === 0 ? "Tema central" : "Novo tópico")) + "\u200b"}
                </span>
                <textarea
                  ref={(el) => {
                    if (el) campos.current.set(n.id, el);
                    else campos.current.delete(n.id);
                  }}
                  rows={1}
                  className="mmlista-campo"
                  value={n.text}
                  placeholder={l.nivel === 0 ? "Tema central" : "Novo tópico"}
                  aria-label={`Tópico de nível ${l.nivel + 1}`}
                  data-sem-anel
                  onFocus={() => aoSelecionar(n.id)}
                  onChange={(e) => {
                    sujo.current = true;
                    setNos(nos.map((x) => (x.id === n.id ? { ...x, text: e.target.value.replace(/\n/g, " ") } : x)));
                  }}
                  onBlur={() => assentar()}
                  onKeyDown={tecla(l, idx)}
                />
              </span>
              {n.collapsed && l.temFilhos && <span className="mmlista-qtos">{descendentes(nos, n.id).size}</span>}
              {(n.note || n.sourceRef) && <StickyNote size={14} className="mmlista-nota" aria-label="Tem nota" />}
            </li>
          );
        })}
      </ul>
      <p className="mmlista-dica">
        <kbd className="kbd-casa">Enter</kbd> novo tópico · <kbd className="kbd-casa">Tab</kbd> desce um nível · <kbd className="kbd-casa">Shift+Tab</kbd> sobe {/* texto proposto (S16) */}
      </p>
    </div>
  );
}
