# Identidade visual do Fillobby

## 1. Direção vigente

A direção é o **Álbum da galera**, escolhida em dezembro de 2026. Cada pessoa é uma figurinha e cada vaga da partida é um espaço vazio do álbum: completar o lobby é completar a página. Ela substitui o "Lobby em órbita", de fundo escuro com ciano e violeta.

O Fillobby não deve se parecer com um dashboard genérico nem com um e-sport agressivo. A tela mostra primeiro o jogo e as pessoas; administração vem depois.

## 2. Posicionamento

**Ideia central:** _a sala está pronta_.

Fillobby é o ponto de encontro antes do jogo, não uma loja, rede social ou plataforma competitiva. A marca deve parecer:

- coletiva, acolhedora e direta;
- viva, brasileira e bem-humorada, sem parecer infantil;
- ligada a jogos sem usar controles, pixels e troféus como linguagem principal;
- dinâmica na fila e votação, tranquila na organização.

**Público principal:** grupos de amigos que jogam online ou presencialmente, geralmente entre 18 e 35 anos, e querem decidir rápido o que jogar, confirmar participantes e preservar o histórico do grupo.

**Promessa verbal:** “Menos tempo decidindo. Mais tempo jogando.”  
**Assinatura alternativa:** “Todo mundo no mesmo jogo.”

## 3. Conceito visual: Álbum da galera

Blocos grandes de cor chapada, cantos amplos e contorno de adesivo. A personalidade vem das pessoas e das cores, não de brilhos ou efeitos.

### Paleta principal

| Papel              | Claro     | Escuro    | Token              | Uso                                                  |
| ------------------ | --------- | --------- | ------------------ | ---------------------------------------------------- |
| Fundo              | `#FFFFFF` | `#15161E` | `background`       | fundo das telas                                      |
| Bloco              | `#ECEDF3` | `#22242F` | `card`             | agrupamentos, folhas e diálogos                      |
| Texto principal    | `#15161E` | `#FFFFFF` | `foreground`       | títulos e texto                                      |
| Texto secundário   | `#4A4C5A` | `#B9BCCB` | `muted-foreground` | descrições e metadados                               |
| Ação principal     | `#15161E` | `#C9F23D` | `primary`          | uma ação por contexto                                |
| Laranja da partida | `#FF5F26` | `#FF5F26` | `signal`           | bloco da próxima partida e detalhes de marca         |
| Limão              | `#C9F23D` | `#C9F23D` | `highlight`        | destaque sobre fundo escuro, votação aberta, seleção |
| Contorno de campo  | `#777A8C` | `#7D8196` | `input`            | campos e botões secundários                          |

Rosa `#FF8FC0` pertence às figurinhas e entra como token quando for usado.

- Texto sobre laranja ou limão usa sempre tinta `#15161E`. Branco sobre laranja tem só 3,0:1 e não é permitido.
- Laranja não é cor de texto nem de link sobre fundo claro.
- Cores de estado (`status-*`) são semânticas e acompanham sempre um texto.
- Todos os tokens ficam em hexadecimal em `src/styles.css`. O contraste dos pares em uso é verificado por `tests/theme-contrast.test.ts`; um par novo entra no teste junto com o token.

### Superfícies e interação

- Blocos de cor chapada agrupam o conteúdo. Sem sombra em blocos; ela fica reservada ao que flutua, como a navegação do celular.
- Raio de 28 px em blocos e folhas e de 16 px em campos. Botões, abas e navegação são pílulas.
- Alvos de toque têm no mínimo 44 px. Links dentro de uma frase são a exceção.
- Em telas menores que 640 px, os diálogos abrem como folha inferior; acima disso, centralizados.
- A navegação do celular é uma pílula flutuante, com o item ativo em branco.

### Componentes

A base funcional é o **shadcn/ui** adaptado a estes tokens. Componentes não recebem cor fixa em hexadecimal. Os painéis de marca usam a classe `dark` para fixar o tema escuro, em vez de repetir cores. As telas públicas seguem o tema escolhido pela pessoa.

### Tipografia

- **Gabarito** (600 a 800) em títulos e na marca, pelo token `font-display`.
- **Archivo** (400 a 700) em textos, campos e botões.
- **Roboto Mono** apenas em códigos de convite, contadores e pequenos dados técnicos.
- Sem caixa alta em rótulos.

## 4. Direção de logo

Evitar um gamepad genérico. O símbolo recomendado é o **Lobby Ring**: quatro módulos arredondados, como assentos ou avatares, organizados ao redor de um espaço central. O vazio central forma discretamente um triângulo de _play_; uma abertura no anel indica entrada na sala e movimento de fila.

O símbolo deve funcionar em uma cor, em 16 px e sem detalhes internos. Versão principal: tinta `#15161E` sobre branco, com versão invertida para o tema escuro. Para o wordmark, explorar um encaixe sutil entre o final de “Fill” e o início de “lobby”, reforçando que fila e lobby viram uma única experiência. Não usar joystick, mascote agressivo, raio ou tipografia inspirada em fliperama. Enquanto o arquivo definitivo não existir, pontos de marca devem exibir apenas o nome Fillobby; não criar símbolo provisório nem reaproveitar um ícone genérico.

Entregáveis futuros: símbolo, composição horizontal, versão monocromática, favicon, área de respiro e regras para fundos.

## 5. Aplicação no produto

### Sistema visual

- O tema claro é o padrão e o escuro é equivalente; a pessoa alterna quando quiser.
- Cada tela responde a uma pergunta e tem uma ação principal. Ações administrativas ficam em segundo plano.
- As pessoas são o elemento recorrente: grupos, votos e prontidão mostram figurinhas.
- O estado aparece no rosto da figurinha (cochilando: não confirmou; olho aberto: pronto) e sempre também em texto.
- A partida que ainda não começou é uma página de álbum: classe `album-page` sobre `signal`, com uma vaga por jogador, até 8 desenhadas. Depois de iniciada, ela usa o bloco comum.
- Na aba Partidas, vem primeiro a partida que espera algo da pessoa e por último a que já está em andamento. O botão de entrar ou confirmar fica logo após o nome do jogo e a situação, antes dos jogadores, e não muda de lugar depois do toque. A ordem não muda enquanto a aba está aberta, para o botão de outra partida não entrar debaixo do dedo.
- No celular, aviso de e-mail, cabeçalho do grupo e abas ficam compactos: o nome do jogo, em até duas linhas, e a ação da vez aparecem sem rolar a partir de 320×568. Em celular com até 42rem (672 px) de altura, a variante `short` reduz espaços e títulos e deixa a descrição do grupo só para leitor de tela.
- Os recuos de recorte e barra de gestos usam os tokens `--safe-top`, `--safe-right`, `--safe-bottom` e `--safe-left`.
- A votação aberta é um bloco limão, classe `voting-page` sobre `highlight`, no topo da fila. Cada jogo aparece uma vez, com o voto no próprio item e em ordem fixa; a liderança é uma etiqueta e uma barra, não a posição.
- Preferir ícones Lucide funcionais.

### Páginas prioritárias

1. **Landing:** contar a história “sugerir, decidir, reunir, jogar” com figurinhas e uma página de álbum quase completa, não um dashboard vazio. A partida de exemplo (`LobbyExample`) tem sempre uma vaga para quem está lendo.
2. **Grupo/fila:** tornar o estado atual e a próxima ação imediatamente visíveis. Este é o coração visual do produto.
3. **Autenticação:** levar do convite ao lobby com o menor número de passos. A mesma página do álbum acompanha o formulário: em faixa no celular (`LobbyStrip`), inteira no desktop.
4. **Lista de grupos:** diferenciar grupos por figurinhas, participantes recentes e última atividade, em vez de repetir o mesmo ícone.
5. **Catálogo:** priorizar capas e descoberta, mantendo autoria e administração em segundo plano.

## 6. Movimento, imagem e voz

O movimento marca mudanças que importam: voto, prontidão, todos prontos e resultado. Duração entre 160 e 300 ms, animando só `transform` e `opacity`, sem repetição contínua dentro do app. A figurinha "cola" em 280 ms. Com `prefers-reduced-motion`, o estado muda sem deslocamento; `src/styles.css` aplica essa regra a todas as animações CSS.

Fotografia, se usada, deve mostrar amigos no momento anterior ou posterior à partida, com luz doméstica e enquadramento documental. As 12 figurinhas são pessoas originais do universo gamer, geek e pop, com traço, contorno branco e paleta comuns; não copiar personagens de terceiros. Os desenhos ficam em `public/stickers/`, com o mesmo nome do valor na API, e aparecem por `PersonAvatar`; quem envia foto vê a foto no lugar da figurinha. A voz é breve, amistosa e orientada à ação: “A galera está pronta” funciona melhor que “Status alterado com sucesso”.

### Como o Fillobby conversa

A referência de conexão com a pessoa é o Duolingo: gente reconhecível, cor com função e resposta imediata. O que vale aqui, sempre pensado primeiro para o celular (360–390 px, polegar, uma ação principal por tela):

1. **Uma pessoa fala, não o sistema.** O Suporte (figurinha de fone) é a voz do app nos estados vazios e nas perguntas, por `StickerSays`. É sempre a mesma pessoa; as outras figurinhas representam quem usa o app.
2. **Todo vazio tem saída.** A mensagem diz o que falta e o botão ao lado resolve ali mesmo ou, em Partidas, abre a aba Fila, sem sair do grupo.
3. **Reação proporcional.** Voto e prontidão reagem no próprio item; a comemoração acontece quando todos os participantes, no mínimo dois, ficam prontos, mesmo que ainda haja vaga: as figurinhas pulam juntas por 300 ms, uma única vez, e só para quem estava com a tela aberta e viu alguém faltar. Nada de janelas de recompensa em sequência.
4. **Sem culpa.** Não há sequência diária, cobrança por ausência nem figurinha triste para pressionar. O personagem dorme e convida, nunca acusa.
5. **Cor tem significado.** Limão é ação e o que está acontecendo agora; se enfeita, sai.
6. **Humor na borda, clareza no centro.** A brincadeira fica na fala; botão, erro e regra são literais. Em erro, não há piada.

Antes de aprovar uma tela, procurar estes sinais de desenho sem autor: gradiente ou brilho decorativo; tudo dentro de cartão, com o mesmo raio e o mesmo peso; ícone genérico em caixinha acima do título; selo ou texto em maiúsculas que não informa; frase que serviria a qualquer produto; texto que explica o óbvio; estado vazio, de erro ou de espera esquecido. A pergunta final é: trocando o nome, esta tela serviria a outro app? Se sim, falta decisão.

Fontes: [linguagem de formas](https://blog.duolingo.com/shape-language-duolingos-art-style/) e [revisão das abas](https://blog.duolingo.com/core-tabs-redesign/) do Duolingo; [entrevista à Apple](https://developer.apple.com/news/?id=jhkvppla); [estudo sobre mau uso da gamificação](https://arxiv.org/abs/2203.16175); [60 sinais de slop](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design); [Spot the slop](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c); discussão no [Hacker News](https://news.ycombinator.com/item?id=47864393).

## 7. Plano de execução

1. Base visual: tokens, fontes, componentes e navegação.
2. Figurinhas: desenhos, escolha no perfil e campo na API.
3. Piloto: lobby do grupo.
4. Votação em uma lista só.
5. Entrada: convite, cadastro e landing.
6. Sugestão de jogo sem beco sem saída.
7. Álbum do grupo e "Jogar de novo".
8. Grupos, catálogo, perfil e textos.

Depois da entrega 4, validar com um grupo real antes de seguir.

## 8. Critérios de sucesso

- A marca continua reconhecível sem capas de jogos ou ícones temáticos.
- Fila, voto, prontidão e partida têm hierarquia distinta e consistente.
- A principal ação de cada tela é identificada rapidamente.
- Os temas claro e escuro preservam a mesma personalidade e o mesmo contraste.
- Ninguém aparece com ícone genérico.

## 9. Decisões

1. O tema claro é o padrão; o usuário pode alternar para o escuro conforme sua preferência
2. O tom da marca pode ser mais descontraído (“a galera”, “bora jogar”, etc)
3. O Fillobby deve, no futuro, permitir identidade própria por grupo (capa/cor)

## 10. Estado da implementação

A entrega 1 (base visual) está implementada. Ainda pertencem à direção anterior e mudam nas próximas entregas:

- os ícones genéricos no lugar das pessoas, na entrega 2;
- a hierarquia do cabeçalho, da fila e das partidas do grupo, nas entregas 3 e 4.
