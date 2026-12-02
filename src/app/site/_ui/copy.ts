/* Copy do site A Minha Casa (T-043, #42). Fonte: o copy aprovado do projeto de design, literal.
   [SITE] = appaminhacasa.com.br (id 1808, lido em 2026-10-26) · [CHARLIE] = landing do Charlie do Ícaro (repositório de design).
   Correções aplicadas (só erro de digitação evidente e o ano): surprender → surpreender · idêntico ás → idêntico às · em ciam → em cima ·
   conclusções → conclusões · Convite (amigos / até 8) → Convide · asisstam → assistam · aspa reta da citação de
   Estudos → curva · © 2025 → © 2026. Mantidos literais (pedem o ok do cliente): "sem seus", "Docs e Word". */

export const LINK_APP = "https://app.appaminhacasa.com.br/";
/* §324: oferta sem o cupom CASAMENTO, então o link sai sem offDiscount. */
export const LINK_CHECKOUT = "https://pay.hotmart.com/P93210835L?off=vo6r4x0u";

export const abertura = {
  titulo: "Seja bem-vindo à", /* composto à mão em Abertura.tsx, com "bem-vindo à" sem quebra */
  tituloEnfase: "Minha Casa!",
  sub: "O aplicativo pessoal do Ícaro de Carvalho.",
  apoioA: "Aqui falamos apenas sobre questões pessoais:",
  apoioB: "família, casamento, criação de filhos, fé, dinheiro, propósito de vida e busca pela felicidade.",
  botao: "Quero fazer parte",
  entrar: "ENTRAR",
};

export const areas = {
  titulo: "Aqui está o meu",
  tituloEnfase: "tesouro mais precioso.",
  apoioA: "Você desenvolverá cada uma dessas áreas da sua vida.",
  apoioB: "Percorreremos esse caminho juntos.",
  itens: [
    {
      nome: "Casamento e família",
      citacao: "“Não existe legado sem família”",
      texto:
        "Somos todos filhos do divórcio e da falência da família. Você aprenderá como restaurar o seu casamento e dar direção aos seus filhos.",
    },
    {
      nome: "vida financeira",
      citacao: "“Dinheiro não traz felicidade, mas garante todo o resto”",
      texto:
        "Crescemos sem conhecer as leis do dinheiro – como ele funciona e como multiplicá-lo. Vamos resolver isso (juntos!) agora mesmo.",
    },
    {
      nome: "trabalho e rotina",
      citacao: "“Aquele que não trabalhar, que também não coma”",
      texto:
        "O trabalho é a materialização do amor e do cuidado que temos com aqueles que amamos. Vamos ressignificar o trabalho e encontrar a felicidade diária.",
    },
    {
      nome: "fé e espiritualidade",
      citacao: "“Sem fé, é tudo vão”",
      texto:
        "Somos a geração mais rica da história, e a mais vazia. Não existe felicidade verdadeira sem seus. Chegou a hora de levarmos esse assunto a sério.",
    },
    {
      nome: "Estudos e aprendizado",
      citacao: "“E conhecereis a verdade, e a verdade vos libertará”",
      texto:
        "Nascemos em um país que repudia o estudo, o aprendizado e o desenvolvimento pessoal. Chega de viver sozinho, você chegou ao lugar certo.",
    },
  ],
};

export const casa = {
  titulo: ["Aqui você encontrará", "o equilíbrio e a felicidade", "que você busca pra", "sua vida."],
  sub: "Somos uma geração de náufragos, sozinhos em nossos barcos, em busca de terra firme.",
  texto:
    "Você já parou para pensar na quantidade de desafios que enfrentamos hoje? Como construir um bom casamento, como criar bem os filhos, como encontrar felicidade no próprio trabalho…fique tranquilo: aqui falamos sobre tudo isso.",
  botao: "Quero fazer parte",
};

export const charlie = {
  rotulo: "A nossa ferramenta",
  titulo: "Conheça o Charlie, o melhor app para estudos que você usará na vida.",
  texto:
    "Esqueça o Word, Notion, Docs e Word. Criamos o app para estudos definitivo, que combina produção, organização, ferramentas e integrações para que você produza mais, aprenda mais e chegue mais longe!",
  abas: ["aprender", "documentar", "I.A", "Em grupo"],
};

export const editor = {
  rotulo: "Marcar",
  titulo: "Um editor feito pra estudar!",
  texto:
    "90% das features do Word/Docs não servem pra quem busca performance nos estudos. Arrancamos tudo fora, criamos novas ferramentas e o resultado vai surpreender você.",
  recursos: [
    {
      titulo: "Sumário vivo, de acesso rápido.",
      texto:
        "Transforme cada estudo seu em uma biblioteca de acesso rápido. Crie estudos inteligentes e organize os tópicos em uma estrutura visual de acesso rápido. Abra os documentos e já veja, de cara, tudo que está lá.",
    },
    {
      titulo: "Comentários para trabalho no texto.",
      texto:
        "Existem momentos, no texto, onde você precisa expandir aquele conhecimento. Os comentários criam \"textos dentro do texto\", que te permite adicionar novos conteúdos, referências, fotografias, vídeos explicativos e muito mais.",
    },
    {
      titulo: "Notas para fichamento.",
      texto:
        "Notas rápidas para fichamento fazem parte de 10 em cada 10 sistemas de estudos que funcionam de verdade. Aumente a sua janela de atenção editando cores e formatos das notas. As notas seguem o local exato das suas marcações, criando um ambiente idêntico às notas feitas em livros.",
    },
    {
      titulo: "Fonte de leitura rápida e pra trabalho.",
      texto:
        "Levamos tipografia muito a sério. Trabalhe com dois modelos, um para performance (leitura rápida e leve) e outra para documentos grandes (longas jornadas de leitura)",
    },
    {
      titulo: "Ambientes para produtividade e descanso.",
      texto:
        "Nada influencia mais no seu comportamento que a quantidade de luz da tela, direto nos seus olhos. Trabalhe em alta performance, no modo relaxado ou com tema escuro. Estímulos diferentes para mais resultado ao longo do dia.",
    },
    {
      titulo: "Modo leitura e deep focus.",
      texto:
        "Anotações, comentários, marcações e notas de rodapé fazem parte do dia a dia de quem estuda sério, mas tudo isso atrapalha a revisão e a releitura. No modo Leitura e Deep Focus você bloqueia os estímulos do mundo e foca só naquilo que importa: o que você está estudando agora.",
    },
    {
      titulo: "Tabelas, marcadores e caixas de citações.",
      texto:
        "Toda organização importa. Esqueça a tabela \"reaproveitada do Excel\". Criamos tabelas, marcadores e caixas de citação para quem estuda de verdade. Organize visualmente os seus documentos e aumente a sua capacidade de memorização e aprendizado.",
    },
  ],
};

export const pdf = {
  rotulo: "Fichar",
  titulo: "PDF feio e quebrado? Nunca mais!",
  texto: "Usamos o que há de melhor para transformar qualquer PDF em verdadeiros arquivos prontos para o trabalho.",
  recursosPdf: [
    {
      titulo: "Transforme fotos em textos.",
      texto:
        "Sabe quando você só tem uma foto do livro? Transforme tudo em texto, já carregue no Charlie e comece a estudar em cima dele.",
    },
    {
      titulo: "Marque, edite e trabalhe sobre eles.",
      texto:
        "Chega de guardar foto de livro no celular! Transforme todo PDF em um arquivo em texto, adicione notas, comentários, caixas de citação, referências, vídeos, notas de rodapé...",
    },
    {
      titulo: "Reconstrução de documentos por I.A.",
      texto:
        "Tem vezes que o PDF está tão ruim que quase não dá pra ler. Ou a foto está com uma resolução terrível. Use a nossa I.A para reconstruir esses materiais e deixá-los como se fossem documentos novos.",
    },
  ],
  recursosVideo: [
    {
      titulo: "Sistema de anotações no tempo do vídeo.",
      texto:
        "Hoje todo mundo estuda através de vídeos. O problema é anotar. Você abre um aplicativo pra anotar em cima do vídeo...isso daí acabou. Anote no próprio vídeo, fixe a minutagem, volte ao momento exato do comentário e mude pra sempre a experiência de \"assistir um bom vídeo, pelo Youtube\".",
    },
    {
      titulo: "Comentários profundos sob cada vídeo.",
      texto:
        "Crie conclusões profundas sobre cada vídeo que você acabou de assistir. Adicione referências, fotografias, timeline, referências, links e muito mais. Transforme cada vídeo em um verdadeiro trabalho de aprendizado.",
    },
  ],
};

/* 07 · Conectar (super aprendizado) e 09 · Revisar (biblioteca de pensamentos): §368 trouxe de volta as duas seções
   da landing do Charlie ("mescla" do site com a landing). Literal do copy.md; "O nossos sistema" → "O nosso sistema"
   (erro de digitação evidente). */
export const conectar = {
  rotulo: "Conectar",
  titulo: "Se surpreenda com o modo Super Aprendizado.",
  texto:
    "Você nunca mais vai estudar sozinho: crie mapas mentais com um clique, 100% editáveis, timelines, estude com um tutor I.A para explicar, expandir e resumir cada estudo pra você.",
  recursos: [
    {
      titulo: "Mapas mentais feitos por I.A.",
      texto:
        "Existe um monte de app pra criar mapa mental por aí. Sabe qual é o problema? Eles foram feitos pra documentar projeto, não pra estudo. Os nossos mapas mentais foram construídos pra você aprender mais!",
    },
    {
      titulo: "Produza guias, resumos e expanda estudos.",
      texto:
        "Transforme parágrafos em verdadeiras aulas. Transforme aulas inteiras em resumos de alguns parágrafos. Faça tudo isso com alguns cliques.",
    },
  ],
};

export const revisar = {
  rotulo: "Revisar",
  titulo: "Essa é a biblioteca de pensamentos",
  texto:
    "Seguimos à risca a ideia de que organização é poder. O nosso sistema foi montado para que você aprenda, retenha e entenda cada vez mais. Um sistema feito pra aprender e aplicar!",
  recursos: [
    {
      titulo: "Organização visual em cards ou em lista",
      texto:
        "Cada pessoa possui um estímulo de aprendizado diferente: crie arquivos detalhados ou listas de acesso rápido e organize os seus estudos como funciona melhor na sua cabeça.",
    },
    {
      titulo: "Estudos públicos e privados.",
      texto:
        "Publique os seus estudos e compartilhe com toda a comunidade ou, simplesmente, guarde tudo para você. Você decide o que é melhor para a sua vida.",
    },
    {
      titulo: "Sistema de busca geral e detalhada.",
      texto:
        "Informação é poder — e, se você não puder encontrá-la rápido, o problema seria nosso. Encontre o documento que você precisa, na velocidade que você precisa, através da nossa busca inteligente.",
    },
    {
      titulo: "Auto-save é vida!",
      texto:
        "Parece besteira, mas auto-save ajuda demais. Toda vez que você sai de um documento, quando você volta, cai exatamente onde parou. Economia de tempo e de cabeça, mantendo a fluidez do estudo.",
    },
    {
      titulo: "Drag and drop pra organizar tudo.",
      texto:
        "Quem estuda dá muito valor à organização visual. Aqui utilizamos o sistema \"clicar e arrastar\" para organizar tudo. Deixe o seu mundo do jeitinho que mais funciona na sua cabeça.",
    },
  ],
};

export const grupos = {
  rotulo: "Discutir",
  titulo: "Crie seus grupos de estudo",
  texto: "Convide amigos, ou abra as portas para a comunidade. Você nunca mais vai estudar sozinho.",
  recursos: [
    {
      titulo: "Crie ambientes de aprendizado",
      texto:
        "Ali é você quem manda. Controle quem entra e sai, transforme um amigo em moderador e construa uma comunidade que busca os mesmos objetivos.",
    },
    {
      titulo: "Salas públicas, privadas e encerradas.",
      texto:
        "Cada sala é um clube de estudo diferente. Convide até 8 amigos para estudarem juntos, abra pra visitação e mude pra sempre a experiência de estudar em grupo.",
    },
    {
      titulo: "Todos acompanham todos",
      texto:
        "Esqueça os grupos de Whatsapp, direct do Instagram e aquele eterno \"tá em que parte?\". Veja onde todo mundo está, modere o conteúdo, envie push para os que estão ficando pra trás.",
    },
    {
      titulo: "Discutam ao-vivo, assistam tudo gravado.",
      texto:
        "Cada um estuda no seu próprio ritmo. Crie salas de estudo ao-vivo, escolham obras e leiam em grupo, atualize o status para que todo mundo saiba onde você está.",
    },
    {
      titulo: "Cores diferentes, pessoas diferentes.",
      texto:
        "Escolha as cores das suas anotações, faça destaques que ficam com o seu nome, comente em trechos e deixe a sua marca. Se faça presente e ajude os seus amigos a chegarem mais longe.",
    },
  ],
};

export const forum = {
  rotulo: "A inteligência não morreu!",
  titulo: "Lembra do Orkut? Dos grupos antigos de Facebook? Dos fóruns?",
  texto:
    "Você também sente que \"aprendia mais\" nas plataformas antigas? Pois é, e você não está maluco. As redes sociais de antigamente te faziam aprender muito mais. A timeline moderna, recheada de vídeos, reels, TikTok e a idiotização das redes sociais mataram o aprendizado — em troca de viralização e likes.",
  areas: ["História", "Filosofia", "Economia", "Direito", "Literatura", "Investimentos", "Negócios", "Tecnologia", "Saúde"],
  posts: [
    {
      titulo: "Conte com a nossa comunidade",
      texto: "Esqueça algoritmo ruim, feito pra vídeos curtos e conteúdo pobre. Somos fãs do que é bom!",
    },
    {
      titulo: "Aqui a qualidade é valorizada",
      texto: "Proibimos textos feitos 100% por I.A, posts programados, conteúdo automatizado. Entendeu?",
    },
  ],
};

export const depoimentos = [
  {
    arroba: "@ricardoribeeir",
    avatar: "/site/depoimentos/ps1.webp",
    titulo: "“Você salvou minha vida...”",
    texto:
      "“Eu a cada relato seu, fui vendo e descobrindo o amor, que eu deveria parar de cobrar dos meus pais, e começar a me preparar a dar aos meus filhos.”",
  },
  {
    arroba: "@deborazotto",
    avatar: "/site/depoimentos/ps2.webp",
    titulo: "“Não sei se o Ícaro tem noção...”",
    texto:
      "“(...) de como seus vídeos e principalmente os stories impactam positivamente a vida das pessoas. Simplesmente uma das pessoas mais necessárias aqui.”",
  },
  {
    arroba: "@marianamartinsjj",
    avatar: "/site/depoimentos/ps3.webp",
    titulo: "“Ícaro, dou graças a Deus por sua vida.”",
    texto:
      "Porque através dos seus conselhos sobre FAMÍLIA eu abri meus olhos para tantas coisas, assim como me livrei de muitas “ciladas” também. Saí de um relacionamento extremamente tóxico e que iria só me afundar.”",
  },
];

export const conteudo = {
  titulo: "A minha vida inteira, meus erros e acertos,",
  tituloEnfase: "escancarados para você.",
  texto: "Veja todo o conteúdo que você terá acesso, ao entrar na nossa família.",
  /* §359: fotos reais do Ícaro e da família (do Instagram), inteiras, sem recorte.
     Nunca a da parede de pedra nem a polaroid do casal. §368: as que estão na hero não se repetem aqui. As capas das aulas (montadas, com fundo tratado) saíram. */
  fotos: [
    { src: "/site/fotos/foto-familia-carrossel-2-ombros.webp", alt: "O Ícaro com a filha nos ombros, a família em volta", w: 1367, h: 1708 },
    { src: "/site/fotos/polaroid-ana-filhos.webp", alt: "A Ana com os filhos", w: 720, h: 720 },
    { src: "/site/fotos/foto-palco-luzes.webp", alt: "No palco, de braços abertos, diante da plateia com as luzes dos celulares", w: 1080, h: 720 },
    { src: "/site/fotos/foto-familia-carrossel-4-bracos-para-cima.webp", alt: "A família no sofá, de braços para cima", w: 1440, h: 1794 },
    { src: "/site/fotos/foto-palco-conversa.webp", alt: "No meio da plateia, conversando com o público", w: 1440, h: 961 },
    { src: "/site/fotos/foto-familia-carrossel-5-joinha.webp", alt: "O Ícaro brincando com a filha", w: 1440, h: 1794 },
    { src: "/site/fotos/foto-palco-ouvindo-a-plateia.webp", alt: "Uma pergunta da plateia sendo ouvida no evento", w: 1440, h: 961 },
  ],
};

export const oferta = {
  titulo: "Essa é a nossa revolução",
  apoio: "Você não precisa encontrar todas as respostas sozinho.",
  apoioEnfase: "Vamos fazer isso juntos.",
  /* §382: o preço volta a ser o do site atual (copy.md § 13), a pedido do cliente */
  precoDe: "De R$1.497,00",
  precoPor: "Por 12x de apenas:",
  precoValor: "R$78",
  precoVista: "Ou R$947,00 à vista",
  botao: "Quero fazer parte",
  listaTitulo: "O que você levará:",
  lista: [
    "Curso - Minha Filosofia Concreta de Investimentos",
    "Masterclass - Se Aposente em 8 Anos",
    "Curso - A Minha Filosofia Prática, com Ícaro de Carvalho",
    "Pensando Alto - As Minhas Reflexões Mais Pessoais (em áudio)",
    "Sequências Proibidas de Stories do Ícaro de Carvalho (que o IG derrubou)",
  ],
};

export const rodape = {
  citacao: "“Passe cada dia tentando ser um pouco mais sábio do que era quando acordou” , Charlie Munger.",
  entrar: "ENTRAR",
  direitos: "© 2026 APP A Minha Casa | Todos os Direitos Reservados",
  termos: "Termos de Uso",
  politicas: "Políticas de Privacidade",
};
