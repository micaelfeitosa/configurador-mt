#!/bin/bash
# Retoma o build do APK do Configurador MT nesta VM.
# Uso: bash tools/retomar-build-apk.sh   (a partir de configurador-app/)
# Saída: android/app/build/outputs/apk/debug/app-debug.apk
# Log:   /tmp/build-apk.log
#
# Por que este script existe:
# - O JDK 21 instalado via apt NÃO persiste entre sessões (só ~ persiste);
#   o script reinstala se o java sumiu.
# - O daemon do Gradle usa TCP local e a VM barra clientes TCP Java
#   ("Other TCP connections is turned off") enquanto o `other_tcp` do
#   Muse não estiver liberado; por isso o build usa --no-daemon
#   (o gradle.properties já traz org.gradle.daemon=false).
# - O Gradle 9.8.2 já está baixado em ~/.gradle; o wrapper não baixa
#   sozinho por causa do proxy autenticado.
set -u
cd "$(dirname "$0")/.." || exit 1
LOG=/tmp/build-apk.log
: > "$LOG"

JAVA_BIN=/usr/lib/jvm/java-21-openjdk-amd64/bin/java
if [ ! -x "$JAVA_BIN" ]; then
  echo "JDK 21 não encontrado — reinstalando via apt..." | tee -a "$LOG"
  sudo apt-get update >>"$LOG" 2>&1
  sudo apt-get install -y openjdk-21-jdk-headless >>"$LOG" 2>&1
fi
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export ANDROID_HOME=/home/hatch/android-sdk
export ANDROID_SDK_ROOT=/home/hatch/android-sdk
export GRADLE_USER_HOME=/home/hatch/.gradle

"$JAVA_BIN" -version 2>&1 | tee -a "$LOG"
echo "Iniciando assembleDebug --no-daemon ..." | tee -a "$LOG"
cd android || exit 1
# O wrapper calcula o diretório da distribuição a partir da URL e a cópia
# baixada à mão ficou em outro hash: o ./gradlew tentaria baixar o Gradle
# de novo e o proxy barra o download do wrapper (doTunneling falha).
# Usa o binário do Gradle já instalado, com fallback para o wrapper.
GRADLE_BIN=$(ls -d "$GRADLE_USER_HOME"/wrapper/dists/gradle-9.8.2-bin/*/gradle-9.8.2/bin/gradle 2>/dev/null | head -1)
if [ -x "$GRADLE_BIN" ]; then
  echo "Usando Gradle instalado em: $GRADLE_BIN" | tee -a "$LOG"
  "$GRADLE_BIN" assembleDebug --no-daemon --max-workers=1 >>"$LOG" 2>&1
else
  ./gradlew assembleDebug --no-daemon --max-workers=1 >>"$LOG" 2>&1
fi
STATUS=$?
APK="app/build/outputs/apk/debug/app-debug.apk"
if [ $STATUS -eq 0 ] && [ -f "$APK" ]; then
  echo "APK PRONTO: $(pwd)/$APK ($(du -h "$APK" | cut -f1))" | tee -a "$LOG"
else
  echo "BUILD FALHOU (status $STATUS). Últimas 30 linhas do log:" | tee -a "$LOG"
  tail -30 "$LOG"
fi
exit $STATUS
