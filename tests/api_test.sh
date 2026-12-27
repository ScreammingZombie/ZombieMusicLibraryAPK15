#!/bin/bash
# Prueba de la API y del descubrimiento contra la versión de prueba para Linux (build/zs_linux).
# No toca ninguna PC: en Linux las acciones solo se escriben en el log (ver server/os_other.go).
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
"$ROOT/build/zs_linux" > /tmp/zs_api_test.log 2>&1 &
PID=$!; sleep 1
B=localhost:41889
curl -s $B/api/ping; echo
curl -s -X POST "$B/api/key?name=f5&mods=ctrl,shift"; echo
curl -s -X POST --data "hola ñandú" $B/api/text; echo
curl -s $B/api/tasks/procs; echo
curl -s $B/api/winamp/status; echo
curl -s "$B/api/vlc/cmd?c=next"; echo
curl -s -o /tmp/s.jpg -w "screen.jpg %{http_code} %{size_download} %{content_type}\n" "$B/screen.jpg?w=640"
curl -s -o /tmp/z.jpg -w "screen.jpg con zoom %{http_code} %{size_download}\n" "$B/screen.jpg?w=640&q=50&x=0.25&y=0.25&zw=0.5&zh=0.5"
python3 -c "from PIL import Image; im=Image.open('/tmp/s.jpg'); z=Image.open('/tmp/z.jpg'); print('tamaño completo', im.size, '| tamaño con zoom', z.size)"
curl -s "$B/api/winamp/cmd?c=close"; echo
curl -s "$B/api/vlc/cmd?c=close"; echo
curl -s -i -X OPTIONS $B/api/ping | head -4
python3 - <<'PY'
import socket
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM); s.settimeout(2)
s.sendto(b"ZOMBIE_DISCOVER",("127.0.0.1",41889)); print("discovery:", s.recvfrom(200))
PY
echo "--- log del servidor ---"; cat /tmp/zs_api_test.log
kill $PID
