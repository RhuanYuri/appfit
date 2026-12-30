# Fontes de Dados de Exercícios e Análise de Licenças

## 1. Pesquisa das Principais Bases Abertas

| Fonte | Conteúdo | Licença | Viabilidade de Reutilização | Decisão |
| :--- | :--- | :--- | :--- | :--- |
| **Free Exercise DB** (`yuhonas/free-exercise-db`) | 897 exercícios estruturados em JSON (nome, nível, equipamento, músculos primários/secundários, categoria, instruções passo a passo) | **The Unlicense** (Domínio Público) para o dataset JSON; imagens exigem verificação individual | **Totalmente viável** para estrutura taxonômica e adaptação/tradução para PT-BR sem restrições de copyleft | **Selecionada como referência taxonômica primária** |
| **wger Workout Manager** (`wger-project/wger`) | Base multilíngue com API REST v2, categorias e ilustrações | Código **AGPL-3.0-or-later**; dados/imagens dual-licenciados **CC-BY-SA** | Uso da base de dados sob CC-BY-SA exige atribuição e compartilhamento sob mesma licença (ShareAlike) para derivados das descrições/imagens | **Consultada como referência conceitual**; não copiada diretamente para evitar restrições ShareAlike/AGPL |
| **ExerciseDB** (RapidAPI / AscendAPI / ExerciseDB.io) | >1.300 a 11.000 exercícios com GIFs | **Comercial / Proprietária** (planos pagos ou licença comercial avulsa; wrappers AGPL não liberam os GIFs) | Incompatível com uso livre sem aquisição de licença comercial | **Descartada** para redistribuição direta |

## 2. Estratégia Adotada no PulsoFit

1. **Biblioteca Curada em Português Brasileiro (PT-BR)**:
   - Utilizamos a taxonomia aberta do **Free Exercise DB (The Unlicense)** como referência estrutural de grupos musculares, equipamentos e mecânicas de movimento.
   - Redigimos descrições, instruções de execução seguras e sinônimos populares no Brasil (ex.: *"Supino Reto com Barra"*, *"Agachamento Livre"*, *"Puxada Frontal"*), cobrindo todas as **14 categorias** exigidas:
     - Peito, Costas, Bíceps, Tríceps, Ombros, Quadríceps, Posteriores de Coxa, Glúteos, Panturrilhas, Abdômen, Cardio, Mobilidade, Alongamento e Exercícios Funcionais.
2. **Ilustrações Demonstrativas Seguras**:
   - Para evitar dependência de imagens com direitos autorais incertos ou links externos quebráveis offline, o pacote `@pulsofit/ui` e os apps incluem **diagramas anatômicos SVG vetoriais próprios** (licença do projeto) que destacam o grupo muscular principal e secundário de cada exercício, funcionando 100% offline tanto no Web quanto no Mobile, além de suporte opcional a `media_url` caso o usuário ou administrador adicione mídia licenciada.
3. **Seed Idempotente**:
   - Cada exercício padrão possui um `slug` estável (ex.: `supino-reto-barra`) usado com `ON CONFLICT (slug) DO UPDATE` na seed (`apps/api/src/db/seeds/exercises.seed.ts`), permitindo reexecução segura sem duplicatas.
