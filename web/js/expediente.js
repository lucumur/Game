/* ---------- Expediente suelto (expediente.html?id=conf-…|tema-…[&mes=1722-01][&fecha=1722-06-15]) ----------
   Página ligera para compartir un conflicto o tema del tablero sin cargar el juego.
   Reutiliza el dibujo de 28-gabinete.js; aquí solo van las utilidades mínimas que ese módulo necesita.
   Se lee en modo mundo, con 1722 completo (fecha de referencia 31-12-1722) salvo que el enlace traiga ?fecha=. */
const $=s=>document.querySelector(s);
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(v==null)continue;if(k==="class")e.className=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v)}for(const x of c)if(x!=null&&x!=="")e.append(x);return e};
/* La opción que se marque aquí no toca las partidas guardadas del navegador: memoria de la página solamente. */
const MEM={};
const store={get(k,d){return k in MEM?MEM[k]:d},set(k,v){if(v==null)delete MEM[k];else MEM[k]=v},del(k){delete MEM[k]}};
let appMode="mundo";
const RETR={};
const iso=d=>d.toISOString().slice(0,10);
const EXP_Q=new URLSearchParams(location.search);
let hoy=new Date(Date.UTC(1722,11,31));
if(/^\d{4}-\d{2}-\d{2}$/.test(EXP_Q.get("fecha")||"")){const d=new Date(EXP_Q.get("fecha")+"T00:00:00Z");if(!isNaN(d))hoy=d;}

function expBuscar(data,id,mes){
  for(const sec of data?.gabinetes||[]){
    const t=sec.tablero; if(!t)continue;
    if(mes){
      const m=(t.meses||[]).find(x=>x.mes===mes);
      const x=m&&(m.temas||[]).find(x=>x.ref===id||x.id===id);
      if(x){const r=gabTemaRefItem(sec,x,mes);if(r)return {sec,...r};}
    }
    /* alias: ids antiguos de un tema que pasó a conflicto, para que sus enlaces sigan sirviendo */
    const c=(t.conflictos||[]).find(x=>x.id===id||(Array.isArray(x.alias)&&x.alias.includes(id))); if(c)return {sec,tipo:"conflicto",item:c};
    const tm=(t.temas||[]).find(x=>x.id===id); if(tm)return {sec,tipo:"tema",item:tm};
    for(const m of t.meses||[]){
      const x=(m.temas||[]).find(x=>!x.ref&&x.id===id); if(x)return {sec,tipo:"tema",item:x};
    }
  }
  return null;
}
async function expArrancar(){
  const hoja=$("#exp-hoja"), id=EXP_Q.get("id")||"", mes=EXP_Q.get("mes")||null;
  const aviso=txt=>{hoja.innerHTML="";hoja.append(el("p",{class:"note"},txt),el("p",{},el("a",{class:"btn sm",href:"./"},"Ir al Escritorio de Versalles")));};
  if(!id)return aviso("Este enlace no indica ningún expediente.");
  let data=null;
  try{const r=await fetch("datos/gabinete.json",{cache:"no-cache"});data=r.ok?await r.json():null;}catch(e){}
  try{const r=await fetch("datos/indice.json",{cache:"no-cache"});if(r.ok){const idx=await r.json();gabSetExpImg(idx.expedientes);(idx.retratos||[]).forEach(f=>{RETR[f.replace(/\.\w+$/,"")]="datos/retratos/"+f});}}catch(e){}
  if(!data)return aviso("No se pudo cargar el archivo de expedientes.");
  const hit=expBuscar(data,id,mes);
  if(!hit)return aviso("No existe ningún expediente con ese enlace.");
  hoja.innerHTML="";
  hoja.append(...gabTableroItemNodes(hit.sec,hit.tipo,hit.item).filter(Boolean));
  const tit=hit.tipo==="conflicto"?gabConflictoTitulo(hit.item):hit.item.tema;
  document.title=`${tit} · Escritorio de Versalles`;
  const acc=$("#exp-acciones"); acc.innerHTML="";
  const url=location.href;
  const b=el("button",{type:"button",class:"btn sm",onclick:async()=>{
    let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch(e){}
    if(!ok){try{window.prompt("Copia el enlace:",url)}catch(e){}}
    b.textContent=ok?"✓ Enlace copiado":"🔗 Copiar enlace";
  }},"🔗 Copiar enlace");
  acc.append(b);
}
document.addEventListener("DOMContentLoaded",expArrancar);
