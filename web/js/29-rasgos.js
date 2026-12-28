/* ---------- Personajes › Rasgos ----------
   Tablas del sistema cortesano: rejilla × objeto × nivel. Se leen de RASGOS (datos/rasgos.json),
   lo mismo que consulta la ficha de Perfil, así que un cambio allí se ve en los dos sitios. */
const RAS_NIVELES=["2","1","0","-1","-2"];
const ras={modo:"tabla",et:"adulto",g:"yo",o:"demas",i:"2",f:false,q:"",sel:null,rama:{},va:"humanitario"};
let rasReglas=null;
const rasObj=()=>(CARACTER.objetos||[]).filter(o=>RASGOS.casillas.yo[o.id]);
/* Etapas de la niñez (infancia, escuela): rejillas, ejes y objetos propios, en caracter.json › etapas */
const rasEt=()=>ras.et==="adulto"?null:(CARACTER.etapas||[]).find(e=>e.id===ras.et);
const rasRejs=()=>rasEt()?.rejillas||CARACTER.rejillas;
const rasRej=id=>rasRejs().find(r=>r.id===id);
const rasEje=id=>rasEt()?.ejes.find(e=>e.id===id)||CARACTER.ejes.find(e=>e.id===id);
const rasNom=(z,o=ras.o)=>carRama(ras.f&&z[3]||z[0],o,ras.rama[o]);
/* Vicio: resistir la tentación se paga con estrés (ver Reglas › Vicio) */
const rasResiste=(o,i)=>o==="vicio"?{"0":"0,05","-1":"0,10","-2":"0,25"}[i]:null;
/* Arte cuesta menos a los imaginativos */
const rasImag=(o,i)=>o==="arte"?{"2":"1,5","1":"0,5","0":"0"}[i]:null;
const rasTxt=e=>ras.f&&e[3]||e[2];
const rasPrecio=(o,i)=>({dios:{"-1":"0","-2":"0,5"},vicio:{"0":"0","-1":"0","-2":"0"},arte:{"0":"0,25","-1":"0","-2":"0,25"}}[o]||{})[i]??{"2":"2","1":"1","0":"0,5","-1":"0,25","-2":"0"}[i];
function rasEfecto(i,corto){
  const e=RASGOS.efectos[i], m=CAR_RASGO[e[0]]||["",""];
  return el("li",{title:corto?rasTxt(e):null},el("span",{role:"img","aria-label":m[1],title:m[1]},m[0]),el("span",{},el("b",{},e[1]),corto?"":": "+rasTxt(e)));
}
/* Personajes del libro que ocupan esa casilla con ese nivel del objeto */
function rasQuien(g,o,i,k){
  const r=rasRej(g);
  return (LIBRO||[]).filter(p=>{
    const c=p.caracter; if(c?.sistema!==2||String(c.objetos?.[o])!==i)return false;
    const x=carCasilla(c.ejes?.[r.x]), y=carCasilla(c.ejes?.[r.y]);
    return x!=null&&y!=null&&y*4+x===k;
  });
}
function rasBoton(txt,on,fn,extra){return el("button",{type:"button",class:"btn sm ras-b","aria-pressed":String(on),onclick:fn,...extra},txt)}
function rasPon(cambio){Object.assign(ras,{sel:null},cambio);renderRasgos()}
function rasTabla(){
  const r=rasRej(ras.g), ex=rasEje(r.x), ey=rasEje(r.y), o=rasObj().find(x=>x.id===ras.o), T=RASGOS.casillas[ras.g][ras.o]?.[ras.i], filas=r.casillas.length;
  if(!T)return [el("p",{class:"note"},"Faltan las casillas de "+carObjNombre(o,true)+" en "+r.nombre+". Por ahora solo están las de El yo.")];
  const nivel=[...new Set(T.flatMap(z=>z[2]))].filter(x=>T.every(z=>z[2].includes(x)));
  const nums=T[0][4]&&T.every(z=>z[4]===T[0][4])?T[0][4]:null;
  const grado=(e,n)=>el("span",{},(e.emojis||[])[n]||"",el("b",{},(ras.f&&e.grados_f||e.grados)[n]));
  const t=el("div",{class:"ras-tabla",role:"group","aria-label":r.nombre+", "+carObjNombre(o,true)});
  t.append(el("div",{class:"ras-esq"},ey.nombre+" ↓",el("br"),ex.nombre+" →"));
  for(let c=0;c<4;c++)t.append(el("div",{class:"ras-cab"},grado(ex,c)));
  for(let f=filas-1;f>=0;f--){
    t.append(el("div",{class:"ras-fila"},grado(ey,f)));
    for(let c=0;c<4;c++){
      const k=f*4+c, z=T[k], base=(ras.f&&r.casillas_f||r.casillas)[filas-1-f][c], quien=rasQuien(ras.g,ras.o,ras.i,k);
      t.append(el("div",{class:"ras-cel"+(ras.sel===k?" sel":""),"data-k":k},
        el("small",{},(ex.emojis||[])[c]+" "+(ey.emojis||[])[f]+" "+base),
        el("strong",{},rasNom(z)),
        el("ul",{},...z[1].map(x=>rasEfecto(x))),
        z[4]&&!nums?el("small",{class:"ras-num"},z[4]):null,
        quien.length?el("div",{class:"ras-quien"},...quien.map(p=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaL(p,true)},p.nombre))):null));
    }
  }
  return [
    el("div",{class:"ras-nivel"},
      el("h3",{},(o.emojis?.[ras.i]||"")+" "+carObjNombre(o,true)+" "+CAR_SIG[ras.i]+" · "+(CARACTER.interes_v2?.[ras.i]||"")),
      el("p",{class:"note"},"Cuesta "+rasPrecio(ras.o,ras.i)+(rasPrecio(ras.o,ras.i)==="2"||rasPrecio(ras.o,ras.i).startsWith("0")?" puntos":" punto")+(rasResiste(ras.o,ras.i)?" y "+rasResiste(ras.o,ras.i)+" de estrés cada vez que resiste la tentación":"")+(rasImag(ras.o,ras.i)?" ("+rasImag(ras.o,ras.i)+" si es Imaginativo)":"")+". "+(nivel.length?"Lo que comparten todas sus casillas:":"Sus casillas no comparten ningún efecto.")),
      nivel.length?el("ul",{class:"ras-comun"},...nivel.map(x=>rasEfecto(x))):null,
      nums?el("p",{class:"note"},nums):null),
    el("div",{class:"ras-scroll"},t)];
}
/* Rejilla sin objetos (El mundo): cada casilla suma lo que da su columna y lo que da su fila (ejes[].efectos),
   y tiene cuatro variantes según el eje principal (rejilla.variantes) */
function rasSola(){
  const r=rasRej(ras.g), ex=rasEje(r.x), ey=rasEje(r.y), filas=r.casillas.length, F=ras.f, va=(r.variantes||[]).find(v=>v.id===ras.va);
  const ef=(e,n)=>(F&&e.efectos_f||e.efectos||[])[n]||"", gr=(e,n)=>(F&&e.grados_f||e.grados)[n];
  const grado=(e,n)=>el("span",{},(e.emojis||[])[n]||"",el("b",{},gr(e,n)));
  const t=el("div",{class:"ras-tabla",role:"group","aria-label":r.nombre});
  t.append(el("div",{class:"ras-esq"},ey.nombre+" ↓",el("br"),ex.nombre+" →"));
  for(let c=0;c<4;c++)t.append(el("div",{class:"ras-cab"},grado(ex,c)));
  for(let f=filas-1;f>=0;f--){
    t.append(el("div",{class:"ras-fila"},grado(ey,f)));
    for(let c=0;c<4;c++){
      const et=rasEt(), k=f*4+c, quien=et?(LIBRO||[]).filter(p=>{const v=p.caracter?.etapas?.[et.id]?.ejes;return v&&carCasilla(v[r.x])===c&&carCasilla(v[r.y])===f}):(LIBRO||[]).filter(p=>p.caracter?.sistema===2&&carCasilla(p.caracter.ejes?.[r.x])===c&&carCasilla(p.caracter.ejes?.[r.y])===f&&(!va||va.ejes.includes(p.caracter.eje))), base=(F&&r.casillas_f||r.casillas)[filas-1-f][c], z=va?.casillas[filas-1-f][c];
      t.append(el("div",{class:"ras-cel"+(ras.sel===k?" sel":""),"data-k":k},
        el("strong",{},z?(F&&z.f||z.n):base),
        z?el("p",{class:"ras-desc"},z.d):null,
        el("ul",{},...[[ex,c],[ey,f]].map(([e,n])=>el("li",{},el("span",{"aria-hidden":"true"},(e.emojis||[])[n]||""),el("span",{},el("b",{},gr(e,n)),": "+ef(e,n))))),
        quien.length?el("div",{class:"ras-quien"},...quien.map(p=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaL(p,true)},p.nombre))):null));
    }
  }
  return [el("div",{class:"ras-nivel"},el("h3",{},r.nombre),el("p",{class:"note"},r.desc||"Qué lo descansa y cuánto imagina. No gasta puntos ni se cruza con los objetos."),
    va?el("p",{},va.emoji+" ",el("b",{},va.nombre),": "+va.desc+". Eje en "+va.ejes.map(id=>carObjNombre(CARACTER.objetos.find(o=>o.id===id),true)).join(", ")+"."):null),el("div",{class:"ras-scroll"},t)];
}
function rasEtapa(){
  const e=rasEt(), sig=CARACTER.etapas.indexOf(e)+1<CARACTER.etapas.length?CARACTER.etapas[CARACTER.etapas.indexOf(e)+1]:null, A=CARACTER.etapa_adulta||{};
  const obj=el("div",{class:"scroll"},el("table",{},el("thead",{},el("tr",{},el("th",{},"Objeto"),el("th",{},"Qué es"),el("th",{},sig?"Pasa a la "+sig.nombre.toLowerCase():"A los "+(A.edad||15)+" años"))),
    el("tbody",{},...e.objetos.map(o=>el("tr",{},el("td",{},o.emoji+" ",el("b",{},o.nombre)),el("td",{},o.desc),el("td",{},o.pasa))))));
  const paso=sig?null:el("div",{class:"ras-nivel"},el("h3",{},"A los "+(A.edad||15)+" años: la edad adulta"),
    el("ul",{class:"note"},...[A.cultivo,A.ejes_con_regla,A.semillas,A.tope_18_nota].filter(Boolean).map(t=>el("li",{},t))));
  return [el("div",{class:"ras-nivel"},el("h3",{},e.nombre+" · "+e.edades),el("p",{class:"note"},e.desc),
      el("p",{class:"note"},"Reparte "+String(e.puntos.total).replace(".",",")+" puntos entre sus "+e.objetos.length+" objetos"+(e.puntos.extra?", más los que traiga de la etapa anterior: "+e.puntos.extra:"")+". "+e.puntos.nota)),
    ...rasSola(), el("div",{class:"ras-nivel"},el("h3",{},"Objetos"),obj), paso];
}
function rasBusca(){
  const q=normTxt(ras.q).trim(), out=[]; let n=0;
  for(const r of CARACTER.rejillas.filter(r=>r.sin_objetos&&!r.variantes))(ras.f&&r.casillas_f||r.casillas).forEach((fila,j)=>fila.forEach((nom,c)=>{
    if(!normTxt(r.casillas[j][c]+" "+(r.casillas_f?.[j][c]||"")).includes(q))return;
    if(n++<60)out.push(el("button",{type:"button",class:"ras-res",onclick:()=>{ras.q="";rasPon({g:r.id,sel:(r.casillas.length-1-j)*4+c});document.querySelector(".ras-cel.sel")?.scrollIntoView({block:"center",inline:"center"})}},el("strong",{},nom),el("small",{},r.nombre)));
  }));
  for(const r of CARACTER.rejillas)for(const v of r.variantes||[])v.casillas.forEach((fila,j)=>fila.forEach((z,c)=>{
    if(!normTxt([z.n,z.f||"",v.nombre].join(" ")).includes(q))return;
    if(n++<60)out.push(el("button",{type:"button",class:"ras-res",onclick:()=>{ras.q="";rasPon({g:r.id,va:v.id,sel:(r.casillas.length-1-j)*4+c});document.querySelector(".ras-cel.sel")?.scrollIntoView({block:"center",inline:"center"})}},el("strong",{},ras.f&&z.f||z.n),el("small",{},r.nombre+" · "+v.emoji+" "+v.nombre)));
  }));
  for(const r of CARACTER.rejillas)for(const o of rasObj())for(const i of RAS_NIVELES)(RASGOS.casillas[r.id]?.[o.id]?.[i]||[]).forEach((z,k)=>{
    const ef=z[1].map(x=>RASGOS.efectos[x][1]);
    if(!normTxt([carRama(z[0],o.id,ras.rama[o.id]),carRama(z[3]||"",o.id,ras.rama[o.id]),...ef].join(" ")).includes(q))return;
    if(n++<60)out.push(el("button",{type:"button",class:"ras-res",onclick:()=>{ras.q="";rasPon({g:r.id,o:o.id,i,sel:k});document.querySelector(".ras-cel.sel")?.scrollIntoView({block:"center",inline:"center"})}},
      el("strong",{},rasNom(z,o.id)),el("small",{},r.nombre+" · "+(o.emojis?.[i]||"")+" "+carObjNombre(o,true)+" "+CAR_SIG[i]+" · "+ef.join(", "))));
  });
  return [el("p",{class:"note","aria-live":"polite"},n?n+(n===1?" rasgo":" rasgos")+(n>60?"; se muestran 60. Escribe algo más para acotar.":""):"Ningún rasgo coincide."),el("div",{class:"ras-lista"},...out)];
}
/* Rama de Arte o de Vicio con la que se leen los nombres */
function rasRamas(){
  const o=rasObj().find(x=>x.id===ras.o); if(!o?.ramas)return [];
  const pon=id=>()=>rasPon({rama:{...ras.rama,[o.id]:id}}), hoy=ras.rama[o.id]||"";
  return [el("div",{class:"ras-grupo",role:"group","aria-label":"Rama de "+carObjNombre(o,true)},rasBoton("Sin rama",!hoy,pon("")),...o.ramas.map(x=>rasBoton(x.nombre,hoy===x.id,pon(x.id))))];
}
function rasCuerpo(){
  const c=$("#ras-cuerpo"); if(!c)return;
  if(ras.modo==="reglas"){
    if(rasReglas!=null){c.innerHTML=rasReglas;return}
    c.replaceChildren(el("p",{class:"note"},"Cargando las reglas…"));
    fetchDato("datos/rasgos-reglas.html").then(r=>r.ok?r.text():Promise.reject()).then(t=>{rasReglas=t;if(ras.modo==="reglas")rasCuerpo()})
      .catch(()=>c.replaceChildren(el("p",{class:"note"},"No se pudieron cargar las reglas. Vuelve a abrir la pestaña para reintentar.")));
    return;
  }
  c.replaceChildren(...(rasEt()?rasEtapa():ras.q.trim().length>1?rasBusca():rasRej(ras.g)?.sin_objetos?rasSola():rasTabla()).filter(Boolean));
}
function renderRasgos(){
  const v=$("#vista-rasgos"); if(!v)return;
  if(!CARACTER||!RASGOS){v.replaceChildren(el("p",{class:"note"},"Cargando los rasgos…"));return}
  const tabla=ras.modo==="tabla", nodos=[
    el("div",{class:"pane-h"},el("h2",{},"Rasgos"),
      el("div",{class:"ras-grupo",role:"group","aria-label":"Vista"},rasBoton("Tablas",tabla,()=>rasPon({modo:"tabla"})),rasBoton("Reglas",!tabla,()=>rasPon({modo:"reglas"}))))];
  if(tabla){
    const q=el("input",{type:"search",autocomplete:"off",placeholder:"Buscar un rasgo o un efecto","aria-label":"Buscar rasgos",value:ras.q,oninput:e=>{ras.q=e.target.value;rasCuerpo()}});
    const fem=el("input",{type:"checkbox",onchange:e=>rasPon({f:e.target.checked})}); fem.checked=ras.f;
    nodos.push(
      el("div",{class:"ras-grupo",role:"group","aria-label":"Etapa"},rasBoton("Adulto",!rasEt(),()=>rasPon({et:"adulto",g:"yo",q:""})),...(CARACTER.etapas||[]).map(e=>rasBoton(e.nombre+" ("+e.edades.replace(" años","")+")",ras.et===e.id,()=>rasPon({et:e.id,g:e.rejillas[0].id,q:""})))),
      el("div",{class:"titulos-tools"},rasEt()?null:q,el("label",{class:"ras-fem"},fem," En femenino")),
      el("div",{class:"ras-grupo",role:"group","aria-label":"Rejilla"},...rasRejs().map(r=>rasBoton(r.nombre,ras.g===r.id,()=>rasPon({g:r.id,q:""})))),
      ...(rasEt()?[]:rasRej(ras.g)?.sin_objetos?[el("div",{class:"ras-grupo",role:"group","aria-label":"Variante"},...(rasRej(ras.g).variantes||[]).map(v=>rasBoton(v.emoji+" "+v.nombre,ras.va===v.id,()=>rasPon({va:v.id,q:""}))))]:[
      el("div",{class:"ras-grupo",role:"group","aria-label":"Objeto"},...rasObj().map(o=>rasBoton((o.emojis?.["2"]||"")+" "+carObjNombre(o,true),ras.o===o.id,()=>rasPon({o:o.id,q:""})))),
      el("div",{class:"ras-grupo",role:"group","aria-label":"Nivel"},...RAS_NIVELES.map(i=>rasBoton(CAR_SIG[i]+" "+(CARACTER.interes_v2?.[i]||""),ras.i===i,()=>rasPon({i,q:""})))),
      ...rasRamas(),
      el("p",{class:"note car-ley"},"🟢 cualidad · 🟡 ambiguo · 🔴 defecto")]));
  }
  nodos.push(el("div",{id:"ras-cuerpo",class:tabla?null:"ras-reglas"}));
  v.replaceChildren(...nodos); rasCuerpo();
}
$("#sub-ras")?.addEventListener("click",()=>setPerSubVista("ras"));
