# Lets Cozinha

![Lets Cozinha](./public/logo-texto.png)

Site de receitas culinárias ([letscozinha.com.br](https://www.letscozinha.com.br))
construído com Next.js. O conteúdo gratuito (receitas e categorias) atrai
visitantes e os converte em compradores de e-books.

> 🤖 **Agentes de IA**: leia as regras de desenvolvimento e documentação em
> [CLAUDE.md](./CLAUDE.md).

---

## 🚀 Como Rodar

### Pré-requisitos

- Node.js 26
- [pnpm](https://pnpm.io/)

### Instalação e Desenvolvimento

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

### Scripts

| Script                  | Descrição                                        |
| ----------------------- | ------------------------------------------------ |
| `pnpm dev`              | Servidor de desenvolvimento                      |
| `pnpm build`            | Build de produção                                |
| `pnpm start`            | Servidor de produção                             |
| `pnpm lint`             | Lint                                             |
| `pnpm test`             | Testes unitários (jest, `tests/unit`)            |
| `pnpm analyze`          | Build com análise de bundle                      |
| `pnpm index-now`        | Submete as URLs do sitemap publicado ao IndexNow |
| `pnpm print-recipe`     | Imprime uma receita do CMS no terminal           |
| `pnpm deploy:cms-admin` | Publica o MCP de admin no naturali               |

### Variáveis de Ambiente

| Variável                 | Descrição                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| `NATURALI_PROJECT_ID`    | Projeto do naturali com o conteúdo                                                                  |
| `NATURALI_API_KEY`       | Chave de API desse projeto                                                                          |
| `VERCEL_ANALYTICS_TOKEN` | Opcional: token da Vercel, com acesso só ao time do site, para a seção "Receitas Populares" da home |

A chave do naturali usa a política `Read only` mais uma com `embeddings:CreateEmbeddings`, exigida pela busca por significado.

## 🏗️ Arquitetura

- **Next.js (Pages Router)** com **React** e **TypeScript**
- **Tailwind CSS** com tema centralizado (design tokens em `globals.css`)
- **naturali** - CMS (`src/cms/naturali.ts`): cada conteúdo é um documento em `/receitas`, `/categorias`, `/ebooks` ou `/paginas`, com o corpo em Markdown e os campos em `metadata`; a busca e as recomendações também saem dele
  - **Busca** (`src/cms/recipeSearch.ts`): "sem X" exclui receitas que citam o ingrediente; glúten, lactose, ovo e outros alergênicos exigem que a receita declare que não os tem; "jantar", "leve" e "dias frios" usam as categorias, então uma receita mal categorizada não aparece nelas; resultados pouco parecidos são cortados
- **MCP de admin** - cadastro de receitas no naturali em conversa com um assistente de IA (`cms-admin/`, descrito abaixo)
- **Listmonk** - newsletter, via rota interna `/api/subscribe`
- **Layout compartilhado** - `_app.tsx` renderiza header, footer e o `LayoutAside` quando a página retorna `asideData` em `getStaticProps`

```
src/
├── pages/                # Pages Router
│   ├── _app.tsx          # Layout: header, aside e footer
│   ├── api/              # Rotas internas (subscribe, content-changed, feed)
│   ├── receitas/         # Lista e página de receita
│   ├── categorias/       # Lista e página de categoria
│   └── ebooks/           # Catálogo e página de vendas
├── cms/                  # Acesso ao conteúdo no naturali
├── components/           # Componentes reutilizáveis
└── methods/              # Helpers compartilhados
cms-admin/                # MCP de admin: função e template do naturali
└── ebook-pdf/            # Gerador do PDF dos e-books (imagem Docker)
```

### MCP de Admin

As receitas do naturali são cadastradas em conversa com um assistente de IA que
aceite servidores MCP com login, como o Claude, por um servidor hospedado no
próprio naturali. Para conectar, adicione a URL dele (saída `McpUrl` do deploy)
como conector personalizado no assistente e entre com o código enviado ao seu
e-mail.

Só entra quem está cadastrado: cada pessoa é um _actor_ do projeto no naturali
com `external_id` igual a `email:<endereço>`. Apagar o _actor_ retira o acesso.

- **Rascunho antes de publicar**: `criar-receita` grava com `rascunho: true`, que o site ignora. `publicar-receita` recusa uma receita sem descrição, resumo, categoria, foto, lista de ingredientes ou passos que o site consiga ler
- **Tempos e rendimento**: ficam em `metadata` (`tempo_preparo_min`, `tempo_cozimento_min`, em minutos, e `rendimento`), aparecem na página e vão para os dados estruturados. Sem `rendimento`, vale o que estiver escrito no texto da receita
- **Validação**: `validar-receita` grava `validada_em` depois que uma pessoa confere a receita; `listar-receitas` com `validada: false` traz as que faltam. Mudar nome, texto, categorias, tempos ou rendimento desfaz a marca. O site não a usa
- **Conferência**: `proxima-receita-para-conferir` traz uma receita pendente por vez, das mais urgentes às menos, com as sugestões de `metadata.sugestoes` (`alerta`, `ingredientes`, `tempo_cozimento`, `rendimento`). O site não as mostra; cada uma sai quando a receita ganha o dado, e todas saem ao validar. Texto com `(?)`, a marca de quantidade desconhecida, é recusado
- **Nada é apagado**: `despublicar-receita` devolve a receita a rascunho, e o naturali guarda as versões anteriores
- **Fotos**: `preparar-envio-de-fotos` cria um link de `/enviar-fotos`, onde a pessoa escolhe as fotos; o navegador as reduz e envia direto ao naturali. O site as serve em `/fotos/<id>.jpg`
- **E-books**: `gerar-ebook` desenha o PDF com as receitas como estão no naturali, inclusive as exclusivas, sobe a `versao` e devolve um link para baixá-lo; `baixar-ebook` cria outro link sem gerar de novo. O comprador recebe o PDF pela Hotmart, onde o arquivo novo é enviado à mão. O site só o entrega em `/api/ebooks/<slug>/download` com um link de 24 horas, que ele assina com um segredo derivado de `NATURALI_API_KEY` e só cria a pedido do naturali; trocar a chave invalida os links em aberto. O conteúdo fica em `metadata.secoes`, na ordem (`receita`, `capitulo` ou `texto`), e a divulgação do fim, em `metadata.ebooks_recomendados`; a ferramenta recebe os dois quando mudam. A página "Sobre Mim" sai de `ebook_sobre_mim` e `ebook_foto`, em `metadata` de `/paginas/lets`
- **Acesso**: a função só grava em `/receitas`, `/ebooks` e `/fotos`
- **Desempenho**: `ver-desempenho`, `receitas-mais-vistas` e `desempenho-dos-ebooks` leem o Vercel Web Analytics, medido desde 26/12/2026. A chave da Vercel é um segredo do naturali, usado só pela ferramenta `consultar-vercel`, que não está no servidor MCP. Mostram cliques em comprar, não vendas, que ficam na Hotmart
- **Atualização do site**: o gatilho `atualizar-site` avisa `/api/content-changed` a cada mudança de conteúdo, e o site regenera as páginas afetadas. O naturali assina a chamada, e o site só exige `NATURALI_PROJECT_ID` para conferi-la. Sem aviso, a página de receita vale sete dias, porque cada geração faz duas buscas no naturali; as receitas parecidas e o e-book recomendado podem levar esse tempo para refletir uma mudança em outro conteúdo.

O PDF é desenhado por uma segunda função, `ebook-pdf`, em imagem Docker
(`cms-admin/ebook-pdf/`), porque usa bibliotecas nativas. Ela tem dependências
próprias e só alcança a API do naturali: as fotos do CDN chegam pela ferramenta
`baixar-foto`, e as fontes e o logo vão na imagem. O PDF é um arquivo do naturali
(`metadata.pdf_arquivo`), e as fotos são reduzidas para ele caber nos 4,5 MB que uma
função da Vercel entrega.

`cms-admin/index.ts` tem as regras e `cms-admin/template.yaml` declara a função,
as ferramentas, as permissões e o servidor. Para publicar uma mudança, com o Docker
ligado:

```bash
NATURALI_TOKEN=... pnpm deploy:cms-admin --project-id proj_... --formation-id form_...
```

A chave da Vercel (Account Settings → Tokens, com acesso só ao time do site) é
enviada na primeira publicação e quando for trocada; nas demais, o naturali
mantém a que tem:

```bash
NATURALI_TOKEN=... pnpm deploy:cms-admin --project-id proj_... --formation-id form_... \
  --parameters '{"VercelToken":"..."}'
```

---

## 🎯 Objetivo Principal

**Vender e-books culinários** através de conteúdo gratuito e conversões
estratégicas. Toda decisão de design e produto usa este objetivo como
critério de desempate.

---

## 🧠 Laws of UX (Obrigatórias)

### Conversão

- **Jakob's Law**: Interface familiar (padrões web conhecidos)
- **Hick's Law**: Máximo 5 opções por decisão para acelerar escolhas
- **Miller's Law**: Máximo 7 itens por grupo/menu
- **Fitts's Law**: CTAs grandes (44px+) próximos ao conteúdo relevante
- **Serial Position**: E-books principais no início e fim das listas

### Performance Cognitiva

- **Cognitive Load**: Uma ação principal por página, reduzir esforço mental
- **Chunking**: Agrupar informações relacionadas (receitas por categoria)
- **Choice Overload**: Máximo 3-4 e-books em destaque na home

### Experiência

- **Peak-End Rule**: Hero impactante + CTA final forte
- **Von Restorff Effect**: E-books destacados visualmente
- **Aesthetic-Usability**: Design belo = percepção de usabilidade

---

## 📱 Estrutura Base

### **Desktop (`lg`: 1024px+)**

```
┌───────────────────────────────────────┐
│              HEADER                   │ ← Fora do <main>
├───────────────────────────────────────┤
│ <main>                                │
│ ┌───────────────────────────────────┐ │
│ │             HERO                  │ |
│ │       (quando aplicável)          │ │
│ ├───────────────────────────────────┤ │
│ │ ┌─────────────┬─────────────────┐ │ │
│ │ │   CONTENT   │     ASIDE       │ | │
│ │ │   (70%)     │    (30%)        │ | │
│ │ │ (Conteúdo)  │  (Conversão)    │ | │
│ │ └─────────────┴─────────────────┘ | │
│ └───────────────────────────────────┘ │
│ </main>                               │
├───────────────────────────────────────┤
│              FOOTER                   │ ← Fora do <main>
└───────────────────────────────────────┘
```

### **Mobile (`sm` e menor: <768px)**

```
┌───────────────────────────────────────┐
│         HEADER (compacto)             │ ← Fora do <main>
├───────────────────────────────────────┤
│ <main>                                │
│ ┌───────────────────────────────────┐ │
│ │        HERO (full-width)          │ |
│ │      (quando aplicável)           │ │
│ ├───────────────────────────────────┤ │
│ │          CONTENT                  │ │
│ │        (100% width)               │ │
│ │                                   │ │
│ │ • Seções integradas:              │ │
│ │   - Ingredientes e preparo        │ │
│ │   - Compartilhamento social       │ │
│ │   - CTAs de conversão             │ │
│ ├───────────────────────────────────┤ │
│ │           ASIDE                   │ │
│ │      (empilhado abaixo)           │ │
│ │                                   │ │
│ │ • E-book contextual               │ │
│ │ • Quem é a Lets                   │ │
│ │ • Categorias                      │ │
│ └───────────────────────────────────┘ │
│ </main>                               │
├───────────────────────────────────────┤
│      FOOTER (coluna única)            │ ← Fora do <main>
└───────────────────────────────────────┘
```

**Responsivo**: Mobile-first com breakpoints Tailwind padrão: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px), `2xl` (1536px)

### Padrões Mobile-First

- **Sticky Search**: Input de busca fica fixo no topo quando focado, com
  scroll automático para o topo (apenas mobile)
- **Compact Cards**: Variant `compact` para cards menores em 2 colunas no mobile
- **Grid Responsivo**: `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`
- **Progressive Enhancement**: Desktop adiciona features, mobile é a base
- **Touch-First**: Áreas de toque mínimas de 44px em todos os elementos interativos

---

## 🏠 Páginas Principais

### 1. **Home (`/`)**

**Objetivo**: Converter visitantes em compradores de e-books

- **Hero**: E-book principal (título, promessa, preço e CTA grande). O da época vem
  primeiro, e o de outra época por último (`src/methods/sortEbooksBySeason.ts`)
- **Content**, nesta ordem: receitas favoritas, até 3 e-books além do que está no
  hero (Choice Overload), receitas populares (prova social) e chamada final para
  todos os e-books (Peak-End Rule)

### 2. **Receitas (`/receitas`)**

**Objetivo**: Engajar usuários e converter sutilmente

- **Search sticky** no topo (mobile), resultados imediatos - Cognitive Load
- **Cards compactos** em grid responsivo (2 → 5 colunas)
- **Category badges** destacados nos cards - Von Restorff Effect

### 3. **Receita (`/receitas/:slug`)**

**Objetivo**: Entregar valor e converter no timing certo

#### Receitas Completas (Padrão)

A largura toda é da receita, sem aside. Ordem do conteúdo:

1. **O prato na primeira tela** (`RecipeHeader`): título, descrição em duas
   linhas no mobile ("Ler mais" abre o resto), foto e resumo (`RecipeFacts`).
   No desktop, a foto fica ao lado do texto
2. **A receita** (`RecipeInstructions`): ingredientes marcáveis, fixos ao lado do
   preparo no desktop, passos em letra maior e opção de manter a tela ligada
3. **Conversão principal** (`RecipeEbookOffer`): o e-book recomendado logo após
   o preparo, com receitas que só ele traz completas e o preço no botão
4. **Retenção**: receitas similares em cards `compact`
5. **Reciprocidade**: compartilhamento social
6. **Créditos**: autoria, datas, categorias e Instagram. A newsletter é a do
   footer, para não repetir

#### Receitas Exclusivas (`mostrar_ebook` definido)

- **Preview limitado**: Apenas 2 parágrafos do modo de preparo, com gradiente
  de fade-out no segundo - Curiosity Gap
- **CTA no topo**: link para o e-book, com preço, logo após a foto
- **Single CTA**: Foco total na conversão do e-book específico, zero distrações
- **Scarcity Principle**: Preview limitado cria sensação de exclusividade

**Copy**: concreta. Diz o que o e-book traz e quanto custa, em tom elegante e
sem linguagem vendedora.

### 4. **Categorias (`/categorias`)**

**Objetivo**: Navegação eficiente por tipos de receita

- Grid de categorias com contador de receitas
- Sem Aside nesta página

### 5. **Categoria (`/categorias/:slug`)**

**Objetivo**: Listar receitas da categoria específica

- Breadcrumb + título e descrição curta da categoria (sem hero)
- Todas as receitas da categoria em uma página, com variant `compact`

### 6. **E-books (`/ebooks`)**

**Objetivo**: Maximizar vendas com página comercial

- Grid comercial de e-books + newsletter específica para e-books

### 7. **E-book (`/ebooks/:slug`)**

**Objetivo**: Converter em compra com página de vendas completa

Estratégia de conversão em 3 momentos:

1. **Hero** com valor imediato: capa, preço e CTA na primeira tela, seguidos
   da descrição
2. **Benefícios detalhados** para convencimento (campo `pagina_website`)
3. **CTA final com reforço visual** (imagem repetida + copy persuasivo) -
   Peak-End Rule e Mere Exposure Effect

- **Aside minimal** - Cognitive Load: foco em uma ação (comprar)
- **Structured Data**: Product schema completo para SEO

### 📌 Aside Padrão (30% desktop)

Todos os asides usam o componente `LayoutAside` configurável, permitindo
ativar/desativar seções por rota: a página declara `Pagina.asideSections`
(`false` esconde o aside):

- **E-book em destaque**: Conversão principal (`featuredEbook`)
- **Quem é a Lets Cozinha**: Credibilidade da marca (`whoIsLets`)
- **Categorias**: As 7 com mais receitas e link para todas (`categories`)
- **Newsletter personalizada**: Quando especificada (`newsletter`)

**Exceções**:

- **Receita (`/receitas/:slug`)**: Não possui Aside; o e-book vem após o preparo
- **Categorias (`/categorias`)**: Não possui Aside
- **E-books (`/ebooks`)**: Newsletter específica, sem featured ebook
- **E-book (`/ebooks/:slug`)**: Aside minimal (apenas Conheça a Lets)

---

## 📄 Páginas Complementares

- `/conheca-a-lets` - Sobre a autora (credibilidade)
- `/contato` - Suporte e confiança
- `/politica-de-privacidade` - Legal
- `/termos-de-uso` - Legal

---

## 📊 Medição

O Vercel Web Analytics mede sem cookies e precisa estar ativado no projeto da
Vercel; os eventos dependem do plano. Eles ficam em `src/methods/trackEvent.ts`:

- `clique_ebook`: clique que leva à página de um e-book, com a posição e a página
- `clique_comprar`: clique que abre o checkout

---

## 🔎 SEO, AEO e GEO

Buscadores e assistentes de IA trazem os leitores que compram e-books.

- **Dados estruturados** (`src/methods/get*Schema.ts`): descrevem só o que a
  página mostra. Campo que o CMS não tem fica de fora, nunca é estimado. O
  rendimento vem da linha "Rendimento: ..." da receita.
- **Conteúdo pago**: tudo que `getStaticProps` devolve vai para o HTML público.
  PDF de e-book e texto de receita exclusiva saem das props por
  `src/methods/publicContent.ts`, que também serve ao JSON-LD e ao Markdown.
- **Markdown**: `/receitas.md`, `/receitas/<slug>.md` e equivalentes de
  categorias e e-books, listados em `public/llms.txt`. São rewrites de
  `next.config.mjs` para `/api/md`, com `canonical` para a página HTML.
- **Falha do CMS** (`src/methods/pageFailure.ts` e `httpCache.ts`): páginas
  estáticas mantêm a última versão boa; sitemap, feed, Markdown e `/receitas`
  respondem 503. Nunca 404, nem lista vazia com 200.
- **Paginação**: `/receitas?page=N` usa links e tem canonical próprio; resultado
  de busca tem `noindex` e fica sem canonical.
