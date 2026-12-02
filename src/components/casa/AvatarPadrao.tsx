/* Cinco recortes da prancha de gravuras enviada pela direção (§202). O primeiro é o roxo e fica
   selecionado por padrão; a escolha continua guardada em "casa:avatar". Nenhum personagem novo.
   T-040 (performance.md, item 2): a prancha inteira (1600 × 979, 2,7 MB) era o fundo de todo avatar; agora
   cada recorte é um WebP próprio em dois tamanhos (96 e 192 px), e o navegador escolhe pelo tamanho exibido e pela
   densidade da tela. A prancha original fica em marca/arquivo/avatares-gravura.png. */

export const AVATARES = ["1", "2", "3", "4", "5"] as const;
export type IdAvatar = (typeof AVATARES)[number];

const NOMES: Record<IdAvatar, string> = {
  "1": "Gravura roxa",
  "2": "Gravura rosa",
  "3": "Gravura azul",
  "4": "Gravura terracota",
  "5": "Gravura verde",
};

export function nomeDoAvatar(id: IdAvatar) {
  return NOMES[id];
}

export function AvatarPadrao({ id, tamanho = 32, className }: { id: IdAvatar; tamanho?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      aria-hidden
      alt=""
      src={`/id/avatares/avatar-${id}-96.webp`}
      srcSet={`/id/avatares/avatar-${id}-96.webp 96w, /id/avatares/avatar-${id}-192.webp 192w`}
      sizes={`${tamanho}px`}
      width={tamanho}
      height={tamanho}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
      style={{
        display: "inline-block",
        flexShrink: 0,
        width: tamanho,
        height: tamanho,
        borderRadius: "50%",
        backgroundColor: "#f5f3f2",
        objectFit: "cover",
      }}
    />
  );
}
