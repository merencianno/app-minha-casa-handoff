import { Redirecionar } from "@/components/casa/Redirecionar";

/* Site estático (T-020): o redirect vira um replace no cliente. */
export default function Atomos() {
  return <Redirecionar para="/proposta/atomos/charlie" />;
}
