# FloatyMusic

Widget flutuante para Windows que controla o Spotify e mostra a música a tocar.

**Stack:** Electron · React + TypeScript · Tailwind CSS · Spotify Web API

## Funcionalidades

- Play/Pause, próxima, anterior, shuffle, repeat (off / playlist / faixa)
- Música, artista e capa; favoritos (coração)
- Barra de progresso com seek e controlo de volume
- Escolha do dispositivo de reprodução (Este PC, colunas, telemóvel…)
- Sempre no topo (pin), modo compacto e expandido
- Temas Cyber, Dark e Glass, mais cor dinâmica extraída da capa
- Tamanho e opacidade ajustáveis, iniciar com o Windows
- Posição guardada entre sessões; tokens cifrados (DPAPI)

## Configurar o Spotify (uma vez)

1. Vai a https://developer.spotify.com/dashboard e cria uma app.
2. Em **Redirect URIs** adiciona exactamente: `http://127.0.0.1:53682/callback`
3. Copia o **Client ID** e cola-o no ecrã de login do widget.

> Ver a música a tocar funciona com qualquer conta. Controlar a reprodução
> (play, pausa, seek, volume…) exige **Spotify Premium** (limitação da API).

## Desenvolvimento

```bash
npm install
npm run dev
```

## Gerar o instalador (.exe)

```bash
npm run dist
```

O instalador fica em `dist/`. Para ter ícone próprio, coloca `icon.ico` em
`assets/` e junta `"icon": "assets/icon.ico"` dentro de `win` em `electron-builder.json`.

## Estrutura

```
src/
  main/       processo principal Electron (janela, IPC)
    services/ spotify.ts (OAuth PKCE + Web API), store.ts (definições e tokens)
  preload/    ponte segura (contextBridge) para o renderer
  renderer/   interface React + Tailwind
  shared/     tipos partilhados
```

## Notas técnicas

- Janelas transparentes no Windows não se redimensionam com o rato, por isso o
  "redimensionável" é feito pelo slider **Tamanho** nas definições (80%–140%).
- A autenticação usa Authorization Code + PKCE, sem client secret.
- O estado é lido a cada 2 s; o progresso é interpolado localmente.
