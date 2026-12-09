# Trilha da IA — Jogo de Tabuleiro Interativo

Aplicação web responsiva para sala de aula com **Tela do Instrutor / Telão (`/`)** em proporção 16:9 e **Tela do Jogador (`/jogar`)** mobile-first via QR Code, sincronizadas em tempo real com **Firebase Realtime Database** (ou automaticamente em **Modo Local** via `localStorage` + `BroadcastChannel` para testes no mesmo navegador).

---

## 1. Como rodar localmente

> **Pré-requisito:** Node.js 18+ e npm instalados ([nodejs.org](https://nodejs.org/)).

```bash
npm install
npm run dev
```

Depois acesse:
- **Telão (Instrutor):** `http://localhost:5173/`
- **Celular (Aluno):** `http://localhost:5173/jogar` (ou escaneie o QR Code no lobby)

> **Dica para aula presencial antes de publicar:** ao rodar `npm run dev` (que já usa `--host`), troque `localhost` pelo IP local do seu computador (ex.: `http://192.168.1.25:5173`) no campo abaixo do QR Code dentro do modal de Lobby para que os celulares na mesma rede Wi-Fi abram diretamente.

---

## 2. Configurando o Firebase Realtime Database (100% Gratuito)

Sem o `.env` preenchido, o jogo funciona automaticamente em **Modo Local** (entre abas do mesmo navegador). Para sincronizar os celulares dos alunos via internet em tempo real:

1. Acesse o [Firebase Console](https://console.firebase.google.com/) e clique em **Adicionar projeto** (plano gratuito **Spark**).
2. No menu lateral, vá em **Criação > Realtime Database** e clique em **Criar banco de dados**.
3. Escolha a região mais próxima (ex.: `us-central1`) e inicie no modo de teste (ou configure as regras abaixo na aba **Regras**):

```json
{
  "rules": {
    "rooms": {
      "$roomId": {
        ".read": true,
        ".write": true
      }
    }
  }
}
```

4. No menu do projeto (ícone de engrenagem > **Configurações do projeto**), role até **Seus aplicativos**, clique no ícone **`</>` (Web)**, registre o app e copie o objeto `firebaseConfig`.
5. Crie um arquivo `.env` na raiz do projeto a partir do modelo:

```bash
cp .env.example .env
```

6. Cole suas chaves no `.env`:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://seu-projeto-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=seu-projeto
VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

7. Reinicie o servidor (`npm run dev`). O selo no canto superior esquerdo do telão mudará para **"Sincronizado • Firebase"**.

---

## 3. Como publicar grátis na Vercel ou Netlify

### Opção A — Vercel (Recomendado)
1. Suba este projeto para um repositório no GitHub (sem o `.env`, que já está no `.gitignore`).
2. Acesse [vercel.com](https://vercel.com/), clique em **Add New > Project** e importe o repositório.
3. Em **Environment Variables**, adicione todas as variáveis `VITE_FIREBASE_*` do seu `.env`.
4. Clique em **Deploy**. O arquivo `vercel.json` já está configurado para suportar as rotas `/` e `/jogar`.

### Opção B — Netlify
1. Acesse [app.netlify.com](https://app.netlify.com/) e importe o repositório (ou faça upload da pasta `dist/` gerada por `npm run build`).
2. Configure:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Adicione as variáveis `VITE_FIREBASE_*` em **Site configuration > Environment variables**.
4. O arquivo `public/_redirects` já garante que a rota `/jogar` funcione diretamente ao escanear o QR Code.

---

## 4. Calibração Visual das Casas & Fluxo da Aula

- **Calibrar Casas (`⚙️ Calibrar Casas no Mapa`):** no canto superior direito do telão, clique para posicionar exatamente as Casas `0` a `5` sobre a arte em `/public/assets/tabuleiro.jpeg`. As posições ficam salvas no `localStorage` e no Firebase.
- **Sequência de cada etapa:**
  1. **Lobby (`LOBBY`):** alunos entram via QR Code na Casa 0 e recebem cores vibrantes automáticas.
  2. **Transição + Zoom + Guia (`ZOOM_AND_BRIEFING`):** os pinos deslizam até a casa alvo, a câmera aproxima com zoom suave e abre a **Carta de Sabedoria** (editável pelo instrutor) enquanto os celulares ficam bloqueados.
  3. **Desafio (`CHALLENGE`):** ao clicar em **"Dar Start no Desafio"**, o zoom volta ao tabuleiro completo, o cronômetro inicia e os celulares liberam o botão **"🚀 MISSÃO CONCLUÍDA!"** com pontuação automática por ordem de chegada (`1º: 100`, `2º: 80`, `3º: 65`, `4º+: 50`).
  4. **Resumo / Pódio (`ROUND_SUMMARY`):** exibe o ranking da rodada, prompts enviados e, ao final da Casa 5, o **Pódio Final** com confetes.
