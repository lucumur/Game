/* ---------- Caras ---------- */
const PRES={reside:"Reside en el palacio",frecuenta:"Frecuenta la corte",ocasional:"Visitas ocasionales",ausente:"Fuera de Versalles","por verificar":"Presencia sin confirmar"};
function bust(){
  const NS="http://www.w3.org/2000/svg", s=document.createElementNS(NS,"svg"); s.setAttribute("viewBox","0 0 76 92"); s.setAttribute("aria-hidden","true");
  s.innerHTML='<ellipse class="bust-frame" cx="38" cy="46" rx="35" ry="43"/><circle class="bust" cx="38" cy="36" r="13"/><path class="bust" d="M14 80c2-16 12-24 24-24s22 8 24 24z"/><path class="bust" d="M25 30c2-12 24-12 26 0 0-8-6-14-13-14s-13 6-13 14z" opacity=".6"/>';
  return s;
}
let guesses=store.get("vg_guess",{});
function drawUnknown(){
  const b=$("#unknown"); b.innerHTML="";
  const vivos=PERSONAJES.filter(p=>p.presencia_versalles!=="ausente").sort((a,b)=>a.nombre.localeCompare(b.nombre));
  DESCONOCIDOS.forEach(u=>{
    const sel=el("select",{id:"g-"+u.id,"aria-label":"¿Quién es?"},el("option",{value:""},"¿Quién es?"),...vivos.map(p=>el("option",{value:p.id},p.nombre)),el("option",{value:"otro"},"Alguien que no conozco"));
    sel.value=guesses[u.id]||"";
    const st=el("span",{class:"state "+(guesses[u.id]?"guess":"unk")},guesses[u.id]?"Conjetura":"Sin nombre");
    sel.onchange=()=>{guesses[u.id]=sel.value;if(!sel.value)delete guesses[u.id];store.set("vg_guess",guesses);drawUnknown()};
    b.append(el("div",{class:"plate"},bust(),el("span",{class:"tt"},u.desc),el("span",{class:"tt"},"Visto en: "+u.donde),sel,st));
  });
  const n=Object.keys(guesses).length;
  $("#guess-count").textContent=n+" conjetura"+(n===1?"":"s")+" pendiente"+(n===1?"":"s")+(n>=3?" · ya hay suficientes para pedir confirmación al narrador":" · faltan "+(3-n%3)+" para la próxima confirmación");
}
let LIBRO=null,RETR={},curFichaL=null;
/* Libro de caras de Partida: solo quien el personaje ya conoce (se va formando). */
let conocidos=new Set(store.get("vg_conocidos",[]));
const CARAS_VACIO="Todavía no conoces a nadie en la corte. A medida que trates con personas o identifiques rostros sin nombre, tu libro de caras se irá formando aquí.";
const esPartida=()=>appMode==="partida";
const caraConocida=c=>conocidos.has(c.id)||Boolean(c.escritorio_id&&conocidos.has(c.escritorio_id));
function modoCarasUI(){
  const par=esPartida();
  $("#faces-title").textContent=par?"Personas que conoces":"Libro de caras";
  $("#faces-tools").hidden=par&&conocidos.size===0;
  for(const id of ["#f-orden","#f-res","#f-ret"]){
    const e=$(id); if(e)e.hidden=par;
  }
  if($("#f-simbolos"))$("#f-simbolos").hidden=par;
}
const libroDe=id=>LIBRO&&LIBRO.find(c=>c.escritorio_id===id);
function refrescarFichaCasa(){if(typeof fichaActual==="function"&&fichaActual&&!$("#ficha").hidden)fichaActual();else if(curFichaL&&!$("#ficha").hidden)openFichaL(curFichaL)}
function retratoEl(c){const s=RETR[c.id];if(!s)return bust();const i=el("img",{class:"pt",alt:"Retrato de "+(c.nombre_nac||c.nombre)});i.src=s;return i}
const SANGRE_SIMS=["principe-sangre","legitimado","principe-extranjero","rey"];
function llevaParejaEnRetrato(c){
  const ss=simbolosDe(c);
  return ss.includes("dama-corte")||(c?.sexo==="M"&&(SANGRE_SIMS.some(s=>ss.includes(s))||c?.cuna==="real"));
}
function parejaDeRetrato(c){
  if(!c||!llevaParejaEnRetrato(c))return null;
  const eid=c.escritorio_id; if(!eid||typeof LINAJE==="undefined")return null;
  const cons=(LINAJE.consortes||[]).filter(x=>x.a===eid||x.b===eid);
  const vig=cons.find(x=>x.estado==="vigente");
  const prom=!vig?cons.find(x=>x.estado==="prometidos"):null;
  if(vig||prom){
    const m=vig||prom;
    return {id:m.a===eid?m.b:m.a,rol:vig?"Cónyuge":"Prometido/a"};
  }
  const esps=(LINAJE.especiales||[]).filter(e=>(e.de===eid||e.a===eid)&&/^(amante|favorit[ao])/i.test(e.tipo||""));
  if(!esps.length)return null;
  const act=esps.find(e=>!/[–-]\s*17\d{2}\b/.test(e.tipo||""))||esps[0];
  const otro=act.de===eid?act.a:act.de;
  const rol=act.de===eid?act.tipo:(/^amante/i.test(act.tipo)?"Amante":"Pareja");
  return {id:otro,rol};
}
function esMenorNoCasado(c){
  const ed=typeof edadPj==="function"?edadPj(c):parseInt(c?.edad,10);
  if(ed==null||isNaN(ed)||ed>=18)return false;
  const eid=c?.escritorio_id;
  if(eid&&typeof LINAJE!=="undefined"&&(LINAJE.consortes||[]).some(x=>(x.a===eid||x.b===eid)&&x.estado==="vigente"))return false;
  return true;
}
function padreDeRetrato(c){
  if(!c||!esMenorNoCasado(c)||!c.escritorio_id||typeof LINAJE==="undefined")return null;
  const pid=(LINAJE.padres||{})[c.escritorio_id]?.[0];
  return pid?{id:pid,rol:"Padre"}:null;
}
function miniRetratoEl(info,posCls,esFicha=false){
  if(!info?.id)return null;
  const targetLibro=libroDe(info.id);
  if(esPartida()&&(!targetLibro||!caraConocida(targetLibro)))return null;
  const ref=!targetLibro&&typeof LINAJE!=="undefined"?LINAJE.referencias?.[info.id]:null;
  if(!targetLibro&&!ref)return null;
  const nombre=targetLibro?(targetLibro.nombre_nac||targetLibro.nombre):ref.nombre;
  const src=targetLibro?RETR[targetLibro.id]:null;
  const clickable=Boolean(targetLibro||(ref?.fuera_de_corte&&typeof openFichaOtro==="function"));
  const tit=info.rol+": "+nombre;
  const imgWrap=el("span",{class:"mini-retrato-img"},src?el("img",{class:"mini-pt",src,alt:nombre}):bust());
  const nomEl=esFicha?el("span",{class:"ficha-esc-nom"},nombre):null;
  const cls="mini-retrato "+posCls+(esFicha?" ficha-mini":"");
  if(clickable){
    return el("button",{type:"button",class:cls,title:tit,"aria-label":"Ver ficha de "+nombre+" ("+info.rol+")",
      onclick:e=>{e.stopPropagation();if(targetLibro)openFichaL(targetLibro);else openFichaOtro(info.id)}},imgWrap,nomEl);
  }
  return el("span",{class:cls+" estatico",title:tit,"aria-label":tit},imgWrap,nomEl);
}
function plateFaceEl(c,conEscudo=true,conMaterno=false,conVinculos=false){
  const hasH=conEscudo&&typeof Heraldica!=="undefined";
  const escPat=(hasH&&c.casa_id)?Heraldica.escudoEl(c.casa_id,{size:28,rol:"Casa paterna",cls:"esc-pat esc-sobre"}):null;
  const escMat=(hasH&&conMaterno&&c.casa_materna_id)?Heraldica.escudoEl(c.casa_materna_id,{size:24,rol:"Casa materna",cls:"esc-mat esc-sobre-inf"}):null;
  const miniPad=conVinculos?miniRetratoEl(padreDeRetrato(c),"mini-arriba",false):null;
  const miniPar=conVinculos?miniRetratoEl(parejaDeRetrato(c),"mini-abajo",false):null;
  return el("div",{class:"plate-face"},retratoEl(c),escPat,escMat,miniPad,miniPar);
}
function drawFaces(){
  modoCarasUI();
  if(LIBRO&&LIBRO.length)return drawFacesLibro();
  const par=esPartida();
  const q=$("#q").value.trim().toLowerCase();
  const base=par?PERSONAJES.filter(p=>conocidos.has(p.id)):PERSONAJES;
  const list=base.filter(p=>!q||(p.nombre+" "+p.titulo).toLowerCase().includes(q));
  $("#faces-count").textContent=par?list.length+" persona"+(list.length===1?"":"s")+" conocida"+(list.length===1?"":"s"):list.length+" de "+PERSONAJES.length+" personas";
  const b=$("#faces"); b.innerHTML="";
  if(par&&!conocidos.size){b.append(el("p",{class:"note"},CARAS_VACIO));return}
  const ramas={}; list.forEach(p=>(ramas[p.rama.split(" / ")[0]] ||= []).push(p));
  for(const[r,ps]of Object.entries(ramas)){
    const g=el("div",{class:"plates"});
    ps.forEach(p=>g.append(el("button",{class:"plate",onclick:()=>openFicha(p)},el("div",{class:"plate-face"},bust()),el("span",{class:"nm"},p.nombre),el("span",{class:"tt"},p.titulo),el("span",{class:"state ok"},"Identificado"))));
    b.append(el("div",{class:"rama"},el("h3",{},"Casa de "+r.replace("Real","Francia")),g));
  }
  if(!list.length)b.append(el("p",{class:"note"},"Nadie coincide con la búsqueda."));
}
function nombreLibroCardEl(c){
  const nm=el("span",{class:"nm"},c.nombre_nac||c.nombre);
  (c.apodos||[]).forEach(a=>nm.append(el("span",{class:"apodo"}," «"+a+"»")));
  if(c.anterior)nm.append(el("span",{class:"apodo"}," (anteriormente «"+c.anterior+"»)"));
  if(c.anio)nm.append(el("span",{class:"anio"}," "+aniosPj(c)));
  return nm;
}
/* Iconos que filtran: los símbolos de la persona y sus nacionalidades ("nac:<id>").
   Desde la ficha de una casa llega también "casa:<id>", que no tiene icono en la barra. */
const marcasDe=c=>simbolosDe(c).concat((c.nacionalidades||[]).map(n=>"nac:"+n.id));
/* Barra de símbolos: cada icono filtra, y varios a la vez se suman (Duc + Parisien = duques que viven en París).
   Los que dejarían la lista vacía salen atenuados; los que nadie lleva a la fecha de la partida no salen. */
function drawSimBar(list){
  const bar=$("#f-simbolos"); if(!bar)return;
  const foco=document.activeElement?.dataset?.sim, x=bar.querySelector(".sim-filtro")?.scrollLeft||0;
  const cuenta=xs=>{const n={};xs.forEach(c=>new Set(marcasDe(c)).forEach(id=>n[id]=(n[id]||0)+1));return n};
  const enLibro=cuenta(LIBRO), ahora=cuenta(list), grupos={};
  (SIMBOLOS||[]).forEach(s=>{if(enLibro[s.id]||simFiltro.has(s.id))(grupos[s.grupo||"Otros"] ||= []).push(s)});
  const nacs=NACIONALIDADES.map(n=>({id:"nac:"+n.id,nac:n.id,nombre:n.nombre})).filter(s=>enLibro[s.id]||simFiltro.has(s.id));
  if(nacs.length)grupos["Nacionalidades"]=nacs;
  const fila=el("div",{class:"sim-filtro"});
  for(const[g,ss]of Object.entries(grupos))fila.append(el("div",{class:"sim-filtro-g",role:"group","aria-label":g},...ss.map(s=>{
    const on=simFiltro.has(s.id), n=ahora[s.id]||0, ico=s.nac?renderEscudoHeraldicoEl("coronas",s.nac,28):simIcoEl(s.id);
    ico.removeAttribute("title");
    const b=el("button",{type:"button",class:"sim-f"+(s.nac?" sim-f-nac":""),"data-sim":s.id,"aria-pressed":String(on),"aria-label":s.nombre+" ("+n+")",
      title:s.nombre+" · "+n+(s.desc?"\n"+s.desc:""),onclick:()=>{on?simFiltro.delete(s.id):simFiltro.add(s.id);drawFaces()}},ico);
    if(!n&&!on)b.disabled=true;
    return b;
  })));
  bar.replaceChildren(fila);
  if(simFiltro.size){
    const nom=id=>id.startsWith("casa:")?"Casa de "+Heraldica.nombre(id.slice(5)):(id.startsWith("nac:")?getNacionalidad(id.slice(4)):(SIMBOLOS||[]).find(s=>s.id===id))?.nombre||id;
    bar.append(el("div",{class:"sim-filtro-act"},
      ...[...simFiltro].map(id=>el("button",{type:"button",class:"chip","aria-label":"Quitar "+nom(id),onclick:()=>{simFiltro.delete(id);drawFaces()}},nom(id)+" ×")),
      simFiltro.size>1?el("button",{type:"button",class:"btn sm",onclick:()=>{simFiltro.clear();drawFaces()}},"Quitar todos"):null));
  }
  fila.scrollLeft=x;
  if(foco)fila.querySelector('[data-sim="'+foco+'"]')?.focus({preventScroll:true});
}
/* Sin orden elegido, la rejilla se agrupa por el símbolo de dignidad más alto de cada persona. */
const DIGNIDAD_ORDEN=["rey","principe-sangre","legitimado","principe-extranjero","cardenal","duque","grande-espana","obispo","marques-conde","noble-espada","noble-toga","clero","ennoblecido","burguesia","pueblo"];
const PRES_ORDEN=["reside","frecuenta","ocasional","ausente","por verificar"];
function drawFacesLibro(){
  const par=esPartida();
  const norm=s=>typeof normTxt==="function"?normTxt(s):String(s||"").toLowerCase();
  const q=norm($("#q")?.value||"").trim();
  const ord=par?"":($("#f-orden")?.value||""), fr=par?"":($("#f-res")?.value||""), fret=par?"":($("#f-ret")?.value||"");
  modoCarasUI();
  const hNom=id=>typeof Heraldica!=="undefined"?Heraldica.nombre(id):"";
  const pobNom=id=>typeof getPoblacion==="function"?(getPoblacion(id)?.nombre||""):"";
  const nacsTxt=c=>(c.nacionalidades||[]).map(n=>typeof getNacionalidad==="function"?(getNacionalidad(n.id)?.nombre||n.id):n.id).join(" ");
  const base=par?LIBRO.filter(caraConocida):LIBRO;
  const resDe=c=>Array.isArray(c.residencia)?c.residencia:c.residencia?[c.residencia]:[];
  const previa=base.filter(c=>
    (!fr||resDe(c).includes(fr))
    &&(!fret||(fret==="sin"?!RETR[c.id]:Boolean(RETR[c.id])))
    &&(!q||norm([
      c.nombre,c.nombre_nac,(c.apodos||[]).join(" "),(c.apelaciones||[]).map(a=>a.texto).join(" "),
      c.titulo_nob,c.puesto,c.casa,hNom(c.casa_id),hNom(c.casa_materna_id),hNom(c.casa_alianza_id),
      pobNom(c.ciudad_nacimiento_id),nacsTxt(c),
      ...(c.nombramientos||[]).map(x=>[x.nombre,x.tipo,x.nota,x.fecha,x.fuente].join(" ")),
      ...(c.patrimonio||[]).map(x=>[x.nombre,x.tipo,x.nota,x.fecha,x.fuente].join(" "))
    ].join(" ")).includes(q))
  );
  const list=par?previa:previa.filter(c=>{const ss=marcasDe(c);return [...simFiltro].every(id=>id.startsWith("casa:")?Heraldica.coincideCasa(c,id.slice(5)):ss.includes(id))});
  if(!par)drawSimBar(list);
  if(ord&&typeof ORD_KEY!=="undefined"&&ORD_KEY[ord]){
    const k=ORD_KEY[ord];
    list.sort((a,b)=>k(b)-k(a)||(a.orden||0)-(b.orden||0));
  }
  const conR=base.filter(c=>RETR[c.id]).length;
  $("#faces-count").textContent=par?list.length+" persona"+(list.length===1?"":"s")+" conocida"+(list.length===1?"":"s"):`${list.length} de ${LIBRO.length} personas · ${conR} con retrato`;
  const b=$("#faces"); b.innerHTML="";
  if(par&&!conocidos.size){b.append(el("p",{class:"note"},CARAS_VACIO));return}
  const renderCard=c=>{
    const valOrd=ord&&typeof ORD_VAL!=="undefined"&&ORD_VAL[ord]?el("span",{class:"cval"},ORD_VAL[ord](c)):null;
    const orig=!par?origenGridEscudosEl(c):[];
    let simsRow=simbolosEl(c);
    if(orig.length){
      if(simsRow)simsRow.prepend(...orig,el("span",{class:"sim-esc-sep","aria-hidden":"true"}));
      else simsRow=el("div",{class:"simbolos-row","aria-label":"Origen"},...orig);
    }
    return el("div",{class:"plate plate-btn",role:"button",tabindex:"0",
      onclick:()=>openFichaL(c),
      onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openFichaL(c)}}},
      plateFaceEl(c,!par,true,true),nombreLibroCardEl(c),el("span",{class:"tt"},c.titulo_nob||c.titulo||""),el("span",{class:"tt"},c.puesto||c.cargo||""),valOrd,simsRow);
  };
  if(ord==="presencia"){
    const grupos={}; list.forEach(c=>{(grupos[PRES_ORDEN.includes(c.presencia_versalles)?c.presencia_versalles:""] ||= []).push(c)});
    for(const g of [...PRES_ORDEN,""]){
      const cs=grupos[g]; if(!cs)continue;
      const box=el("div",{class:"plates"});
      cs.forEach(c=>box.append(renderCard(c)));
      b.append(el("div",{class:"rama"},el("h3",{class:"rama-sim"},PRES[g]||"Sin confirmar",el("span",{class:"note"},String(cs.length))),box));
    }
  } else if(ord){
    const box=el("div",{class:"plates"}); list.forEach(c=>box.append(renderCard(c))); b.append(box);
  } else {
    const grupos={}; list.forEach(c=>{const ss=simbolosDe(c);(grupos[DIGNIDAD_ORDEN.find(id=>ss.includes(id))||""] ||= []).push(c)});
    for(const g of [...DIGNIDAD_ORDEN,""]){
      const cs=grupos[g]; if(!cs)continue;
      const box=el("div",{class:"plates"});
      cs.forEach(c=>box.append(renderCard(c)));
      const s=(SIMBOLOS||[]).find(x=>x.id===g);
      b.append(el("div",{class:"rama"},el("h3",{class:"rama-sim"},s?simIcoEl(g):null,s?s.nombre:"Otros",el("span",{class:"note"},String(cs.length))),box));
    }
  }
  if(!list.length)b.append(el("p",{class:"note"},"Nadie coincide con la búsqueda."));
}
/* Escudos sobre la foto de la ficha: paterno arriba y materno abajo, con su nombre en un recuadro.
   Si falta la casa, el escudo y el recuadro quedan en blanco y, fuera de Partida, se pulsan para añadirla. */
function fichaEscudoFotoEl(c,rol,campo,cls){
  const par=esPartida(), cid=c[campo], cas=cid?Heraldica.get(cid):null;
  const tit=rol+": "+(cas?cas.nombre:par?"sin identificar":"añadir");
  const attrs={class:"ficha-esc "+cls+(cas?"":" vacio"),title:tit,"aria-label":tit};
  if(!par)Object.assign(attrs,{type:"button",onclick:()=>cas?openFichaCasa(cid):abrirEditorCasa(c,rol,campo)});
  return el(par?"div":"button",attrs,
    cas?Heraldica.escudoEl(cid,{size:42,rol}):el("span",{class:"ficha-esc-hueco"}),
    el("span",{class:"ficha-esc-nom"},cas?cas.nombre:""));
}
function origenGridEscudosEl(c){
  if(typeof tieneEscudoHeraldico!=="function"||typeof renderEscudoHeraldicoEl!=="function")return [];
  const out=[];
  if(c.ciudad_nacimiento_id&&tieneEscudoHeraldico("poblaciones",c.ciudad_nacimiento_id)){
    const pop=typeof getPoblacion==="function"?getPoblacion(c.ciudad_nacimiento_id):null;
    out.push(el("span",{class:"sim-esc-origen",title:"Ciudad de nacimiento: "+(pop?pop.nombre:c.ciudad_nacimiento_id)},renderEscudoHeraldicoEl("poblaciones",c.ciudad_nacimiento_id,30)));
  }
  (Array.isArray(c.nacionalidades)?c.nacionalidades:[]).forEach(n=>{
    if(!n?.id||!tieneEscudoHeraldico("coronas",n.id))return;
    const info=typeof getNacionalidad==="function"?getNacionalidad(n.id):null;
    const nom=(info?info.nombre:n.id)+(n.rol==="naturalizado"?" (naturalizado)":"");
    out.push(el("span",{class:"sim-esc-origen",title:"Nacionalidad: "+nom},renderEscudoHeraldicoEl("coronas",n.id,30)));
  });
  return out;
}
function fichaFotoEl(c){
  const face=el("div",{class:"plate-face ficha-foto"},retratoEl(c));
  if(typeof Heraldica!=="undefined"&&Heraldica.all().length)face.append(
    fichaEscudoFotoEl(c,"Casa paterna","casa_id","esc-arriba"),
    fichaEscudoFotoEl(c,"Casa materna","casa_materna_id","esc-abajo"));
  const miniPad=miniRetratoEl(padreDeRetrato(c),"mini-arriba",true);
  const miniPar=miniRetratoEl(parejaDeRetrato(c),"mini-abajo",true);
  if(miniPad)face.append(miniPad);
  if(miniPar)face.append(miniPar);
  return face;
}
/* Asignar la casa que falta: se elige del catálogo y se guarda en datos/personajes.json con la llave de GitHub. */
function abrirEditorCasa(c,rol,campo){
  const box=$("#ficha .ficha-casa-edit"); if(!box)return;
  const msg=el("span",{class:"note","aria-live":"polite"});
  const sel=el("select",{"aria-label":rol},el("option",{value:""},"Elige la casa…"),
    ...Heraldica.all().slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,"es")).map(x=>el("option",{value:x.id},x.nombre)));
  const ok=el("button",{type:"button",class:"btn sm",onclick:async()=>{
    const v=sel.value; if(!v){msg.textContent="Elige una casa.";return}
    if(!GH_OK){msg.textContent="Para guardar, activa tu llave en Partida → Llave de GitHub.";return}
    ok.disabled=true; msg.textContent="Guardando…";
    try{await GH.doc("personajes/"+c.id).set({[campo]:v});c[campo]=v;try{drawFaces()}catch(e){}if(curFichaL===c&&box.isConnected)renderFichaLBody(c)}
    catch(e){ok.disabled=false;msg.textContent="No se pudo guardar: "+(e&&e.message||e)}
  }},"Guardar");
  box.replaceChildren(el("span",{class:"label"},rol),sel,ok,el("button",{type:"button",class:"btn sm",onclick:()=>box.replaceChildren()},"Cancelar"),msg);
  sel.focus();
}
function fichaCasasEl(c){
  if(typeof Heraldica==="undefined"||!c.casa_id)return null;
  const wrap=el("div",{class:"ficha-casas"}), par=esPartida();
  const addChip=(rol,cid)=>{
    const cas=cid?Heraldica.get(cid):null;
    const nom=cas?cas.nombre:"Por verificar";
    const attrs=cas&&!par?{type:"button",class:"casa-chip",onclick:()=>openFichaCasa(cid)}:{class:"casa-chip static"};
    wrap.append(el(cas&&!par?"button":"div",attrs,Heraldica.escudoEl(cid,{size:30,rol}),el("div",{class:"casa-chip-meta"},el("span",{class:"casa-chip-rol"},rol),el("span",{class:"casa-chip-nom"},nom))));
  };
  addChip("Casa paterna",c.casa_id);
  addChip("Casa materna",c.casa_materna_id);
  if(c.casa_alianza_id)addChip("Alianza marital",c.casa_alianza_id);
  return wrap;
}
function renderFichaLBody(c){
  curFichaL=c;
  const f=$("#ficha"); f.innerHTML="";
  const par=esPartida();
  const nom=(c.nombre_nac||c.nombre)+((c.apodos||[]).length?" «"+c.apodos.join("» «")+"»":"");
  const subNom=[c.anterior?"(antes «"+c.anterior+"»)":"",aniosPj(c," años")].filter(Boolean).join(" · ");
  const cab=el("div",{class:"ficha-cab-izq"},fichaFotoEl(c),el("div",{class:"ficha-casa-edit"}));
  f.append(
    typeof fichaNavBar==="function"?fichaNavBar():el("button",{class:"x","aria-label":"Cerrar",onclick:()=>{f.hidden=true}},"×"),
    el("span",{class:"label"},par?"Persona conocida":"Libro de caras"),
    el("div",{class:"ficha-cab"},cab,typeof simColumnaFichaEl==="function"?simColumnaFichaEl(c):null)
  );
  if(OWNER&&(db||GH_OK)&&!par){
    const msg=el("span",{class:"note","aria-live":"polite"}), inp=el("input",{type:"file",accept:"image/*",hidden:""});
    inp.onchange=async()=>{const fl=inp.files[0];inp.value="";if(!fl)return;msg.textContent="Guardando retrato…";
      try{const img=await achicarImg(fl,700);await (db||GH).doc("retratos/"+c.id).set({img});RETR[c.id]=img;renderFichaLBody(c);try{drawFaces()}catch(e){}}
      catch(e){msg.textContent="No se pudo guardar: "+(e&&e.message||e)}};
    cab.append(el("div",{class:"ficha-up"},inp,el("button",{class:"btn sm",onclick:()=>inp.click()},RETR[c.id]?"Cambiar retrato":"Subir retrato"),
      RETR[c.id]?el("button",{class:"btn sm danger",onclick:async()=>{try{await (db||GH).doc("retratos/"+c.id).delete();delete RETR[c.id];renderFichaLBody(c);try{drawFaces()}catch(e){}}catch(e){msg.textContent="No se pudo quitar."}}},"Quitar"):null,msg));
  }
  cab.append(el("h2",{},nom),subNom?el("p",{class:"note"},subNom):null);

  if(!par&&typeof renderFichaPersonajeTabs==="function"){
    f.append(el("div",{class:"rule"}));
    renderFichaPersonajeTabs(c,f);
  } else {
    const key=c.escritorio_id||c.id, notas=store.get("vg_notas",{});
    const ta=el("textarea",{id:"nota-"+key,placeholder:"Lo que piensas de esta persona. Solo tú lo ves."}); ta.value=notas[key]||"";
    ta.addEventListener("input",()=>{const n=store.get("vg_notas",{});n[key]=ta.value;store.set("vg_notas",n)});
    const dl=el("dl",{});
    [["Rango",(c.rangos||[]).length?rangosEl(c.rangos):""],["Cuna",cunaEl(c)],["Título",c.titulo_nob||c.titulo],["Puesto",c.puesto||c.cargo],["Nació",c.nacimiento],["Ciudad de nacimiento",typeof ciudadNacimientoEl==="function"?ciudadNacimientoEl(c):""],["Nacionalidad",typeof nacionalidadesEl==="function"?nacionalidadesEl(c):""],["Edad",c.edad?c.edad+" años":""],["Casa",!c.casa_id?c.casa:""],["Cónyuge",c.conyuge],["Facción",c.faccion],["Presencia",PRES[c.presencia_versalles]||""],["Dónde vive",c.ubicacion],["Con el rey",c.relacion_rey]]
      .forEach(([k,v])=>{if(v&&v!=="—")dl.append(el("dt",{},k),el("dd",{},v instanceof Node?v:String(v)))});
    f.append(el("div",{class:"rule"}),dl);
    if(c.escritorio_id&&LINAJE.padres)f.append(el("span",{class:"label"},"Familia"),familyBlock(c.escritorio_id));
    f.append(el("span",{class:"label"},"Lo que sabes"),el("p",{class:"note"},"Todavía no has observado nada de esta persona."),
      el("label",{class:"label",for:"nota-"+key},"Tus notas"),ta);
  }
  f.hidden=false; f.querySelector(".x")?.focus();
}
function openFichaL(c,reset=false){
  if(typeof fichaIr==="function")fichaIr(()=>renderFichaLBody(c),reset);
  else renderFichaLBody(c);
}
