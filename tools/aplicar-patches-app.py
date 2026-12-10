#!/usr/bin/env python3
"""Reaplica os patches do app sobre uma cópia nova da v3 (ou v4).

Uso:
    python3 tools/aplicar-patches-app.py [caminho-da-v3.html]

Sem argumento, usa ../Configurador_de_Quadros_MT___Carmehil__v3.html.
Copia a v3 para www/index.html, o catalogo.json para www/catalogo.json
e aplica, nesta ordem:
  1. links de manifest / theme-color (PWA);
  2. Three.js local (vendor/three.min.js) em vez do CDN;
  3. pdf.js local (BASE = 'vendor/') em vez do CDN;
  4. salvar PDF no app via Filesystem + Share (antes do fallback <a download>);
  5. ponte do app: service worker (só web), botão voltar do Android e
     barra de status escura (só Capacitor).

Depois rode: npm run sync   (copia o www/ para dentro do android/)
E valide com: node teste-app.js   (esperado: 19/19 PASS, nenhum FAIL)
"""
import pathlib
import sys

APP = pathlib.Path(__file__).resolve().parent.parent
ORIG = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else APP.parent / "Configurador_de_Quadros_MT___Carmehil__v3.html"
DEST = APP / "www" / "index.html"

text = ORIG.read_text(encoding="utf-8")
(APP / "www" / "catalogo.json").write_text(
    (APP.parent / "catalogo.json").read_text(encoding="utf-8"), encoding="utf-8"
)

# 1. manifest / theme-color
old = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
if "manifest.webmanifest" not in text:
    assert text.count(old) == 1
    text = text.replace(
        old,
        old + '\n<meta name="theme-color" content="#12161B">\n'
        '<link rel="manifest" href="manifest.webmanifest">\n'
        '<link rel="apple-touch-icon" href="icon-192.png">',
        1,
    )

# 2. Three.js local
old = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
if "vendor/three.min.js" not in text:
    assert text.count(old) == 1
    text = text.replace(old, '<script src="vendor/three.min.js"></script>')

# 3. pdf.js local
old = "const V = '3.11.174', BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + V + '/';"
if "BASE = 'vendor/'" not in text:
    assert text.count(old) == 1
    text = text.replace(
        old, "const V = '3.11.174', BASE = 'vendor/'; // no app: pdf.js local (offline); na v3 original, BASE era o CDN cdnjs"
    )

# 4. PDF no app: Filesystem + Share
old = """  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove();"""
if "Plugins.Filesystem" not in text:
    assert text.count(old) == 1
    new = """  if(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem && window.Capacitor.Plugins.Share){
    try{
      const base64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
      const saved = await window.Capacitor.Plugins.Filesystem.writeFile({ path: filename, data: base64, directory: 'CACHE' });
      try{ await window.Capacitor.Plugins.Share.share({ title: filename, url: saved.uri, dialogTitle: 'Salvar ou compartilhar o PDF' }); }catch(e){}
      return;
    }catch(e){ /* cai para o download do navegador abaixo */ }
  }
""" + old
    text = text.replace(old, new)

# 5. ponte do app
if "Ponte do app" not in text:
    bridge = """
/* --- Ponte do app (só www/index.html; a v3 original não tem este bloco) --- */
(function(){
  try{
    if(!window.Capacitor && typeof navigator !== 'undefined' && 'serviceWorker' in navigator){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    }
    var Cap = window.Capacitor;
    if(!Cap || !Cap.Plugins) return;
    if(Cap.Plugins.StatusBar){ Cap.Plugins.StatusBar.setBackgroundColor({ color: '#12161B' }).catch(function(){}); }
    if(Cap.Plugins.App){
      Cap.Plugins.App.addListener('backButton', function(){
        var vis = 1;
        for(var n = 1; n <= 4; n++){ var el = document.getElementById('step' + n); if(el && el.style.display !== 'none'){ vis = n; break; } }
        if(vis > 1){ showStep(vis - 1); }
        else { try{ Cap.Plugins.App.exitApp(); }catch(e){} }
      });
    }
  }catch(e){}
})();
"""
    idx = text.rfind("</script>")
    assert idx > 0
    text = text[:idx] + bridge + text[idx:]

DEST.write_text(text, encoding="utf-8")
print(f"OK: {ORIG} -> {DEST} ({len(text)} bytes, cdnjs: {text.count('cdnjs.cloudflare.com')})")
