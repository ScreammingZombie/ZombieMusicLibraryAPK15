# Capturas de la UI de la app con Firefox headless + selenium (herramientas usadas: firefox y geckodriver de conda-forge, selenium de pip).
# Requiere el servidor de prueba (build/zs_linux) corriendo. Ajustar rutas de firefox/geckodriver.
import time, os, sys
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
FF='/tmp/ff/bin/firefox'; GK='/tmp/ff/bin/geckodriver'
www=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','android','assets','www','index.html'))
o=Options(); o.binary_location=FF; o.add_argument('-headless')
d=webdriver.Firefox(options=o, service=Service(GK)); d.set_window_size(416,980)
d.get('file://'+www+'?server=127.0.0.1:41889')
time.sleep(1.0); d.save_screenshot('/tmp/s_splash.png'); time.sleep(2.5); d.save_screenshot('/tmp/s_home.png')
for i,n in enumerate(['power','screen','navigation','input','fkeys','tasks','winamp','keyboard','vlc']):
    d.execute_script("document.querySelectorAll('.tile')[%d].click()"%i); time.sleep(1.6)
    d.save_screenshot('/tmp/s_%s.png'%n); d.execute_script("zrBack()"); time.sleep(.2)
d.quit()
