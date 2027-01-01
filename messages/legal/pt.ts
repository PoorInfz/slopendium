import type { LegalTexts } from "./en";

export const pt: LegalTexts = {
  updated: "Última atualização: {date}",
  owner: {
    named: "**{name}** cuida do {app} e é responsável pelos seus dados. Você pode falar com essa pessoa pela [página de contato](/contact).",
    unnamed: "As pessoas que cuidam do {app} são responsáveis pelos seus dados. Você pode falar com elas pela [página de contato](/contact).",
  },
  privacy: {
    title: "Privacidade",
    intro: "O que o {app} sabe sobre você, para que serve e como apagar.",
    sections: [
      { title: "Quem é responsável", body: "{owner}" },
      {
        title: "O que guardamos",
        body: `- **Sua conta:** nome de usuário, e-mail, data de cadastro e sua senha criptografada. Ninguém consegue lê-la, nem nós. Se você entrar com GitHub ou GitLab, também guardamos seu identificador lá e o endereço da sua foto de perfil.
- **O que você decide compartilhar:** perfil, conta do X, links, jogos, imagens, ideias, votos, avaliações e mensagens.
- **O que você joga com a sessão iniciada:** quais jogos abriu, o primeiro e o último dia, e em quantos dias diferentes. Serve para o ranking dos jogos aos quais mais gente volta, que só mostra totais.
- **Seu endereço IP:** por cerca de um dia, para barrar quem tenta adivinhar senhas, faz spam ou infla as partidas.

Você pode navegar sem conta. Nesse caso contamos a partida, mas não quem você é.`,
      },
      {
        title: "O que todo mundo vê",
        body: "Seu nome de usuário, seu perfil e tudo o que você publica. Seu e-mail só é visto por você e por quem administra o site. Seus votos só aparecem somados.",
      },
      {
        title: "O que não fazemos",
        body: "Não vendemos seus dados, não mostramos anúncios, não usamos serviços de análise e não tomamos decisões automáticas sobre você.",
      },
      {
        title: "Por que podemos usá-los",
        body: `- **Para prestar o serviço que você pediu:** sua conta e o que você publica.
- **Pelo nosso interesse legítimo em manter o site seguro e útil:** endereços IP, denúncias e contagem de partidas. Você pode se opor escrevendo para nós.`,
      },
      {
        title: "Quem mais participa",
        body: `- **Cloudflare** entrega e protege o site, então todo o tráfego passa por ela, inclusive seu endereço IP. É uma empresa dos Estados Unidos e pode tratar dados fora do Espaço Econômico Europeu conforme seu acordo de tratamento de dados.
- **A empresa que hospeda o servidor**, onde ficam o banco de dados e as imagens.
- **GitHub e GitLab**, só se você entrar com eles. Também pedimos a eles dados públicos dos repositórios com link aqui, sem enviar nada sobre você.
- **Roblox e Steam**, nos jogos daqui que também estão lá. Nosso servidor pede os números públicos deles, sem enviar nada sobre você.
- **Outros sites:** algumas descrições e fotos de perfil carregam imagens de outros servidores, que verão seu endereço IP. Os jogos abrem nos sites de quem os criou, com regras próprias.

Também entregaremos dados se a lei exigir.`,
      },
      {
        title: "Cookies",
        body: `Só os que o site precisa para funcionar. Por isso não há aviso:

- \`sl_session\`: mantém sua sessão aberta, por 30 dias.
- \`sl_lang\` e \`sl_theme\`: lembram seu idioma e o modo claro ou escuro, por um ano.
- Ao entrar com GitHub ou GitLab, um temporário que dura 10 minutos.

A Cloudflare pode adicionar seus próprios cookies de segurança.`,
      },
      {
        title: "Por quanto tempo guardamos",
        body: `Até você apagar. Nos [ajustes da sua conta](/settings) você pode excluí-la por inteiro, com perfil, jogos, imagens, ideias, votos, avaliações e mensagens. As mensagens que têm respostas ficam no lugar, mas vazias e sem assinatura.

O que foi apagado pode continuar nas nossas cópias de segurança por cerca de duas semanas.`,
      },
      {
        title: "Seus direitos",
        body: `Você pode pedir uma cópia dos seus dados, corrigi-los, apagá-los, levá-los para outro lugar, ou limitar o uso deles ou se opor a ele. Muito disso você faz na sua conta. Para o resto, use a [página de contato](/contact). Responderemos em até um mês.

Se achar que tratamos mal seus dados, você pode reclamar à autoridade de proteção de dados do seu país. Na Espanha é a [AEPD](https://www.aepd.es).`,
      },
      { title: "Idade mínima", body: "Para criar uma conta é preciso ter pelo menos 16 anos." },
      { title: "Mudanças", body: "Se mudarmos algo importante, avisaremos no site antes de começar a valer." },
    ],
  },
  rules: {
    title: "Regras",
    intro: "Em resumo: envie o que é seu, conte a verdade sobre isso e trate bem as pessoas.",
    sections: [
      {
        title: "O que você pode enviar",
        body: `Jogos feitos com ajuda de IA, prontos ou não, e ideias para fazê-los. Não precisam ser de código aberto.

Eles têm que ser seus, ou você precisa da permissão de quem os fez. Isso inclui o código, a arte, a música e as marcas que você usar.`,
      },
      {
        title: "O que não é permitido",
        body: `- Conteúdo ilegal e qualquer conteúdo sexual com menores.
- Conteúdo sexual explícito.
- Ódio, ameaças, assédio ou dados privados de outras pessoas.
- Programas maliciosos, golpes ou links que levam a um lugar diferente do que dizem.
- Fingir ser outra pessoa ou apresentar como seu o trabalho de outra.
- Spam, ou usar várias contas para inflar votos ou partidas.`,
      },
      {
        title: "Jogos com cripto",
        body: `Se seu jogo usa tokens, NFTs ou uma carteira, diga isso ao enviá-lo e responda às perguntas com a verdade. Esconder isso é motivo para retirá-lo.

O nível de risco é calculado com o que declara quem envia. O {app} não verifica e isso não é um conselho financeiro. Não coloque dinheiro que você não possa perder.`,
      },
      {
        title: "Seu trabalho continua sendo seu",
        body: "Publicar aqui não nos dá o seu jogo. Você só nos permite mostrar no {app} o que envia, como textos e imagens, enquanto estiver publicado. A licença que você escolher define o que os outros podem fazer com ele.",
      },
      {
        title: "Os jogos de outras pessoas",
        body: "São de quem os criou e abrem nos próprios sites. Não revisamos o código nem respondemos pelo que acontecer lá. Tome o mesmo cuidado que com qualquer outro link.",
      },
      {
        title: "Denúncias e remoções",
        body: `Se vir algo que descumpre estas regras, use o botão **Denunciar** ao lado. Se alguém enviou seu trabalho sem permissão, escreva pela [página de contato](/contact) com um link para ele e outro para o seu original.

Uma pessoa analisa as denúncias. Podemos ocultar ou remover conteúdo e encerrar contas que descumpram as regras. Se isso acontecer com você e não concordar, escreva para nós: diremos o motivo e vamos rever.`,
      },
      {
        title: "Sua conta",
        body: "É preciso ter pelo menos 16 anos. Cuide da sua senha e não a compartilhe. Você pode excluir sua conta quando quiser nos [ajustes](/settings).",
      },
      {
        title: "O serviço",
        body: `O {app} é gratuito. Fazemos o possível, mas não podemos prometer que sempre funcione nem que nada se perca, então guarde sua própria cópia do que enviar. Nada aqui tira os direitos que a lei garante a você.

Se mudarmos estas regras em algo importante, avisaremos no site antes de começarem a valer.`,
      },
    ],
  },
  contact: {
    title: "Contato",
    intro: "Para perguntas sobre o site, sobre seus dados ou sobre algo que não deveria estar aqui.",
    email: "E-mail",
    x: "No X",
    none: "Quem administra o site ainda não informou como entrar em contato.",
    reportTitle: "Para avisar sobre um jogo ou uma mensagem",
    report: "O mais rápido é o botão Denunciar ao lado.",
    passwordTitle: "Se você esqueceu sua senha",
    password: "Informe seu nome de usuário. Enviaremos um link para escolher outra ao e-mail do seu cadastro.",
  },
};
