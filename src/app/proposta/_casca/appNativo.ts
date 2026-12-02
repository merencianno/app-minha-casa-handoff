/* O convite para o app (T-025, #24, tarefa 17 da call de 14/10: "Ele está me instruindo a baixar o app aqui, já em
   cima… são coisas que você não pega pelo mockup"). Porte de platform/web/src/lib/app-nativo.js do original (spec-aula.md
   §9). Cada aluno vê no máximo um dos três:
   · iPhone/iPad no Safari: o Smart App Banner nativo da Apple (o meta `apple-itunes-app`, no layout de /proposta);
   · celular fora do Safari do iOS (Android; Chrome, Firefox e o navegador de dentro de outro app no iPhone): a faixa
     "A Minha Casa é melhor no app" no topo; fechar lembra por 7 dias;
   · computador: o cartão "Leve A Minha Casa no bolso" no fim do Início; fechar lembra por 30 dias.
   Os links, as chaves e os prazos são os do original. Só da proposta: `?aparelho=celular` ou `?aparelho=computador`
   força o aparelho, para conferir as duas peças no mesmo navegador (como o `?tema=`); não aparece na tela. */

export const URL_APP = "https://swiy.co/amc-app";
export const URL_APP_STORE = "https://apps.apple.com/br/app/a-minha-casa/id6467447625";
export const URL_GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=br.com.entrega_digital.aminhacasa";
export const ID_APP_STORE = "6467447625";

const DIA_MS = 24 * 60 * 60 * 1000;
export const DISPENSA_FAIXA = { chave: "amc:app-faixa-fechada", dias: 7 };
export const DISPENSA_CARTAO = { chave: "amc:app-cartao-fechado", dias: 30 };
type Dispensa = typeof DISPENSA_FAIXA;

const IOS_NAO_SAFARI = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|DuckDuckGo|GSA\//;

export type Aparelho = { ios: boolean; android: boolean; movel: boolean; safariIos: boolean; emApp: boolean };

export function detectarAparelho({ userAgent = "", maxTouchPoints = 0, emApp = false } = {}): Aparelho {
  const ipadComoMac = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  const ios = /iPhone|iPad|iPod/.test(userAgent) || ipadComoMac;
  const android = /Android/i.test(userAgent);
  const safariIos = ios && /Version\/[\d.]+.*Safari\//.test(userAgent) && !IOS_NAO_SAFARI.test(userAgent);
  return { ios, android, movel: ios || android, safariIos, emApp };
}

export function aparelhoAtual(): Aparelho {
  if (typeof navigator === "undefined") return detectarAparelho();
  const forcado = new URLSearchParams(window.location.search).get("aparelho");
  if (forcado === "celular") return { ios: false, android: true, movel: true, safariIos: false, emApp: false };
  if (forcado === "computador") return detectarAparelho();
  return detectarAparelho({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    emApp: Boolean((window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView),
  });
}

/** A faixa do topo: celular, fora do Safari do iOS (lá o banner nativo cumpre o papel). */
export const mostraFaixa = (a: Aparelho) => a.movel && !a.safariIos && !a.emApp;
/** O cartão do Início: computador (o protótipo não sabe se a pessoa já tem o app: mostra). */
export const mostraCartao = (a: Aparelho) => !a.movel && !a.emApp;

function armazenamento() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
/** Fechou há menos de `dias`? Valor inválido ou "do futuro" não dispensa; sem armazenamento, não. */
export function estaDispensado({ chave, dias }: Dispensa, agora = Date.now()) {
  try {
    const v = Number(armazenamento()?.getItem(chave));
    if (!Number.isFinite(v) || v <= 0 || v > agora) return false;
    return agora - v < dias * DIA_MS;
  } catch {
    return false;
  }
}
/** Grava o instante em que a pessoa fechou; sem armazenamento, só esconde agora. */
export function dispensar({ chave }: Dispensa, agora = Date.now()) {
  try {
    armazenamento()?.setItem(chave, String(agora));
  } catch {
    /* cota zerada ou armazenamento bloqueado */
  }
}
