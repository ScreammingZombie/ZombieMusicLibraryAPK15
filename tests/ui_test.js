// Prueba de la interfaz de la app con jsdom (necesita: npm install jsdom) contra build/zs_linux ya corriendo.
// Uso: node ui_test.js   (con el servidor de prueba iniciado)
const {JSDOM}=require('jsdom'); const fs=require('fs'); const path=require('path');
const dir=path.join(__dirname,'..','android','assets','www')+'/';
let html=fs.readFileSync(dir+'index.html','utf8').replace('<script src="app.js"></script>','<script>'+fs.readFileSync(dir+'app.js','utf8')+'</script>');
const errs=[];
const dom=new JSDOM(html,{url:'http://localhost/index.html?server=127.0.0.1:41889',runScripts:'dangerously',pretendToBeVisual:true,
 beforeParse(w){ w.fetch=(u,o)=>fetch(u,o); w.addEventListener('error',e=>errs.push(String(e.message))); w.Element.prototype.setPointerCapture=function(){}; w.HTMLElement.prototype.setSelectionRange=undefined; }});
const w=dom.window, d=w.document;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function fire(el,type,props){ const e=new w.Event(type,{bubbles:true,cancelable:true}); Object.assign(e,props||{}); el.dispatchEvent(e); }
(async()=>{
 await sleep(500);
 console.log('tiles:',[...d.querySelectorAll('.tile .lbl')].map(x=>x.textContent).join(' | '));
 console.log('status:',d.querySelector('#statusText').textContent);
 for(const t of [...d.querySelectorAll('.tile')]){
   fire(t,'click'); await sleep(250);
   const title=d.querySelector('#remoteTitle').textContent;
   console.log('open',title,'buttons:',d.querySelectorAll('#remoteBody button').length);
   if(title==='Power'){ fire([...d.querySelectorAll('#remoteBody .kbtn')][0],'click'); }
   if(title==='Navigation'){ const b=[...d.querySelectorAll('#remoteBody .kbtn')][0]; fire(b,'pointerdown',{preventDefault(){}}); fire(b,'pointerup'); }
   if(title==='Keyboard'){ const inp=d.querySelector('#typebox'); inp.value=inp.value+'ho'; fire(inp,'input'); await sleep(100); inp.value=inp.value.slice(0,-1); fire(inp,'input'); await sleep(100); fire(inp,'keydown',{key:'Enter'}); }
   if(title==='Task Manager'||title==='Winamp'||title==='VLC'){ await sleep(400); }
   w.zrBack(); await sleep(50);
 }
 console.log('errores JS:',errs);
 process.exit(0);
})();
