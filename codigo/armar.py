import re,json,hashlib,os
# nube.json dice a qué base se conecta. Vacío, la app queda como antes: todo en el teléfono
N=json.load(open(os.environ.get('NUBE','nube.json')));S=os.environ.get('SALIDA','../docs')
h=open('base.html').read()
def r(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:50]); h=h.replace(a,b)
h,n=re.subn(r'<meta name="claude:search"[^>]*>\n','',h); assert n==1
h,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','''<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="icon" href="icon-192.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Soy Pesito"><meta property="og:locale" content="es_AR"><meta property="og:url" content="https://nicorodriguezz.github.io/pesito-app/"><meta property="og:title" content="Soy Pesito: gastos y pagos"><meta property="og:description" content="Tu plata ordenada, tu cabeza despejada."><meta name="description" content="Tu plata ordenada, tu cabeza despejada."><meta property="og:image" content="https://nicorodriguezz.github.io/pesito-app/compartir.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Soy Pesito">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#111112" media="(prefers-color-scheme:dark)">''',h); assert n==1
r('<style>\n','<style>\n@font-face{font-family:Inter;src:url(inter.woff2) format("woff2");font-weight:100 900;font-display:swap}\n')
r('<!--DATOS-->','<button class="op" id="bxls"><span>Exportar a Excel<small>Todo lo cargado hasta este mes</small></span></button><button class="op" id="bsave"><span>Guardar copia<small>Por si perdés o cambiás el teléfono</small></span></button><button class="op" id="brest"><span>Restaurar copia<small>Trae los datos de una copia guardada</small></span></button><p id="bmsg" role="status" class="hint" style="margin-top:8px"></p><input type="file" id="bfile" accept=".json,application/json" hidden>')
i=h.index('<script>\n{\n// Íconos'); h=h[:i]+'<script>\n'+open('local.js').read()+'</script>\n'+(open('nube.js').read().replace('/*NUBE*/null',json.dumps(N)) if N else '')+h[i:]
r('<!--CUENTA-->','<div class="card lst" id="cu_card"></div>' if N else '')
r('</body>',open('extra.js').read()+open('cuenta.js').read()+'</body>')
v=hashlib.sha1(h.encode()).hexdigest()[:8]; r("V='VERSION'","V='"+v+"'")
open(S+'/index.html','w').write(h)
open(S+'/manifest.webmanifest','w').write(json.dumps({"name":"Soy Pesito: gastos y pagos","short_name":"Soy Pesito","lang":"es","id":"./","start_url":"./","scope":"./","display":"standalone","share_target":{"action":"./compartir","method":"POST","enctype":"multipart/form-data","params":{"title":"title","text":"text","files":[{"name":"archivo","accept":["application/pdf",".pdf","text/csv",".csv","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",".xlsx","application/vnd.ms-excel",".xls"]}]}},"background_color":"#111112","theme_color":"#111112","shortcuts":[{"name":"Cargar un gasto","short_name":"Gasto","url":"./?gasto","icons":[{"src":"icon-192.png","sizes":"192x192"}]},{"name":"Ver lo que vence","short_name":"Vence","url":"./?alertas","icons":[{"src":"icon-192.png","sizes":"192x192"}]}],"icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},ensure_ascii=False))
open(S+'/sw.js','w').write(open('sw.js').read().replace('VERSION',v))
