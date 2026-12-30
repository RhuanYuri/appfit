# Fontes de Dados das Academias Selfit (São Luís — MA)

## 1. Análise de Fontes e Licenciamento

| Fonte | Disponibilidade | Cobertura em São Luís/MA | Licenciamento e Uso | Observações |
| :--- | :--- | :--- | :--- | :--- |
| **Site Oficial Selfit Academias** (`selfitacademias.com.br/unidades` e `sitemap.xml`) | Páginas institucionais públicas com metadados estruturados por unidade; **não há API pública oficial documentada** | **26 unidades** oficiais listadas no sitemap estadual | Dados factuais públicos (nome da unidade, endereço comercial, bairro, horários de funcionamento). Não redistribuímos imagens proprietárias ou planos comerciais | Fonte primária para nomes oficiais, endereços, bairros e horários |
| **OpenStreetMap (Overpass API / Nominatim)** | API pública aberta (`overpass-api.de`, `nominatim.openstreetmap.org`) | 16 elementos georreferenciados (`brand:wikidata=Q100274066`) em São Luís | **ODbL 1.0** — reutilização permitida mediante atribuição `© OpenStreetMap contributors` | Usada para validação cruzada de coordenadas geográficas |
| **MapLibre GL / Leaflet / OpenStreetMap Tiles** | Bibliotecas BSD-2/BSD-3 open-source | Renderização global | **Leaflet (BSD-2)** e **MapLibre (BSD-3)** são livres para uso comercial; servidores públicos `tile.openstreetmap.org` exigem atribuição e não devem sofrer tráfego pesado em produção | No Web usamos **Leaflet** + OpenStreetMap com atribuição obrigatória e agrupamento visual; em produção recomenda-se provedor de tiles dedicado |

## 2. Unidades Verificadas em São Luís — MA (Seed Idempotente)

Dados verificados em **2026-12-30** diretamente nas páginas oficiais das unidades da Selfit Academias e validados quanto à região de São Luís (MA). Campos indisponíveis na fonte (como CEP em parte das unidades) permanecem `null` sem invenção de dados.

| Slug | Nome Oficial | Endereço | Bairro | Lat / Lng |
| :--- | :--- | :--- | :--- | :--- |
| `selfit-anil` | Selfit Anil | Av. Edson Brandão, S/N | Anil | `-2.553342, -44.249984` |
| `selfit-anil-ii` | Selfit Anil II | Av. Casemiro Júnior, S/N | Anil | `-2.551191, -44.243093` |
| `selfit-anjo-da-guarda` | Selfit Anjo da Guarda | Av. dos Portugueses, 100 | Anjo da Guarda | `-2.565145, -44.331988` |
| `selfit-aririzal` | Selfit Aririzal | Rua Aririzal, 1145 | Cohama | `-2.513169, -44.241166` |
| `selfit-bairro-de-fatima` | Selfit Bairro de Fátima | Av. Kennedy, 1614 | Fátima | `-2.542342, -44.281815` |
| `selfit-bairro-de-fatima-ii` | Selfit Bairro de Fátima II | Av. Guaxenduba, 1494 | Fátima | `-2.542070, -44.284210` |
| `selfit-barramar` | Selfit Barramar | Av. dos Holandeses, quadra 38 | Quintas do Calhau | `-2.489751, -44.249967` |
| `selfit-boulevard-tropical` | Selfit Boulevard Tropical | Av. Coronel Colares Moreira, 400 | Jardim Renascença | `-2.501101, -44.286663` |
| `selfit-cidade-operaria` | Selfit Cidade Operária | R. 205 Unidade 205, 15 | Cidade Operária | `-2.580922, -44.200947` |
| `selfit-cohafuma` | Selfit Cohafuma | Av. Jerônimo de Albuquerque, 61 | Cohafuma | `-2.507694, -44.264390` |
| `selfit-cohama` | Selfit Cohama | Av. Jerônimo de Albuquerque, 500 | Cohama | `-2.522154, -44.246502` |
| `selfit-cohatrac` | Selfit Cohatrac | Av. Sen. Costa Rodrigues, 1012 | Cohatrac | `-2.542379, -44.210135` |
| `selfit-daniel-de-la-touche` | Selfit Daniel de La Touche | Av. Daniel de La Touche, 1 | Cohama | `-2.495079, -44.239040` |
| `selfit-forquilha` | Selfit Forquilha | Estrada da Maioba, 20 | Forquilha | `-2.552651, -44.214603` |
| `selfit-golden-shopping-calhau` | Selfit Golden Shopping | Av. dos Holandeses, 200 | Calhau | `-2.490253, -44.264008` |
| `selfit-jardim-america` | Selfit Jardim América | Av. Quatro, S/N | Cidade Olímpica | `-2.584233, -44.188440` |
| `selfit-joao-paulo` | Selfit João Paulo | Av. João Pessoa, 379A | Filipinho | `-2.550330, -44.264409` |
| `selfit-mangueirao` | Selfit Mangueirão | Rua Chile, 336 | Olho d'Água | `-2.496901, -44.219518` |
| `selfit-olho-dagua` | Selfit Olho d'Água I | Av. São Luís Rei de França, 17 | Jardim Libanês | `-2.492340, -44.229772` |
| `selfit-olho-dagua-ii` | Selfit Olho d'Água II | Av. Conselheiro Hílton Rodrigues, 9012 | Calhau | `-2.484670, -44.221012` |
| `selfit-parque-vitoria` | Selfit Parque Vitória | Estrada da Vitória, 114 | Novo Cohatrac | `-2.519168, -44.212456` |
| `selfit-sao-luis-centro` | Selfit São Luís Centro | R. das Cajazeiras, 147 | Centro | `-2.536325, -44.295226` |
| `selfit-sao-luis-shopping` | Selfit São Luís Shopping | Av. Prof. Carlos Cunha, 100 | Jacaraty | `-2.510625, -44.285499` |
| `selfit-sao-raimundo` | Selfit São Raimundo | Av. da Saudade, 434 | São Raimundo | `-2.595076, -44.217129` |
| `selfit-tirirical` | Selfit Tirirical | Av. Lourenço Vieira da Silva, 2.363 | Jd. São Cristóvão II | `-2.573994, -44.213056` |
| `selfit-turu` | Selfit Turu | Av. São Luís Rei de França, 140 | Turu | `-2.527965, -44.226020` |

## 3. Cadastro Manual e Privacidade
Como nem toda academia frequentada pelo usuário pertence à rede Selfit (ou pode haver unidades novas/outras redes/treino em casa), o sistema disponibiliza cadastro manual completo (`POST /api/v1/gyms`), além da opção de registrar sessões **"Em casa"** ou **sem localização**. Nenhuma coordenada do usuário é armazenada continuamente nem exibida publicamente.
