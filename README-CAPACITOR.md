# Configurador MT — App Android (Capacitor)

Projeto Capacitor 9 pronto para virar APK. Tudo gratuito, sem Play Store por enquanto.
A v5 do configurador continua intacta em `../Configurador_de_Quadros_MT___Carmehil__v5.html` —
a cópia que vai para o app é `www/index.html`.

## O que já está pronto

- `www/index.html` — cópia da v5 (painel Semi-automático no topo da etapa 1:
  anexar unifilar, premissas e colunas editáveis, templates, listas de
  relés/TPs/TCs, importar prescrição JSON; painel Documentos na etapa final:
  resumo comercial, lista de materiais e PDF técnico; persistência em
  `localStorage`, validação de premissas, diagnóstico do match, aviso de
  código Enel duplicado, toast no lugar de `alert()`, sem o script de
  telemetria).
- `www/catalogo.json` — catálogo externo (80 modelos, 110 homologações).
  O app carrega este JSON; se falhar, usa o catálogo embutido no HTML.
- `www/manifest.webmanifest` + `icon-192.png` / `icon-512.png` — também serve
  como PWA instalável pelo navegador, se um dia quiser.
- `capacitor.config.json` — appId `com.carmehil.configurador`, nome
  `Configurador MT`, pasta web `www`.
- `android/` — projeto Android nativo gerado (`npx cap add android`) e
  sincronizado (`npx cap sync android`). O `www/` já está copiado para
  `android/app/src/main/assets/public/`.
- `assets/icon.png` (1024×1024) e `assets/splash.png` — ícone e tela de
  abertura gerados e aplicados com `@capacitor/assets` (87 arquivos em
  `android/app/src/main/res/`).

## Funcionalidades do app (já geradas)

Como o notebook do trabalho é bloqueado para downloads e instalações,
tudo abaixo foi gerado aqui, sem precisar instalar nada aí. A v5 original
continua intacta — as mudanças vivem só na cópia `www/index.html` do app.

- **PDF que salva no Android.** No navegador o PDF baixava por
  `<a download>`, que não funciona no WebView. Agora, dentro do app, o
  PDF é gravado com o plugin `@capacitor/filesystem` e aberto na tela
  de compartilhar do Android (`@capacitor/share`): dá para salvar em
  Arquivos, mandar por WhatsApp/e-mail ou abrir no leitor de PDF.
  Fora do app, o comportamento continua o mesmo de antes.
- **App 100% offline.** Three.js r128 e pdf.js 3.11.174 foram baixados
  para `www/vendor/` — não há mais nenhum CDN no `www/index.html`.
  O catálogo, o 3D e o modo automático de PDF funcionam sem internet.
- **Botão voltar do Android** (`@capacitor/app`): volta uma etapa
  (detalhe → composição → premissas) e só sai do app na primeira etapa.
- **Barra de status escura** (`@capacitor/status-bar`), na cor do app.
- **PWA offline** (para uso no navegador, sem APK): `www/sw.js` guarda
  em cache o app, o catálogo e as bibliotecas. O `catalogo.json` tenta
  a rede primeiro e usa o cache se estiver offline. O service worker
  só é registrado fora do Capacitor.
- **Reaplicável:** `tools/aplicar-patches-app.py` refaz a cópia da v4
  com todos os patches acima. Testado: rodar de novo gera o mesmo
  arquivo (mesmo md5) e o `teste-app.js` continua 19/19 PASS.

## Build na nuvem com GitHub Actions (grátis, sem instalar nada)

Se o build local não for possível, o APK pode ser gerado na nuvem do
GitHub — o arquivo `.github/workflows/build-apk.yml` já está pronto.

1. Crie um repositório no GitHub (conta gratuita) e suba o conteúdo
   desta pasta `configurador-app/` pela interface web (arrastar os
   arquivos — não precisa instalar git).
2. Aba **Actions** → **Build APK (debug)** → **Run workflow**.
3. Ao terminar, baixe o artefato **Configurador-MT-debug** e instale o
   APK no celular (permitir "instalar apps desconhecidos").

## Build do APK aqui na VM (tentativa de 2026-12-07)

Ambiente já instalado: JDK 21 (`/usr/lib/jvm/java-21-openjdk-amd64`),
Android SDK em `~/android-sdk` (platform-tools, `platforms/android-36`,
`build-tools` 36.0.0 e 37.0.0), Gradle 9.8.2 em `~/.gradle`
(distribuição baixada com `curl` e descompactada à mão — o wrapper não
consegue baixar sozinho por causa do proxy autenticado).

Ajustes feitos só para o build:
- `android/variables.gradle`: `compileSdkVersion` e `targetSdkVersion`
  de 37 para 36 — a plataforma android-37 ainda não foi publicada.
- `android/gradle/wrapper/gradle-wrapper.properties`: distribuição
  `gradle-9.8.2-all.zip` trocada por `gradle-9.8.2-bin.zip`.
- `android/local.properties`: `sdk.dir=/home/hatch/android-sdk`.
- `~/.gradle/gradle.properties`: proxy do ambiente e heap baixo
  (`-Xmx768m`, daemon sem paralelismo — a VM tem pouca RAM livre).

**Bloqueio atual:** o daemon do Gradle se comunica por TCP local e a VM
barra conexões TCP diretas de processos Java ("Other TCP connections is
turned off for this assistant"). Para liberar, o usuário precisa mudar
em Muse Settings → Permissions → Direct network protocols: `other_tcp`
de Deny para Ask. Depois disso, rode de novo (com `GRADLE_USER_HOME`
e proxy nas variáveis de ambiente — ver histórico do chat):

```bash
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export ANDROID_HOME=/home/hatch/android-sdk ANDROID_SDK_ROOT=/home/hatch/android-sdk
export GRADLE_USER_HOME=/home/hatch/.gradle
cd configurador-app/android
./gradlew assembleDebug --no-daemon --max-workers=1
```

O APK de depuração sai em
`android/app/build/outputs/apk/debug/app-debug.apk`.

**Reteste em 2026-12-07 (~16:40 UTC), após o usuário dizer que liberaria
o `other_tcp`:** continua bloqueado. Novas conclusões do reteste:
- O JDK 21 instalado via apt **não persiste entre sessões** (só `~`
  persiste): foi preciso reinstalar (`sudo apt-get update && sudo
  apt-get install -y openjdk-21-jdk-headless`, ~10 min pelo proxy).
- `--no-daemon` **não contorna** o bloqueio: o Gradle 9.8.2 mesmo assim
  forka um daemon de uso único e o cliente falha com `Could not
  dispatch a message to the daemon`.
- O wrapper tentou baixar o Gradle de novo porque a distribuição baixada
  à mão ficou em outro diretório-hash; o download do wrapper falha no
  proxy. `tools/retomar-build-apk.sh` já contorna isso usando o binário
  do Gradle instalado, e reinstala o JDK se ele sumiu — é o comando
  certo para retomar o build.
- Teste isolado em Java (ServerSocket + Socket no loopback): o cliente
  "conecta", mas o servidor nunca recebe a conexão — o bloqueio de TCP
  local para processos Java continua ativo. Ou seja: sem a liberação do
  `other_tcp` surtindo efeito, nenhum flag do Gradle resolve; resta o
  build na nuvem (GitHub Actions, acima).

## O que ainda falta (só dá para fazer no seu computador)

O APK **não** foi compilado aqui: o build trava na comunicação TCP local
do Gradle (ver "Bloqueio atual" acima). O projeto está pronto para abrir
no Android Studio e compilar lá.

## Pré-requisitos (todos gratuitos)

1. Node.js LTS — https://nodejs.org (confira com `node -v` e `npm -v`).
2. Android Studio — https://developer.android.com/studio (já traz SDK,
   emulador e Java). Na primeira abertura, deixe ele terminar o download
   do SDK e a sincronização do Gradle — demora, é normal.

## Primeira vez: rodar no celular ou emulador

```bash
cd configurador-app
npm install          # só na primeira vez (ou quando baixar o projeto de novo)
npm run sync         # copia o www/ para dentro do android/
npm run open:android # abre o Android Studio
```

No Android Studio:

1. Aguarde o Gradle sincronizar (barra inferior).
2. Escolha um emulador (Device Manager) ou ligue um celular com
   **depuração USB** ativada e conectado por cabo.
3. Clique em **Run** (▶). O app abre como "Configurador MT".

## Gerar o APK para distribuir

O APK de depuração já basta para protótipo interno e sai em:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

Dá para instalar direto no celular e mandar por WhatsApp ou Drive.
No celular, é preciso permitir "instalar apps desconhecidos" para esse
arquivo — é só uma permissão na hora de instalar.

Para a versão final (release), no Android Studio:

`Build > Generate Signed App Bundle / APK > APK > Create new...`

Crie um **keystore** (arquivo `.jks` + senha) e **guarde-o com a senha**:
sem ele você não consegue atualizar o mesmo app depois. Depois é só
`Build > Generate Signed App Bundle / APK` de novo a cada versão.

Publicar na Play Store custa US$ 25 uma única vez e não é necessário
para protótipo interno — só se um dia quiser distribuir pela loja.

## Atualizar o app depois de mudar o configurador

A fonte da verdade continua sendo a v5. O ciclo é:

```bash
# 1. Edite a v5 em ../Configurador_de_Quadros_MT___Carmehil__v5.html
#    (ou o catalogo.json, conforme o caso)
# 2. Refaça a cópia do app com todos os patches (PDF, offline, voltar):
python3 tools/aplicar-patches-app.py ../Configurador_de_Quadros_MT___Carmehil__v5.html
# 3. Valide e sincronize:
node teste-app.js   # esperado: 19/19 PASS, nenhum FAIL
npm run sync
npm run open:android
```

Não edite `www/index.html` direto: na próxima cópia da v5 ele seria
sobrescrito. Se trocar o ícone ou a splash, edite
`assets/icon.png` / `assets/splash.png` e rode `npm run assets`.

## Checklist de teste no aparelho

- [ ] O rodapé diz que o catálogo veio de `catalogo.json` (não "fallback").
- [ ] Monte uma prescrição, feche o app e reabra: o rascunho volta
      (persistência em `localStorage`).
- [ ] "Nova prescrição" limpa tudo.
- [ ] Premissa incoerente (ex.: tensão de operação maior que a nominal)
      bloqueia o avanço.
- [ ] Modelo sem match exato mostra o diagnóstico com os mais próximos.
- [ ] Na etapa final, o painel **Documentos** mostra o resumo comercial
      e a lista de materiais da prescrição (relé, TP e TC selecionados
      entram na lista automaticamente).
- [ ] Gerar o PDF. **No app**, ele agora é salvo com Filesystem e aberto
      na tela de compartilhar do Android — teste se aparece a opção de
      salvar em Arquivos / mandar por WhatsApp.
- [ ] 3D e modo automático de PDF **sem internet**: agora usam as
      bibliotecas locais em `www/vendor/`, então devem funcionar offline.
- [ ] Botão voltar do Android: volta uma etapa em vez de fechar o app.
- [ ] O modo semi-automático (unifilar) não funciona no APK: ele depende
      de um serviço da plataforma onde o HTML roda hoje. No app, fica só
      o modo manual.

## Estrutura

```
configurador-app/
├── www/                  # o app web (index.html + catalogo.json + manifest)
│   ├── vendor/           # three.min.js, pdf.min.js, pdf.worker.min.js (offline)
│   └── sw.js             # service worker da PWA (só fora do Capacitor)
├── android/              # projeto Android nativo (gerado pelo Capacitor)
├── assets/               # icon.png e splash.png (fonte dos ícones do app)
├── tools/                # aplicar-patches-app.py (refaz www/ a partir da v5)
├── teste-app.js          # harness: 19/19 PASS na cópia do app
├── capacitor.config.json # appId, nome, pasta web
├── package.json          # Capacitor 9.1.0 + plugins app/filesystem/share/status-bar
└── README-CAPACITOR.md   # este arquivo
```

Versão do configurador embutida: **v5 · 2026-12-09** (painel Semi-automático;
testes da v5 151/151 PASS; testes do app 19/19 PASS).
