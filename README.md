# Chess Coach

Treinador pessoal de xadrez com análise do Stockfish, IA (Gemini) e uma Academia de Xadrez interativa.

## Funcionalidades

- **Tabuleiro interativo** com drag and drop, destaque de lances válidos e histórico de jogadas
- **Análise com Stockfish** — top 3 lances recomendados + avaliação da posição
- **Explicações com IA (Gemini)** — cada lance ganha uma explicação em linguagem natural
- **Modo Editor** — monte posições via FEN ou arrastando peças para estudo dirigido
- **Modo Bot** — jogue contra o Stockfish com 8 níveis, de quem deixa peças soltas ao Stockfish completo; dá para voltar lances e desistir
- **Revisão pós-partida** — relatório completo com precisão, classificação de cada lance e estatísticas
- **Histórico de partidas** — as 50 partidas mais recentes ficam salvas no navegador
- **Academia de Xadrez** — trilha de estudo com lições e 6.335 puzzles reais do Lichess em 33 temas, com dicas em 3 níveis, explicação da solução e rating por tema
- **Revisão de erros** — puzzles errados voltam em 1, 3, 7 e 21 dias; os erros das suas partidas também viram exercícios
- **Aplicativo no Windows** — um ícone abre tudo em tela cheia, sem terminal
- **Celular** — tabuleiro responsivo, sons e lance por digitação
- **Pré-jogadas** — fila de lances planejados enquanto o bot pensa

### Classificação de lances

A revisão classifica cada lance seu em uma das categorias:

| Categoria | Significado |
|-----------|-------------|
| **Brilhante** | Sacrifício de material que mantém a vantagem |
| **Melhor** | Igual ao melhor lance do motor |
| **Excelente** | Perdeu menos de 20 centipawns |
| **Bom** | Perdeu entre 20 e 49 centipawns |
| **Imprecisão** | Perdeu entre 50 e 99 centipawns |
| **Erro** | Perdeu entre 100 e 199 centipawns |
| **Blunder** | Perdeu 200 centipawns ou mais |

### Níveis do bot

| Nível | Como joga |
|-------|-----------|
| 1 a 3 | Enxerga poucos lances, erra bastante e pode não ver um mate em 1 |
| 4 a 6 | Erra menos e conhece mais aberturas |
| 7 | Quase não erra |
| 8 | Sempre o melhor lance do Stockfish |

Os níveis não equivalem a um rating oficial. O bot varia as aberturas entre as partidas.

### Academia

- **Trilha** com lições em ordem, busca e botão para continuar de onde parou.
- **Exercícios completos:** o adversário responde e a sequência vai até o fim; qualquer mate vale.
- **Treino por tema**, com puzzles próximos do seu rating naquele tema.
- **Treinar meus erros:** na revisão de uma partida, os seus erros viram exercícios.
- O progresso fica só no seu navegador.

## Stack

| Camada | Tecnologia |
|--------|------------|
| Frontend | React 19 + Vite + Chessground + Tailwind CSS 4 |
| Backend | FastAPI + python-chess + Stockfish (UCI) |
| IA | Google Gemini API (`gemini-flash-latest`) |
| Persistência | `localStorage` do navegador |
| Testes | pytest (backend) + vitest (frontend) |
| CI | GitHub Actions |

## Como rodar

### 1. Clonar o repositório

```bash
git clone https://github.com/Yurilxm/Chess-coach.git
cd Chess-coach
```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
GEMINI_API_KEY=sua-chave-da-gemini
GEMINI_MODEL=gemini-flash-latest
```

Obtenha uma chave gratuita em https://aistudio.google.com/apikey.

### 3. Baixar o Stockfish

O binário **não está no repositório**. Baixe em https://stockfishchess.org/download/ e:

| SO | Procedimento |
|----|--------------|
| Windows | Extraia `stockfish-windows-x86-64-avx2.exe` para `backend/engine/stockfish.exe` |
| macOS | `brew install stockfish` (encontrado sozinho no PATH) |
| Linux | `sudo apt install stockfish` (se não for encontrado, defina `STOCKFISH_PATH=/usr/games/stockfish` no `.env`) |

### 4. Iniciar com o script (recomendado — Windows)

```powershell
.\dev.ps1
```

O script:

1. Cria o `venv` do backend se não existir
2. Instala `requirements.txt` quando o hash do arquivo muda
3. Instala `node_modules` se não existir
4. Inicia backend (uvicorn --reload) e frontend (vite) em janelas separadas
5. Abre o navegador em http://localhost:5173

Para iniciar sem abrir o navegador:

```powershell
.\dev.ps1 -NoBrowser
```

### Abrir como aplicativo (Windows)

Depois de instalar as dependências (rodando `dev.ps1` uma vez), crie o ícone na Área de Trabalho e no menu Iniciar:

```powershell
powershell -ExecutionPolicy Bypass -File desktop\criar-atalho.ps1
```

O ícone abre o Chess Coach em tela cheia, sem terminal (F11 sai da tela cheia, Alt+F4 fecha), e tudo encerra sozinho cerca de 20 segundos após fechar a janela. Se algo falhar, o motivo fica em `desktop/chess-coach.log`. Não use junto com o `dev.ps1`: os dois ocupam a porta 5173.

### 5. Iniciar manualmente

**Backend:**

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
cd ..
uvicorn main:app --reload --app-dir backend
```

API em http://localhost:8000 — documentação em http://localhost:8000/docs.

**Frontend** (em outro terminal):

```bash
cd frontend
npm install
npm run dev
```

Aplicação em http://localhost:5173.

### 6. Docker

```bash
docker compose up --build
```

Aplicação em http://localhost:3000. O `.env` da raiz é opcional.

### Variáveis opcionais do `.env`

| Variável | Uso |
|----------|-----|
| `STOCKFISH_PATH` | Caminho do binário do Stockfish |
| `CORS_ORIGINS` | Endereços que podem chamar a API, separados por vírgula |
| `COACH_REQUESTS_PER_MINUTE` | Limite de pedidos ao Gemini por minuto (padrão 20) |

## Como usar

1. Clique no ícone **Chess Coach** ou, com o `dev.ps1`, abra http://localhost:5173.
2. Escolha um modo:
   - **Jogar** — mova as peças livremente e explore variações.
   - **vs Bot** — escolha sua cor e a dificuldade, jogue contra o Stockfish.
   - **Editor** — monte posições via FEN ou arrastando peças.
   - **Histórico** — veja suas partidas anteriores.
   - **Academia** — estude fundamentos, táticas e aberturas. Resolva puzzles e acompanhe seu progresso.
3. Clique em **Analisar posição** para ver a avaliação, os top 3 lances e a explicação da IA.
4. Ao final de uma partida contra o Bot, o modal de **Revisão** aparece com:
   - Resultado, precisão e abertura detectada
   - Contadores clicáveis por categoria
   - Replay lance a lance com o tabuleiro
   - Lista de erros com explicação do coach (Gemini)

## Desenvolvimento

### Rodar todos os testes

Um comando, na raiz do projeto:

```powershell
.\test.ps1
```

Isso roda:

- **Backend** — `pytest` no `backend/venv`
- **Frontend** — `vitest` em `frontend/`

O frontend inclui o `academyContent.test.js` que varre todos os JSONs da Academia garantindo que FENs e soluções estão corretos.

### Estrutura dos testes

**Backend** (`backend/tests/`): cobre classificação, regras, stockfish, bot, gemini, limites da API e o aplicativo. Os testes usam uma chave falsa e não gastam a cota do Gemini.
**Frontend** (`frontend/src/`): cobre utils, hooks e **validação de conteúdo da Academia**.

## Arquitetura

### Frontend

- **`data/academy/`** — Lições em JSON. A ordem de estudo fica em `data/learningPath.js`.
- **`data/puzzles/`** — Catálogo gerado por `scripts/import_puzzles.py`, um arquivo por tema, baixado só quando aberto.
- **`hooks/`** — Isolam a lógica de estado (jogo, editor, academia, etc).
- **`components/`** — Apresentação (ChessBoard, AcademyView, etc).

### Decisões técnicas

- **Academia 100% Offline:** O conteúdo é compilado junto com o app via Vite (`import.meta.glob`). Nenhuma chamada de API é feita na Academia.
- **Validação Automática de Dados:** Em vez de testar cada lição manualmente, o teste `academyContent.test.js` lê os JSONs e usa o `chess.js` para garantir que o FEN é válido e o lance esperado é legal.
- **Aplicativo:** `backend/desktop.py` entrega a tela e a API em um só processo. A tela só é montada de novo quando o código muda.
- **Engine persistente com lock:** O Stockfish roda com `threading.Lock` para não travar o event loop do FastAPI.

## Segurança

- A chave do Gemini fica só no `.env`, que o Git ignora. Ela é usada apenas no backend e nunca vai para o navegador.
- A API limita o tamanho dos pedidos, a quantidade de chamadas ao coach por minuto e os sites que podem chamá-la.
- O aplicativo só aceita conexões do próprio computador.
- A API não tem login: não a exponha na internet sem uma camada de proteção.

## Estrutura do projeto

```text
chess-coach/
├── backend/                # API FastAPI + Stockfish + Testes
│   └── desktop.py          # Aplicativo do Windows
├── desktop/                # Ícone e script que cria o atalho
├── scripts/                # Importação dos puzzles do Lichess
├── frontend/
│   ├── src/
│   │   ├── components/     # UI React (AcademyView, etc)
│   │   ├── data/academy/   # Lições em JSON
│   │   ├── data/puzzles/   # Puzzles do Lichess por tema
│   │   ├── hooks/          # useAcademy, useChessGame, etc
│   │   └── utils/          # lessonValidator, chessHelpers, etc
│   └── ...
├── dev.ps1                 # Script de inicialização
├── test.ps1                # Script de testes
└── README.md
```

## Créditos

Puzzles do [banco aberto do Lichess](https://database.lichess.org/#puzzles) (CC0).

## Licença

Projeto pessoal de estudo. Sinta-se livre para usar e modificar.
