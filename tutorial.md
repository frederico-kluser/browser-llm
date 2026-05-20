# Tutorial — Browser LLM

Guia em português que explica **o que já está pronto**, **o que ainda falta**,
e **como você roda / continua o projeto**.

Para uma visão de produto em inglês, leia o [`README.md`](./README.md).
Para política de privacidade detalhada, [`PRIVACY.md`](./PRIVACY.md).

---

## 1. O que é o Browser LLM

É um **navegador mobile (Android + iOS) com um assistente de IA que roda 100%
no aparelho**. Nenhuma página, nenhum prompt, nenhuma resposta vai para servidor.
O usuário baixa um modelo pequeno (SmolLM2-1.7B, ~1 GB, Apache 2.0) na primeira
execução e a partir daí o assistente funciona até offline.

Stack escolhida (e por quê, em uma frase):

| Decisão | Por quê |
|---|---|
| **React Native (New Architecture) + Expo bare workflow** | Maior ecossistema de bindings nativos pra LLM em 2025–2026 (`llama.rn`, `react-native-executorch`, etc). |
| **`react-native-webview`** | Wrap oficial do WKWebView (iOS) e System WebView/Chromium (Android). Apple exige WebKit (Guideline 2.5.6), então é o único caminho viável em ambas as plataformas sem fricção. |
| **`llama.rn` (llama.cpp via Turbo Module)** | Suporta GGUF universalmente, Metal no iOS, OpenCL/Vulkan/Hexagon no Android, streaming de tokens nativo. |
| **SmolLM2-1.7B-Instruct Q4_K_M** | Apache 2.0 (zero fricção legal), ~1 GB no disco, roda em devices com 3 GB+ de RAM. |
| **React Context + useReducer** | Sem dependências extras pro MVP; trocável depois sem custo se necessário. |
| **AsyncStorage** | Bookmarks, histórico, settings — kv local simples. |
| **`@dr.pogodin/react-native-fs` + `@kesha-antonov/react-native-background-downloader`** | Combo recomendado pelo `react-native-executorch` pra download grande com resume + verificação. |

---

## 2. ✅ O que já está feito (MVP — Fases 0–2)

### 2.1 Estrutura do projeto

```
browser-llm/
├── App.tsx                     entry: SafeArea + Providers + RootScreen
├── index.ts                    registerRootComponent
├── app.json                    Expo config: New Arch, bundleId, permissões
├── package.json                deps + scripts (start, android, ios, prebuild,
│                               lint, typecheck)
├── tsconfig.json               strict + alias @/* → src/*
├── babel.config.js
├── .eslintrc.cjs
├── assets/                     icons + splash (placeholder PNGs sólidos)
├── LICENSE                     Apache-2.0
├── README.md / PRIVACY.md / CONTRIBUTING.md / SECURITY.md /
│   CODE_OF_CONDUCT.md / tutorial.md (este arquivo)
├── .github/
│   ├── workflows/ci.yml        typecheck no push/PR
│   ├── ISSUE_TEMPLATE/         bug + feature + config
│   └── pull_request_template.md
└── src/
    ├── app/
    │   ├── constants.ts        URLs default, budgets de token, storage keys
    │   └── types.ts            Tab, Bookmark, ExtractedPage, AssistantMessage,
    │                           ModelDescriptor, ModelStatus
    ├── browser/
    │   ├── WebViewHost.tsx     pool de WebViews (1 por tab, display:none
    │   │                       nas inativas); expõe requestExtract / goBack /
    │   │                       goForward / reload via Context
    │   ├── readability.ts      JS injetado pra extrair título + texto limpo
    │   └── extract.ts          (stub — lógica vive no WebViewHost)
    ├── device/
    │   └── capabilities.ts     RAM, free disk, ABI, modelo via DeviceInfo
    ├── llm/
    │   ├── modelCatalog.ts     SmolLM2-1.7B Q4_K_M (URL HF, size, license)
    │   ├── downloader.ts       background download + size + SHA-256 verify
    │   ├── LlmService.ts       wrap llama.rn: load / unload / generate
    │   │                       (fila serial, streaming via onToken callback)
    │   └── prompts.ts          templates summarize / explain / qa / translate
    │                           + truncate de texto da página
    ├── state/
    │   ├── BrowserContext.tsx  tabs, histórico, bookmarks, incognito
    │   │                       (useReducer + AsyncStorage hydrate/persist)
    │   └── AssistantContext.tsx chat, streaming, stop, model status,
    │                           load lazy, debounce 16 ms
    ├── ui/
    │   ├── components/
    │   │   ├── AddressBar.tsx  back / reload / URL input / assistant / menu
    │   │   ├── TabBar.tsx      tabs roláveis + new
    │   │   ├── AssistantSheet.tsx bottom-sheet com presets + chat + composer
    │   │   ├── MenuSheet.tsx   bookmarks + history + new tab / incognito
    │   │   └── AboutSheet.tsx  "What stays on your device"
    │   └── screens/
    │       ├── RootScreen.tsx  layout [AddressBar][WebViewHost][TabBar]
    │       └── SettingsScreen.tsx model status + delete + clear history
    └── utils/
        ├── helpers.ts          formatBytes, uid, normalizeUrlOrSearch
        └── memoryGuard.ts      AppState background + iOS memoryWarning
                                → LlmService.unload()
```

### 2.2 O que cada fase entregou

#### Fase 0 — Setup
- Expo bare workflow + RN New Architecture (`newArchEnabled: true`)
- TypeScript strict (`noUncheckedIndexedAccess`, `noImplicitOverride`)
- ESLint mínimo com `@typescript-eslint`
- Permissões Android (INTERNET, ACCESS_NETWORK_STATE, FOREGROUND_SERVICE,
  WAKE_LOCK) e iOS (NSAllowsArbitraryLoads pra navegação geral, background
  modes pra download)
- Alias `@/*` → `src/*`

#### Fase 1 — Browser MVP
- **Address bar** com fallback de busca (DuckDuckGo default; Google / Bing /
  Brave selecionáveis em `constants.ts`)
- **Multi-tab** com pool de `WebView` (uma instância por tab, inativas com
  `display:none` pra preservar histórico/scroll — padrão idiomático RN)
- **Back / Forward / Reload** via refs do WebView
- **Histórico** (últimas 500 entradas, dedup por URL)
- **Bookmarks** (set por URL)
- **Incognito** (não grava histórico, sem cookies de terceiros)
- **Persistência** via AsyncStorage (hidrata no mount, persiste em todo change
  após hidratado pra evitar stomping)

#### Fase 2 — On-device LLM
- **`LlmService`** com fila serial assíncrona: `load(modelPath)`,
  `generate({systemPrompt, userPrompt, onToken, signal})`, `unload()`.
  `n_ctx = 4096`, `n_gpu_layers = 99` (libera todas pra GPU se disponível).
- **Download do modelo** com:
  - progresso incremental (`begin` / `progress` / `done` / `error`)
  - tolerância de ±0.5% no `Content-Length` (HF às vezes redireciona)
  - verificação SHA-256 (campo deixado vazio no catálogo de propósito —
    veja seção 4)
  - resume nativo (`@kesha-antonov/react-native-background-downloader`
    converte pra `WorkManager` no Android e `URLSessionDownloadTask` no iOS)
- **`AssistantSheet`** (Modal `pageSheet`):
  - presets: Summarize, Explain, Translate
  - composer livre com QA (faz extract da página atual antes de mandar)
  - streaming **debounced em ~16 ms** (1 frame) pra não re-renderizar a
    cada token e travar a UI
  - botão **Stop** (AbortController → `ctx.stopCompletion()`)
  - botão **Clear** (zera as mensagens)
  - header dinâmico com status do modelo (absent / downloading % /
    verifying / ready / corrupt / error com botão de retry)
- **Readability heurístico** injetado via
  `injectedJavaScriptBeforeContentLoaded`:
  - escolhe maior `<article>` / `<main>` / `[role=main]` por score
    (length + p-count)
  - tira `script` / `style` / `nav` / `footer` / `header` / `aside` /
    `iframe` / `svg` / `button`
  - extrai `{url, title, textContent, byline, excerpt}`
  - bridge `postMessage` resolve uma `Promise` no host nativo
- **Truncate de página** pelo budget de tokens (~2400 tokens ≈ 9600 chars)
  antes de montar o prompt — preserva room pra resposta no `n_ctx = 4096`
- **Memory guard**: handlers de `AppState === 'background'` (cross-platform)
  + `memoryWarning` (iOS) → `LlmService.unload()`. Re-init lazy no próximo
  prompt (transparente pro usuário)

### 2.3 Documentação open source
- `README.md` com diagrama de arquitetura, status badges, tabela de modelos
- `PRIVACY.md` explicando exatamente todo request de rede que o app faz
- `CONTRIBUTING.md` com regras (zero telemetria, zero cloud, só licenças
  permissivas)
- `SECURITY.md` apontando pra Security Advisories
- `LICENSE` Apache-2.0
- `.github/` com workflow de CI (typecheck), issue templates (bug + feature),
  PR template

### 2.4 Validações que rodei
- ✅ `npm install` — 1206 pacotes
- ✅ `npm run typecheck` — zero erros
- ✅ `npx expo prebuild --platform android` — gera `android/` sem erros

---

## 3. 🚧 O que ainda falta

Em ordem de prioridade.

### 3.1 Curto prazo — destravar uso real (Fase 2.5)

1. **Pinar o SHA-256 do modelo.** Hoje `modelCatalog.ts` tem
   `sha256: ''` (verificação só por tamanho, ±0.5%). Na primeira execução
   bem-sucedida, pegue o hash do log do downloader e fixe a constante.
2. **Testar em device real / emulador.**
   ```bash
   npm run android   # emulador ou device conectado
   npm run ios       # só no Mac
   ```
   Conferir: cold start, download progress, summarize de 3 URLs reais
   (uma Wikipedia longa, um blog SPA, um site curto), TTFT, tok/s, OOM
   behavior em low-RAM.
3. **Wi-Fi-only download.** O toggle existe na UX de Settings como ideia,
   mas o downloader ainda não respeita `NetInfo`. Adicionar checagem antes
   do `RNBackgroundDownloader.download(...)`.
4. **Ícone real + splash.** Os PNGs em `assets/` são placeholders sólidos
   navy (`#0b0d12`). Gerar com Figma / `expo-asset` proper antes do release.
5. **Chip de "modelo carregado"** no AddressBar (verde = ready, cinza =
   absent). Hoje só aparece dentro do AssistantSheet.

### 3.2 Fase 3 — Model wallet dinâmico

O roadmap original prevê:
- Detectar capabilities (RAM, SoC, free disk) — **já existe em
  `src/device/capabilities.ts`**, falta consumir.
- JSON manifest público em GitHub Pages mapeando
  `(soc_pattern, ram_band) → recommended_model_id`
- UI "Models" listando: SmolLM2-1.7B (default), Qwen3-1.7B, Llama 3.2 3B,
  Phi-4-Mini, Qwen3-4B, com tamanho / MMLU / licença / tok/s estimado
- Switch entre modelos instalados; delete pra liberar espaço

**Esforço:** ~2–3 semanas part-time. Tudo o que muda no código:
- Estender `modelCatalog.ts` com mais entries (já é array)
- Trocar o `DEFAULT_MODEL` constante por uma função
  `pickModel(caps): ModelDescriptor`
- Adicionar `<ModelScreen>` em `src/ui/screens/`
- Adicionar fetch do manifest com cache semanal em AsyncStorage

### 3.3 Fase 4 — Diferenciação

- **Apple Foundation Models (iOS 26+).** Bridge Swift fino chamado de
  `LlmService` quando `SystemLanguageModel.default.availability == .available`.
  Roteia prompts pro modelo de sistema (~3B, Apple Neural Engine, grátis,
  sem download).
- **MediaPipe LiteRT-LM / ExecuTorch path** pra Snapdragon NPU. Opt-in em
  Settings; carrega Gemma 3 4B QAT `.task` ou Llama 3.2 3B `.pte`.
- **Long-press → "Ask assistant about this"** — usa
  `selectedText` via `injectedJavaScript` extra.
- **Reader mode** — usar o Readability já extraído pra renderizar uma view
  nativa formatada (sem cookies, sem ads).
- **Translate inline.**
- **Tab session save/restore** (já temos as tabs no Context, falta serializar).
- **Ad/tracker blocklist** via `injectedJavaScriptBeforeContentLoaded`
  (lista pública tipo EasyList).

### 3.4 Fase 5 — Release nas lojas

- Notas pra App Review explicando o feature de IA (Apple normalmente
  pergunta)
- Screenshots pro App Store + Play Store em todos os tamanhos
- Página "What we don't collect" como link público
- Play Asset Delivery configurado (mesmo que hoje a gente baixe direto
  da HF, o Play prefere Asset Delivery pra binários > 200 MB; nosso APK
  fica abaixo, então é só boa prática)
- iOS: build com Xcode 15+, archive, upload via Transporter ou EAS Submit
- Android: AAB via `npm run android -- --variant=release` ou EAS Build

### 3.5 Dívidas técnicas conhecidas

| O que | Onde | Impacto |
|---|---|---|
| Mutação de `pendingAssistant.content` no reducer | `AssistantContext.tsx` | Funciona, mas confunde. Refactor: derivar conteúdo de um `streamingBuffer` separado. |
| `MenuSheet` abre bookmark/history como `newTab` sempre | `MenuSheet.tsx` | Esperado seria navegar a aba atual. Falta expor `navigateActiveTab` no contexto pra esse uso. |
| `extract.ts` ficou stub | `src/browser/extract.ts` | Pode ser removido; lógica vive em `WebViewHost`. |
| Sem testes automatizados | — | CI hoje só roda `typecheck`. Adicionar Jest + RTL pra reducers (`browserReducer`, `assistantReducer`) e helpers (`normalizeUrlOrSearch`, `truncatePage`). |
| Sem rastreio de thermal state | `LlmService` | Em devices flagship, inferência sustentada esquenta. Ler `ProcessInfo.thermalState` no iOS e ajustar `prompt_chunk_gap_ms`. |
| `injectedJavaScriptBeforeContentLoaded` roda em **toda** página, inclusive cross-origin | `WebViewHost` | OK porque só registra um handler interno; mas vale documentar / sandbox. |
| Sem migração de schema do AsyncStorage | — | Quando adicionar v2 dos bookmarks/histórico, vai precisar de versioning. |

---

## 4. Como rodar localmente

### 4.1 Pré-requisitos

- **Node 20+** (testado com 24.15.0)
- **JDK 17** (testado com OpenJDK 17.0.18)
- **Android Studio** com SDK API 34+ e um emulador, OU um device Android
  com USB debugging
- **macOS + Xcode 15+** (apenas pra iOS)

### 4.2 Setup

```bash
git clone https://github.com/frederico-kluser/browser-llm.git
cd browser-llm
npm install
```

### 4.3 Rodar em Android

```bash
# Em um terminal:
npx expo prebuild --platform android   # gera ./android (uma vez)
npm run android                        # builda e instala no emulador/device
```

Na primeira execução o app vai abrir no `https://duckduckgo.com/`. Toque no
botão `✦` (azul, no AddressBar) pra abrir o assistente — vai aparecer um
banner pedindo pra baixar **SmolLM2-1.7B-Instruct Q4_K_M (~1 GB)**.

### 4.4 Rodar em iOS

```bash
npx expo prebuild --platform ios   # gera ./ios (uma vez)
cd ios && pod install && cd ..
npm run ios
```

### 4.5 Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm start` | Inicia o Metro bundler (dev) |
| `npm run android` | `expo run:android` |
| `npm run ios` | `expo run:ios` |
| `npm run prebuild` | Regenera `android/` e `ios/` a partir de `app.json` |
| `npm run prebuild:clean` | Mesmo, apagando antes |
| `npm run typecheck` | `tsc --noEmit` (rápido, deve passar sempre) |
| `npm run lint` | ESLint (não-bloqueante hoje) |

### 4.6 Debug do streaming de LLM

Pra ver o que está chegando do `llama.rn`, abra o React DevTools / Flipper
e observe o `AssistantContext.state.messages`. Cada token chega via
`onToken` no `LlmService.generate(...)` e é buffered no `setTimeout(flush, 16)`.

### 4.7 Quebrou? Onde olhar primeiro

1. **`npm run typecheck`** — quase todo bug compile-time aparece aqui.
2. **Logs do Metro** (`npm start` em terminal separado).
3. **Logs nativos**:
   - Android: `adb logcat -s ReactNative:V ReactNativeJS:V LlamaRN:V`
   - iOS: Xcode → Window → Devices and Simulators → ver console
4. **Modelo não baixa**: cheque se `INTERNET` permission está no
   `android/app/src/main/AndroidManifest.xml` após prebuild.
5. **Crash na carga do modelo**: provavelmente OOM. Diminua `n_ctx` em
   `LlmService.ts` (4096 → 2048) e teste.

---

## 5. Como contribuir

Veja [`CONTRIBUTING.md`](./CONTRIBUTING.md). Regra mestre:
**nada que faça o app falar com servidor de IA é aceito**. Esse é o ponto.

Issues abertos são marcados com:
- `good first issue` — bom pra começar
- `help wanted` — destravado, esperando mãos
- `phase-3` / `phase-4` / `phase-5` — escopo por roadmap

---

## 6. Referências / inspirações

- **PocketPal AI** — `llama.rn` em produção, modelo wallet, ótima UX
- **ChatterUI** — chat client RN com llama.rn
- **Private Mind** (Software Mansion) — showcase de `react-native-executorch`
- **Off Grid** — outro browser-assistant on-device
- **EdgeLLM** — benchmarks em devices reais

Modelos: `huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct`,
`huggingface.co/bartowski` (quantizações GGUF), `huggingface.co/Qwen/Qwen3`,
`huggingface.co/microsoft/Phi-4-mini-instruct`.

Engine: `github.com/ggml-org/llama.cpp`, `github.com/mybigday/llama.rn`.

---

**Última atualização deste tutorial:** 20 de maio de 2026.
