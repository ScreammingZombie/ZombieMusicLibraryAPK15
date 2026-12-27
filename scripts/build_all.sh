#!/bin/bash
# Compila la app Android. (El servidor de Windows ya NO se compila acá: ahora vive en ../ZombieCPUControlAndRemote, en C#.)
set -e
"$(cd "$(dirname "$0")" && pwd)/build_apk.sh"
