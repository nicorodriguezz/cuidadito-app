# Arma la página que presenta la app: python3 armar.py CARPETA_CON_QRCODE (el paquete qrcode de PyPI, para el dibujo que se escanea)
import sys,os
if len(sys.argv)>1:sys.path.insert(0,os.path.abspath(sys.argv[1]))
import qrcode
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SITIO='https://nicorodriguezz.github.io/cuidadito-app/' # cuando haya dominio propio, se cambia acá
q=qrcode.QRCode(border=0,error_correction=qrcode.constants.ERROR_CORRECT_M);q.add_data(SITIO+'?instalar');q.make(fit=True);M=q.get_matrix();n=len(M)
d=''.join(f'M{x} {y}h1v1h-1z' for y,f in enumerate(M) for x,v in enumerate(f) if v)
QR=f'<svg viewBox="0 0 {n} {n}" role="img" aria-label="Código para abrir Cuidadito en el celular" shape-rendering="crispEdges"><path fill="#17302a" d="{d}"/></svg>'
F='Tu plata ordenada, tu cabeza despejada.'
h=f'''<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cuidadito</title>
<meta name="description" content="{F}"><link rel="canonical" href="{SITIO}web/"><link rel="icon" href="../icon-192.png"><link rel="apple-touch-icon" href="../apple-touch-icon.png"><meta name="theme-color" content="#c4ecdd">
<meta property="og:type" content="website"><meta property="og:site_name" content="Cuidadito"><meta property="og:locale" content="es_AR"><meta property="og:url" content="{SITIO}web/"><meta property="og:title" content="Cuidadito"><meta property="og:description" content="{F}"><meta property="og:image" content="{SITIO}compartir.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<style>
'''+open('estilo.css').read()+'</style></head><body>\n'+open('pagina.html').read().replace('{QR}',QR)+'<script>\n'+open('pagina.js').read()+'</script></body></html>\n'
open('../../docs/web/index.html','w').write(h)
