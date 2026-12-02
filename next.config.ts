import type { NextConfig } from "next";

/* Site estático (T-020): `next build` gera a pasta out/, servida de graça pelo Cloudflare Pages.
   Sem servidor: nada de API route, middleware, headers()/cookies() nem searchParams no servidor;
   toda rota dinâmica lista os seus ids em generateStaticParams.
   trailingSlash fica false: o export gera /rota.html e o Pages serve /rota sem redirect,
   com as mesmas URLs de antes. Imagens sem otimização (não há servidor para redimensionar). */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  /* Sem o selo "N" do modo dev (Jéssica, §J54): no celular ele cobria o "+" da barra de baixo. Só afeta o dev. */
  devIndicators: false,
};

export default nextConfig;
