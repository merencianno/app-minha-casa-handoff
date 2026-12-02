"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Check, Download, HeartCrack, KeyRound, Lock, LogOut, User } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { LogoCasa } from "@/components/casa";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EU_ID } from "../../../forum/_dados/forum";
import { autor } from "../../../forum/_ui/formato";
import { btnFantasma, btnPrimario, btnSecundario } from "../../../forum/_ui/Post";
import { FotoDaPessoa } from "../../_ui/CapaDaCasa";
import { lerImagem, mudarIdentidade, useIdentidade } from "../../_ui/identidade";
import { EMAIL_DA_CONTA } from "./indice";
import { Cabecalho, Campo, Filete, LinhaAcao, LinhaRota, entrada, useNav } from "./partes";

/* "Sua conta". Onde o app original tem tela, o texto e o fluxo vêm LITERAIS do print:
   - Informações da conta ← 10-editar-nome (web) e ios/55-editar-perfil;
   - Desative sua conta ← 06-excluir-conta → 08-conta-excluida → 07-manter-conta;
   - Sair da conta ← 01-perfil (web) e ios/54-perfil.
   O resto é "texto proposto (§72)", adaptado do X, para o Ícaro enxugar. */

const btnPerigo = cn(btnPrimario, "bg-destructive text-white hover:bg-destructive/90");

/* ------------------------------------------------------------ lista */

export function ContaInicio() {
  const [sair, setSair] = useState(false);
  const router = useRouter();
  return (
    <>
      <Cabecalho
        titulo="Sua conta"
        /* texto proposto (§72), adaptado do X */
        texto="Veja informações sobre sua conta, baixe um arquivo com seus dados ou saiba mais sobre as opções de desativação de conta."
        voltar=""
      />
      <div className="flex flex-col">
        {/* títulos: pedido da direção (§72); legendas: texto proposto (§72), adaptado do X */}
        <LinhaRota rota="conta/informacoes" icone={User} titulo="Informações da conta" texto="Veja as informações da sua conta, como telefone e endereço de e-mail." />
        <LinhaRota rota="conta/senha" icone={KeyRound} titulo="Altere sua senha" texto="Altere a senha a qualquer momento." />
        <LinhaRota
          rota="conta/dados"
          icone={Download}
          anim="subir"
          titulo="Faça download de um arquivo com seus dados"
          texto="Receba um arquivo com o que fica guardado na sua conta."
        />
        <LinhaRota rota="conta/desativar" icone={HeartCrack} titulo="Desative sua conta" texto="Descubra como desativar sua conta." />
        <Filete />
        {/* "Sair da conta": literal do app original (01-perfil, ios/54-perfil) */}
        <LinhaAcao id="cfg-sair" icone={LogOut} anim="deslocar" titulo="Sair da conta" perigo aoClicar={() => setSair(true)} />
      </div>

      <Dialog open={sair} onOpenChange={setSair}>
        <DialogContent className="vidro-casa-espesso rounded-painel-lg p-6 sm:max-w-[420px] [&_h2]:m-0 [&_p]:m-0">
          <DialogHeader>
            {/* texto proposto (§72) */}
            <DialogTitle className="t-subtitulo">Sair da conta?</DialogTitle>
            <DialogDescription className="text-[14px] leading-[1.5]">Para voltar, é só entrar de novo com o seu e-mail.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <button type="button" className={btnFantasma} onClick={() => setSair(false)}>
              Cancelar
            </button>
            <button type="button" className={btnPerigo} onClick={() => router.push("/proposta/inicio")}>
              Sair da conta
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------ informações */

export function InformacoesDaConta() {
  const { ir } = useNav();
  /* Nome e foto vêm da identidade da casa, a mesma do "Editar minha casa" do Perfil (T-024, item 49): não divergem. */
  const ident = useIdentidade();
  const [salvo, setSalvo] = useState({ telefone: "" });
  const [nome, setNome] = useState(ident.nome);
  const [telefone, setTelefone] = useState(salvo.telefone);
  const mudou = nome.trim() !== ident.nome || telefone !== salvo.telefone;

  return (
    <>
      <Cabecalho titulo="Informações da conta" voltar="conta" />
      <form
        className="flex max-w-[560px] flex-col gap-6 px-4 pb-6 sm:px-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!mudou || !nome.trim()) return;
          mudarIdentidade({ nome: nome.trim() });
          setSalvo({ telefone });
          toast.success("Informações salvas."); // texto proposto (§72)
        }}
      >
        {/* foto: ios/55-editar-perfil ("Alterar foto") */}
        <div className="flex items-center gap-4">
          <span className="relative">
            <FotoDaPessoa id={EU_ID} foto={ident.foto} tamanho={72} />
          </span>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-[14px] font-medium text-destaque transition-colors hover:bg-item-hover focus-within:outline-2 focus-within:outline-(--ring)">
            <Camera size={16} strokeWidth={1.75} aria-hidden />
            Alterar foto
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) mudarIdentidade({ foto: await lerImagem(f) });
              }}
            />
          </label>
        </div>

        {/* Nome e E-mail: literais de 10-editar-nome e ios/55-editar-perfil */}
        <Campo id="cfg-nome" rotulo="Nome" ajuda="É o nome que aparece no seu perfil.">
          <input id="cfg-nome" className={entrada} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" aria-describedby="cfg-nome-ajuda" />
        </Campo>
        <Campo
          id="cfg-email"
          rotulo="E-mail"
          ajuda={
            <>
              O e-mail é o seu acesso ao app. Para trocar,{" "}
              <button type="button" onClick={() => ir("recursos", "cfg-suporte")} className="text-destaque underline-offset-2 hover:underline">
                fale com o suporte
              </button>
              .
            </>
          }
        >
          <div className="relative">
            <input id="cfg-email" className={cn(entrada, "pr-11 text-muted-foreground")} value={EMAIL_DA_CONTA} readOnly aria-describedby="cfg-email-ajuda" />
            <Lock size={16} aria-hidden className="absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </Campo>
        {/* Telefone: texto proposto (§72), o X pede; o app original não tem */}
        <Campo id="cfg-telefone" rotulo="Telefone" ajuda="Opcional. Ajuda a recuperar o acesso à conta.">
          <input
            id="cfg-telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={entrada}
            placeholder="(00) 00000-0000"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            aria-describedby="cfg-telefone-ajuda"
          />
        </Campo>

        {/* "Salvar" e "Cancelar": literais de 10-editar-nome */}
        <div className="flex gap-2">
          <button type="submit" className={btnPrimario} disabled={!mudou || !nome.trim()}>
            Salvar
          </button>
          <button
            type="button"
            className={btnFantasma}
            disabled={!mudou}
            onClick={() => {
              setNome(ident.nome);
              setTelefone(salvo.telefone);
            }}
          >
            Cancelar
          </button>
        </div>
      </form>
    </>
  );
}

/* ------------------------------------------------------------ senha */

/* texto proposto (§72): a tela inteira. O app original entra pelo e-mail; confirmar com o Ícaro se há senha. */
export function AltereSuaSenha() {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirma, setConfirma] = useState("");
  const curta = nova.length > 0 && nova.length < 8;
  const diferente = confirma.length > 0 && confirma !== nova;
  const pode = atual.length > 0 && nova.length >= 8 && confirma === nova;

  return (
    <>
      <Cabecalho titulo="Altere sua senha" voltar="conta" />
      <form
        className="flex max-w-[560px] flex-col gap-6 px-4 pb-6 sm:px-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!pode) return;
          setAtual("");
          setNova("");
          setConfirma("");
          toast.success("Senha alterada."); // texto proposto (§72)
        }}
      >
        <Campo
          id="cfg-senha-atual"
          rotulo="Senha atual"
          ajuda={
            <button
              type="button"
              className="text-destaque underline-offset-2 hover:underline"
              onClick={() => toast(`Mandamos um link para ${EMAIL_DA_CONTA}.`)} // texto proposto (§72)
            >
              Esqueceu a senha?
            </button>
          }
        >
          <input id="cfg-senha-atual" type="password" autoComplete="current-password" className={entrada} value={atual} onChange={(e) => setAtual(e.target.value)} />
        </Campo>
        <Filete />
        <Campo id="cfg-senha-nova" rotulo="Nova senha" ajuda="Pelo menos 8 caracteres." erro={curta ? "Use pelo menos 8 caracteres." : null}>
          <input
            id="cfg-senha-nova"
            type="password"
            autoComplete="new-password"
            className={entrada}
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            aria-describedby="cfg-senha-nova-ajuda"
            aria-invalid={curta || undefined}
          />
        </Campo>
        <Campo id="cfg-senha-confirma" rotulo="Confirme a nova senha" erro={diferente ? "As senhas não são iguais." : null}>
          <input
            id="cfg-senha-confirma"
            type="password"
            autoComplete="new-password"
            className={entrada}
            value={confirma}
            onChange={(e) => setConfirma(e.target.value)}
            aria-describedby="cfg-senha-confirma-ajuda"
            aria-invalid={diferente || undefined}
          />
        </Campo>
        <div>
          <button type="submit" className={btnPrimario} disabled={!pode}>
            Salvar
          </button>
        </div>
      </form>
    </>
  );
}

/* ------------------------------------------------------------ dados */

/* texto proposto (§72): a tela inteira, adaptada do X. */
const NO_ARQUIVO = [
  "Seu perfil e as informações da conta",
  "Seus posts, respostas e apoios no Fórum",
  "Suas mensagens",
  "Seus estudos e notas do Charlie",
  "Seus salvos e o seu progresso nas aulas",
];

export function DownloadDosDados() {
  const [pedido, setPedido] = useState(false);
  return (
    <>
      <Cabecalho titulo="Faça download de um arquivo com seus dados" texto="Receba um arquivo com o que fica guardado na sua conta." voltar="conta" />
      <div className="flex max-w-[560px] flex-col gap-6 px-4 pb-6 sm:px-6">
        <section aria-labelledby="cfg-arquivo-traz" className="flex flex-col gap-3">
          <h3 id="cfg-arquivo-traz" className="t-subtitulo">
            O que vem no arquivo
          </h3>
          <ul className="flex flex-col gap-2.5">
            {NO_ARQUIVO.map((t) => (
              <li key={t} className="flex items-start gap-3 text-[15px] leading-[1.45] text-ink-body">
                <Check size={18} strokeWidth={1.75} aria-hidden className="mt-0.5 shrink-0 text-destaque" />
                {t}
              </li>
            ))}
          </ul>
        </section>
        {pedido ? (
          <div role="status" className="flex flex-col gap-1 rounded-painel bg-destaque-suave px-4 py-3.5">
            <p className="t-card">Pedido registrado.</p>
            <p className="text-[14px] leading-[1.5] text-ink-body">
              Quando o arquivo estiver pronto, avisamos em <span className="font-medium text-foreground">{EMAIL_DA_CONTA}</span>.
            </p>
          </div>
        ) : (
          <div>
            <button type="button" className={btnPrimario} onClick={() => setPedido(true)}>
              <Download size={16} strokeWidth={1.75} aria-hidden />
              Pedir o arquivo
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------ desativar (fluxo original) */

/* 06-excluir-conta, texto LITERAL do print (inclusive os travessões, que são da copy original). */
export function ExcluirMinhaConta() {
  const { ir } = useNav();
  const eu = autor(EU_ID);
  const [confirma, setConfirma] = useState("");
  const ok = confirma.trim() === "EXCLUIR";

  return (
    <>
      <Cabecalho titulo="Excluir minha conta" voltar="conta" />
      <div className="flex max-w-[560px] flex-col gap-5 px-4 pb-6 sm:px-6">
        <p className="text-[16px] leading-[1.55] text-foreground">
          {eu.nome}, isso apaga sua conta da A Minha Casa. Antes de confirmar, leia o que acontece:
        </p>
        <ul className="flex list-disc flex-col gap-3 pl-5 text-[15px] leading-[1.55] text-ink-body marker:text-muted-foreground">
          <li>
            <strong className="font-semibold text-foreground">Você perde o acesso a todo o conteúdo que já comprou.</strong> Se o seu acesso é vitalício, ele
            não volta — nem comprando de novo, porque a compra antiga deixa de existir para nós.
          </li>
          <li>
            <strong className="font-semibold text-foreground">Seu progresso, favoritos e anotações são apagados.</strong> Não há cópia.
          </li>
          <li>
            <strong className="font-semibold text-foreground">Você será desconectado de todos os aparelhos agora.</strong>
          </li>
          <li>
            <strong className="font-semibold text-foreground">Você tem 7 dias para mudar de ideia.</strong> Mandamos um e-mail com um link de &quot;manter minha
            conta&quot;. Depois desse prazo, não há mais volta.
          </li>
        </ul>
        <p className="t-legenda text-[14px] leading-[1.55]">
          Se o problema for cobrança, suporte ou dificuldade de acesso, fale com a gente antes —{" "}
          <button type="button" onClick={() => ir("recursos", "cfg-suporte")} className="text-destaque underline underline-offset-2">
            abrir o suporte
          </button>
          . Quase tudo tem solução que não custa o seu acesso.
        </p>
        <div className="flex flex-col gap-2">
          <label htmlFor="cfg-excluir" className="text-[14px] text-ink-body">
            Para confirmar, digite <strong className="font-semibold text-foreground">EXCLUIR</strong>
          </label>
          <input
            id="cfg-excluir"
            className={cn(entrada, "max-w-[320px]")}
            value={confirma}
            onChange={(e) => setConfirma(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnSecundario} onClick={() => ir("conta")}>
            Cancelar
          </button>
          <button type="button" className={btnPerigo} disabled={!ok} onClick={() => ir("conta/registrado")}>
            Excluir minha conta
          </button>
        </div>
      </div>
    </>
  );
}

/* 08-conta-excluida, texto LITERAL. "manter sua conta" (em negrito no original) abre, no mock, a tela do link do
   e-mail (07-manter-conta). */
export function PedidoRegistrado() {
  const { ir, titulo } = useNav();
  return (
    <div className="flex max-w-[480px] flex-col gap-4 px-4 pt-2 pb-6 sm:px-6">
      <LogoCasa soArco altura={52} />
      <h2 ref={titulo} id="cfg-titulo" tabIndex={-1} className="mt-3 t-titulo outline-none">
        Pedido registrado
      </h2>
      <p className="text-[15.5px] leading-[1.55] text-ink-body">Sua conta foi marcada para exclusão e você já saiu de todos os aparelhos.</p>
      <p className="text-[15.5px] leading-[1.55] text-ink-body">
        Mandamos um e-mail com um link para{" "}
        <button type="button" onClick={() => ir("conta/manter")} className="font-semibold text-foreground underline-offset-2 hover:underline">
          manter sua conta
        </button>{" "}
        pelos próximos 7 dias. Se você mudar de ideia, é só clicar nele.
      </p>
      <p className="t-legenda">Passado esse prazo, seus dados são apagados de vez e o acesso aos conteúdos não pode ser recuperado.</p>
      <div className="pt-1">
        <Link href="/proposta/inicio" className={btnPrimario}>
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

/* 07-manter-conta, texto LITERAL. */
export function ManterMinhaConta() {
  const { ir, titulo } = useNav();
  return (
    <div className="flex max-w-[480px] flex-col gap-4 px-4 pt-2 pb-6 sm:px-6">
      <h2 ref={titulo} id="cfg-titulo" tabIndex={-1} className="t-titulo outline-none">
        Manter minha conta
      </h2>
      <p className="text-[15.5px] leading-[1.55] text-ink-body">
        Você pediu para excluir sua conta na A Minha Casa. Se foi engano, ou se mudou de ideia, confirme abaixo e nada será apagado.
      </p>
      <button type="button" className={cn(btnPrimario, "h-11 w-full")} onClick={() => ir("conta")}>
        Sim, manter minha conta
      </button>
    </div>
  );
}
