/* Dados do Início (T-011): títulos, descrições, durações, categorias e progresso LITERAIS do pacote do
   produto (arquivo-local/briefing-bruto/2026-10-11/AMC-design-plataformas/amc-desktop/dados/api__conteudos.json),
   gerados por script; não editar à mão. Capas e prévias reais em public/casa/proposta/inicio/
   (capas 640 px; grandes 1280 px; prévias recortadas: 20 s com som nos destaques, 8 s mudas no resto). */

import type { Conteudo } from "./tipos";

export const CONTEUDOS: Conteudo[] = [
 {
  "id": "156",
  "tipo": "transmissao",
  "nome": "Se aposente junto comigo",
  "duracaoS": 7320,
  "agendadaEm": "2025-05-12T23:00:00.000Z",
  "apresentadores": "Ícaro de Carvalho"
 },
 {
  "id": "159",
  "tipo": "transmissao",
  "nome": "O Futuro do Brasil - Pensando Alto #018 - Transmissão",
  "duracaoS": 5860,
  "agendadaEm": "2026-10-05T23:00:00.000Z",
  "apresentadores": "Ícaro de Carvalho",
  "previa": true,
  "quadro": true,
  "grande": true,
  "progresso": {
   "posicaoS": 72,
   "duracaoS": 5860,
   "concluida": false,
   "em": "2026-10-06T15:37:05.296Z"
  }
 },
 {
  "id": "157",
  "tipo": "transmissao",
  "nome": "Casamento e o papel de cada um",
  "duracaoS": 6213,
  "agendadaEm": "2023-11-10T23:00:00.000Z",
  "apresentadores": "Ícaro de Carvalho",
  "progresso": {
   "posicaoS": 72,
   "duracaoS": 6213,
   "concluida": false,
   "em": "2026-09-25T21:18:23.962Z"
  }
 },
 {
  "id": "101",
  "tipo": "serie_video",
  "nome": "Comece Por Aqui",
  "descricao": "“Quero recebê-los como eu receberia vocês na minha própria casa.” Por onde começar no A Minha Casa: por que o app existe e como usar cada área, das aulas com professores convidados ao fórum da comunidade.",
  "previa": true,
  "quadro": true,
  "grande": true,
  "filhos": [
   {
    "id": "102",
    "tipo": "parte_video",
    "nome": "Comece Por Aqui",
    "descricao": "“Quero recebê-los como eu receberia vocês na minha própria casa.” Por que o app se chama A Minha Casa e como usar cada área: stories, reflexões em áudio, aulas convidadas, fórum e conteúdo para baixar.",
    "duracaoS": 327,
    "numero": 1,
    "grande": true
   }
  ]
 },
 {
  "id": "20",
  "tipo": "modulo",
  "nome": "Masterclass: quando o assunto é casamento e dinheiro",
  "descricao": "“Casamento se mantém diariamente e casamento acaba diariamente.” Masterclass ao vivo: as 3 regras inegociáveis do casamento e o plano financeiro do casal, da planilha com 10% de sobra à regra dos 25% para a casa.",
  "categoria": "familia",
  "previa": true,
  "filhos": [
   {
    "id": "21",
    "tipo": "aula",
    "nome": "Masterclass",
    "descricao": "“O padre ou pastor, ele não disse para vocês: e agora eu declaro vocês sócios nessa holding de participação.” Como o casal passa de autonomia a unidade financeira: a planilha com 10% de sobra, a reserva de emergência e a regra para saber quanto pagar numa casa.",
    "duracaoS": 7688,
    "numero": 1,
    "grande": true,
    "progresso": {
     "posicaoS": 7567,
     "duracaoS": 7688,
     "concluida": true,
     "em": "2026-10-06T19:57:35.756Z"
    }
   }
  ]
 },
 {
  "id": "34",
  "tipo": "modulo",
  "nome": "Aposente-se em 8 anos",
  "descricao": "“Renda fixa não é renda, não é fixa e não é o lugar que você tem que deixar para se aposentar.” O diagnóstico do Brasil e a carteira previdenciária do Ícaro: ações e FIIs, o preço-teto por dividendo e o motor de renda montado em 8 anos.",
  "categoria": "investimentos",
  "previa": true,
  "quadro": true,
  "grande": true,
  "filhos": [
   {
    "id": "35",
    "tipo": "aula",
    "nome": "Aula 1 - Aposente-se em 8 anos",
    "descricao": "“Chega ao final da vida, você enriqueceu todos os políticos, todos os funcionários públicos e morreu.” Inflação, câmbio, juros e impostos: onde o seu dinheiro vaza no Brasil e por que só trabalhar não te aposenta.",
    "duracaoS": 2170,
    "numero": 1,
    "grande": true,
    "progresso": {
     "posicaoS": 2161,
     "duracaoS": 2170,
     "concluida": true,
     "em": "2026-09-29T00:11:12.073Z"
    }
   },
   {
    "id": "36",
    "tipo": "aula",
    "nome": "Aula 2 - Aposente-se em 8 anos",
    "descricao": "“O que importa é quantas ações eu vou conseguir colecionar até me aposentar.” A conta do preço-teto com 6% de dividendo e a carteira real do Ícaro, com as ações e os fundos imobiliários que ele tem.",
    "duracaoS": 5940,
    "numero": 2,
    "grande": true
   },
   {
    "id": "37",
    "tipo": "aula",
    "nome": "Perfil do Investidor",
    "descricao": "Descubra seu perfil de investidor — leva menos de 5 minutos.",
    "numero": 3,
    "grande": true
   }
  ]
 },
 {
  "id": "148",
  "tipo": "modulo",
  "nome": "Transcrição Aposente-se em 8 Anos",
  "descricao": "“Renda fixa não é renda, não é fixa e não é o lugar que você tem que deixar para se aposentar.” O Aposente-se em 8 Anos para ouvir e ler: as duas aulas em áudio, com o texto acompanhando a fala, da perda de valor do real ao preço-teto por dividendo.",
  "categoria": "investimentos",
  "previa": true,
  "filhos": [
   {
    "id": "149",
    "tipo": "aula",
    "nome": "Transcrição da Aula 1",
    "descricao": "“Eu quero que você seja um colecionador de patrimônio e não um girador de patrimônio.” O que o método promete e o que não promete: segurança e renda isenta para a aposentadoria, sem especulação, cripto ou ação que multiplica por 100.",
    "duracaoS": 2161,
    "numero": 1,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "150",
    "tipo": "aula",
    "nome": "Transcrição da Aula 2",
    "descricao": "“O que importa é quantas ações eu vou conseguir colecionar até me aposentar.” A conta de 5 minutos que diz o preço máximo para comprar uma ação que paga 6%, feita com o Itaú, e a carteira do Ícaro aberta na aula.",
    "duracaoS": 5960,
    "numero": 2,
    "transcricao": true,
    "grande": true
   }
  ]
 },
 {
  "id": "49",
  "tipo": "serie_audio",
  "nome": "Pensando Alto",
  "descricao": "“A primeira coisa é: pare de se informar e comece a se formar.” 18 conversas do Ícaro em voz alta sobre dinheiro, casamento, filhos, fé e redes sociais, para quem quer pensar a própria vida com calma.",
  "previa": true,
  "filhos": [
   {
    "id": "66",
    "tipo": "episodio_audio",
    "nome": "001 - Por que eu resolvi fazer isso?",
    "descricao": "“Esse não é um projeto com começo, meio e fim. Esse é um projeto só com começo.” Por que o Ícaro criou o aplicativo: companhia contra a solidão intelectual e uma filosofia de vida construída aos poucos, sem pressa.",
    "duracaoS": 3948,
    "numero": 17,
    "transcricao": true,
    "grande": true,
    "progresso": {
     "posicaoS": 70,
     "duracaoS": 3948,
     "concluida": false,
     "em": "2026-09-25T21:25:46.336Z"
    }
   },
   {
    "id": "65",
    "tipo": "episodio_audio",
    "nome": "002 - Por que você é um viciado e não se deu conta.",
    "descricao": "“Você não percebe que você tá louco, viciado, consumindo notícias sem parar.” O desafio de 30 dias sem notícias, com no máximo 10 minutos pela manhã, e o que ele devolve em clareza, sono e humor.",
    "duracaoS": 3112,
    "numero": 16,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "64",
    "tipo": "episodio_audio",
    "nome": "003 - Por que os seus pais não possuem “o direito de destruir você”.",
    "descricao": "“Cada real meu dado para algum adulto que não mereça é um real meu retirado da minha própria família.” Para quem é pressionado a sustentar parentes: como separar necessidade real de apropriação e ajudar sem tirar da própria família.",
    "duracaoS": 3233,
    "numero": 15,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "63",
    "tipo": "episodio_audio",
    "nome": "004 - O que define uma pessoa rica",
    "descricao": "“Enterrar um filho e falar graças a Deus é o tipo de riqueza que nos constrange.” Para quem sente que a própria história o condena: por que tanta gente com uma vida muito mais dura é mais feliz do que nós.",
    "duracaoS": 3463,
    "numero": 14,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "62",
    "tipo": "episodio_audio",
    "nome": "005 - Como ter um 2024 de conquistas.",
    "descricao": "“Todos nós temos uma solução para o Brasil. Quantos de nós têm uma solução para as nossas próprias vidas?” Os 6 passos que o Ícaro usa todo dezembro para planejar o ano, com planos de 1, 3, 5 e 10 anos para cada área da vida.",
    "duracaoS": 2866,
    "numero": 13,
    "transcricao": true,
    "grande": true,
    "progresso": {
     "posicaoS": 13,
     "duracaoS": 2866,
     "concluida": false,
     "em": "2026-09-25T20:35:32.613Z"
    }
   },
   {
    "id": "61",
    "tipo": "episodio_audio",
    "nome": "006 - Como lidar, como não enlouquecer, como se aproveitar e como não ser destruído pela loucura das redes sociais",
    "descricao": "“Se você utilizar o Instagram como medida de mundo real, você não vai aguentar estar aqui.” Para quem sai do Instagram mais triste do que entrou: os figurões que você segue começaram do zero, e a oportunidade continua aberta.",
    "duracaoS": 2560,
    "numero": 12,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "60",
    "tipo": "episodio_audio",
    "nome": "007 - O que separa a classe média que vai continuar enriquecendo e a classe média que vai pagar conta até o fim da vida",
    "descricao": "“A classe média não gosta de dinheiro, não. A classe média gosta de gastar o dinheiro.” As 3 formas de enxergar o dinheiro (troca, poupança e patrimônio) e por que só uma pequena parte da classe média chega à terceira.",
    "duracaoS": 4140,
    "numero": 11,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "59",
    "tipo": "episodio_audio",
    "nome": "008 - Renda fixa de verdade, para pessoas reais.",
    "descricao": "“Renda fixa não é renda, e renda fixa não é fixa.” A regra do Ícaro para o homem comum: até 5 anos, CDB a 100% do CDI; acima disso, Tesouro IPCA+, sem sacar e sem produto da moda.",
    "duracaoS": 4601,
    "numero": 10,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "58",
    "tipo": "episodio_audio",
    "nome": "009 - Por que nós vivemos em um zoológico?",
    "descricao": "“Os políticos são cúmplices do nosso próprio espírito.” Por que nenhum salvador da pátria vem aí, e o que muda quando você para de esperar que o Brasil vire Suíça.",
    "duracaoS": 3041,
    "numero": 9,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "57",
    "tipo": "episodio_audio",
    "nome": "010 - Diferentes fases da vida",
    "descricao": "“Qual a melhor herança que você pode dar para os seus filhos? Não depender deles.” O que cada década pede: arriscar dos 20 aos 30, assumir a família dos 30 aos 40, governar dos 40 aos 50 e envelhecer sem pedir dinheiro.",
    "duracaoS": 4104,
    "numero": 8,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "56",
    "tipo": "episodio_audio",
    "nome": "011 - Por que você não consegue aprender",
    "descricao": "“Ler não é aprender. Ficar sentado na cadeira não é aprender. Estudar é trabalho.” Para quem lê duas páginas e dorme: memória como músculo, foco num tema pequeno e releitura dos mesmos livros por anos.",
    "duracaoS": 3378,
    "numero": 7,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "55",
    "tipo": "episodio_audio",
    "nome": "012 - Como criar crianças que se sintam confiantes e amadas, adequando a criação ao seu temperamento.",
    "descricao": "“Se você ignora essas características e você simplesmente cria todos os seus filhos iguais, você pune todos.” Como identificar o temperamento de cada filho (sanguíneo, colérico, melancólico ou fleumático) e ajustar elogio, crítica e desafio a ele.",
    "duracaoS": 3977,
    "numero": 6,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "54",
    "tipo": "episodio_audio",
    "nome": "013 - Como saber se eu escolhi a pessoa certa para casar?",
    "descricao": "“Não dá para descobrir se a pessoa que você está é a pessoa certa, porque não existe a pessoa certa.” Os 5 critérios do Ícaro para saber se vale casar com quem você está: do plano de vida a dois a amar e rejeitar as mesmas coisas.",
    "duracaoS": 3840,
    "numero": 5,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "53",
    "tipo": "episodio_audio",
    "nome": "014 - Sobre Lara, Renato38, redpill, influenciador de direita e outras coisas…",
    "descricao": "“Bitcoin é uma música, o Bitcoin é uma sereia. Que canta para todos os públicos.” Por que o Bitcoin, a red pill e o discurso da mulher moderna seduzem a mesma geração, e o que cada um promete para preencher o vazio.",
    "duracaoS": 2773,
    "numero": 4,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "52",
    "tipo": "episodio_audio",
    "nome": "015 - Polêmica do home-office e uma geração f*dida que só pensa em trabalho.",
    "descricao": "“Eu acho uma mentira essa cultura da performance infinita.” Por que o Ícaro defende o home office: os projetos que ele só fez trabalhando de casa e o que a cultura do escritório tira da sua vida.",
    "duracaoS": 3817,
    "numero": 3,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "51",
    "tipo": "episodio_audio",
    "nome": "016 - Uma vida nova nos Estados Unidos? Férias, um tempo fora, mudança de vida? Um pouco sobre o momento atual da minha",
    "descricao": "“Boa parte do meu dinheiro, ela é feita só para me proteger do que é viver no Brasil.” Por que o Ícaro e a Ana decidiram deixar o Brasil: o custo da segurança, a bolha em que os filhos cresciam e a vida que ele não quer mais.",
    "duracaoS": 2505,
    "numero": 2,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "50",
    "tipo": "episodio_audio",
    "nome": "017 - Pensando alto (especial): Espiritismo. Fraude ou realidade?",
    "descricao": "“Kardec não reinventa a roda. Kardec espiritualiza uma roda que já existe.” De onde vêm as ideias de Allan Kardec: Swedenborg, Condorcet, Comte e o Iluminismo, e por que o Espiritismo é uma religião moderna.",
    "duracaoS": 8482,
    "numero": 1,
    "transcricao": true,
    "grande": true
   },
   {
    "id": "160",
    "tipo": "episodio_audio",
    "nome": "018 - Pensando alto (especial): O Futuro do Brasil",
    "duracaoS": 5860,
    "transcricao": true,
    "grande": true
   }
  ]
 },
 {
  "id": "22",
  "tipo": "modulo",
  "nome": "Filosofia Familiar",
  "descricao": "“Ainda que Deus não existisse, valeria a pena criar os meus filhos crendo nele.” A Ana e o Ícaro abrem a própria família: da carreira trocada pela casa às regras de sono, comida e telas, ao casamento para sempre e à dor vivida com fé.",
  "categoria": "familia",
  "previa": true,
  "quadro": true,
  "grande": true,
  "filhos": [
   {
    "id": "23",
    "tipo": "aula",
    "nome": "Aula 1 - Da Ambição à Realização",
    "descricao": "“O que eu fazia era substituível. Agora, o que eu faço dentro da minha casa é totalmente insubstituível.” A Ana conta por que trocou a advocacia pela casa e o que uma mulher deveria se perguntar antes de escolher entre carreira e família.",
    "duracaoS": 1472,
    "numero": 1,
    "grande": true
   },
   {
    "id": "24",
    "tipo": "aula",
    "nome": "Aula 2 - O Valor do Sacrifício",
    "descricao": "“Por que eu fui me pôr voluntariamente nessa situação de sacrifício?” Da crise de ansiedade à fé: o caminho da Ana entre yoga, meditação e o primeiro filho até entender o valor de uma vida de doação.",
    "duracaoS": 1063,
    "numero": 2,
    "grande": true
   },
   {
    "id": "25",
    "tipo": "aula",
    "nome": "Aula 1 - Estabelecendo Rotinas de Sono",
    "descricao": "“Muitos casamentos vão acabar justamente pela falta da rotina do sono.” Como a Ana ensina os filhos a dormir sozinhos a partir dos 7 meses e por que isso protege o casamento e a própria criança.",
    "duracaoS": 989,
    "numero": 3,
    "grande": true
   },
   {
    "id": "26",
    "tipo": "aula",
    "nome": "Aula 2 - Nutrição e Saúde na Infância",
    "descricao": "“Qualquer ambiente que eu encontre uma criança obesa, eu nunca encontrarei dois pais saudáveis.” Como funciona a alimentação na casa da Ana e do Ícaro: comida de verdade, janta sem lanche e o exemplo que começa pelos pais.",
    "duracaoS": 1138,
    "numero": 4,
    "grande": true
   },
   {
    "id": "27",
    "tipo": "aula",
    "nome": "Aula 1 - O Casamento Como Fundação da Família",
    "descricao": "“Se você partir do pressuposto de que existe um plano B, o plano B vai acontecer.” Por que tratar o casamento como definitivo muda a escolha do cônjuge e obriga o casal a fazer dar certo, mesmo quando não é fácil.",
    "duracaoS": 529,
    "numero": 5,
    "grande": true
   },
   {
    "id": "28",
    "tipo": "aula",
    "nome": "Aula 2 - Gerenciamento, Comportamento e Emoções",
    "descricao": "“A imensa maioria dos casamentos acabariam se nós estivéssemos falando com toda essa sinceridade.” O que mantém o casamento do Ícaro e da Ana de pé: não a falta de erros, mas conversas francas e recalcular a rota sempre que preciso.",
    "duracaoS": 444,
    "numero": 6,
    "grande": true
   },
   {
    "id": "29",
    "tipo": "aula",
    "nome": "Aula 1 - A Fé Como Alicerce da Educação",
    "descricao": "“Ainda que Deus não existisse, valeria a pena criar os meus filhos crendo nele.” Por que a fé é o centro da educação dos filhos na casa do Ícaro e da Ana, e o que ela oferece que nenhuma tendência passageira oferece.",
    "duracaoS": 334,
    "numero": 7,
    "grande": true
   },
   {
    "id": "30",
    "tipo": "aula",
    "nome": "Aula 2 - Vivendo a Simplicidade e Sobriedade",
    "descricao": "“A apoteose do vendedor é fazer você acreditar que quando você está mal você precisa de um sapato.” Por que a simplicidade protege a família da indústria que vende felicidade na próxima compra, dito por quem vive de vender.",
    "duracaoS": 140,
    "numero": 8,
    "grande": true
   },
   {
    "id": "31",
    "tipo": "aula",
    "nome": "Aula 3 - Ensinando a Lidar Com a Frustração e a Dor",
    "descricao": "“Muito mais do que o sofrimento, o sentido por detrás desse sofrimento ressignifica a nossa vida.” O livro que o Ícaro indica para fechar o curso, Em Busca de Sentido, de Viktor Frankl, e por que só a fé sustenta alguém diante da maior dor.",
    "duracaoS": 401,
    "numero": 9,
    "grande": true
   }
  ]
 },
 {
  "id": "69",
  "tipo": "serie_video",
  "nome": "A filosofia Prática",
  "descricao": "“Essa é uma filosofia de produtividade, não de felicidade.” O método duro que tirou o Ícaro do buraco financeiro: ciclos de 10 anos, 1 ano e 1 semana, os 48 quadrados do dia e como montar o seu sistema a dois.",
  "previa": true,
  "quadro": true,
  "filhos": [
   {
    "id": "70",
    "tipo": "parte_video",
    "nome": "Aula 1 - A filosofia prática. Crie e viva no seu próprio sistema.",
    "descricao": "“Essa é uma filosofia de produtividade, não de felicidade.” Os ciclos de 10 anos, 1 ano e 1 semana, os 48 quadrados do seu dia e o que cortar da rotina para caber o que importa.",
    "duracaoS": 3716,
    "numero": 1,
    "grande": true
   }
  ]
 },
 {
  "id": "67",
  "tipo": "serie_video",
  "nome": "Método Prático de Estudos",
  "descricao": "“Meu objetivo aqui não é fazer um monte de debatedores pobres, a minha principal preocupação é que vocês enriqueçam.” Como estudar com fim prático: o prático antes do teórico, a família garantida primeiro e um jeito de ler que transforma livro em anotação útil.",
  "previa": true,
  "filhos": [
   {
    "id": "68",
    "tipo": "parte_video",
    "nome": "A Construção do Nosso Método Prático de Estudos",
    "descricao": "“Ao final de uma boa leitura ambos devem sair destruídos, tanto você quanto o livro.” O sistema de leitura ativa do Ícaro: duas canetas, trabalho de capa, flags e side notebook, com os livros dele marcados mostrados na câmera.",
    "duracaoS": 5367,
    "numero": 1,
    "grande": true,
    "progresso": {
     "posicaoS": 1549,
     "duracaoS": 5367,
     "concluida": false,
     "em": "2026-09-28T23:02:13.987Z"
    }
   }
  ]
 },
 {
  "id": "38",
  "tipo": "modulo",
  "nome": "As 13 Leis Dolorosas do Dinheiro",
  "descricao": "“Pare de pedir e de ouvir conselhos de pessoas que não tenham o patrimônio que você quer ter.” Dinheiro não é só conta de investimento: 13 leis duras que tiram a culpa do sistema e põem nas suas decisões, do barco de R$10 milhões ao INSS.",
  "categoria": "investimentos",
  "previa": true,
  "filhos": [
   {
    "id": "39",
    "tipo": "aula",
    "nome": "As 13 leis dolorosas do dinheiro",
    "descricao": "“Eu vim de uma família de herdeiros destruídos, depenados, depressivos.” As 13 leis do dinheiro que o Ícaro tirou do que viu dar errado: escolha e consequência, ativo e passivo, inflação, pagar-se primeiro e aposentadoria.",
    "duracaoS": 4161,
    "numero": 1,
    "grande": true,
    "progresso": {
     "posicaoS": 118,
     "duracaoS": 4161,
     "concluida": false,
     "em": "2026-09-28T23:02:27.107Z"
    }
   }
  ]
 },
 {
  "id": "40",
  "tipo": "modulo",
  "nome": "Minha Filosofia Concreta de Investimentos",
  "descricao": "“Você tem que comprar o que é bom e não o que está barato.” Da teoria de Siegel e Bogle à prática: como escolher empresas pagadoras de dividendos, calcular o preço máximo e montar uma carteira para 17 anos ou mais.",
  "categoria": "investimentos",
  "previa": true,
  "filhos": [
   {
    "id": "41",
    "tipo": "aula",
    "nome": "Aula 1 - Minha Filosofia Concreta de Investimentos - Parte 1",
    "descricao": "“Ganhar dinheiro é completamente diferente de ter uma opinião certa sobre economia.” As 9 premissas da filosofia do Ícaro, de Siegel a Bogle: por que ações vencem no longo prazo e por que a carteira pede no mínimo 17 anos.",
    "duracaoS": 8556,
    "numero": 1,
    "grande": true
   },
   {
    "id": "42",
    "tipo": "aula",
    "nome": "Aula 2 - Minha Filosofia Concreta de Investimentos - Parte 2",
    "descricao": "“Sejam bem-vindos à forma mais preguiçosa e estúpida possível de analisar se uma empresa de crescimento é boa ou não.” Os 5 crivos do Ícaro testados em balanços reais: receita, lucro e EBITDA crescentes há 5 anos, margem, ROE e dívida baixa.",
    "duracaoS": 4377,
    "numero": 2,
    "grande": true
   },
   {
    "id": "43",
    "tipo": "aula",
    "nome": "Aula 3 - Como selecionar empresas",
    "descricao": "“Os dividendos são um farol do mercado, sem dividendos nós ficamos cegos.” Os critérios para escolher boas pagadoras de dividendos, com as contas feitas em Itaú, Banco do Brasil, Caixa Seguridade, McDonald's e Coca-Cola.",
    "duracaoS": 3832,
    "numero": 3,
    "grande": true
   },
   {
    "id": "44",
    "tipo": "aula",
    "nome": "Aula 4 - Definindo seu perfil de Investidor",
    "descricao": "“Renda fixa te mata, você fica pagando imposto o tempo todo.” Quanto custa a liquidez do CDB, por que o IPCA+ longo rende sem imposto no caminho e qual perfil cabe na sua idade e na sua família.",
    "duracaoS": 2280,
    "numero": 4,
    "grande": true
   },
   {
    "id": "45",
    "tipo": "aula",
    "nome": "Aula 5 - Chegou a hora de falarmos sobre Fundos Imobiliários",
    "descricao": "“A gente tem que fazer uma filosofia de investimento à prova de pessoas normais e não de gênios.” A diferença entre fundos de tijolo, papel, desenvolvimento e fundos de fundos, e como ler o relatório do gestor para acompanhar a vacância.",
    "duracaoS": 4560,
    "numero": 5,
    "grande": true
   },
   {
    "id": "46",
    "tipo": "aula",
    "nome": "Bônus -  Os sites que utilizo para selecionar meus investimentos",
    "descricao": "“Ícaro, por que você não tem Petrobras? Porque Petrobras derruba governo.” Os 5 sites que o Ícaro usa para pesquisar empresas, e por que uma ação que passa em todos os critérios ainda pode ficar fora da carteira.",
    "duracaoS": 3411,
    "numero": 6,
    "grande": true
   },
   {
    "id": "47",
    "tipo": "aula",
    "nome": "Bônus - Por que utilizamos apenas dois ETFs na nossa filosofia de investimentos",
    "descricao": "“Eu não teria vergonha de ter 100% da minha posição em renda variável só em ETF.” Como escolher entre IVVB11 e NASD11, conferir taxa e overlap, e comprar um pouco todo mês sem se preocupar com os outros 9 mil ETFs.",
    "duracaoS": 4140,
    "numero": 7,
    "grande": true
   },
   {
    "id": "48",
    "tipo": "aula",
    "nome": "Bônus - A Crise do Brasil",
    "descricao": "“Eu exijo 20% de prêmio sobre o cupom do IPCA mais longo.” A regra para precificar fundo imobiliário: a taxa do Tesouro IPCA+, o prêmio exigido e a conta que diz se HGLG, KNRI ou Bresco valem a compra.",
    "duracaoS": 4456,
    "numero": 8,
    "grande": true
   }
  ]
 },
 {
  "id": "32",
  "tipo": "modulo",
  "nome": "O Golpe dos Investimentos",
  "descricao": "“95% de todos os produtos que existem no mercado financeiro não servem para nada para o investidor comum.” Como taxas, comissões e produtos complexos comem seu dinheiro, as 5 regras para se proteger e a carteira simples de 5 classes que o Ícaro usa.",
  "categoria": "investimentos",
  "previa": true,
  "filhos": [
   {
    "id": "33",
    "tipo": "aula",
    "nome": "O Golpe dos Investimentos",
    "descricao": "“95% de todos os produtos que existem no mercado financeiro não servem para nada para o investidor comum.” A carteira que sobra quando você corta o que só gera comissão: 5 classes de ativos, compradas diretamente, com taxa perto de zero.",
    "duracaoS": 3768,
    "numero": 1,
    "grande": true
   }
  ]
 },
 {
  "id": "71",
  "tipo": "sequencia",
  "nome": "Sequências Proibidas",
  "descricao": "“98% das decisões que realmente importam na vida são não financeiras.” O que o Ícaro pensa de pornografia, estoicismo, cancelamento, bullying e riqueza, em stories guardados no app e com depoimentos de seguidores.",
  "filhos": [
   {
    "id": "100",
    "tipo": "aula",
    "nome": "1) Cancelado",
    "descricao": "“Tivemos 26 milhões de impressões no período. Tudo normal.” O caso do “cara do arroz” em números: seguidores, impressões e o remarketing que transformou a visita dos curiosos em novos alunos.",
    "numero": 29,
    "grande": true,
    "progresso": {
     "posicaoS": 690,
     "duracaoS": 690,
     "concluida": true,
     "em": "2026-10-06T16:13:27.281Z"
    }
   },
   {
    "id": "99",
    "tipo": "aula",
    "nome": "2) Mudança",
    "descricao": "“Estou cansado de ser gordo. De me achar feio. De estar vergonhosamente longe da minha melhor versão.” Stories curtos sobre a virada aos trinta e três: exames, treino, dentes, carro, tiro e a escola que foi de quatro mil para trinta mil alunos.",
    "numero": 28,
    "grande": true,
    "progresso": {
     "posicaoS": 150,
     "duracaoS": 330,
     "concluida": false,
     "em": "2026-09-28T23:02:30.411Z"
    }
   },
   {
    "id": "98",
    "tipo": "aula",
    "nome": "3) Ser Feliz",
    "descricao": "“Uma festa de criança nunca deveria acabar em quatro horas” Uma sequência de stories que troca o buffet pela festa em casa, com primos e bolo da mãe, e fecha com as 4 diferenças das fotos de aniversário antigas.",
    "numero": 27
   },
   {
    "id": "97",
    "tipo": "aula",
    "nome": "4) Mocinha Economista",
    "descricao": "“Essa mocinha, com mil seguidores, deixou meio milhão de reais passarem. E passou.” Uma sequência de stories que disseca um caso real de marcação desperdiçada no pré-lançamento, sem pixel na página, e o dinheiro que ficou na mesa.",
    "numero": 26
   },
   {
    "id": "96",
    "tipo": "aula",
    "nome": "5) Violência",
    "descricao": "“O problema é que nós nos deixamos levar pelo conceito moderno da caridade.” Uma sequência de stories sobre caridade com coragem, a partir de São Paulo, Santo Antônio, São Nicolau e Joana d’Arc lida por Chesterton.",
    "numero": 25
   },
   {
    "id": "95",
    "tipo": "aula",
    "nome": "6) Liberdade - Redes Sociais",
    "descricao": "“A melhor coisa que fiz na vida foi começar a treinar três, quatro vezes por dia.” Para quem vive ansioso e grudado na tela: por que tatame e estande de tiro devolvem o mundo real e tiram o peso do que acontece on-line.",
    "numero": 24
   },
   {
    "id": "94",
    "tipo": "aula",
    "nome": "7) Dizer que será, antes de ser",
    "descricao": "“Infelizmente, o sucesso é solitário. Se você não estiver pronta pra nada disso, nem comece.” Uma sequência de stories sobre o preço de anunciar um sonho antes de realizá-lo: anos de piada, perguntas maldosas e a solidão de quem insiste.",
    "numero": 23
   },
   {
    "id": "93",
    "tipo": "aula",
    "nome": "8) Eles Mentem",
    "descricao": "“É sempre engraçado, até que deixa de ser. É sempre oba oba, até que alguém toma uma facada.” Uma sequência de stories sobre a briga de políticos no estúdio do Pânico: por que o que parecia piada podia ter terminado em morte.",
    "numero": 22
   },
   {
    "id": "92",
    "tipo": "aula",
    "nome": "9) Bullying",
    "descricao": "“Quando um assediador encontra uma criança confiante, ele recua. Sempre recua.” Stories sobre o ciclo da ameaça: o teste de postura e olhar, os padrões de fraqueza que atraem o agressor e por que o confronto físico é a última etapa.",
    "numero": 21
   },
   {
    "id": "91",
    "tipo": "aula",
    "nome": "10) Dinheiro",
    "descricao": "“O maior erro que existe é você seguir filosofia de vida de YouTuber.” Por que o conselho do influenciador sem filhos não serve para o pai de família: casa, ações, fundos imobiliários e o trabalho que enriquece.",
    "numero": 20
   },
   {
    "id": "90",
    "tipo": "aula",
    "nome": "11) Riqueza",
    "descricao": "“Riqueza não tem nada a ver com entrar no shopping JK e pagar oitocentos reais numa camisa de botão da Hugo Boss” Uma sequência de stories com os cinco elementos que, para o Ícaro, definem riqueza de verdade, e por que nenhum deles é consumo de luxo.",
    "numero": 19
   },
   {
    "id": "89",
    "tipo": "aula",
    "nome": "12) Estoicismo",
    "descricao": "“Estoicismo é penduricalho sobre as questões do universo. Os judeus sentaram e repartiram pães e peixes com o próprio universo.” Stories curtos para quem namora um admirador do estoicismo, com Chesterton, Joana d’Arc e São Paulo como contraponto.",
    "numero": 18
   },
   {
    "id": "88",
    "tipo": "aula",
    "nome": "13) Longo Prazo",
    "descricao": "“Mês que vem farão dois anos que eu treino todo dia. Todo dia. Todo-santo-dia.” Uma sequência de stories contra os desafios de 90 dias: o levantamento terra e o supino que o Ícaro só recuperou depois de dois anos treinando.",
    "numero": 17
   },
   {
    "id": "87",
    "tipo": "aula",
    "nome": "14) Instagram",
    "descricao": "“Eles são produtos, concebidos e desenhados milimetricamente para causarem desejo.” Stories curtos sobre por que comparar sua esposa, seu salário e seus filhos com a vida dos influenciadores arruína a vida real.",
    "numero": 16
   },
   {
    "id": "86",
    "tipo": "aula",
    "nome": "15) Fé",
    "descricao": "“Não. Me desculpem. A vida católica só faz sentido para católicos.” Uma sequência de stories sobre anticoncepcional, divórcio e filhos: por que o Ícaro não cobra de um casal pagão o que só faz sentido dentro da fé.",
    "numero": 15
   },
   {
    "id": "85",
    "tipo": "aula",
    "nome": "16) Peso",
    "descricao": "“Eu nunca fiz dieta! De novo: eu nunca fiz um único dia de dieta.” Stories curtos sobre por que treino de força com Personal pesa mais que dieta restritiva, e como o jogo de longo prazo aguenta as derrapadas.",
    "numero": 14
   },
   {
    "id": "84",
    "tipo": "aula",
    "nome": "17) Casa",
    "descricao": "“O que eu acho cruel é gente rica dizendo como pobre deve investir.” Stories curtos contra o influenciador que compra mansão e manda a dona Sônia ver vídeo de fundo imobiliário em vez de financiar o seu dois quartos.",
    "numero": 13
   },
   {
    "id": "83",
    "tipo": "aula",
    "nome": "18) Rico e Pobre",
    "descricao": "“Eu estava totalmente sem dinheiro, mas isso é totalmente diferente de ter sido pobre.” Uma sequência de stories sobre a diferença entre estar quebrado e ser pobre, contada pela infância do Ícaro, filho de médico que perdeu tudo.",
    "numero": 12
   },
   {
    "id": "82",
    "tipo": "aula",
    "nome": "19) Ser",
    "descricao": "“Eu cheguei aqui para esfregar na cara de quem disse que eu não faria — e, até hoje, lembro deles.” Os quinze anos do Ícaro como piada entre amigos, o “e aí, já ficou rico?” de todo Natal e o que acontece quando você finalmente chega.",
    "numero": 11
   },
   {
    "id": "81",
    "tipo": "aula",
    "nome": "20) Vida",
    "descricao": "“Nos recusamos a aplicar na educação deles qualquer conceito novo o bastante para não ter sido testado pelo tempo.” Stories curtos sobre como o Ícaro cria os filhos: sem telas, dormindo às 19h, na Igreja, fazendo caridade, trabalho manual e cuidando dos irmãos.",
    "numero": 10
   },
   {
    "id": "80",
    "tipo": "aula",
    "nome": "21) Mulher com outro",
    "descricao": "“Pornografia destrói o seu sistema de recompensa. Você, literalmente, sente menos prazer.” Stories sobre o efeito da dopamina em escalada: mais preguiça, mais sono, mais peso e cada vez menos desejo pela própria esposa.",
    "numero": 9
   },
   {
    "id": "79",
    "tipo": "aula",
    "nome": "22) Firmeza",
    "descricao": "“Os maiores canalhas que eu encontrei na vida foram sujeitos inseguros de si mesmos” Uma sequência de stories sobre o homem que precisa de elogio: por que isso denuncia caráter fraco e como perceber cedo, no sócio ou no marido.",
    "numero": 8
   },
   {
    "id": "78",
    "tipo": "aula",
    "nome": "23) Pornografia",
    "descricao": "“Qual é o maior perigo? Ela fazer a transição dos livros para a pornografia em tela, nos sites pornográficos.” A resposta direta à seguidora: por que o livro erótico não age como o pornô de tela no corpo da mulher, e onde mora o risco real.",
    "numero": 7
   },
   {
    "id": "77",
    "tipo": "aula",
    "nome": "24) Fome",
    "descricao": "“Os mais pobres não acumulam riqueza, porque a estrutura do trabalho que resta a eles não permite acúmulo de capital.” Uma sequência de stories com os cinco motivos que prendem o pobre na corrida dos ratos, de Adam Smith à estrutura tributária brasileira.",
    "numero": 6
   },
   {
    "id": "76",
    "tipo": "aula",
    "nome": "25) Acreditar",
    "descricao": "“Tão bom que, mesmo que não existisse, creria nele com a maior felicidade da minha alma, até o fim da vida.” Stories curtos com a aposta do Ícaro: se for tudo mentira, você ainda viveu um bom casamento, criou filhos na fé e teve uma vida digna.",
    "numero": 5
   },
   {
    "id": "75",
    "tipo": "aula",
    "nome": "26) Garimpo",
    "descricao": "“Quem ganha dinheiro em um garimpo, é quem vende as ferramentas.” Uma sequência de stories sobre a lição do garimpo e da Levi's: por que na Blaze, nas binárias e no day trade lucra quem vende, não quem joga.",
    "numero": 4
   },
   {
    "id": "74",
    "tipo": "aula",
    "nome": "27) Peso",
    "descricao": "“Todos que vendem a ideia de que é possível chegar sem sofrer estão mentindo.” Stories curtos sobre por que a dieta é batalha de todo dia, por que as pessoas chutam o balde e o que custa barato e já muda o corpo.",
    "numero": 3
   },
   {
    "id": "73",
    "tipo": "aula",
    "nome": "28) Sexo",
    "descricao": "“Um homem adulto, jovem e saudável, diante da restrição do sexo, cairá para um dos dois lados” Stories sobre o ciclo da negativa: o marido em espera o dia todo, a mulher que se sente usada e o caminho que termina na pornografia.",
    "numero": 2
   },
   {
    "id": "72",
    "tipo": "aula",
    "nome": "29) Stories Exclusivo APP: 25 e 26 de Abril",
    "descricao": "“Eu fui, durante a maior parte da minha vida, um covarde profissional.” Uma sequência de stories com as quatro atitudes que tiram um homem da covardia e como o próprio Ícaro deixou de ser a Tia Célia.",
    "numero": 1
   }
  ]
 }
];
