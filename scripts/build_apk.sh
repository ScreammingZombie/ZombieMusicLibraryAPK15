#!/bin/bash
# Compila Zombie Remote (APK) SIN Gradle ni Android Studio, con herramientas del SDK/paquetes de Ubuntu.
# Variables:
#   KS_FILE  ruta del keystore (por defecto build/zombie.jks)
#   KS_PASS  contraseña del keystore (OBLIGATORIA, no se guarda en ningún archivo)
#   GENERATE_KEYSTORE=1  crea un keystore nuevo si KS_FILE no existe
#   BT, AJ   carpeta de build-tools y ruta de android.jar (valores de Ubuntu 24.04 por defecto)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BT="${BT:-/usr/lib/android-sdk/build-tools/debian}"
AJ="${AJ:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
OUT="$ROOT/build"
KS_FILE="${KS_FILE:-$OUT/zombie.jks}"
[ -n "$KS_PASS" ] || { echo "Falta la variable KS_PASS (contraseña del keystore)"; exit 1; }
mkdir -p "$OUT"
cd "$ROOT/android"
rm -rf "$OUT/apk" && mkdir -p "$OUT/apk/classes"
javac -encoding UTF-8 --release 8 -Xlint:-options -cp "$AJ" -d "$OUT/apk/classes" src/com/pvm/zombieremote/MainActivity.java
"$BT/dx" --dex --output="$OUT/apk/classes.dex" "$OUT/apk/classes"
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$AJ" -F "$OUT/apk/unsigned.apk"
(cd "$OUT/apk" && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/apk/unsigned.apk" "$OUT/apk/aligned.apk"
if [ ! -f "$KS_FILE" ]; then
  if [ "$GENERATE_KEYSTORE" = "1" ]; then
    keytool -genkeypair -keystore "$KS_FILE" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias zombie -keyalg RSA -keysize 2048 -validity 36500 -dname "CN=Zombie Remote, O=P.V.M." >/dev/null 2>&1
  else
    echo "No existe $KS_FILE. Usá el keystore original o ejecutá con GENERATE_KEYSTORE=1 (ver BUILD.md: un keystore nuevo obliga a desinstalar la app anterior)."; exit 1
  fi
fi
apksigner sign --ks "$KS_FILE" --ks-pass env:KS_PASS --key-pass env:KS_PASS --ks-key-alias zombie --out "$OUT/ZombieRemote.apk" "$OUT/apk/aligned.apk"
apksigner verify --verbose "$OUT/ZombieRemote.apk" | head -5
ls -la "$OUT/ZombieRemote.apk"
