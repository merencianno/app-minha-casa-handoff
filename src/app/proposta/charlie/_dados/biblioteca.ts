// Biblioteca de exemplo do Charlie (proposta T-011). Dados FICTÍCIOS: a "biblioteca da Marina" do pacote de
// demonstração do produto (AMC-design-plataformas/charlie/fake/biblioteca.js), convertida sem mudar os textos.
// Capas: arquivos do mesmo pacote (site/capas), reduzidos; as c<NN>-*.webp são as capas conceituais geradas para o
// Charlie (§139, §148: arquivo-local/capas/). Nenhum conteúdo de aluno real.
import { importadoPorId, type Importado } from "./importados";

export type Cor = "amarelo" | "verde" | "azul" | "vermelho" | "laranja" | "rosa" | "roxo";
export type NotaMargem = { id: string; tipo: "comentario" | "anotacao"; cor: Cor; titulo: string | null; texto: string };
export type Grupo = { id: string; nome: string };
export type Caderno = {
  id: string;
  titulo: string;
  descricao: string | null;
  grupo: string | null;
  progresso: number;
  capa: string | null;
  publicavel: boolean;
  tipo: "texto" | "pdf" | "video";
  notas: number;
  conteudo: string;
  margem: NotaMargem[];
  /** O PDF original, para "Ver PDF original" (lote G, item 4). */
  pdfUrl?: string | null;
};

export const GRUPOS: Grupo[] = [
 {
  "id": "economia",
  "nome": "Economia em casa"
 },
 {
  "id": "financas",
  "nome": "Finanças pessoais"
 },
 {
  "id": "casa",
  "nome": "Casa e família"
 },
 {
  "id": "livros",
  "nome": "Livros do ano"
 }
];

export const CADERNOS: Caderno[] = [
 {
  "id": "c01",
  "titulo": "Juros compostos: o que a calculadora não mostra",
  "descricao": "A fórmula é simples, a intuição é péssima. Três contas refeitas no caderno e o lado da dívida.",
  "grupo": "economia",
  "progresso": 100,
  "capa": "/charlie/proposta/capas/investidor-inteligente.jpg",
  "publicavel": false,
  "tipo": "texto",
  "notas": 2,
  "conteudo": "<h1>Juros compostos: o que a calculadora não mostra</h1><p>Todo mundo repete que juros compostos são a oitava maravilha do mundo, e quase ninguém para para fazer a conta com a própria vida. Eu parei, numa noite de terça, com o caderno aberto e a calculadora do celular. O que descobri é que a fórmula é simples e a <mark class=\"hl\" data-hl=\"h2\">intuição é péssima</mark>.</p><h2>A fórmula, sem mistério</h2><p>O valor futuro é o valor presente multiplicado por <strong>(1 + taxa)</strong> elevado ao número de períodos. Com mil reais a 1% ao mês, em doze meses chega-se a pouco mais de 1.126 reais. Parece pouco. O truque é que o segundo ano rende sobre os 1.126, e não sobre os mil: <span class=\"cmt\" data-cid=\"n-jc-1\" data-c=\"t5\">o juro passa a render sobre o próprio juro</span>.</p><p>Em vinte anos, a mesma conta vira algo perto de 10.900 reais — onze vezes o valor inicial, sem que eu tenha colocado mais um centavo. Quando eu escrevi esse número no caderno, precisei ler duas vezes.</p><h2>O lado que ninguém comenta: a dívida</h2><p>A mesma matemática trabalha contra quem deve. Um cartão de crédito rotativo a 12% ao mês <mark class=\"hl\" data-hl=\"h1\">quase quadruplica a dívida em doze meses</mark>. É por isso que a primeira regra de qualquer planejamento é sair do rotativo antes de pensar em investir: nenhum investimento sensato paga 12% ao mês de forma segura.</p><blockquote data-tone=\"t3\">Quem entende juros compostos ganha com eles; quem não entende paga. — anotação da aula de sexta</blockquote><h2>Três contas que eu refiz no caderno</h2><p><span class=\"ann\" data-aid=\"n-jc-2\" data-c=\"t4\">Conta 1: guardar 200 reais por mês durante dez anos</span> a 0,8% ao mês. O total depositado é 24 mil; o valor final passa dos 38 mil. A diferença, mais de 14 mil, é o que o tempo fez sozinho.</p><p>Conta 2: adiar o começo em cinco anos. Para chegar no mesmo valor final em dez anos, eu teria que depositar bem mais que o dobro por mês. Começar cedo, mesmo com pouco, vale mais do que começar tarde com muito.</p><p>Conta 3: a inflação. Um rendimento de 0,8% ao mês parece bom até eu descontar a inflação do período. O que importa é o <mark class=\"fg\" data-fg=\"k3\">ganho real</mark>, não o nominal. Fiquei algum tempo olhando para essa diferença.</p><h2>O que eu vou fazer a partir daqui</h2><ul><li>Quitar o saldo do cartão antes de qualquer aplicação;</li><li>Automatizar um depósito mensal pequeno no dia em que o salário cai;</li><li>Revisar a taxa e a inflação uma vez por trimestre, não por semana.</li></ul><p>Fecho com a única frase que eu escreveria numa prova: <strong>o tempo é o ingrediente que não se compra depois</strong>.</p>",
  "margem": [
   {
    "id": "n-jc-1",
    "tipo": "comentario",
    "cor": "rosa",
    "titulo": null,
    "texto": "Essa é a ideia central do capítulo inteiro. Conferir com a calculadora do banco."
   },
   {
    "id": "n-jc-2",
    "tipo": "anotacao",
    "cor": "amarelo",
    "titulo": "Conta de dez anos",
    "texto": "200 por mês por 120 meses a 0,8% ao mês. Total depositado 24.000; valor final perto de 38.000. A diferença é o que o tempo faz sozinho."
   }
  ]
 },
 {
  "id": "c02",
  "titulo": "Inflação e o poder de compra da família",
  "descricao": "Cada família tem a sua inflação. O que mantém o poder de compra quando os alimentos sobem mais que o índice.",
  "grupo": "economia",
  "progresso": 62,
  "capa": "/charlie/proposta/capas/mercado-orlando.jpg",
  "publicavel": false,
  "tipo": "texto",
  "notas": 1,
  "conteudo": "<h1>Inflação e o poder de compra da família</h1><p>Inflação é a alta generalizada e contínua dos preços. A parte que me interessa é a consequência prática: com o mesmo salário, a cesta de compras do mês cabe cada vez menos no carrinho. O que mede isso, no Brasil, é o índice de preços ao consumidor, calculado com base em uma cesta de gastos típica das famílias.</p><h2>Por que o meu mercado subiu mais que o índice</h2><p>O índice é uma média. A minha cesta tem muito arroz, feijão, leite e frutas, e os alimentos subiram bem acima do índice geral naquele ano. <span class=\"cmt\" data-cid=\"n-inf-1\" data-c=\"t2\">Cada família tem a sua própria inflação</span>, e quem gasta uma fatia maior da renda com comida sente mais.</p><h2>O que mantém o poder de compra</h2><p>Há três caminhos: aumentar a renda acima da inflação, reduzir o consumo do que mais subiu ou proteger o dinheiro parado em aplicações que rendam acima dela. Os três podem andar juntos, e o terceiro é o único que depende só de mim.</p><p>Uma regra simples que adotei: nunca deixar dinheiro de médio prazo na poupança sem comparar o rendimento com a inflação dos últimos doze meses. Quando a conta fecha negativa, é hora de mudar de aplicação.</p>",
  "margem": [
   {
    "id": "n-inf-1",
    "tipo": "comentario",
    "cor": "verde",
    "titulo": null,
    "texto": "Procurar o peso de alimentos na cesta do índice para o ano passado."
   }
  ]
 },
 {
  "id": "c03",
  "titulo": "Oferta, demanda e o preço do pão",
  "descricao": null,
  "grupo": "economia",
  "progresso": 20,
  "capa": "/charlie/proposta/capas/c03-balanca-do-pao-v2.webp",
  "publicavel": false,
  "tipo": "texto",
  "notas": 0,
  "conteudo": "<h1>Oferta, demanda e o preço do pão</h1><p>Na padaria do bairro, o preço do pão francês mudou três vezes em seis meses. Fui perguntar ao dono, e ele me explicou, sem ler nenhum livro de economia, o que cabe numa linha: <mark class=\"hl\" data-hl=\"h3\">quando a farinha sobe, o preço sobe depois — nunca antes</mark>.</p><p>Ele segura o reajuste enquanto aguenta, para não perder cliente. Quando a margem aperta demais, repassa. É a curva de demanda funcionando na vida real: o cliente compara com a padaria da esquina antes de aceitar.</p><p>Pergunta para estudar depois: por que o preço do pão cai tão pouco quando a farinha desce?</p>",
  "margem": []
 },
 {
  "id": "c04",
  "titulo": "Reserva de emergência: quanto, onde e quando mexer",
  "descricao": "Três critérios para guardar: liquidez, segurança e só depois rentabilidade. A meta da primeira etapa é um mês.",
  "grupo": "financas",
  "progresso": 80,
  "capa": "/charlie/proposta/capas/caderno-em-construcao-01.jpg",
  "publicavel": true,
  "tipo": "texto",
  "notas": 1,
  "conteudo": "<h1>Reserva de emergência: quanto, onde e quando mexer</h1><p>A reserva de emergência é o dinheiro que existe para o que não dá para adiar e não dá para prever: um conserto de carro, uma consulta, um mês sem renda. Ela não é investimento; é <mark class=\"hl\" data-hl=\"h4\">seguro contra ter que vender coisa boa na hora ruim</mark>.</p><h2>Quanto guardar</h2><p>A regra mais repetida é de três a seis meses de gastos fixos. Para quem tem renda variável ou depende de uma só pessoa na casa, o número tende ao topo. Para quem tem emprego estável e outra renda na família, o meio-termo de quatro meses já dá tranquilidade. O que importa é o número ser <em>meu</em>, calculado com os meus gastos.</p><p>Eu somei: aluguel, mercado, luz e água, internet, transporte, escola das crianças e seguros. Deu pouco mais de 4.800 reais por mês. Quatro meses, portanto, são cerca de 19 mil reais. Na primeira etapa, a meta é um mês: 4.800.</p><h2>Onde guardar</h2><p>Três critérios, nesta ordem: <strong>liquidez</strong> (resgatar no mesmo dia ou no seguinte), <strong>segurança</strong> (baixo risco de perder capital) e só depois rentabilidade. Um título pós-fixado com liquidez diária atende os três; uma aplicação que bloqueia o dinheiro por dois anos não atende o primeiro.</p><p><span class=\"ann\" data-aid=\"n-res-1\" data-c=\"t6\">Atenção ao imposto</span>: a tributação regressiva da renda fixa pesa mais nos primeiros meses. Resgatar com poucos dias de aplicação pode custar quase o rendimento todo.</p><h2>Quando é permitido mexer</h2><p>Só em evento imprevisto e inadiável. Promoção, viagem e troca de celular não contam. Se mexer, repor primeiro; depois o resto.</p>",
  "margem": [
   {
    "id": "n-res-1",
    "tipo": "anotacao",
    "cor": "roxo",
    "titulo": "Imposto na renda fixa",
    "texto": "A tabela regressiva cai com o tempo: resgates em poucos dias pagam a alíquota mais alta. Conferir a tabela atual antes de escolher o título."
   }
  ]
 },
 {
  "id": "c05",
  "titulo": "Orçamento da casa: o método dos três envelopes",
  "descricao": "Fixos, variáveis e futuro. A ordem importa: pagar o futuro primeiro.",
  "grupo": "financas",
  "progresso": 45,
  "capa": "/charlie/proposta/capas/c05-tres-envelopes-v2.webp",
  "publicavel": false,
  "tipo": "texto",
  "notas": 1,
  "conteudo": "<h1>Orçamento da casa: o método dos três envelopes</h1><p>Esse é o único orçamento que eu consegui manter por mais de dois meses. Em vez de dezenas de categorias, separo o dinheiro em três envelopes no dia em que o salário cai.</p><ol><li><strong>Fixos</strong>: o que vence todo mês, sem negociação (moradia, contas, escola).</li><li><strong>Variáveis</strong>: mercado, transporte, lazer. Tem teto semanal.</li><li><strong>Futuro</strong>: reserva e metas. Sai primeiro, antes de eu ver o saldo.</li></ol><p>O truque é a ordem: <mark class=\"hl\" data-hl=\"h5\">pagar o futuro primeiro</mark> e ajustar o variável ao que sobrou. Quando eu fazia o contrário, o futuro era sempre o que sobrava, e sobrava nada.</p><p><span class=\"cmt\" data-cid=\"n-env-1\" data-c=\"t6\">Testar a divisão 50/30/20 por três meses e comparar</span>.</p>",
  "margem": [
   {
    "id": "n-env-1",
    "tipo": "comentario",
    "cor": "roxo",
    "titulo": null,
    "texto": "Testar 50/30/20 por três meses e comparar com os três envelopes."
   }
  ]
 },
 {
  "id": "c06",
  "titulo": "Estudar com crianças por perto",
  "descricao": "O horário não é sagrado, é combinado. O que funcionou e o que não funcionou em casa com dois filhos.",
  "grupo": "casa",
  "progresso": 100,
  "capa": "/charlie/proposta/capas/leitura-voz-alta.jpg",
  "publicavel": true,
  "tipo": "texto",
  "notas": 0,
  "conteudo": "<h1>Estudar com crianças por perto</h1><p>Estudar em casa com dois filhos pequenos exige uma regra: o horário de estudo não é sagrado, é <em>combinado</em>. Sagrado quebra na primeira febre; combinado se renegocia.</p><h2>O que funcionou</h2><ul><li>Uma janela fixa de quarenta minutos, com o hábito de começar por cinco minutos de escrita;</li><li>Um caderno para cada um à mesa — o das crianças não é brinquedo, é caderno;</li><li>Um sinal visível de \"estou estudando\": a luminária acesa;</li><li>Uma lista curta do que posso fazer se interromperem, para não perder o fio.</li></ul><p>O dia em que meu filho mais velho sentou ao lado e pediu um caderno igual foi o dia em que a rotina deixou de ser um conflito. <mark class=\"hl\" data-hl=\"h2\">Criança imita o que vê, não o que ouve</mark>, e ver a mãe estudar vale mais do que qualquer discurso sobre a importância do estudo.</p><h2>O que não funcionou</h2><p>Estudar depois que eles dormem, cansada. Rendia pouco e deixava a manhã seguinte pior. Troquei por acordar quarenta minutos antes, e a diferença foi imediata.</p>",
  "margem": []
 },
 {
  "id": "c07",
  "titulo": "Combinados do casal",
  "descricao": null,
  "grupo": "casa",
  "progresso": 100,
  "capa": "/charlie/proposta/capas/c07-xicaras-amarradas.webp",
  "publicavel": false,
  "tipo": "texto",
  "notas": 1,
  "conteudo": "<h1>Combinados do casal</h1><p>Dividir o tempo de estudo sem virar escala de plantão exige conversar antes, não no meio do conflito. A gente escreveu três combinados numa folha e colou na geladeira.</p><p><strong>1.</strong> Cada um tem uma manhã de sábado inteira para estudar, sem culpa. <strong>2.</strong> Quem estuda no sábado cozinha no domingo. <strong>3.</strong> Se um dos dois precisar de uma noite extra antes de uma prova, avisa com três dias de antecedência.</p><p>O terceiro foi o que mais evitou briga: <span class=\"cmt\" data-cid=\"n-cas-1\" data-c=\"t3\">aviso antecipado transforma pedido em planejamento</span>.</p>",
  "margem": [
   {
    "id": "n-cas-1",
    "tipo": "comentario",
    "cor": "azul",
    "titulo": null,
    "texto": "Frase para guardar: aviso antecipado transforma pedido em planejamento."
   }
  ]
 },
 {
  "id": "c08",
  "titulo": "Aprender a aprender — notas do capítulo 2",
  "descricao": "Releitura é ilusão de familiaridade; recuperação é o que fixa. Três práticas para a semana.",
  "grupo": "livros",
  "progresso": 35,
  "capa": "/charlie/proposta/capas/falacias-informais.jpg",
  "publicavel": true,
  "tipo": "texto",
  "notas": 1,
  "conteudo": "<h1>Aprender a aprender — notas do capítulo 2</h1><p class=\"epi\">O esforço de recordar é o que fixa, não a releitura.</p><p>O capítulo defende que a releitura, que parece estudo, é na verdade uma ilusão de familiaridade: o texto me parece conhecido porque já o vi, não porque o entendi. O contrário é a <mark class=\"hl\" data-hl=\"h1\">prática de recuperação</mark> — fechar o livro e tentar escrever o que lembro.</p><p><span class=\"ann\" data-aid=\"n-apr-1\" data-c=\"t5\">Onde eu travei</span>: reconheci a fórmula mas não consegui reconstruir o raciocínio sem olhar. Voltar a esta página antes da próxima passada.</p><h2>Três práticas para a semana</h2><ol><li>Ao final de cada sessão, escrever três linhas sem consultar o material;</li><li>Espaçar: revisar um dia depois, uma semana depois e um mês depois;</li><li>Alternar assuntos na mesma sessão, em vez de esgotar um por vez.</li></ol><p>A última contraria a minha intuição, e por isso mesmo vou testar: <mark class=\"fg\" data-fg=\"k2\">alternar parece mais difícil e funciona melhor</mark>.</p>",
  "margem": [
   {
    "id": "n-apr-1",
    "tipo": "anotacao",
    "cor": "rosa",
    "titulo": "Onde eu travei",
    "texto": "Reconheci a fórmula, mas não reconstruí o raciocínio. Voltar aqui antes da próxima passada."
   }
  ]
 },
 {
  "id": "c09",
  "titulo": "Fichamento: o hábito da leitura em voz alta",
  "descricao": "Quinze minutos por dia, um livro acima do nível da criança e parar sempre numa parte interessante.",
  "grupo": "livros",
  "progresso": 100,
  "capa": "/charlie/proposta/capas/trivium.jpg",
  "publicavel": false,
  "tipo": "texto",
  "notas": 1,
  "conteudo": "<h1>Fichamento: o hábito da leitura em voz alta</h1><p>Ler em voz alta para as crianças é a atividade que mais combina estudo, vínculo e repertório. O fichamento abaixo resume o que eu aprendi lendo sobre o assunto durante a quarentena.</p><blockquote data-tone=\"t5\">O vocabulário que a criança escuta aos cinco anos prevê o que ela lê aos dez.</blockquote><p>Na prática, quinze minutos por dia, com um livro acima do nível de leitura da criança, já bastam. O que importa é a regularidade, e não a duração. <span class=\"cmt\" data-cid=\"n-voz-1\" data-c=\"t2\">Parar sempre numa parte interessante</span> é o truque que mais funciona aqui em casa.</p>",
  "margem": [
   {
    "id": "n-voz-1",
    "tipo": "comentario",
    "cor": "verde",
    "titulo": null,
    "texto": "Pedir à bibliotecária da escola três títulos para esta faixa etária."
   }
  ]
 },
 {
  "id": "c10",
  "titulo": "Rascunho: ideias para o TCC",
  "descricao": null,
  "grupo": null,
  "progresso": 0,
  "capa": "/charlie/proposta/capas/c10-rascunho-que-brota.webp",
  "publicavel": false,
  "tipo": "texto",
  "notas": 0,
  "conteudo": "<h1>Rascunho: ideias para o TCC</h1><p>Três temas possíveis, em ordem de entusiasmo:</p><ul><li>Educação financeira em famílias de baixa renda: o que funciona?</li><li>Impacto da inflação de alimentos na cesta básica de capitais brasileiras;</li><li>Microcrédito e a primeira reserva de emergência.</li></ul><p>Falar com a orientadora na segunda. Levar uma página com a pergunta de pesquisa e uma lista de dez referências.</p>",
  "margem": []
 },
 {
  "id": "c11",
  "titulo": "Educação financeira para a família — resumo do PDF",
  "descricao": "Resumo revisado de um PDF sobre educação financeira. O original está guardado.",
  "grupo": null,
  "progresso": 70,
  "capa": "/charlie/proposta/capas/c11-financas-em-familia-v2.webp",
  "publicavel": false,
  "tipo": "pdf",
  "pdfUrl": "/charlie/proposta/pdf/educacao-financeira-escaneado.pdf",
  "notas": 0,
  "conteudo": "<h1>Educação financeira para a família — resumo do PDF</h1><p>Este caderno foi criado a partir de um PDF e depois revisado por mim. O original está guardado e pode ser aberto pelo botão &ldquo;Ver PDF original&rdquo;.</p><p>Os pontos principais do documento: separar gastos fixos e variáveis; criar uma reserva antes de investir; evitar dívidas de juros altos; conversar sobre dinheiro em família, de forma regular e sem culpar ninguém.</p>",
  "margem": []
 },
 {
  "id": "c12",
  "titulo": "Aula gravada: juros compostos em 20 minutos",
  "descricao": "Notas de uma aula em vídeo sobre juros compostos, com transcrição.",
  "grupo": "economia",
  "progresso": 30,
  "capa": "/charlie/proposta/capas/c12-escada-bola-de-neve.webp",
  "publicavel": false,
  "tipo": "video",
  "notas": 3,
  "conteudo": "",
  "margem": []
 },
 {
  "id": "c13",
  "titulo": "Palestra: aprender a aprender, em 39 minutos",
  "descricao": "Prática de recuperação e alternância de assuntos, com as notas que fiz durante a palestra.",
  "grupo": "livros",
  "progresso": 10,
  "capa": "/charlie/proposta/capas/c13-fichario-no-palco.webp",
  "publicavel": false,
  "tipo": "video",
  "notas": 2,
  "conteudo": "",
  "margem": []
 },
 /* c14: estudo de exemplo para a linha do tempo (T-024, lote G, item 7). Texto proposto, com fatos de conferir. */
 {
  "id": "c14",
  "titulo": "Uma linha do tempo do dinheiro",
  "descricao": "Das primeiras moedas ao Pix, com as datas que dá para conferir. Estudo de exemplo para a linha do tempo.",
  "grupo": "economia",
  "progresso": 0,
  "capa": "/charlie/proposta/capas/c14-regua-do-dinheiro.webp",
  "publicavel": false,
  "tipo": "texto",
  "notas": 0,
  "conteudo": "<h1>Uma linha do tempo do dinheiro</h1><p>Comecei este estudo depois da aula sobre inflação: queria ver numa linha só como o dinheiro chegou até o Pix. Anotei só o que dá para conferir em qualquer livro de história econômica.</p><h2>Antes do Brasil</h2><p>Por volta de 600 a.C., o reino da <strong>Lídia</strong> cunha as primeiras moedas de que se tem notícia, numa liga natural de ouro e prata.</p><p>Em 1694 é fundado o <strong>Banco da Inglaterra</strong>, que viraria modelo de banco central.</p><h2>O dinheiro no Brasil</h2><p>Em 12 de outubro de 1808, dom João cria o <strong>primeiro Banco do Brasil</strong>, meses depois da chegada da corte ao Rio de Janeiro.</p><p>Em 1º de novembro de 1942, o <strong>cruzeiro</strong> substitui o réis, que vinha desde a Colônia.</p><p>Em 31 de dezembro de 1964, a Lei 4.595 cria o <strong>Banco Central do Brasil</strong>.</p><h2>Os anos da inflação alta</h2><p>De 1986 a 1994, o país viveu uma sequência de <strong>planos contra a inflação</strong> e de trocas de moeda.</p><ul><li>28 de fevereiro de 1986: <strong>Plano Cruzado</strong>, com congelamento de preços e o cruzado no lugar do cruzeiro.</li><li>Janeiro de 1989: <strong>Plano Verão</strong> e o cruzado novo.</li><li>16 de março de 1990: <strong>Plano Collor</strong>, com o bloqueio das cadernetas de poupança e a volta do cruzeiro.</li><li>Agosto de 1993: o <strong>cruzeiro real</strong> corta três zeros.</li></ul><p>Em 1º de julho de 1994, entra em circulação o <strong>real</strong>, a moeda que usamos até hoje.</p><h2>Depois do real</h2><p>Em junho de 1999, o Brasil adota o <strong>regime de metas de inflação</strong>.</p><p>Em 16 de novembro de 2020, o Banco Central lança o <strong>Pix</strong> para todos.</p><p>O que fica para mim: a moeda muda de nome, mas o que protege a família é entender a inflação e os juros.</p>",
  "margem": []
 }
];

/** Palavras do texto (sem marcação). */
export function palavras(html: string) {
  const t = html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").trim();
  return t ? t.split(/\s+/).length : 0;
}
/** Tempo de leitura a 200 palavras por minuto (o mesmo do produto), no mínimo 1 min. */
export const minutosDeLeitura = (html: string) => Math.max(1, Math.round(palavras(html) / 200));
/* Os estudos importados (PDF, DOCX, TXT, MD, foto) vivem em memória em ./importados (lote G, itens 4 e 5). */
export const porId = (id: string | null | undefined): Importado | null => CADERNOS.find((c) => c.id === id) ?? importadoPorId(id);

/** O mesmo estudo tem um id no Charlie (c01…) e outro no Fórum/Perfil (doc-…), vindos do mesmo pacote. */
export const ID_NO_FORUM: Record<string, string> = {
  c01: "doc-juros", c02: "doc-inflacao", c03: "doc-oferta", c04: "doc-reserva", c05: "doc-envelopes", c06: "doc-criancas",
  c07: "doc-casal", c08: "doc-aprender", c09: "doc-voz-alta", c12: "doc-aula-juros", c13: "doc-palestra",
};
export const idNoForum = (id: string) => ID_NO_FORUM[id] ?? id;
export const idNoCharlie = (id: string) => Object.keys(ID_NO_FORUM).find((c) => ID_NO_FORUM[c] === id) ?? id;
