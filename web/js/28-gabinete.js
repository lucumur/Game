/* ---------- Gabinete (sección Mundo): estructura compartimental por niveles ---------- */
let GAB_DATA=null, GAB_BY_ID={}, GAB_RAMA_BY_ID={};
let gabRamaActual="panorama", gabActualPorRama={}, gabInit=false;
/* Imágenes de conflictos y temas: web/datos/expedientes/<id>.jpg, listadas en indice.json → expedientes.
   También vale un campo "imagen" con la ruta en el propio conflicto o tema. */
let EXP_IMG={};
function gabSetExpImg(lista){EXP_IMG={};(Array.isArray(lista)?lista:[]).forEach(f=>{EXP_IMG[f.replace(/\.\w+$/,"")]="datos/expedientes/"+f});}
function gabExpImg(item){return (item&&((item.id&&EXP_IMG[item.id])||item.imagen))||null;}
/* Segunda imagen, opcional, encima de la carta: web/datos/expedientes/<id>.carta.jpg (clave "<id>.carta") o campo "imagen_carta". */
const EXP_IMG2_SUF=".carta";
function gabExpImg2(item){return (item&&((item.id&&EXP_IMG[item.id+EXP_IMG2_SUF])||item.imagen_carta))||null;}
function gabExpCartaImgEl(item,alt){const src=gabExpImg2(item);return src?el("div",{class:"gab-exp-carta-img"},gabImgAmpliable(src,alt||"")):null;}
/* Imagen que se abre a tamaño completo en el centro de la pantalla. */
function gabImgAmpliable(src,alt){
  return el("button",{type:"button",class:"gab-ampliable",title:"Ampliar la imagen","aria-label":"Ampliar la imagen"+(alt?": "+alt:""),onclick:()=>gabAmpliar(el("img",{src,alt}),alt)},el("img",{src,alt,loading:"lazy"}));
}
/* Ventana central para imágenes y mapas. Se cierra con ×, con Escape o pulsando fuera; la ficha lateral sigue abierta. */
function gabAmpliar(nodo,titulo){
  document.querySelector(".gab-ampliado")?.remove();
  const antes=document.activeElement;
  const cerrar=()=>{capa.remove();document.removeEventListener("keydown",tecla,true);antes?.focus?.({preventScroll:true});};
  const tecla=e=>{
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();cerrar();}
    else if(e.key==="Tab"){e.preventDefault();x.focus();}
  };
  const x=el("button",{type:"button",class:"x","aria-label":"Cerrar",onclick:cerrar},"×");
  const capa=el("div",{class:"overlay gab-ampliado",onclick:e=>{if(e.target===capa)cerrar();}},
    el("div",{class:"gab-ampliado-caja",role:"dialog","aria-modal":"true","aria-label":titulo||"Imagen ampliada"},
      el("div",{class:"gab-ampliado-cab"},el("strong",{},titulo||""),x),nodo));
  document.addEventListener("keydown",tecla,true);
  document.body.append(capa); x.focus();
}
/* La imagen ocupa toda la carta del tapete: va como fondo del botón, con un velo para que se lea el texto. */
/* URL absoluta: un url() relativo dentro de una variable CSS se resuelve contra la hoja que usa var() (css/), no contra la página. */
function gabTabImgStyle(item){let src=gabExpImg(item);if(!src)return null;src=String(src);if(!/^data:/i.test(src)){try{src=new URL(src,document.baseURI).href}catch(e){}}return `--exp-img:url("${src.replace(/"/g,"%22")}")`;}
function gabTabBannerEl(item){return null;}
let gabAutoFichaVista=null;

function natLabel(k){
  return GAB_DATA?.naturalezas?.[k]||k||"Sin especificar";
}

function setGabineteData(data){
  GAB_DATA=data||null;
  const gabs=Array.isArray(data?.gabinetes)?data.gabinetes:[];
  const ramas=Array.isArray(data?.ramas)?data.ramas:[];
  GAB_BY_ID=Object.fromEntries(gabs.map(g=>[g.id,g]));
  GAB_RAMA_BY_ID=Object.fromEntries(ramas.map(r=>[r.id,r]));
  ramas.forEach(r=>{if(!gabActualPorRama[r.id]||!GAB_BY_ID[gabActualPorRama[r.id]])gabActualPorRama[r.id]=r.raiz_id});
  if(!GAB_RAMA_BY_ID[gabRamaActual]&&ramas[0])gabRamaActual=ramas[0].id;
  const sel=$("#gab-nat");
  if(sel){
    const prev=sel.value; sel.innerHTML="";
    sel.append(el("option",{value:""},"Toda naturaleza"));
    Object.entries(data?.naturalezas||{}).forEach(([k,v])=>sel.append(el("option",{value:k},v)));
    sel.value=prev;
  }
}

function rutaDeGabinete(gabId){
  const ruta=[]; let cur=GAB_BY_ID[gabId]; const vistos=new Set();
  while(cur&&!vistos.has(cur.id)){
    vistos.add(cur.id);
    ruta.unshift(cur);
    cur=cur.padre_id?GAB_BY_ID[cur.padre_id]:null;
  }
  return ruta;
}

function contarDescendientes(gabId,vistos=new Set()){
  const g=GAB_BY_ID[gabId]; if(!g||vistos.has(gabId))return {directos:0,total:0};
  vistos.add(gabId);
  const directos=(g.asientos||[]).length;
  let total=directos;
  (g.asientos||[]).forEach(a=>{
    if(a.subgabinete_id)total+=contarDescendientes(a.subgabinete_id,vistos).total;
  });
  return {directos,total};
}

function setGabRama(ramaId,gabIdOpt=null){
  if(!GAB_RAMA_BY_ID[ramaId])return;
  gabRamaActual=ramaId;
  if(gabIdOpt&&GAB_BY_ID[gabIdOpt])gabActualPorRama[ramaId]=gabIdOpt;
  else if(!gabActualPorRama[ramaId])gabActualPorRama[ramaId]=GAB_RAMA_BY_ID[ramaId].raiz_id;
  document.querySelectorAll("#gab-subtabs [role=tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.rama===ramaId)));
  drawGabinete();
}

function abrirGabinete(gabId){
  /* La mesa 1.II se fusionó con «Los consejos del Rey», que viven en la pestaña Panorama. */
  if(gabId==="gab-1-despachos"&&GAB_RAMA_BY_ID.panorama)return setGabRama("panorama");
  const g=GAB_BY_ID[gabId]; if(!g)return;
  setGabRama(g.rama,g.id);
}

function gabConfBadge(conf){
  /* En pantalla solo se marca lo histórico verificado; probable/dudoso/licencia viven en los datos sin etiqueta. */
  if(conf==="licencia"||conf==="dudoso"||conf==="ficcion")return el("span",{class:"conf-fic",title:"Ficción del juego","aria-label":"Ficción del juego"},"▲");
  if(conf!=="confirmado"&&conf!=="establecido")return null;
  return el("span",{class:"conf-ok",title:"Histórico verificado","aria-label":"Histórico verificado"},"✅");
}

function gabRetratoEl(id,nombre,grande=false){
  const box=el("span",{class:"gab-av"+(grande?" grande":"")});
  const src=typeof RETR!=="undefined"&&id?RETR[id]:null;
  if(src){
    box.append(el("img",{class:"pt",src:src,alt:"Retrato de "+(nombre||id)}));
  }else if(typeof bust==="function"){
    box.append(bust());
  }
  return box;
}

function gabPersonaBtn(id,nombre,grande=false){
  const L=typeof LIBRO!=="undefined"?LIBRO.find(c=>c.id===id||c.escritorio_id===id):null;
  const p=typeof PERSONAJES!=="undefined"?PERSONAJES.find(x=>x.id===id):null;
  const txt=nombre||L?.nombre||p?.nombre||id;
  const img=gabRetratoEl(L?.id||id,txt,grande);
  if(L&&typeof openFichaL==="function")return el("button",{type:"button",class:"btn sm link-ficha gab-pers-btn",onclick:e=>{e.stopPropagation();openFichaL(L)}},img,el("span",{},txt));
  if(p&&typeof openFicha==="function")return el("button",{type:"button",class:"btn sm link-ficha gab-pers-btn",onclick:e=>{e.stopPropagation();openFicha(p)}},img,el("span",{},txt));
  return el("span",{class:"gab-pers-btn"},img,el("span",{},txt));
}

function gabPortadorEl(a,compacto=true){
  const tits=Array.isArray(a.titulares)?a.titulares:[];
  const grande=!compacto;
  if(tits.length){
    const box=el("div",{class:"gab-titulares"});
    const mostrar=compacto?tits.slice(0,3):tits;
    mostrar.forEach(t=>{
      box.append(el("div",{class:"gab-tit-item"},
        gabPersonaBtn(t.id,t.nombre,grande),
        gabConfBadge(t.confianza),
        t.nota?el("span",{class:"gab-tit-nota"},t.nota):null
      ));
    });
    if(compacto&&tits.length>3){
      box.append(el("span",{class:"note"},`y ${tits.length-3} más en Ficha…`));
    }
    return box;
  }
  if(a.titular_id){
    return el("div",{class:"gab-titulares"},el("div",{class:"gab-tit-item"},gabPersonaBtn(a.titular_id,a.titular_nombre,grande)));
  }
  if(a.tipo_asiento==="colectivo"){
    return el("span",{class:"gab-colectivo"},a.escalafon||a.plazas||"Cuerpo colectivo");
  }
  return el("span",{class:"gab-vacante"},a.titular_nombre||"Por verificar (1722)");
}

function irMapaDesdeGabinete(capa){
  if(!capa)return;
  if(typeof capaFrancia!=="undefined")capaFrancia=capa;
  if(typeof go==="function")go("francia");
}

const GAB_INSIGNIAS={soberania:"👑",gran_oficio:"⚖",comision:"📜",oficio_venal:"🔏",empleo_militar:"⚔",colegiado:"🏛",contrato:"💰"};

function gabInsignia(a){
  return a.insignia||GAB_INSIGNIAS[a.naturaleza]||"⚜";
}

function gabSelloEl(a,grande=false){
  if(a.sello){
    return el("img",{
      class:"gab-sello-img"+(grande?" grande":""),
      src:a.sello,
      alt:a.nombre_fr?`Sello: ${a.nombre_fr}`:`Sello de ${a.nombre}`,
      loading:"lazy"
    });
  }
  return el("span",{class:"gab-insignia","aria-hidden":"true"},gabInsignia(a));
}

/* En la Mesa de Gobierno solo se muestran las mesas: sin niveles, organigrama ni subgabinetes. */
const GAB_RAMAS_SIN_NIVELES=new Set(["consejos","panorama"]);
function gabSinNiveles(g){return !!g&&GAB_RAMAS_SIN_NIVELES.has(g.rama||g.id)}
function gabSubDe(g,a){return a?.subgabinete_id&&!gabSinNiveles(g)?GAB_BY_ID[a.subgabinete_id]||null:null}

/* Filtro por fecha de la partida: un asiento muestra su estado previo hasta estado_desde,
   y los titulares o notas posteriores no aparecen antes de su fecha. */
function gabHoyIsoSeguro(){return typeof gabHoyIso==="function"?gabHoyIso():"1722-06-15";}
function gabAsientoHoy(a){
  if(!a)return a;
  const H=gabHoyIsoSeguro();
  let r=a;
  if(a.estado_desde&&a.estado_desde>H){
    r={...a};
    if(a.estado_previo!==undefined)r.estado=a.estado_previo;
    if(a.capsula_previa!==undefined)r.capsula=a.capsula_previa;
    ["estado_txt","oficio","relevo","resumen"].forEach(k=>{if(a[k+"_previo"]!==undefined)r[k]=a[k+"_previo"];});
  }
  if(Array.isArray(r.titulares)&&r.titulares.some(t=>(t.desde_iso&&t.desde_iso>H)||(t.nota_desde&&t.nota_desde>H))){
    r={...r,titulares:r.titulares.filter(t=>!(t.desde_iso&&t.desde_iso>H)).map(t=>t.nota_desde&&t.nota_desde>H?{...t,nota:t.nota_previa||""}:t)};
  }
  return r;
}
function gabHitosHoy(hitos){
  const H=gabHoyIsoSeguro();
  return (Array.isArray(hitos)?hitos:[]).filter(h=>!h.fecha_iso||h.fecha_iso<=H||h.previsto);
}

function tarjetaAsientoEl(g,a,rutaLabel=null){
  a=gabAsientoHoy(a);
  const sub=gabSubDe(g,a);
  const enl=a.enlace_gabinete_id?GAB_BY_ID[a.enlace_gabinete_id]:null;
  const subN=sub?(sub.asientos||[]).length:0;
  const attrs={class:"gab-card",tabindex:"0",role:"button","aria-label":a.nombre,"data-nat":a.naturaleza||""};
  if(a.estado)attrs["data-estado"]=a.estado;
  attrs.onclick=()=>openFichaAsiento(g.id,a.id);
  attrs.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openFichaAsiento(g.id,a.id)}};
  const card=el("div",attrs,
    el("div",{class:"gab-card-top"},
      el("span",{class:"gab-num"},gabSelloEl(a,false),"#"+a.num),
      el("span",{class:"tag"},natLabel(a.naturaleza))
    ),
    rutaLabel?el("div",{class:"gab-ruta-tag"},rutaLabel):null,
    el("h3",{},a.nombre),
    a.nombre_fr?el("p",{class:"gab-fr"},el("em",{},a.nombre_fr)):null,
    a.estado_txt?el("span",{class:"gab-estado","data-estado":a.estado||""},a.estado_txt):null,
    el("div",{class:"gab-meta"},
      gabPortadorEl(a,true),
      a.plazas?el("span",{class:"note"},a.plazas):null
    ),
    a.resumen?el("p",{class:"gab-desc"},a.resumen):null,
    el("div",{class:"gab-acts"},
      el("button",{type:"button",class:"btn sm",onclick:e=>{e.stopPropagation();openFichaAsiento(g.id,a.id)}},"Ficha"),
      sub?el("button",{type:"button",class:"btn sm gab-btn-sub",onclick:e=>{e.stopPropagation();abrirGabinete(sub.id)}},`▸ Abrir gabinete (${subN})`):null,
      enl?el("button",{type:"button",class:"btn sm",onclick:e=>{e.stopPropagation();abrirGabinete(enl.id)}},`↗ ${enl.codigo} · ${enl.nombre}`):null,
      a.enlace_mapa?.capa?el("button",{type:"button",class:"btn sm",onclick:e=>{e.stopPropagation();irMapaDesdeGabinete(a.enlace_mapa.capa)}},"Mapa de Francia →"):null
    )
  );
  return card;
}

function drawIndiceRama(rama,gabActualId){
  const wrap=$("#gab-indice"); if(!wrap)return;
  wrap.innerHTML="";
  if(gabSinNiveles(rama))return;
  const gabsRama=(GAB_DATA?.gabinetes||[]).filter(g=>g.rama===rama.id);
  const byIdRama=new Set(gabsRama.map(g=>g.id));
  const hijosPorPadre=Object.create(null);
  const raices=[];
  gabsRama.forEach(g=>{
    if(g.padre_id&&byIdRama.has(g.padre_id)){
      (hijosPorPadre[g.padre_id] ||= []).push(g);
    }else{
      raices.push(g);
    }
  });
  const renderNodo=g=>{
    const act=g.id===gabActualId;
    const hijos=hijosPorPadre[g.id]||[];
    return el("li",{class:"gab-org-item","data-nivel":String(g.nivel||1)},
      el("button",{type:"button",class:"gab-org-node"+(act?" cur":""),"aria-current":act?"location":null,onclick:()=>abrirGabinete(g.id)},
        el("span",{class:"gab-org-cod"},g.codigo),
        el("span",{class:"gab-org-nom"},g.nombre),
        el("span",{class:"gab-org-cnt"},`${(g.asientos||[]).length}`)
      ),
      hijos.length?el("ul",{class:"gab-org-children"},...hijos.map(renderNodo)):null
    );
  };
  const det=el("details",{class:"leyenda-pleb gab-indice gab-org"},
    el("summary",{},`Mini-organigrama de ${rama.nombre} `,el("span",{},`(${gabsRama.length} gabinetes · clic para desplegar)`)),
    el("ul",{class:"gab-org-tree"},...raices.map(renderNodo))
  );
  wrap.append(det);
}

function gabTimelineEl(hitos){
  hitos=gabHitosHoy(hitos);
  if(!hitos.length)return null;
  return el("div",{class:"gab-timeline"},
    el("div",{class:"gab-tl-head"},el("span",{class:"label"},"Relevos y hitos políticos (1722–1723)")),
    el("div",{class:"gab-tl-track"},
      ...hitos.map(h=>el("div",{class:"gab-tl-item"},
        el("span",{class:"gab-tl-dot","aria-hidden":"true"}),
        el("span",{class:"gab-tl-fecha"},h.fecha),
        el("strong",{class:"gab-tl-tit"},h.titulo),
        h.detalle?el("p",{class:"note"},h.detalle):null
      ))
    )
  );
}

function gabSillaMesaEl(secId,a,opts={}){
  if(!opts.fijo)a=gabAsientoHoy(a);
  const tits=Array.isArray(a.titulares)?a.titulares:[];
  const maxAv=opts.maxAv||2;
  const noms=tits.length?(tits.length<=3?tits.map(t=>t.nombre).join(" · "):(a.titular_nombre||`${tits.length} titulares`)):(a.titular_nombre||a.escalafon||"Por verificar (1722)");
  const avList=(tits.length?tits.slice(0,maxAv):[{id:a.titular_id,nombre:noms}]).map(t=>{
    const tid=t?.id||null;
    const tnom=t?.nombre||noms;
    const L=tid&&typeof LIBRO!=="undefined"?LIBRO.find(c=>c.id===tid||c.escritorio_id===tid):null;
    const src=typeof RETR!=="undefined"&&(L?.id||tid)?RETR[L?.id||tid]:null;
    const img=src?el("img",{class:"pt",src,alt:"Retrato de "+tnom}):(typeof bust==="function"?bust():"");
    const ab=tid&&typeof gabAbrirPersona==="function"?gabAbrirPersona(tid):null;
    /* Foto y nombre del titular abren su ficha de personaje sin pasar por la del asiento. */
    return ab?el("button",{type:"button",class:"gab-silla-av gab-silla-pers",title:"Ficha de "+tnom,"aria-label":"Ficha de "+tnom,
      onclick:e=>{e.stopPropagation();ab()},onkeydown:e=>e.stopPropagation()},img):el("span",{class:"gab-silla-av"},img);
  });
  const nomsEl=()=>{
    const lista=tits.length&&tits.length<=3?tits:(a.titular_id?[{id:a.titular_id,nombre:noms}]:[]);
    if(!lista.length)return el("span",{class:"gab-silla-tit"},noms);
    const out=el("span",{class:"gab-silla-tit"});
    lista.forEach((t,i)=>{
      if(i)out.append(" · ");
      const ab=t.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(t.id):null;
      out.append(ab?el("button",{type:"button",class:"gab-silla-nom-btn",title:"Ficha de "+t.nombre,
        onclick:e=>{e.stopPropagation();ab()},onkeydown:e=>e.stopPropagation()},t.nombre):t.nombre);
    });
    return out;
  };
  const mediaCls="gab-silla-media"+(avList.length>=4?" cuadruple":avList.length===3?" triple":avList.length>1?" doble":"");
  const sub=opts.alPulsar?null:gabSubDe(GAB_BY_ID[secId],a);
  const subN=sub?(sub.asientos||[]).length:0;
  const attrs={
    role:"button",
    tabindex:"0",
    class:"gab-silla",
    "data-estado":a.estado||"",
    "data-nat":a.naturaleza||"",
    "aria-label":`${a.nombre} (${noms})`,
    onclick:()=>opts.alPulsar?opts.alPulsar():openFichaAsiento(secId,a.id),
    onkeydown:e=>{if(e.target!==e.currentTarget)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();opts.alPulsar?opts.alPulsar():openFichaAsiento(secId,a.id)}}
  };
  if(opts.pos)attrs["data-pos"]=opts.pos;
  if(opts.fueraMes)attrs["data-mes"]="fuera";
  const tab=opts.tablero;
  const cap=opts.preside?{texto:"Preside",tono:"verde"}:(opts.capsula||a.capsula||null);
  const bodyNodes=[
    (!a.capsula&&!opts.capsula&&a.estado_txt)?el("span",{class:"gab-estado","data-estado":a.estado||""},a.estado_txt):null,
    a.resumen?el("p",{class:"gab-silla-desc"},a.resumen):null,
    tab?.rol?el("div",{class:"gab-silla-rol"},
      el("div",{class:"gab-hub-top"},
        el("span",{class:"gab-tab-papel"},tab.rol.papel),
        gabConfEtq(tab.rol.conf)
      ),
      tab.rol.detalle?el("p",{class:"gab-silla-desc"},tab.rol.detalle):null
    ):(tab&&a.estado==="exilio"?el("div",{class:"gab-silla-rol ausente"},
      el("span",{class:"gab-tab-papel"},"Ausente del despacho"),
      el("p",{class:"gab-silla-desc"},a.ausente_txt||(a.id==="c-canciller"?"En Fresnes desde feb. 1722":"No asiste al consejo"))
    ):null),
    tab&&(tab.salientes.length||tab.entrantes.length)?el("div",{class:"gab-silla-vincs"},
      ...tab.salientes.map(v=>el("button",{
        type:"button",
        class:"gab-vinc-chip",
        title:v.detalle||"",
        onclick:e=>{e.stopPropagation();openFichaTableroItem(tab.sec,"vinculo",v)}
      },`→ ${v.a} · ${v.tipo}`)),
      ...tab.entrantes.map(v=>el("button",{
        type:"button",
        class:"gab-vinc-chip entrante",
        title:v.detalle||"",
        onclick:e=>{e.stopPropagation();openFichaTableroItem(tab.sec,"vinculo",v)}
      },`← ${v.de} · ${v.tipo}`))
    ):null,
    sub?el("button",{type:"button",class:"btn sm gab-btn-sub gab-silla-sub",onclick:e=>{e.stopPropagation();abrirGabinete(sub.id)}},`▸ Abrir gabinete (${subN})`):null
  ].filter(Boolean);

  return el("div",attrs,
    el("div",{class:"gab-silla-bar"},
      a.num_txt!=null?el("span",{class:"gab-silla-num"},a.num_txt):el("span",{class:"gab-silla-num"},"#"+a.num),
      cap?el("span",{class:`gab-preside-pill ${cap.tono||"verde"}`},el("span",{class:"gab-preside-dot","aria-hidden":"true"}),cap.texto):null
    ),
    el("div",{class:"gab-silla-head"},
      opts.sinAv?el("span"):el("div",{class:mediaCls},...avList),
      el("div",{class:"gab-silla-id"},
        el("strong",{class:"gab-silla-nom"},a.nombre),
        a.nombre_fr?el("span",{class:"gab-silla-fr"},a.nombre_fr):null,
        nomsEl()
      ),
      el("span",{class:"gab-silla-sello"},gabSelloEl(a,false))
    ),
    (bodyNodes.length||opts.extra)?el("div",{class:"gab-silla-body"},...bodyNodes,...(opts.extra||[])):null
  );
}

function gabTapisImpEl(sec){
  if(!sec||!sec.importancia)return null;
  return el("div",{class:"gab-tapis-imp"},
    el("span",{class:"gab-tapis-imp-lbl"},"Importancia en 1722"),
    el("p",{},sec.importancia)
  );
}

const GAB_CONF_ETQ={establecido:"establecido",confirmado:"confirmado",probable:"probable",dudoso:"dudoso",licencia:"licencia creativa"};
function gabConfEtq(c){return typeof gabConfBadge==="function"?gabConfBadge(c):(c?el("span",{class:"gab-tab-conf","data-conf":c},GAB_CONF_ETQ[c]||c):null);}

function gabNormStr(s){
  return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}

function gabTableroDataParaAsiento(sec,a,f=null){
  const t=sec?.tablero;
  if(!t)return {rol:null,salientes:[],entrantes:[]};
  let rol=(t.roles||[]).find(r=>r.asiento_id===a.id)||null;
  /* rol.tramos[{desde,papel,detalle}]: el papel cambia con la fecha y no adelanta lo que aún no ha pasado. */
  if(rol&&Array.isArray(rol.tramos)&&rol.tramos.length){
    const fx=f||gabHoyIso();
    const tr=rol.tramos.filter(x=>!x.desde||x.desde<=fx).pop();
    rol=tr?{...rol,...tr}:rol;
  }
  const hay=gabNormStr([a.titular_nombre,rol?.persona,...(a.titulares||[]).map(x=>x.nombre)].filter(Boolean).join(" "));
  const match=nom=>{
    const n=gabNormStr(nom);
    return Boolean(n&&hay.includes(n));
  };
  const salientes=(t.vinculos||[]).filter(v=>match(v.de));
  const entrantes=(t.vinculos||[]).filter(v=>match(v.a));
  return {rol,salientes,entrantes};
}

/* Expedientes del tablero: se muestran solo hasta la fecha de la partida (hoy). Lo posterior queda abierto. */
function gabHoyIso(){return (typeof hoy!=="undefined"&&hoy&&typeof iso==="function")?iso(hoy):"1722-06-15";}
function gabExpedienteNodes(x){
  if(!x)return [];
  const H=gabHoyIso();
  const abierto=Boolean(x.fecha_iso&&x.fecha_iso>H);
  const blk=(tit,...nodes)=>el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},tit),...nodes);
  const p=t=>t?el("p",{},t):null;
  const persona=(nombre,id,extra)=>{
    const ab=id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(id):null;
    const nom=ab?el("button",{type:"button",class:"btn sm link-ficha",onclick:ab},nombre):el("strong",{},nombre);
    return el("li",{},nom,extra?el("span",{class:"note"}," · "+extra):null);
  };
  const out=[el("div",{class:"rule"}),el("span",{class:"label gab-exp-tit"},abierto?"Expediente abierto · sin resolver":"Expediente")];
  if(x.antecedentes)out.push(blk("Antecedentes",p(x.antecedentes)));
  if(x.situacion)out.push(blk("Situación",p(x.situacion)));
  if(x.en_la_corte)out.push(blk("Lo que se dice en la corte",p(x.en_la_corte)));
  if(x.en_el_despacho)out.push(blk("Lo que pesa en el despacho",p(x.en_el_despacho)));
  if(x.discusion)out.push(blk("Qué se discute",p(x.discusion)));
  if(Array.isArray(x.posturas)&&x.posturas.length)out.push(blk("Posturas",el("ul",{class:"gab-poderes-list"},...x.posturas.map(o=>persona(o.quien,o.id,o.postura)))));
  if(Array.isArray(x.opciones)&&x.opciones.length)out.push(blk("Opciones sobre la mesa",el("ol",{class:"gab-poderes-list"},...x.opciones.map(o=>typeof o==="string"?el("li",{},o):el("li",{},o.opcion,o.quien?el("span",{class:"note"}," · "+o.quien):null)))));
  if(x.decision&&!abierto)out.push(blk("Qué se decidió",p(x.decision)));
  if(x.proximo_paso)out.push(blk("Próximo paso",p(x.proximo_paso)));
  if(Array.isArray(x.implicados)&&x.implicados.length)out.push(blk("Implicados",el("ul",{class:"gab-poderes-list"},...x.implicados.map(o=>persona(o.nombre,o.id,abierto?null:o.postura)))));
  const cons=(Array.isArray(x.consecuencias)?x.consecuencias:[]).filter(c=>!abierto&&(!c.fecha_iso||c.fecha_iso<=H));
  if(cons.length)out.push(blk("Consecuencias",el("ul",{class:"gab-poderes-list"},...cons.map(c=>el("li",{},c.texto)))));
  const hit=(Array.isArray(x.hitos)?x.hitos:[]).filter(h=>h.fecha_iso&&h.fecha_iso<=H);
  if(hit.length)out.push(blk("Hechos recientes",el("ul",{class:"gab-poderes-list"},...hit.map(h=>el("li",{},h.texto)))));
  return out;
}

/* Expediente contemporáneo: se lee en su fecha, con la decisión todavía en duda.
   Carta en presente, fichas de bandos y opciones seleccionables con sus consecuencias inmediatas. */
/* La opción elegida en cada expediente se guarda con la partida (vg_expedientes). */
function gabExpGetEleccion(key){const o=typeof store!=="undefined"?store.get("vg_expedientes",{}):{};return (o&&o[key])||null;}
function gabExpSetEleccion(key,val){
  if(typeof store==="undefined")return;
  const o={...(store.get("vg_expedientes",{})||{})};
  if(val)o[key]=val; else delete o[key];
  store.set("vg_expedientes",Object.keys(o).length?o:null);
  /* La mesa de Regencia muestra la opción elegida junto a la carta: se repinta al elegir. */
  if(typeof gabTrasEleccion==="function")gabTrasEleccion();
}
let gabTrasEleccion=null;
function gabExpClave(item){return (item.id||item.titulo)+(item._mes?"@"+item._mes:"");}
/* Antes de la fecha del expediente, el conflicto se muestra con título neutro y solo lo que se sabe. */
function gabConflictoFuturo(item){
  return Boolean(item&&item.expediente&&item.expediente.fecha_iso&&item.expediente.fecha_iso>gabHoyIso()&&(item.titulo_previo||item.previo));
}
function gabConflictoTitulo(item){return gabConflictoFuturo(item)?(item.titulo_previo||item.titulo):item.titulo;}
function gabConflictoFecha(item){return gabConflictoFuturo(item)?(item.fecha_previa||""):item.fecha;}
function gabDecisionVisible(item){
  return Boolean(item&&item.decision_corta&&(!item.decision_fecha_iso||item.decision_fecha_iso<=gabHoyIso()));
}
/* Puntajes de una opción: efectos sobre los contadores en dos horizontes (inmediato y prolongado).
   Son contadores de coronas, cuerpos y Estado, no de la verdad de los personajes (REGLAS §0). */
const GAB_PUNT_HOR={inmediatos:"En 2 meses",prolongados:"En 2 años"};
function gabExpPuntajesNodes(p){
  if(!p)return [];
  /* Un efecto puede ser un rasgo que el personaje gana a ojos de la corte (sin número). */
  const fmt=e=>e.rasgo?`${e.contador} gana el rasgo «${e.rasgo}»`:`${e.contador}${e.eje?" "+e.eje:""} ${e.delta>0?"+":e.delta<0?"−":"±"}${Math.abs(e.delta)}`;
  const filas=Object.keys(GAB_PUNT_HOR).filter(k=>p[k]&&Array.isArray(p[k].efectos)&&p[k].efectos.length)
    .map(k=>el("li",{},el("span",{class:"gab-exp-k"},(p[k].titulo||GAB_PUNT_HOR[k])+": "),p[k].efectos.map(fmt).join(" · ")));
  return filas.length?[el("span",{class:"label"},"Efectos"),el("ul",{class:"gab-poderes-list gab-exp-punt"},...filas)]:[];
}
const GAB_SELLO_HISTORICA="datos/sellos/regencia/regence.svg";
/* Código de una opción: expediente.codigo (p. ej. «E1», enero, asunto 1) + número de opción; si no hay, la letra. */
function gabOpcionCodigo(x,i){return x&&x.codigo?x.codigo+(i+1):String.fromCharCode(65+i);}
/* Consecuencias de una opción elegida (ficha lateral y tapete de la mesa). */
function gabExpConsecuenciasEl(item,o){
  const cons=(o.consecuencias||[]).map(k=>typeof k==="string"?{texto:k}:k);
  return el("div",{class:"gab-exp-cons"},
    el("span",{class:"label"},"Consecuencias inmediatas"),
    el("ul",{class:"gab-poderes-list"},...cons.map(k=>el("li",{},k.texto," ",gabConfEtq(k.conf)))),
    ...gabExpPuntajesNodes(o.puntajes),
    (o.historica&&gabDecisionVisible(item))?el("p",{class:"gab-exp-hist"},"⚜ Fue el camino que se tomó."):null,
    (o.calificacion&&gabDecisionVisible(item))?el("p",{class:"gab-exp-calif"},el("strong",{},"Calificación: "+o.calificacion),o.calificacion_nota?" · "+o.calificacion_nota:null):null
  );
}
/* Bandos que apoyan una opción y su fuerza sumada (bando.apoya = id de la opción). */
function gabExpApoyosEl(x,o){
  const bs=(Array.isArray(x.bandos)?x.bandos:[]).filter(b=>b.apoya===o.id);
  if(!(x.bandos||[]).some(b=>b.apoya))return null;
  if(!bs.length)return el("span",{class:"note gab-exp-apoyos"},"Nadie la apoya en la mesa.");
  const total=bs.reduce((t,b)=>t+(Number(b.fuerza)||0),0);
  return el("span",{class:"note gab-exp-apoyos"},"Apoyan: "+bs.map(b=>b.nombre+(b.fuerza!=null?" ("+b.fuerza+")":"")).join(", ")+(bs.length>1?" · fuerza total "+total:""));
}
function gabExpContemporaneoNodes(item,opts={}){
  const futuro=gabConflictoFuturo(item);
  /* Un tema reaparece cada mes con otro expediente: la elección se guarda por tema y mes. */
  const x=futuro?(item.previo||{}):item.expediente, H=gabHoyIso(), key=gabExpClave(item);
  const blk=(tit,...nodes)=>el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},tit),...nodes);
  const persona=(m)=>{
    const ab=m.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(m.id):null;
    return ab?el("button",{type:"button",class:"btn sm link-ficha",onclick:ab},m.nombre):el("strong",{},m.nombre);
  };
  const out=[];
  const c=x.carta;
  /* Prólogo: cómo se llegó hasta aquí, antes de que hable la carta. */
  if(Array.isArray(x.antecedentes)&&x.antecedentes.length)
    out.push(blk("Cómo se llegó hasta aquí",el("div",{class:"gab-exp-prologo"},...x.antecedentes.map(t=>el("p",{},t)))));
  if(c){
    const im2=gabExpCartaImgEl(item,c.destinatario||"");
    if(im2)out.push(im2);
    out.push(el("div",{class:"gab-exp-carta"},
      x.membrete?el("p",{class:"gab-exp-membrete"},x.membrete," ",gabConfEtq(c.conf)):null,
      c.destinatario?el("p",{class:"gab-exp-dest"},c.destinatario):null,
      ...(c.parrafos||[]).map(t=>el("p",{},t)),
      c.firma?el("p",{class:"gab-exp-firma"},c.firma):null
    ));
  }
  /* Bajo la carta principal, plegados: el parecer del consejero que más sabe y las cartas de los partidos. */
  const inf=gabInformePliegueEl(x.informe);
  if(opts.compacto){
    const ex=gabFacExplicacionesEl(x,item);
    if(inf||ex)out.push(blk("Cartas y pareceres",el("div",{class:"gab-fac-pliegues"},inf,...(ex?[...ex.children]:[]))));
  }else{
    if(inf)out.push(blk("El consejero que más sabe",el("div",{class:"gab-fac-pliegues"},inf)));
    if(Array.isArray(x.bandos)&&x.bandos.length)out.push(blk("Los partidos",gabFacPlieguesEl(x,item,opts.sec)));
  }
  const mapa=gabMapaVistasEl(x);
  if(mapa)out.push(blk("Dónde ocurre",mapa));
  /* Bajo el mapa, el instrumento propio del asunto. */
  const mir=gabMiradasEl(x);
  if(mir)out.push(blk(mir.tit,mir.el));
  if(Array.isArray(x.opciones)&&x.opciones.length){
    /* Las columnas de la mesa (o los pliegues de la tarjeta completa) ya traen origen, apoyos y requisitos de cada opción. */
    const plegado=(x.bandos||[]).some(b=>b.apoya);
    const zona=el("div",{class:"gab-exp-opciones",role:"group","aria-label":x.pregunta||"Opciones"});
    const pintar=()=>{
      const sel=gabExpGetEleccion(key);
      zona.innerHTML="";
      x.opciones.forEach((o,i)=>{
        const on=sel===o.id;
        zona.append(el("button",{type:"button",class:"gab-exp-op"+(on?" cur":""),"aria-pressed":String(on),
          onclick:()=>{gabExpSetEleccion(key,on?null:o.id);pintar();}},
          /* Izquierda: código de la opción (E11 = enero, asunto 1, opción 1). */
          el("span",{class:"gab-exp-op-letra gab-exp-op-cod"},gabOpcionCodigo(x,i)),
          el("span",{class:"gab-exp-op-txt"},el("strong",{},o.opcion," ",gabConfEtq(o.conf)),o.resumen?el("span",{},o.resumen):null,o.quien?el("span",{class:"note"},"Lo empujan: "+o.quien):null,
            !plegado&&o.origen?el("span",{class:"gab-exp-origen"},el("span",{class:"gab-exp-k"},o.conf==="licencia"?"Por qué sería buena: ":"Cómo surgió: "),o.origen):null,
            plegado?null:gabExpApoyosEl(x,o),
            !plegado&&o.requisitos&&o.requisitos.texto?el("span",{class:"note gab-exp-req"},"Requiere: "+o.requisitos.texto):null),
          /* Derecha: sello real arriba (la que ocurrió) y calificación abajo; ambos solo cuando la decisión ya es pasado. */
          gabDecisionVisible(item)&&(o.historica||o.calificacion)?el("span",{class:"gab-exp-op-der"},
            o.historica?el("img",{class:"gab-exp-sello-hist",src:GAB_SELLO_HISTORICA,alt:"Sello real: fue el camino que se tomó",title:"Fue el camino que se tomó"}):el("span"),
            o.calificacion?el("span",{class:"gab-exp-calif-ico","data-calif":o.calificacion,title:"Calificación "+o.calificacion},o.calificacion):null):null
        ));
        if(on)zona.append(gabExpConsecuenciasEl(item,o));
      });
    };
    pintar();
    out.push(blk(x.pregunta||"Opciones sobre la mesa",zona));
  }
  if(x.pieza&&!futuro){
    const pz=x.pieza;
    out.push(el("details",{class:"gab-exp-pieza"},
      el("summary",{},"Pieza adjunta"),
      el("p",{class:"gab-exp-pieza-fuente"},pz.fuente," ",gabConfEtq(pz.conf)),
      pz.resumen?el("p",{},pz.resumen):null,
      pz.sesgo?el("p",{class:"note"},el("span",{class:"gab-exp-k"},"Sesgo de la fuente: "),pz.sesgo):null
    ));
  }
  const pasado=futuro?[]:(Array.isArray(x.consecuencias)?x.consecuencias:[]).filter(k=>!k.fecha_iso||k.fecha_iso<=H);
  if(gabDecisionVisible(item)&&(x.decision||pasado.length)){
    out.push(el("details",{class:"gab-exp-despues"},
      el("summary",{},"Lo que vino después"),
      x.decision?el("p",{},x.decision):null,
      pasado.length?el("ul",{class:"gab-poderes-list"},...pasado.map(k=>el("li",{},k.texto," ",gabConfEtq(k.conf)))):null
    ));
  }
  /* Fuentes: siempre visibles; las que hablan de hechos futuros se filtran por fecha. */
  const fu=futuro?[]:(Array.isArray(x.fuentes)?x.fuentes:[]).filter(f=>typeof f==="string"||!f.fecha_iso||f.fecha_iso<=H);
  if(fu.length)out.push(el("details",{class:"gab-exp-fuentes"},
    el("summary",{},"Fuentes"),
    el("ul",{class:"gab-poderes-list"},...fu.map(f=>typeof f==="string"?el("li",{},f):el("li",{},f.url?el("a",{href:f.url,target:"_blank",rel:"noopener"},f.titulo):f.titulo,f.nota?el("span",{class:"note"}," · "+f.nota):null)))
  ));
  return [el("div",{class:"rule"}),...out];
}

/* Cabecera y cuerpo de un conflicto o tema del tablero. Los usa la ficha del juego y la página suelta expediente.html. */
function gabTableroItemNodes(sec,tipo,item,opts={}){
    const tipoLbl=tipo==="conflicto"?`Conflicto · ${sec.nombre}`:tipo==="tema"?`Tema en la mesa (1722) · ${sec.nombre}`:`Vínculo en el despacho · ${sec.nombre}`;
    const titulo=tipo==="conflicto"?gabConflictoTitulo(item):tipo==="tema"?item.tema:`${item.de} → ${item.a}`;
    const metaNodes=[];
    const contemporaneo=Boolean(tipo!=="vinculo"&&item.expediente&&(item.expediente.carta||item.expediente.bandos));
    const expVis=contemporaneo&&gabConflictoFuturo(item)?(item.previo||{}):item.expediente;
    if(contemporaneo&&expVis&&expVis.membrete)metaNodes.push(el("span",{class:"gab-tl-fecha"},"Expediente · "+expVis.membrete.split(",").slice(0,2).join(",")));
    else if(tipo==="conflicto"?gabConflictoFecha(item):item.fecha)metaNodes.push(el("span",{class:"gab-tl-fecha"},tipo==="conflicto"?gabConflictoFecha(item):item.fecha));
    if(item.tipo)metaNodes.push(el("span",{class:"gab-tab-tipo"},item.tipo));
    if(item.conf&&!(tipo==="conflicto"&&gabConflictoFuturo(item)))metaNodes.push(gabConfEtq(item.conf));
    const img=tipo!=="vinculo"?gabExpImg(item):null;
    /* Asunto breve (sin carta ni partidos): personas y fuentes; los dos primeros nodos del expediente son solo su rótulo. */
    const futuro=gabConflictoFuturo(item), H=gabHoyIso();
    const pers=Array.isArray(item.personas)?item.personas.filter(Boolean):[];
    const exp=contemporaneo?[]:gabExpedienteNodes(item.expediente);
    const fu=futuro||!Array.isArray(item.expediente?.fuentes)?[]:item.expediente.fuentes.filter(f=>typeof f==="string"||!f.fecha_iso||f.fecha_iso<=H);
    return [
      img?el("div",{class:"gab-exp-banner"},gabImgAmpliable(img,titulo)):null,
      el("span",{class:"label"},tipoLbl),
      el("h2",{class:"gab-ficha-title"},el("span",{},gabAsuntoCodigoEl(item),titulo)),
      (tipo!=="vinculo"&&gabDecisionVisible(item))?el("p",{class:"gab-exp-decision"},item.decision_corta):null,
      metaNodes.length?el("div",{class:"gab-ficha-meta"},...metaNodes):null,
      ...(contemporaneo?gabExpContemporaneoNodes(item,{...opts,sec}):[
        el("div",{class:"rule"}),
        gabExpCartaImgEl(item,titulo),
        item.detalle?el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Detalle"),el("p",{},item.detalle)):null,
        !futuro&&pers.length&&typeof LIBRO!=="undefined"?el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Personas"),el("div",{class:"gab-tapis-breve-pers"},...pers.map(id=>gabPersonaBtn(id)))):null,
        ...(exp.length>2?exp:[]),
        fu.length?el("details",{class:"gab-exp-fuentes"},el("summary",{},"Fuentes"),
          el("ul",{class:"gab-poderes-list"},...fu.map(f=>typeof f==="string"?el("li",{},f):el("li",{},f.url?el("a",{href:f.url,target:"_blank",rel:"noopener"},f.titulo):f.titulo,f.nota?el("span",{class:"note"}," · "+f.nota):null)))):null
      ])
    ];
}
/* Casos de gabinete en que interviene un personaje (pestaña Expediente de su ficha).
   Cuentan las personas enlazadas en el expediente (bandos, posturas, informe, valedores…) y las de item.personas,
   no las que solo reciben efectos de una opción. En Partida no salen los asuntos posteriores a la fecha. */
function gabPersonasDeItem(item){
  const ids=new Set(item.personas||[]);
  const ver=o=>{
    if(Array.isArray(o))o.forEach(ver);
    else if(o&&typeof o==="object")for(const k in o){if(k==="id"&&typeof o.id==="string")ids.add(o.id);else if(k!=="puntajes")ver(o[k]);}
  };
  ver(gabConflictoFuturo(item)?item.previo:item.expediente);
  return ids;
}
function gabCasosDePersona(c){
  const casos=[], tope=gabMesesLibres()?"9999-12-31":gabHoyIso();
  const add=(sec,tipo,item,mes)=>{
    const ids=gabPersonasDeItem(item);
    if(!ids.has(c.id)&&!(c.escritorio_id&&ids.has(c.escritorio_id)))return;
    const iso=item.fecha_iso||item.expediente?.fecha_iso||(mes?mes+"-01":"");
    if(iso>tope)return;
    const suya=tipo==="conflicto"?gabConflictoFecha(item):item.fecha;
    casos.push({sec,tipo,item,iso,fecha:suya||(mes||iso?gabMesLargo(mes||iso.slice(0,7)):"")});
  };
  (GAB_DATA?.gabinetes||[]).forEach(sec=>{
    const t=sec.tablero; if(!t)return;
    (t.conflictos||[]).forEach(x=>add(sec,"conflicto",x));
    (t.temas||[]).forEach(x=>add(sec,"tema",x));
    (t.meses||[]).forEach(m=>(m.temas||[]).forEach(x=>{
      if(x.ref&&!x.expediente)return; /* solo remite a un caso ya contado */
      const r=gabTemaRefItem(sec,x,m.mes); if(r)add(r.sec||sec,r.tipo,r.item,m.mes);
    }));
  });
  return casos.sort((a,b)=>a.iso.localeCompare(b.iso));
}
function gabCasosPersonaEl(c){
  const casos=gabCasosDePersona(c);
  if(!casos.length)return el("p",{class:"note"},"No aparece en ningún caso de gabinete.");
  return el("div",{class:"ficha-casos"},
    el("span",{class:"label"},casos.length+(casos.length===1?" caso":" casos")+" de gabinete"),
    ...casos.map(({sec,tipo,item,fecha})=>el("button",{type:"button",class:"gab-tab-item ficha-caso "+tipo+(gabExpImg(item)?" con-img":""),style:gabTabImgStyle(item),onclick:()=>openFichaTableroItem(sec,tipo,item)},
      el("span",{class:"gab-tab-item-tit"},
        fecha?el("span",{class:"gab-tab-item-fecha"},fecha):null,
        el("strong",{},gabAsuntoCodigoEl(item),tipo==="conflicto"?gabConflictoTitulo(item):item.tema),
        el("span",{class:"gab-tab-item-dec"},sec.nombre)))));
}
/* Enlace público a un expediente: página suelta expediente.html, sin cargar el juego. */
function gabEnlaceExpediente(item){
  if(!item||!item.id)return null;
  const q=new URLSearchParams({id:item.id});
  if(item._mes)q.set("mes",item._mes);
  return new URL("expediente.html?"+q.toString(),location.href).href;
}
function gabCopiarEnlaceBtn(item){
  const url=gabEnlaceExpediente(item); if(!url)return null;
  const b=el("button",{type:"button",class:"btn sm gab-copiar-enlace",title:url,onclick:async()=>{
    let ok=false;
    try{await navigator.clipboard.writeText(url);ok=true}catch(e){}
    if(!ok){try{window.prompt("Copia el enlace:",url);}catch(e){}}
    b.textContent=ok?"✓ Enlace copiado":"🔗 Copiar enlace";
    if(ok)setTimeout(()=>{b.textContent="🔗 Copiar enlace"},2200);
  }},"🔗 Copiar enlace");
  return b;
}
function openFichaTableroItem(sec,tipo,item,reset=false,opts={}){
  if(!sec||!item)return;
  const run=()=>{
    const f=$("#ficha"); if(!f)return; f.innerHTML="";
    const t=sec.tablero||{};
    const normMatch=nom=>{
      const n=gabNormStr(nom);
      if(!n)return null;
      const as=(sec.asientos||[]).find(a=>{
        const r=(t.roles||[]).find(x=>x.asiento_id===a.id);
        return gabNormStr([a.titular_nombre,r?.persona].filter(Boolean).join(" ")).includes(n);
      });
      return as||null;
    };
    const btns=[];
    if(tipo==="vinculo"){
      [item.de,item.a].forEach(nom=>{
        const as=normMatch(nom);
        if(as)btns.push(el("button",{type:"button",class:"btn sm",onclick:()=>openFichaAsiento(sec.id,as.id)},`Asiento: ${as.titular_nombre||as.nombre}`));
      });
    }
    if(sec.ficha_mesa){
      btns.push(el("button",{type:"button",class:"btn sm",onclick:()=>openFichaMesa(sec.id)},`▸ Ficha de la mesa: ${sec.nombre}`));
    }
    const cp=tipo!=="vinculo"?gabCopiarEnlaceBtn(item):null;
    const ed=tipo!=="vinculo"?gabExpImgEditorEl(item,run):null;

    f.append(...[
      typeof fichaNavBar==="function"?fichaNavBar():el("button",{class:"x","aria-label":"Cerrar",onclick:()=>{f.hidden=true}},"×"),
      /* Compacta (abierta desde la mesa, que ya muestra las propuestas en columnas): botón para la tarjeta completa. */
      opts.compacto?el("div",{class:"gab-exp-completa"},el("button",{type:"button",class:"btn sm",onclick:()=>openFichaTableroItem(sec,tipo,item,false,{})},"▸ Ver tarjeta completa")):null,
      ...gabTableroItemNodes(sec,tipo,item,opts),
      cp?el("div",{class:"gab-exp-compartir"},cp):null,
      ed,
      btns.length?el("div",{class:"jer-subs"},...btns):null
    ].filter(Boolean));
    f.hidden=false; f.querySelector(".x")?.focus();
  };
  if(typeof fichaIr==="function")fichaIr(run,reset); else run();
}

/* Subir o quitar las imágenes de un conflicto o tema (solo el dueño, con llave de GitHub, en modo mundo).
   Imagen 1 (<id>.jpg): tapete verde y banner de la barra lateral. Imagen 2 (<id>.carta.jpg): encima de la carta. */
function gabExpImgEditorEl(item,rehacer){
  const puede=typeof OWNER!=="undefined"&&OWNER&&((typeof db!=="undefined"&&db)||(typeof GH_OK!=="undefined"&&GH_OK))&&typeof appMode!=="undefined"&&appMode!=="partida";
  if(!puede||!item||!item.id||typeof GH==="undefined")return null;
  const st=el("span",{class:"note"});
  const fila=(clave,lbl)=>{
    const inp=el("input",{type:"file",accept:"image/*",hidden:""});
    inp.addEventListener("change",async()=>{
      const f=inp.files&&inp.files[0]; if(!f)return;
      st.textContent="Subiendo…";
      try{
        const img=await achicarImg(f,1600);
        await GH.doc("expedientes/"+clave).set({img});
        EXP_IMG[clave]=img; st.textContent="Imagen guardada. Tardará unos minutos en verse en otros dispositivos.";
        if(typeof rehacer==="function")rehacer();
      }catch(e){st.textContent="No se pudo subir: "+(e&&e.message||e);}
    });
    const tiene=Boolean(EXP_IMG[clave]);
    return el("div",{class:"gab-exp-img-fila"},
      el("span",{class:"gab-exp-img-lbl"},lbl),
      el("div",{class:"jer-subs"},
        el("button",{type:"button",class:"btn sm",onclick:()=>inp.click()},tiene?"Cambiar":"Subir"),
        tiene?el("button",{type:"button",class:"btn sm",onclick:async()=>{
          st.textContent="Quitando…";
          try{await GH.doc("expedientes/"+clave).delete();delete EXP_IMG[clave];st.textContent="Imagen quitada.";if(typeof rehacer==="function")rehacer();}
          catch(e){st.textContent="No se pudo quitar: "+(e&&e.message||e);}
        }},"Quitar"):null,
        inp));
  };
  return el("div",{class:"gab-ficha-blk gab-exp-img-ed"},
    el("span",{class:"label"},"Imágenes del expediente (solo tú)"),
    fila(item.id,"1 · Tapete y banner"),
    fila(item.id+EXP_IMG2_SUF,"2 · Encima de la carta"),
    st
  );
}

/* Mesa de Gobierno Supremo: sala y tablero en una sola vista, con agenda mensual.
   La barra de meses muestra los temas y los agentes de cada mes; los meses posteriores a la partida no se abren. */
const gabMesMesa=Object.create(null);
const GAB_MESES_CORTOS=["ene.","feb.","mar.","abr.","may.","jun.","jul.","ago.","sep.","oct.","nov.","dic."];
const GAB_MESES_LARGOS=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
function gabMesLargo(ym){const [y,m]=String(ym).split("-").map(Number);return `${GAB_MESES_LARGOS[m-1]||ym} de ${y}`;}
function gabMesesDe(sec){return Array.isArray(sec?.tablero?.meses)?sec.tablero.meses:[];}
/* En el modo mundo no hay partida: los doce meses se abren completos. */
function gabMesesLibres(){return typeof appMode!=="undefined"&&appMode!=="partida";}
function gabMesTope(){return gabMesesLibres()?"9999-12":gabHoyIso().slice(0,7);}
function gabFinDeMes(ym){const [y,m]=String(ym).split("-").map(Number);const d=new Date(Date.UTC(y,m,0));return d.toISOString().slice(0,10);}
/* Fecha a la que se pinta la mesa de un mes: su último día, o hoy si la partida está en ese mes. */
function gabMesFechaRef(ym){const f=gabFinDeMes(ym);if(gabMesesLibres())return f;const H=gabHoyIso();return f<H?f:H;}
/* Quién ocupa cada asiento en una fecha, según tablero.ocupacion; devuelve el asiento con titular y estado de esa fecha. */
function gabAsientoEnFecha(sec,a,f){
  const tramos=(sec.tablero?.ocupacion||{})[a.id];
  if(!Array.isArray(tramos)||!tramos.length)return gabAsientoHoy(a);
  const tr=tramos.filter(x=>!x.desde||x.desde<=f).pop()||tramos[0];
  const r={...a,estado:tr.estado||a.estado,capsula:tr.capsula||null,estado_txt:null};
  /* El resumen fechado sustituye también al oficio de la ficha, que puede contar hechos posteriores. */
  if(tr.resumen){r.resumen=tr.resumen;r.oficio=tr.oficio||tr.resumen;}
  /* fuera: la persona aún no se sienta (o está lejos) en esa fecha; la silla se atenúa. */
  if(tr.fuera)r._fuera=true;
  if(tr.titular){r.titular_id=tr.titular.id;r.titular_nombre=tr.titular.nombre;r.titulares=[{id:tr.titular.id,nombre:tr.titular.nombre}];}
  else{r.titular_id=null;r.titular_nombre=tr.vacante||"Vacante";r.titulares=[];}
  return r;
}
/* Una mesa con meses de varios años (Consejo de Regencia, 1715–1723) añade una fila de años:
   la selección puede ser "todo", un año ("1718") o un mes ("1718-08"). */
function gabAniosDe(sec){return [...new Set(gabMesesDe(sec).map(m=>String(m.mes).slice(0,4)))];}
function gabMultiAnio(sec){return gabAniosDe(sec).length>1;}
function gabAnioTope(){return gabMesTope().slice(0,4);}
function gabMesPorDefecto(sec){
  const hoyYm=gabHoyIso().slice(0,7);
  return gabMesesDe(sec).some(m=>m.mes===hoyYm)?hoyYm:"todo";
}
function gabMesSeleccionado(sec){
  const meses=gabMesesDe(sec);
  if(!meses.length)return "todo";
  const sel=gabMesMesa[sec.id];
  if(sel==="todo")return "todo";
  if(sel&&/^\d{4}$/.test(sel)&&gabMultiAnio(sec)&&sel<=gabAnioTope()&&gabAniosDe(sec).includes(sel))return sel;
  if(sel&&sel<=gabMesTope()&&meses.some(m=>m.mes===sel))return sel;
  return gabMesPorDefecto(sec);
}
function gabMesDatos(sec,ym){
  const m=gabMesesDe(sec).find(x=>x.mes===ym);
  if(!m)return null;
  const H=gabMesesLibres()?"9999-12-31":gabHoyIso();
  const vis=x=>!x.fecha_iso||x.fecha_iso<=H;
  return {...m,temas:(m.temas||[]).filter(vis),agentes:(m.agentes||[]).filter(vis)};
}
/* Vista de un año: su resumen y todo lo que pasó por la mesa en sus meses abiertos, sin repetir. */
function gabAnioDatos(sec,y){
  const vistos=new Set(), temas=[];
  gabMesesDe(sec).filter(m=>String(m.mes).startsWith(y+"-")&&m.mes<=gabMesTope()).forEach(m=>{
    const d=gabMesDatos(sec,m.mes);
    (d.temas||[]).forEach(x=>{const k=x.ref||x.id||x.tema;if(vistos.has(k))return;vistos.add(k);temas.push({x,mes:m.mes});});
  });
  const info=(sec.tablero?.anios||[]).find(a=>String(a.anio)===y)||{};
  return {anio:y,resumen:info.resumen||"",temas};
}
/* Fecha a la que se pinta la mesa: fin del mes, o fin del último mes del año en la vista de año. */
function gabSelFechaRef(sec,sel){
  if(/^\d{4}-\d{2}$/.test(sel))return gabMesFechaRef(sel);
  if(/^\d{4}$/.test(sel)){const ms=gabMesesDe(sec).filter(m=>String(m.mes).startsWith(sel+"-"));return gabMesFechaRef(ms.length?ms[ms.length-1].mes:sel+"-12");}
  return gabHoyIso();
}
function gabMesBtnEl(m,sel,elegir,volver){
  const [,mm]=String(m.mes).split("-").map(Number);
  const futuro=m.mes>gabMesTope();
  const on=sel===m.mes;
  const vacio=m.documentado===false||!(m.temas||[]).length;
  return el("button",{type:"button",class:"gab-mes-btn"+(on?" cur":"")+(m.mes===gabHoyIso().slice(0,7)?" hoy":"")+(vacio?" vacio":""),
    "aria-pressed":String(on),disabled:futuro?"":null,
    title:futuro?"Todavía no ha llegado":gabMesLargo(m.mes),
    onclick:futuro?null:()=>elegir(on?volver:m.mes)},GAB_MESES_CORTOS[mm-1]||m.mes);
}
function gabMesesBarEl(sec,sel,elegir){
  const meses=gabMesesDe(sec);
  if(!meses.length)return null;
  if(!gabMultiAnio(sec)){
    const anio=String(meses[0].mes).slice(0,4);
    return el("div",{class:"gab-meses",role:"group","aria-label":"Agenda de la mesa por meses"},
      el("button",{type:"button",class:"gab-mes-btn gab-mes-todo"+(sel==="todo"?" cur":""),"aria-pressed":String(sel==="todo"),onclick:()=>elegir("todo")},anio),
      ...meses.map(m=>gabMesBtnEl(m,sel,elegir,"todo"))
    );
  }
  const anios=gabAniosDe(sec);
  const hoyY=gabHoyIso().slice(0,4);
  /* Año cuyos meses se ven: el de la selección, o el de la partida, o el último abierto. */
  const abiertos=anios.filter(y=>y<=gabAnioTope());
  const yAct=sel!=="todo"?sel.slice(0,4):(abiertos.includes(hoyY)?hoyY:(abiertos[abiertos.length-1]||anios[0]));
  const delAnio=meses.filter(m=>String(m.mes).startsWith(yAct+"-"));
  const rango=`${anios[0]}–${anios[anios.length-1]}`;
  return el("div",{class:"gab-meses-multi"},
    el("div",{class:"gab-meses gab-anios",role:"group","aria-label":"Agenda de la mesa por años",style:`grid-template-columns:auto repeat(${anios.length},minmax(0,1fr))`},
      el("button",{type:"button",class:"gab-mes-btn gab-mes-todo"+(sel==="todo"?" cur":""),"aria-pressed":String(sel==="todo"),onclick:()=>elegir("todo")},rango),
      ...anios.map(y=>{
        const futuro=y>gabAnioTope(), on=sel===y, dentro=sel!=="todo"&&sel.slice(0,4)===y&&!on;
        return el("button",{type:"button",class:"gab-mes-btn gab-anio-btn"+(on?" cur":"")+(dentro?" dentro":"")+(y===hoyY?" hoy":""),
          "aria-pressed":String(on),disabled:futuro?"":null,title:futuro?"Todavía no ha llegado":"Año "+y,
          onclick:futuro?null:()=>elegir(on?"todo":y)},y);
      })
    ),
    el("div",{class:"gab-meses",role:"group","aria-label":"Meses de "+yAct,style:`grid-template-columns:repeat(${delAnio.length},minmax(0,1fr))`},
      ...delAnio.map(m=>gabMesBtnEl(m,sel,elegir,yAct))
    )
  );
}
function gabTemaRefItem(sec,x,ym=null){
  /* {ref, gab}: el mes remite a un expediente de otra mesa (p. ej. el de 1715 en el Conseil du roi). */
  if(x.ref&&x.gab&&x.gab!==sec.id){
    const otra=typeof GAB_BY_ID!=="undefined"?GAB_BY_ID[x.gab]:null;
    const r=otra?gabTemaRefItem(otra,{...x,gab:null},ym):null;
    return r?{...r,sec:otra}:null;
  }
  const t=sec.tablero||{};
  if(x.ref){
    const c=(t.conflictos||[]).find(k=>k.id===x.ref);
    if(c)return {tipo:"conflicto",item:c};
    const m=(t.temas||[]).find(k=>k.id===x.ref);
    /* Un mes puede traer su propio detalle y expediente del tema, escritos a esa fecha. */
    if(m)return {tipo:"tema",item:{...m,...(x.detalle?{detalle:x.detalle}:{}),...(x.expediente?{expediente:x.expediente}:{}),...(x.decision_corta?{decision_corta:x.decision_corta,decision_fecha_iso:x.decision_fecha_iso}:{}),...((ym&&(x.detalle||x.expediente))?{_mes:ym}:{})}};
    return null;
  }
  return {tipo:"tema",item:x};
}
/* Código del asunto en su mes (M2 = marzo, asunto 2): expediente.codigo o, en los temas breves, codigo. */
function gabAsuntoCodigoEl(c){
  const k=c&&(c.expediente?.codigo||c.codigo);
  return k?el("span",{class:"gab-exp-op-cod"},k+" "):null;
}
/* Frase breve de la tarjeta: la del dato (item.frase) o, si falta, la primera oración del detalle. El detalle entero se lee al abrirla. */
function gabTabFrase(c){
  if(c.frase)return c.frase;
  const m=String(c.detalle||"").match(/^.*?[.?!…](?=\s|$)/);
  return m?m[0]:(c.detalle||null);
}
function gabTabFraseEl(c){const f=gabTabFrase(c);return f?el("span",{class:"gab-tab-item-dec"},f):null;}
function gabTapisItemBtn(sec,tipo,c,alPulsar=null){
  /* alPulsar: la mesa de Regencia abre el asunto en la mesa de trabajo en vez de solo la ficha.
     La tarjeta lleva fecha, título y una frase: el detalle entero taparía el banner. */
  if(alPulsar)return el("button",{type:"button",class:"gab-tab-item "+tipo+" gab-tab-fac"+(gabExpImg(c)?" con-img":""),style:gabTabImgStyle(c),
    title:gabFacBandos(c)?"Abre la ficha y los partidos del asunto":"Abre el asunto en la mesa de trabajo",onclick:alPulsar},
    gabConflictoFecha(c)||c.fecha?el("span",{class:"gab-tab-item-fecha"},tipo==="conflicto"?gabConflictoFecha(c):c.fecha):null,
    el("span",{class:"gab-tab-item-tit"},el("strong",{},gabAsuntoCodigoEl(c),tipo==="conflicto"?gabConflictoTitulo(c):c.tema),
      gabConflictoFuturo(c)?null:gabTabFraseEl(c)),
    gabConfEtq(c.conf));
  if(tipo==="conflicto")return el("button",{type:"button",class:"gab-tab-item conflicto"+(gabExpImg(c)?" con-img":""),style:gabTabImgStyle(c),onclick:()=>openFichaTableroItem(sec,"conflicto",c)},
    gabTabBannerEl(c),
    gabConflictoFecha(c)?el("span",{class:"gab-tab-item-fecha"},gabConflictoFecha(c)):null,
    el("span",{class:"gab-tab-item-tit"},el("strong",{},gabConflictoTitulo(c)),gabDecisionVisible(c)?el("span",{class:"gab-tab-item-dec"},c.decision_corta):null),
    gabConflictoFuturo(c)?null:gabConfEtq(c.conf));
  return el("button",{type:"button",class:"gab-tab-item tema"+(gabExpImg(c)?" con-img":""),style:gabTabImgStyle(c),onclick:()=>openFichaTableroItem(sec,"tema",c)},
    gabTabBannerEl(c),
    c.fecha?el("span",{class:"gab-tab-item-fecha"},c.fecha):null,
    el("span",{class:"gab-tab-item-tit"},el("strong",{},gabAsuntoCodigoEl(c),c.tema),c.fecha?gabTabFraseEl(c):null),
    gabConfEtq(c.conf));
}
/* Tapete único de una mesa con agenda: lo usan el Conseil du roi y el Consejo de Regencia.
   sel es "todo", un año ("1718") o un mes ("1718-08"); mes trae los datos del mes elegido. */
/* Carta del asunto elegido, partidos que explican su posición, escrito del partido pulsado y mapa de lugares. */
/* Informe del consejero que más sabe del asunto: contexto, otras salidas y cifras (expediente.informe). */
function gabInformeEl(inf){
  if(!inf||!Array.isArray(inf.parrafos)||!inf.parrafos.length)return null;
  const a=inf.autor||{};
  const L=a.id&&typeof LIBRO!=="undefined"?LIBRO.find(c=>c.id===a.id||c.escritorio_id===a.id):null;
  const ab=a.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(a.id):null;
  const cab=el("div",{class:"gab-informe-cab"},
    a.id&&typeof gabRetratoEl==="function"?(ab?el("button",{type:"button",class:"gab-informe-av",title:"Ficha de "+a.nombre,onclick:ab},gabRetratoEl(L?.id||a.id,a.nombre)):gabRetratoEl(L?.id||a.id,a.nombre)):null,
    el("div",{class:"gab-informe-id"},
      el("strong",{},inf.titulo||"Informe"),
      a.nombre?el("span",{class:"note"},a.nombre+(a.papel?" · "+a.papel:"")," ",gabConfEtq(inf.conf)):null));
  const cifras=Array.isArray(inf.cifras)&&inf.cifras.length?el("dl",{class:"gab-informe-cifras"},
    ...inf.cifras.flatMap(c=>[el("dt",{},c.t),el("dd",{},c.v," ",gabConfEtq(c.conf))])):null;
  return el("div",{class:"gab-informe"},cab,...inf.parrafos.map(t=>el("p",{},t)),cifras);
}
/* El informe, plegado como una carta más. */
function gabInformePliegueEl(inf){
  const cuerpo=gabInformeEl(inf);
  if(!cuerpo)return null;
  return el("details",{class:"gab-fac-pliegue gab-fac-explicacion gab-informe-pliegue",style:"--fac:var(--gilt)"},
    el("summary",{},el("span",{class:"gab-fac-explicacion-tit"},el("strong",{class:"gab-fac-col-tit"},inf.titulo||"Informe"),
      el("span",{class:"gab-fac-sub"},"El consejero que más sabe"+(inf.autor?.nombre?": "+inf.autor.nombre:"")))),
    cuerpo);
}
/* Estima entre personajes en un asunto (expediente.estimas): el personaje central frente a cada uno,
   en los dos sentidos; al pasar el ratón, la hoja con las partidas que suman la cifra. */
function gabEstimaFmt(v){const r=Math.round(v*100)/100;return (r>0?"+":r<0?"−":"±")+Math.abs(r).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2});}
function gabEstimaNumEl(partidas,quien,flecha){
  const ps=Array.isArray(partidas)?partidas:[];
  const tot=ps.reduce((a,x)=>a+(Number(x.v)||0),0);
  const signo=tot>0.001?"+":tot<-0.001?"-":"0";
  return el("span",{class:"gab-est-num",tabindex:"0","data-signo":signo},
    el("span",{class:"gab-est-flecha"},flecha),el("strong",{},gabEstimaFmt(tot)),
    el("span",{class:"gab-est-hoja",role:"tooltip"},
      el("span",{class:"gab-est-hoja-tit"},quien),
      el("table",{},
        el("tbody",{},...ps.map(x=>el("tr",{},el("td",{},x.t),el("td",{class:"n"},gabEstimaFmt(Number(x.v)||0))))),
        el("tfoot",{},el("tr",{},el("td",{},"Estima"),el("td",{class:"n"},gabEstimaFmt(tot)))))));
}
function gabEstimasEl(est){
  if(!est||!Array.isArray(est.pares)||!est.pares.length)return null;
  const c=est.centro||{};
  const av=(id,nombre)=>{
    if(!id||typeof gabRetratoEl!=="function")return null;
    const ab=typeof gabAbrirPersona==="function"?gabAbrirPersona(id):null;
    return ab?el("button",{type:"button",class:"gab-est-av",title:"Ficha de "+nombre,onclick:ab},gabRetratoEl(id,nombre)):el("span",{class:"gab-est-av"},gabRetratoEl(id,nombre));
  };
  return el("div",{class:"gab-est"},
    el("div",{class:"gab-est-cab"},av(c.id,c.nombre),
      el("div",{},el("strong",{},est.titulo||("Cómo se miran · "+(c.nombre||""))),
        el("span",{class:"note"},"→ lo que piensa "+(c.nombre||"")+" · ← lo que piensan de él"))),
    el("div",{class:"gab-est-lista"},...est.pares.map(p=>el("div",{class:"gab-est-fila"},
      av(p.id,p.nombre),
      el("span",{class:"gab-est-nom"},p.nombre," ",gabConfEtq(p.conf)),
      gabEstimaNumEl(p.hacia,"Lo que piensa "+(c.nombre||"")+" de "+p.nombre,"→"),
      gabEstimaNumEl(p.desde,"Lo que piensa "+p.nombre+" de "+(c.nombre||""),"←")))),
    est.nota?el("p",{class:"note gab-est-nota"},est.nota):null);
}
/* Tratados entre cortes (expediente.alianzas): sustituye a las estimas cuando el asunto es entre países.
   Cuatro pestañas; al pulsar una bandera quedan solo los tratados de ese país y cada pestaña dice cuántos hay.
   La explicación de cada tratado se despliega al pulsarlo.
   Banderas en datos/banderas/<id>.svg. */
const GAB_ALI_TABS=[["ligas","Ligas"],["firmados","Alianzas"],["rotas","Rupturas"],["hipoteticas","Hipotéticas"]];
function gabAlianzasEl(x){
  const a=x&&x.alianzas;
  if(!a||!Array.isArray(a.paises)||!a.paises.length)return null;
  const tabs=GAB_ALI_TABS.filter(([k])=>Array.isArray(a[k])&&a[k].length);
  if(!tabs.length)return null;
  const P={};a.paises.forEach(p=>{P[p.id]=p.nombre});
  const ban=id=>el("img",{class:"gab-ali-ban",src:"datos/banderas/"+id+".svg",alt:P[id]||id,title:P[id]||id});
  let sel=null, tab=tabs[0][0];
  const toca=t=>!sel||[...(t.paises||[]),...(t.contra||[])].includes(sel);
  const ficha=t=>{
    const oi=t.opcion?(x.opciones||[]).findIndex(o=>o&&o.id===t.opcion):-1;
    return el("li",{class:"gab-ali-ficha "+tab},el("details",{},
      el("summary",{},
        el("span",{class:"gab-ali-bans"},...(t.paises||[]).map(ban),
          ...((t.contra||[]).length?[el("span",{class:"gab-ali-contra"},"contra"),...t.contra.map(ban)]:[])),
        el("strong",{},oi>=0?el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,oi)+" "):null,t.nombre," ",gabConfEtq(t.conf)),
        t.fecha?el("span",{class:"gab-ali-fecha"},t.fecha):null),
      t.texto?el("p",{},t.texto):null));
  };
  const panel=el("ul",{class:"gab-ali-lista"});
  const bTabs=tabs.map(([k])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}}));
  const bPais=a.paises.map(p=>el("button",{type:"button",class:"gab-ali-pais",title:p.nombre,onclick:()=>{sel=sel===p.id?null:p.id;pinta()}},ban(p.id),el("span",{},p.corto||p.nombre)));
  const pinta=()=>{
    bTabs.forEach((b,i)=>{const [k,t]=tabs[i];b.textContent=t+" "+a[k].filter(toca).length;b.setAttribute("aria-pressed",String(k===tab))});
    bPais.forEach((b,i)=>b.setAttribute("aria-pressed",String(a.paises[i].id===sel)));
    const ts=a[tab].filter(toca);
    panel.replaceChildren(...(ts.length?ts.map(ficha):[el("li",{class:"note"},"Nada aquí para "+P[sel]+".")]));
  };
  pinta();
  return el("div",{class:"gab-ali"},
    a.titulo?el("strong",{},a.titulo):null,
    el("div",{class:"gab-ali-paises"},...bPais),
    el("div",{class:"gab-ali-tabs"},...bTabs),
    panel);
}
/* El cuadro que acompaña al asunto: tratados entre cortes o, si no los hay, cómo se miran los personajes. */
/* Mesa de juego (expediente.juego): qué se juega, quién se queda el dinero con cada opción y qué dice la ley.
   {titulo, juegos:[{nombre,como,ventaja,de_cien,conf}], caja:{por_mesa,mesas,dias,partes:[{t,v}],nota,reparto:{opcion:{t,banca,pobres}}},
    ley:[{fecha,fecha_iso,texto,conf}]}. La ley se filtra por la fecha de la partida. */
function gabJuegoEl(x){
  const j=x&&x.juego;
  if(!j)return null;
  const hoyF=gabHoyIso(), ley=(j.ley||[]).filter(l=>!l.fecha_iso||l.fecha_iso<=hoyF);
  const lib=n=>Math.round(n).toLocaleString("es-ES",{useGrouping:"always"})+" lb";
  const c=j.caja||{};
  let tab="juegos", mesas=c.mesas||5, parte=c.partes?.[0]?.v||0;
  const panel=el("div",{class:"gab-jue-panel"});
  const cuentas=()=>{
    const sal=el("div",{class:"gab-jue-filas"});
    const calc=()=>{
      const t=mesas*c.por_mesa*c.dias;
      sal.replaceChildren(...(x.opciones||[]).map((o,i)=>{
        const r=c.reparto?.[o.id]; if(!r)return null;
        const pob=r.pobres?t*parte:0, ban=t*(r.banca||0)-pob;
        return el("div",{class:"gab-jue-fila"},
          el("span",{},el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" "),el("strong",{},o.opcion)),
          el("div",{class:"gab-jue-barra",role:"img","aria-label":"Banqueros "+lib(ban)+", pobres "+lib(pob)},
            el("i",{class:"ban",style:"width:"+(ban/t*100)+"%"}),el("i",{class:"pob",style:"width:"+(pob/t*100)+"%"})),
          el("span",{class:"gab-jue-nota"},(ban?"Banqueros "+lib(ban):"")+(pob?" · Pobres "+lib(pob):"")+(ban?". ":"")+r.t));
      }).filter(Boolean));
      vm.textContent=mesas; vt.textContent=lib(t);
    };
    const vm=el("b",{}), vt=el("b",{});
    const rng=el("input",{type:"range",min:"1",max:"20",value:String(mesas),"aria-label":"Mesas de juego en la feria",oninput:e=>{mesas=+e.target.value;calc()}});
    const bp=(c.partes||[]).map(p=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(p.v===parte),onclick:()=>{parte=p.v;bp.forEach((b,i)=>b.setAttribute("aria-pressed",String(c.partes[i].v===parte)));calc()}},p.t));
    calc();
    return [el("label",{class:"gab-jue-ctl"},el("span",{},"Mesas: ",vm),rng),
      el("div",{class:"gab-jue-ctl"},el("span",{},"Para los pobres:"),...bp),
      el("p",{class:"gab-jue-total"},"Lo que se pierde en toda la feria: ",vt),
      sal, c.nota?el("p",{class:"gab-jue-nota"},c.nota):null];
  };
  const vistas={
    juegos:()=>[el("ul",{class:"gab-jue-lista"},...(j.juegos||[]).map(g=>el("li",{},el("details",{},
      el("summary",{},el("strong",{},g.nombre),el("span",{class:"gab-jue-ven"},g.ventaja)),
      el("p",{},g.como," ",gabConfEtq(g.conf)))))),
      j.nota_juegos?el("p",{class:"gab-jue-nota"},j.nota_juegos):null],
    caja:cuentas,
    ley:()=>[el("ul",{class:"gab-jue-lista ley"},...ley.map(l=>el("li",{},el("strong",{},l.fecha),el("span",{},l.texto," ",gabConfEtq(l.conf)))))]
  };
  const tabs=[["juegos","Qué se juega"],["caja","Quién gana"],["ley","La norma"]].filter(([k])=>k!=="caja"||c.por_mesa);
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]().filter(Boolean))};
  pinta();
  return el("div",{class:"gab-ali gab-jue"},j.titulo?el("strong",{},j.titulo):null,el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* Pleito ante el Consejo (expediente.pleito): quién se inclina por quién, qué cobra el demandante y de dónde sale el privilegio.
   {titulo, votos:{lados:[{t,quien:[{id?,nombre,nota}]}],aparte:[{id?,nombre,nota}],nota},
    cuenta:{coste,gastos,derecho,venta,texto:{opcion}},ley:[{fecha,fecha_iso,texto,conf}]}. */
function gabPleitoEl(x){
  const j=x&&x.pleito;
  if(!j)return null;
  const hoyF=gabHoyIso(), c=j.cuenta||{};
  let tab="votos", venta=c.venta||2.5;
  const panel=el("div",{class:"gab-jue-panel"});
  const quien=q=>{
    const ab=q.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(q.id):null;
    return el(ab?"button":"div",{class:"gab-ple-voto",...(ab?{type:"button",title:"Ficha de "+q.nombre,onclick:ab}:{})},
      gabRetratoEl(q.id,q.nombre),el("span",{},el("strong",{},q.nombre),q.nota?el("small",{},q.nota):null));
  };
  const votos=()=>[el("div",{class:"gab-ple-lados"},...(j.votos?.lados||[]).map(l=>el("div",{class:"gab-ple-lado"},
      el("span",{class:"gab-exp-k"},l.t),...l.quien.map(quien)))),
    j.votos?.aparte?.length?el("div",{class:"gab-ple-lado"},el("span",{class:"gab-exp-k"},"Informa"),...j.votos.aparte.map(quien)):null,
    j.votos?.nota?el("p",{class:"gab-jue-nota"},j.votos.nota):null];
  const cuenta=()=>{
    const sal=el("div",{class:"gab-jue-filas"}), vv=el("b",{});
    const calc=()=>{
      const vende=c.coste*venta, gasto=c.coste+c.gastos, tope=Math.max(vende,gasto);
      const r={reembolso:gasto,nada:0,venta:vende,licencia:gasto};
      vv.textContent=Math.round(vende)+" lb";
      sal.replaceChildren(...(x.opciones||[]).map((o,i)=>{
        const t=c.opciones?.[o.id]; if(!t)return null;
        const cobra=r[t.modo], neto=Math.round(cobra-gasto);
        const extra=t.modo==="licencia"?" Si envía otro barco igual, le quedan "+Math.round(vende*(1-c.derecho)-gasto)+" lb más.":"";
        return el("div",{class:"gab-jue-fila"},
          el("span",{},el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" "),el("strong",{},o.opcion)),
          el("div",{class:"gab-jue-barra gab-ple-barra",role:"img","aria-label":"Cobra "+Math.round(cobra)+" libras"},
            el("i",{class:"pob",style:"width:"+(cobra/tope*100)+"%"}),el("b",{style:"left:"+(gasto/tope*100)+"%"})),
          el("span",{class:"gab-jue-nota"},"Cobra "+Math.round(cobra)+" lb: "+(neto>0?"gana "+neto:neto<0?"pierde "+(-neto):"ni gana ni pierde")+". "+t.t+extra));
      }).filter(Boolean));
    };
    const rng=el("input",{type:"range",min:"1.3",max:"4",step:"0.1",value:String(venta),"aria-label":"Precio de venta en Francia",oninput:e=>{venta=+e.target.value;calc()}});
    calc();
    return [el("p",{},c.entrada),el("label",{class:"gab-jue-ctl"},el("span",{},"Se habría vendido en: ",vv),rng),sal,
      c.nota?el("p",{class:"gab-jue-nota"},c.nota):null];
  };
  const ley=()=>[el("ul",{class:"gab-jue-lista ley"},...(j.ley||[]).filter(l=>!l.fecha_iso||l.fecha_iso<=hoyF).map(l=>
    el("li",{},el("strong",{},l.fecha),el("span",{},l.texto," ",gabConfEtq(l.conf)))))];
  const vistas={votos,cuenta,ley}, tabs=[["votos","Quién con quién"],["cuenta","Quién cobra"],["ley","El privilegio"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]().filter(Boolean))};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-ple"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* Una boda que espera (expediente.espera): línea de años con las edades de los novios, comparación de casas y trato que recibe ella.
   {titulo, rey:{nombre,nace,id}, novia:{…}, desde, hasta, hitos:[{quien,edad,t}], hereda, hereda_hijo,
    casas:[{opcion,t,<medida>:0-5}], medidas:[[clave,rótulo]], trato:[{quien,nombre,fecha_iso,conf}]}.
   Las edades son las de abril de cada año. El último hito (un hijo posible) cambia quién hereda. El trato se filtra por fecha. */
function gabEsperaEl(x){
  const j=x&&x.espera;
  if(!j)return null;
  const hoyF=gabHoyIso(), P={rey:j.rey,novia:j.novia}, tope=j.hasta-Math.min(j.rey.nace,j.novia.nace);
  let tab="espera", anio=j.desde;
  const panel=el("div",{class:"gab-jue-panel"});
  const espera=()=>{
    const va=el("b",{}), sal=el("div",{class:"gab-jue-filas"}), pie=el("p",{class:"gab-esp-hereda"});
    const calc=()=>{
      va.textContent=anio;
      const ed=k=>anio-P[k].nace;
      sal.replaceChildren(
        ...["rey","novia"].map(k=>el("div",{class:"gab-esp-novio"},gabRetratoEl(P[k].id,P[k].nombre),
          el("div",{class:"gab-jue-fila"},el("span",{},el("strong",{},P[k].nombre),": "+ed(k)+" años"),
            el("div",{class:"gab-jue-barra",role:"img","aria-label":P[k].nombre+", "+ed(k)+" años"},el("i",{class:k==="rey"?"rey":"pob",style:"width:"+(ed(k)/tope*100)+"%"}))))),
        el("ul",{class:"gab-esp-hitos"},...j.hitos.map(h=>{const a=P[h.quien].nace+h.edad, ya=anio>=a;
          return el("li",{"data-ya":String(ya)},el("span",{"aria-hidden":"true"},ya?"✓":"·"),h.t,el("small",{},ya?"desde "+a:"en "+a));})));
      const u=j.hitos[j.hitos.length-1];
      pie.textContent=ed(u.quien)>=u.edad?j.hereda_hijo:j.hereda;
    };
    const rng=el("input",{type:"range",min:String(j.desde),max:String(j.hasta),step:"1",value:String(anio),"aria-label":"Año",oninput:e=>{anio=+e.target.value;calc()}});
    calc();
    return [el("label",{class:"gab-jue-ctl"},el("span",{},"Abril de ",va),rng),sal,pie];
  };
  const casas=()=>(j.casas||[]).map(c=>{
    const i=(x.opciones||[]).findIndex(o=>o.id===c.opcion); if(i<0)return null;
    return el("div",{class:"gab-jue-fila gab-esp-casa"},
      el("span",{},el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" "),el("strong",{},x.opciones[i].opcion)),
      el("span",{class:"gab-jue-nota"},c.t),
      el("div",{class:"gab-esp-meds"},...j.medidas.map(([k,t])=>el("div",{},el("span",{},t),
        el("span",{class:"gab-esp-puntos",role:"img","aria-label":c[k]+" de 5"},...[1,2,3,4,5].map(n=>el("i",{class:n<=c[k]?"on":""})))))));
  });
  const trato=()=>[el("ul",{class:"gab-jue-lista gab-esp-trato"},...(j.trato||[]).filter(l=>!l.fecha_iso||l.fecha_iso<=hoyF).map(l=>
    el("li",{},el("strong",{},l.quien),el("span",{},l.nombre," ",gabConfEtq(l.conf)))))];
  const vistas={espera,casas,trato}, tabs=[["espera","La espera"],["casas","Las casas"],["trato","Cómo la llaman"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]().filter(Boolean))};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-esp"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* Trueques de princesas (expediente.trueques): qué corte puede dar una reina y recibir a una francesa,
   y en qué año cabría esperar un heredero (los dos novios con 15 años cumplidos). */
function gabTruequesEl(x){
  const j=x&&x.trueques;
  if(!j||!Array.isArray(j.cortes))return null;
  const anio=+(x.fecha_iso||"1722").slice(0,4);
  const hijo=c=>c.novia?Math.max(j.rey.nace,c.novia.nace)+15:null;
  const fin=Math.max(...j.cortes.map(hijo).filter(Boolean));
  const novio=p=>el("div",{class:"gab-tru-novio"},gabRetratoEl(p.id,p.nombre),el("span",{},el("strong",{},p.nombre),el("small",{},p.edad+(p.edad===1?" año":" años"))));
  const pareja=(tit,a,b,falta)=>el("div",{class:"gab-tru-pareja"},el("span",{class:"gab-tru-k"},tit),
    a&&b?el("div",{class:"gab-tru-dos"},novio(a),el("span",{class:"gab-tru-y","aria-hidden":"true"},"⚭"),novio(b)):el("p",{class:"gab-jue-nota"},falta));
  const filas=j.cortes.map(c=>{
    const h=hijo(c), esp=h-anio;
    return el("li",{},el("details",{name:"gab-trueque",...(c.pactado?{open:""}:{})},
      el("summary",{},
        el("span",{class:"gab-tru-cab"},el("strong",{},c.corte),el("span",{class:"gab-tru-est","data-est":c.estado},c.veredicto)),
        el("span",{class:"gab-tru-linea"},el("span",{class:"gab-jue-barra","aria-hidden":"true"},el("i",{class:"pob",style:"width:"+(esp/(fin-anio)*100)+"%"})),
          el("span",{},"Heredero desde "+h))),
      pareja("Viene a Francia",c.novia,j.rey,c.sin_novia),
      pareja("Va de Francia",c.francesa,c.principe,c.sin_principe),
      el("p",{},el("b",{class:"gab-tru-mas"},"A favor: "),c.favor),
      el("p",{},el("b",{class:"gab-tru-menos"},"En contra: "),c.contra)));
  });
  return el("div",{class:"gab-ali gab-jue gab-tru"},j.intro?el("p",{class:"gab-jue-nota"},j.intro):null,el("ul",{class:"gab-jue-lista"},...filas));
}
/* La barrera (expediente.barrera): qué se deja pasar, con qué cuarentena, y qué se gana y se arriesga.
   Cada género aporta r·e^(−días/dura); el lienzo solo baja lo que se pega por el aliento (boca y mano). */
function gabBarreraEl(x){
  const j=x&&x.barrera;
  if(!j||!Array.isArray(j.pasan))return null;
  const est={pasan:new Set(),dias:0,lienzo:false}, panel=el("div",{class:"gab-jue-panel"});
  let tab="barrera", plan=null;
  const poner=id=>{const p=j.planes[id]; plan=id; est.pasan=new Set(p.pasan); est.dias=p.dias; est.lienzo=Boolean(p.lienzo);};
  poner(Object.keys(j.planes)[0]);
  const cuentas=()=>{
    const ab=j.pasan.filter(p=>est.pasan.has(p.id));
    const rs=ab.map(p=>({p,v:p.r*Math.exp(-est.dias/p.dura)*(est.lienzo?p.boca||1:1)}));
    const mano=ab.length?j.mano*(est.lienzo?j.mano_lienzo||1:1):0;
    const sano=rs.reduce((t,q)=>t*(1-q.v),(1-j.fuga)*(1-mano));
    return {riesgo:Math.round((1-sano)*100),
      comercio:Math.round(ab.reduce((t,p)=>t+p.com,0)*(1-est.dias/100)),
      gasto:Math.min(100,Math.round(10+(j.pasan.length-ab.length)*18+est.dias*.6+(est.lienzo?5:0))),
      peor:rs.sort((a,b)=>b.v-a.v)[0]};
  };
  const barra=(t,v,cls)=>el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},t),el("b",{},v+" de 100")),
    el("div",{class:"gab-jue-barra",role:"img","aria-label":t+": "+v+" de 100"},el("i",{class:cls,style:"width:"+v+"%"})));
  const chip=(t,on,f,tit)=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(on),title:tit||null,onclick:f},t);
  const barrera=()=>{
    const sal=el("div",{class:"gab-jue-filas","aria-live":"polite"}), vd=el("b",{}), ops=el("div",{class:"gab-jue-ctl"}), gen=el("div",{class:"gab-jue-ctl"});
    const rng=el("input",{type:"range",min:"0",max:String(j.dias),step:"5",value:String(est.dias),"aria-label":"Días de cuarentena",oninput:e=>{est.dias=+e.target.value;plan=null;calc()}});
    const calc=()=>{
      const c=cuentas(); vd.textContent=est.dias; rng.value=String(est.dias);
      ops.replaceChildren(el("span",{},"Plan:"),...(x.opciones||[]).map((o,i)=>j.planes[o.id]?chip(gabOpcionCodigo(x,i),plan===o.id,()=>{poner(o.id);calc()},o.opcion):"").filter(Boolean));
      gen.replaceChildren(el("span",{},"Pasan:"),...j.pasan.map(p=>chip(p.t,est.pasan.has(p.id),()=>{est.pasan.has(p.id)?est.pasan.delete(p.id):est.pasan.add(p.id);plan=null;calc()})),
        chip("Con mascarilla",est.lienzo,()=>{est.lienzo=!est.lienzo;plan=null;calc()}));
      const o=(x.opciones||[]).find(q=>q.id===plan);
      sal.replaceChildren(...[o?el("strong",{},o.opcion):el("strong",{},"Un plan propio"),barra(j.destino,c.riesgo,"ban"),barra("Comercio que pasa",c.comercio,"pob"),barra("Gasto del Rey en las líneas",c.gasto,"rey"),
        el("p",{class:"gab-jue-nota"},c.peor?"Lo que más arriesga: "+c.peor.p.asoma+".":"No pasa nada ni nadie. El hambre no sale en esta cuenta."),est.lienzo&&j.nota_lienzo?el("p",{class:"gab-jue-nota"},j.nota_lienzo):""]);
    };
    calc();
    return [ops,gen,el("label",{class:"gab-jue-ctl"},el("span",{},"Cuarentena: ",vd," días"),rng),sal];
  };
  const num=n=>n.toLocaleString("es-ES",{useGrouping:"always"});
  const ciudades=()=>[el("div",{class:"gab-jue-filas"},...(j.ciudades||[]).map(c=>{const v=Math.round(c.m/c.de*100);
    return el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("strong",{},c.n),el("b",{},v+" %")),
      el("div",{class:"gab-jue-barra",role:"img","aria-label":c.n+": murió el "+v+" %"},el("i",{class:"ban",style:"width:"+v+"%"})),
      el("span",{class:"gab-jue-nota"},num(c.m)+" muertos de "+num(c.de)+" habitantes"));})),
    j.abiertas?el("p",{class:"gab-jue-nota"},j.abiertas):null];
  const medicos=()=>[el("ul",{class:"gab-jue-lista gab-bar-med"},...(j.medicos||[]).map(m=>el("li",{},
    el("span",{class:"gab-tru-cab"},m.id&&gabAbrirPersona(m.id)?el("button",{type:"button",class:"gab-fac-nom",onclick:gabAbrirPersona(m.id)},m.n):el("strong",{},m.n),el("span",{class:"gab-tru-est","data-est":m.v.startsWith("No")?"no":"si"},m.v)),
    el("span",{class:"gab-jue-nota"},m.p),el("span",{},m.t," ",gabConfEtq(m.conf)))))];
  const vistas={barrera,ciudades,medicos}, tabs=[["barrera","Qué pasa"],["ciudades","Los muertos"],["medicos","Los médicos"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]().filter(Boolean))};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-bar"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* El visa (expediente.visa): qué conserva cada papel según su origen y qué debe el Rey con cada opción;
   precio real de la acción y billetes en circulación; quién ganó y quién perdió.
   {papeles:[{id,t,u,montos,tramos}], origenes:[{id,t}], coef:{papel:{origen:[n|[mín,máx] por tramo]}}, opciones:{id:{modo,deuda,t}},
    deuda_total, mercado:[{t,iso,p (billetes),v (plata),n}], billetes:[[iso,millones]], ganaron, perdieron}. */
function gabVisaEl(x){
  const j=x&&x.visa;
  if(!j||!Array.isArray(j.papeles))return null;
  const num=n=>Math.round(n).toLocaleString("es-ES",{useGrouping:"always"});
  const chip=(t,on,f)=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(on),onclick:f},t);
  const panel=el("div",{class:"gab-jue-panel"});
  const est={papel:j.papeles[0],monto:4,origen:j.origenes[2]?.id||j.origenes[0].id,rico:false,compra:2,vende:6};
  let tab="papel";
  const barra=(t,txt,a,b,cls)=>el("div",{class:"gab-visa-med"},el("span",{class:"gab-bar-cab"},el("span",{},t),el("b",{},txt)),
    el("div",{class:"gab-jue-barra",role:"img","aria-label":t+": "+txt},el("i",{class:cls,style:"width:"+a*100+"%"}),b>a?el("i",{class:cls+" duda",style:"width:"+(b-a)*100+"%"}):null));
  const papel=()=>{
    const ctl=el("div",{class:"gab-visa-ctl"}), sal=el("div",{class:"gab-jue-filas","aria-live":"polite"});
    const calc=()=>{
      const p=est.papel, m=p.montos[Math.min(est.monto,p.montos.length-1)], uds=n=>num(n)+(p.u==="lb"?" lb":p.u==="acciones"&&Math.round(n)===1?" acción":" "+p.u);
      let k=p.tramos.findIndex(q=>q==null||m<=q); if(k<0)k=p.tramos.length-1;
      const c=j.coef[p.id][est.origen][k], [lo,hi]=Array.isArray(c)?c:[c,c];
      ctl.replaceChildren(
        el("div",{class:"gab-jue-ctl"},el("span",{},"Tengo:"),...j.papeles.map(q=>chip(q.t,q===p,()=>{est.papel=q;est.monto=Math.min(est.monto,q.montos.length-1);calc()}))),
        el("div",{class:"gab-jue-ctl"},el("span",{},"Cuánto:"),...p.montos.map((q,i)=>chip(uds(q),q===m,()=>{est.monto=i;calc()}))),
        el("label",{class:"gab-jue-ctl"},el("span",{},"Me viene de:"),el("select",{class:"gab-visa-sel",onchange:e=>{est.origen=e.target.value;calc()}},
          ...j.origenes.map(o=>el("option",{value:o.id,...(o.id===est.origen?{selected:""}:{})},o.t)))),
        el("div",{class:"gab-jue-ctl"},chip("Me hice rico con el papel",est.rico,()=>{est.rico=!est.rico;calc()})));
      sal.replaceChildren(...(x.opciones||[]).map((o,i)=>{
        const r=j.opciones[o.id]; if(!r)return null;
        const f=v=>r.modo==="todo"?1:r.modo==="parte"?r.parte:v*(r.tasa&&est.rico?1-r.tasa:1), a=f(lo), b=f(hi);
        return el("div",{class:"gab-jue-fila gab-visa-op"},
          el("span",{},el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" "),el("strong",{},o.opcion)),
          barra("Te queda",b>a?"de "+num(m*a)+" a "+uds(m*b):uds(m*a),a,b,"pob"),
          barra("El Rey debe","unos "+num(r.deuda)+" millones",r.deuda/j.deuda_total,0,"ban"),
          el("span",{class:"gab-jue-nota"},r.t));
      }).filter(Boolean));
    };
    calc();
    return [ctl,sal,j.nota_pie?el("p",{class:"gab-jue-nota"},j.nota_pie):null];
  };
  const NS="http://www.w3.org/2000/svg", S=(t,a,txt)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n;};
  const fiebre=()=>{
    const M=j.mercado, W=340, izq=38, der=W-8, d=s=>Date.parse(s), t0=d("1719-05-01"), t1=d("1721-02-10");
    const X=s=>izq+(d(s)-t0)/(t1-t0)*(der-izq), caja=el("div",{}), sal=el("div",{class:"gab-visa-saldo","aria-live":"polite"});
    const tramo=(svg,y0,h,max,marcas,rot)=>{
      const Y=v=>y0+h-v/max*h;
      marcas.forEach(v=>svg.append(S("line",{x1:izq,x2:der,y1:Y(v),y2:Y(v),class:"eje"}),S("text",{x:izq-5,y:Y(v)+3.5,"text-anchor":"end"},num(v))));
      svg.append(S("text",{x:izq,y:y0-9,class:"rot"},rot));
      return Y;
    };
    const linea=(pts,cls)=>S("path",{d:"M"+pts.map(p=>p.map(n=>n.toFixed(1)).join(",")).join("L"),class:cls});
    const dibuja=()=>{
      const svg=S("svg",{viewBox:"0 0 "+W+" 306",class:"gab-visa-graf",role:"img","aria-label":"Precio de la acción de 1719 a 1721: sube de 500 a 9.525 libras y acaba en "+num(M[M.length-1].v)+" en plata. Billetes en circulación: de 38 a 2.359 millones."});
      const Y=tramo(svg,24,136,10000,[0,2500,5000,7500,10000],"Precio de una acción, en libras");
      svg.append(linea(M.map(m=>[X(m.iso),Y(m.p)]),"l-papel"),linea(M.map(m=>[X(m.iso),Y(m.v)]),"l-plata"));
      svg.append(S("text",{x:X("1720-03-20"),y:Y(9000),class:"t-papel"},"en billetes"),S("text",{x:X("1720-05-01"),y:Y(1200),"text-anchor":"end",class:"t-plata"},"en plata"));
      [["compra","Compras"],["vende","Vendes"]].forEach(([k,t])=>{const m=M[est[k]],dx=X(m.iso);
        svg.append(S("line",{x1:dx,x2:dx,y1:24,y2:160,class:"marca"}),S("circle",{cx:dx,cy:Y(m.v),r:4,class:"punto"}),S("text",{x:dx+(k==="compra"?-4:4),y:32,"text-anchor":k==="compra"?"end":"start",class:"t-marca"},t));});
      const Z=tramo(svg,196,82,2500,[0,1000,2000],"Billetes en circulación, en millones");
      const B=j.billetes.map(([f,v])=>[X(f),Z(v)]);
      svg.append(S("path",{d:"M"+B[0][0]+","+Z(0)+"L"+B.map(p=>p.join(",")).join("L")+"L"+B[B.length-1][0]+","+Z(0)+"Z",class:"area"}),linea(B,"l-papel"));
      [["1719-07-01","jul. 1719"],["1720-01-01","ene. 1720"],["1720-07-01","jul. 1720"],["1721-01-01","ene. 1721"]].forEach(([f,t])=>svg.append(S("line",{x1:X(f),x2:X(f),y1:278,y2:282,class:"eje"}),S("text",{x:Math.min(X(f),der-20),y:296,"text-anchor":"middle"},t)));
      caja.replaceChildren(svg);
      const a=M[est.compra], b=M[est.vende], r=b.v/a.v;
      sal.replaceChildren(el("p",{},"Diez acciones cuestan ",el("b",{},num(a.v*10)+" lb")," en plata y se venden por ",el("b",{},num(b.v*10)+" lb"),". ",
        el("strong",{class:r>=1?"gab-tru-mas":"gab-tru-menos"},r>=1.05?"Multiplicas tu dinero por "+r.toLocaleString("es-ES",{maximumFractionDigits:1})+".":r>=.95?"Te quedas como estabas.":"Pierdes "+Math.min(99,Math.round((1-r)*100))+" de cada 100 libras.")),
        b.n||a.n?el("p",{class:"gab-jue-nota"},b.n||a.n):"");
    };
    const rng=(k,t)=>{const v=el("b",{},M[est[k]].t);
      const i=el("input",{type:"range",min:"0",max:String(M.length-1),step:"1",value:String(est[k]),"aria-label":t,"aria-valuetext":M[est[k]].t,oninput:e=>{est[k]=+e.target.value;
        if(est.vende<est.compra)est[k==="compra"?"vende":"compra"]=est[k];
        for(const q of rs){q.v.textContent=M[est[q.k]].t;q.i.value=String(est[q.k]);q.i.setAttribute("aria-valuetext",M[est[q.k]].t)} dibuja();}});
      return {k,v,i,el:el("label",{class:"gab-jue-ctl gab-visa-rng"},el("span",{},t+" ",v),i)};};
    const rs=[rng("compra","Compras en"),rng("vende","Vendes en")];
    dibuja();
    return [caja,...rs.map(r=>r.el),sal,j.nota_mercado?el("p",{class:"gab-jue-nota"},j.nota_mercado):null];
  };
  const gente=()=>{
    const g=j.ganaron||{}, vara=g.vara, ab=q=>q.id&&gabAbrirPersona(q.id);
    const nom=q=>ab(q)?el("button",{type:"button",class:"gab-fac-nom",onclick:ab(q)},q.nombre):el("strong",{},q.nombre);
    const fila=(q,b)=>el("div",{class:"gab-visa-gente"},q.id?gabRetratoEl(q.id,q.nombre):el("span",{}),el("div",{class:"gab-jue-fila"},
      el("span",{class:"gab-bar-cab"},nom(q),q.v?el("b",{},(q.mas?"más de ":"")+num(q.v)+" M"):""),b,el("span",{class:"gab-jue-nota"},q.t," ",gabConfEtq(q.conf))));
    const br=(v,cls)=>el("div",{class:"gab-jue-barra","aria-hidden":"true"},el("i",{class:cls,style:"width:"+v/vara.v*100+"%"}));
    return [el("span",{class:"gab-exp-k"},"Ganaron"),...(g.lista||[]).map(q=>fila(q,br(q.v,"pob"))),
      vara?el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},vara.t),el("b",{},num(vara.v)+" M")),br(vara.v,"rey")):null,
      el("span",{class:"gab-exp-k"},"Perdieron"),...(j.perdieron||[]).map(q=>fila(q,null))];
  };
  const vistas={papel,fiebre,gente}, tabs=[["papel","Tu papel"],["fiebre","La fiebre"],["gente","Quién ganó"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]().filter(Boolean))};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-visa"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* El sitio de una capital (expediente.sitio): qué lugar gana según lo que importa, si el barco llega y quién vive ya allí.
   {lugares:[{id,t,op}], criterios:[{id,t,<lugar>:[0-3,hecho]}], miradas:[{t,p:{criterio:0-3}}], barco:{min,max,ini,pasos:[{t,paso,lo,hi,si,aveces,no}]}, gente:{filas:[{t,f,v:[[clase,n]]}]}}. */
function gabSitioEl(x){
  const j=x&&x.sitio;
  if(!j||!Array.isArray(j.criterios))return null;
  const num=n=>n.toLocaleString("es-ES",{useGrouping:"always"}), panel=el("div",{class:"gab-jue-panel"});
  const GRADO=["nada","algo","bastante","mucho"], cod=l=>{const i=(x.opciones||[]).findIndex(o=>o.id===l.op);return i<0?null:el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" ");};
  let tab="elige", peso={...j.miradas[0].p}, mirada=0, calado=j.barco.ini;
  const elige=()=>{
    const quien=el("div",{class:"gab-jue-ctl"}), sal=el("div",{class:"gab-jue-filas","aria-live":"polite"});
    const rs=j.criterios.map(c=>{const v=el("b",{});
      const i=el("input",{type:"range",min:"0",max:"3",step:"1","aria-label":c.t,oninput:e=>{peso[c.id]=+e.target.value;mirada=-1;calc()}});
      return {c,v,i,el:el("label",{class:"gab-sit-peso"},el("span",{},c.t),v,i)};});
    const calc=()=>{
      quien.replaceChildren(...j.miradas.map((m,i)=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(mirada===i),onclick:()=>{mirada=i;peso={...m.p};calc()}},m.t)));
      rs.forEach(r=>{const p=peso[r.c.id]||0;r.i.value=String(p);r.v.textContent=GRADO[p];r.i.setAttribute("aria-valuetext",GRADO[p])});
      const max=3*j.criterios.reduce((t,c)=>t+(peso[c.id]||0),0);
      if(!max){sal.replaceChildren(el("p",{class:"gab-jue-nota"},"Si nada importa, cualquier sitio vale."));return;}
      const orden=j.lugares.map(l=>{
        const ps=j.criterios.map(c=>({c,p:peso[c.id]||0,v:c[l.id][0]})).filter(q=>q.p);
        return {l,n:Math.round(ps.reduce((t,q)=>t+q.p*q.v,0)/max*100),
          mejor:[...ps].sort((a,b)=>b.p*b.v-a.p*a.v)[0], peor:[...ps].sort((a,b)=>b.p*(3-b.v)-a.p*(3-a.v))[0]};
      }).sort((a,b)=>b.n-a.n);
      const lema=q=>q.c.t[0].toLowerCase()+q.c.t.slice(1)+" ("+q.c[q.l][1]+")";
      sal.replaceChildren(...orden.map((o,i)=>{const f=[];
        if(o.mejor.v>1)f.push(el("span",{class:"gab-jue-nota"},el("b",{class:"gab-tru-mas"},"A favor: "),lema({...o.mejor,l:o.l.id})+"."));
        if(o.peor.v<2)f.push(el("span",{class:"gab-jue-nota"},el("b",{class:"gab-tru-menos"},"En contra: "),lema({...o.peor,l:o.l.id})+"."));
        return el("div",{class:"gab-jue-fila gab-visa-op"},el("span",{class:"gab-bar-cab"},el("span",{},cod(o.l),el("strong",{},o.l.t)),el("b",{},o.n+" de 100")),
          el("div",{class:"gab-jue-barra",role:"img","aria-label":o.l.t+": "+o.n+" de 100"},el("i",{class:i?"rey":"pob",style:"width:"+o.n+"%"})),...f);}));
    };
    calc();
    return [j.intro?el("p",{class:"gab-jue-nota"},j.intro):null,quien,el("div",{class:"gab-sit-pesos"},...rs.map(r=>r.el)),sal];
  };
  const barco=()=>{
    const b=j.barco, v=el("b",{}), sal=el("div",{class:"gab-jue-filas","aria-live":"polite"});
    const calc=()=>{
      v.textContent=calado+" pies";
      sal.replaceChildren(...b.pasos.map(p=>{
        const r=calado<=p.lo?"si":calado<=p.hi?"aveces":"no", pc=n=>n/b.tope*100;
        return el("div",{class:"gab-jue-fila gab-visa-op"},el("span",{class:"gab-bar-cab"},el("strong",{},p.t),el("span",{class:"gab-tru-est","data-est":r==="aveces"?"medio":r},{si:"Pasa",aveces:"Según el año",no:"No pasa"}[r])),
          el("div",{class:"gab-sit-agua",role:"img","aria-label":p.t+", "+p.paso+": "+(p.lo===p.hi?p.lo:"de "+p.lo+" a "+p.hi)+" pies de agua; el barco cala "+calado},
            el("i",{class:"fondo",style:"left:"+pc(p.lo)+"%"}),p.hi>p.lo?el("i",{class:"arena",style:"left:"+pc(p.lo)+"%;width:"+pc(p.hi-p.lo)+"%"}):null,el("i",{class:"quilla "+r,style:"width:"+pc(calado)+"%"})),
          el("span",{class:"gab-jue-nota"},"Hay "+(p.lo===p.hi?p.lo:"de "+p.lo+" a "+p.hi)+" pies de agua en "+p.paso+"."),el("span",{},p[r]));}));
    };
    calc();
    return [el("label",{class:"gab-jue-ctl gab-visa-rng"},el("span",{},"El navío cala ",v),el("input",{type:"range",min:String(b.min),max:String(b.max),step:"1",value:String(calado),"aria-label":"Calado del navío en pies",oninput:e=>{calado=+e.target.value;calc()}})),
      sal,b.nota?el("p",{class:"gab-jue-nota"},b.nota):null];
  };
  const gente=()=>{
    const G=j.gente, tot=f=>f.v.reduce((t,q)=>t+q[1],0), max=Math.max(...G.filas.map(tot)), clases=[...new Set(G.filas.flatMap(f=>f.v.map(q=>q[0])))], cls=c=>"s"+clases.indexOf(c);
    return [el("div",{class:"gab-globo-ley gab-sit-ley"},...clases.map(c=>el("span",{},el("i",{class:cls(c)}),c))),
      el("div",{class:"gab-jue-filas"},...G.filas.map(f=>el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},el("strong",{},f.t),", "+f.f),el("b",{},num(tot(f)))),
        el("div",{class:"gab-jue-barra gab-sit-pila",role:"img","aria-label":f.t+": "+f.v.map(q=>num(q[1])+" "+q[0].toLowerCase()).join(", ")},...f.v.map(q=>el("i",{class:cls(q[0]),style:"width:"+q[1]/max*100+"%"}))),
        el("span",{class:"gab-jue-nota"},f.v.map(q=>num(q[1])+" "+q[0].toLowerCase()).join(" · "))))),
      G.nota?el("p",{class:"gab-jue-nota"},G.nota):null];
  };
  const vistas={elige,barco,gente}, tabs=[["elige","Qué lugar gana"],["barco","Llega el barco"],["gente","Quién vive allí"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]().filter(Boolean))};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-sit"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* La bula (expediente.bula): firmar o no frase a frase, quién cambió de sitio y cuántos apelaron.
   {frases:[{n,t,roma,ape}], botones:[{id,t}], finales:{si,exp,mixto,no}, trampa, giros:{niveles,lineas:[{id,k,t,pts:[[iso,nivel,texto]]}]}, cuantos:{obispos:[[clase,t,n]],cien:[[t,n,nota]]}}. */
function gabBulaEl(x){
  const j=x&&x.bula;
  if(!j||!Array.isArray(j.frases))return null;
  const panel=el("div",{class:"gab-jue-panel"}), voto={};
  let tab="firma", trampa=false, quien=j.giros.lineas[0].id;
  const cod=id=>{const i=(x.opciones||[]).findIndex(o=>o.id===id);return i<0?null:el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" ");};
  const firma=()=>{
    const sal=el("div",{class:"gab-bul-fin","aria-live":"polite"});
    const fin=()=>{
      const v=Object.values(voto), n=k=>v.filter(q=>q===k).length, falta=j.frases.length-v.length;
      if(trampa){sal.replaceChildren(el("div",{},el("strong",{},j.trampa.t),el("p",{},j.trampa.d)));return;}
      if(falta){sal.replaceChildren(el("p",{class:"gab-jue-nota"},falta===1?"Falta una frase.":"Faltan "+falta+" frases."));return;}
      const lim=j.frases.length-1, r=j.finales[n("si")>=lim?"si":n("no")>=lim?"no":n("exp")>=lim-1?"exp":"mixto"];
      sal.replaceChildren(gabRetratoEl(r.id,r.t),el("div",{},el("strong",{},cod(r.op),r.t),el("p",{},r.d),j.nota?el("p",{class:"gab-jue-nota"},j.nota):null));
    };
    const filas=j.frases.map(f=>{
      const caja=el("div",{class:"gab-bul-frase"});
      const pinta=()=>caja.replaceChildren(...[el("p",{class:"gab-bul-t"},el("b",{},f.n+". "),"«"+f.t+"»"),
        el("div",{class:"gab-jue-ctl"},...j.botones.map(b=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(voto[f.n]===b.id),onclick:()=>{voto[f.n]=b.id;trampa=false;pinta();fin()}},b.t))),
        voto[f.n]?el("div",{class:"gab-bul-voces"},el("p",{},el("b",{class:"roma"},"Roma: "),f.roma),el("p",{},el("b",{class:"ape"},"Los apelantes: "),f.ape)):null].filter(Boolean));
      pinta();return caja;});
    fin();
    return [el("p",{class:"gab-jue-nota"},j.intro),el("div",{class:"gab-jue-ctl"},el("button",{type:"button",class:"gab-jue-chip",onclick:()=>{trampa=true;fin();sal.scrollIntoView({block:"nearest"})}},j.trampa.t)),...filas,sal];
  };
  const NS="http://www.w3.org/2000/svg", S=(t,a,txt)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n;};
  const giros=()=>{
    const G=j.giros, W=340, izq=8, der=W-8, d=s=>Date.parse(s), t0=d("1713-07-01"), t1=d("1722-01-14"), X=s=>izq+(d(s)-t0)/(t1-t0)*(der-izq), Y=n=>160-n*42;
    const caja=el("div",{}), lista=el("ol",{class:"gab-bul-hitos","aria-live":"polite"}), chips=el("div",{class:"gab-jue-ctl"});
    const pinta=()=>{
      chips.replaceChildren(...G.lineas.map(l=>el("button",{type:"button",class:"gab-jue-chip gab-bul-k "+l.k,"aria-pressed":String(l.id===quien),onclick:()=>{quien=l.id;pinta()}},el("i",{}),l.t)));
      const svg=S("svg",{viewBox:"0 0 "+W+" 188",class:"gab-visa-graf gab-bul-graf",role:"img","aria-label":"Postura ante la bula, de 1713 a 1722, de "+G.lineas.map(l=>l.t).join(", ")});
      G.niveles.forEach((t,n)=>svg.append(S("line",{x1:izq,x2:der,y1:Y(n),y2:Y(n),class:"eje"})));
      for(let a=1714;a<=1722;a+=2)svg.append(S("text",{x:Math.min(X(a+"-01-01"),der),y:182,"text-anchor":a===1722?"end":"middle"},a));
      const orden=[...G.lineas].sort((a,b)=>(a.id===quien)-(b.id===quien));
      for(const l of orden){
        const on=l.id===quien, dy=(G.lineas.indexOf(l)-1.5)*4, y=n=>Y(n)+dy; let p="";
        l.pts.forEach(([f,n],i)=>{p+=i?"H"+X(f).toFixed(1)+"V"+y(n):"M"+X(f).toFixed(1)+","+y(n)});
        const g=S("g",{class:"gab-bul-l "+l.k+(on?" on":"")});
        g.append(S("path",{d:p+"H"+der}));
        if(on)l.pts.forEach(([f,n])=>g.append(S("circle",{cx:X(f),cy:y(n),r:4})));
        svg.append(g);
      }
      G.niveles.forEach((t,n)=>svg.append(S("text",{x:izq,y:Y(n)-14,class:"nivel"},t)));
      caja.replaceChildren(svg);
      lista.replaceChildren(...G.lineas.find(l=>l.id===quien).pts.map(q=>el("li",{},q[2])));
    };
    pinta();
    return [chips,caja,lista,el("p",{class:"gab-jue-nota"},G.nota)];
  };
  const cuantos=()=>{
    const C=j.cuantos;
    return [el("span",{class:"gab-exp-k"},"Los obispos, uno por uno"),
      el("div",{class:"gab-bul-puntos",role:"img","aria-label":C.obispos.map(q=>q[1]+": "+q[2]).join(", ")},...C.obispos.flatMap(q=>Array.from({length:q[2]},()=>el("i",{class:"p-"+q[0]})))),
      el("div",{class:"gab-globo-ley gab-sit-ley"},...C.obispos.map(q=>el("span",{},el("i",{class:"p-"+q[0]}),q[1]+": ",el("b",{},String(q[2]))))),
      el("p",{class:"gab-jue-nota"},C.obispos_nota),
      el("span",{class:"gab-exp-k"},"De cada cien, cuántos apelaron"),
      el("div",{class:"gab-jue-filas"},...C.cien.map(q=>el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},q[0]),el("b",{},String(q[1]))),
        el("div",{class:"gab-jue-barra","aria-hidden":"true"},el("i",{class:"ban",style:"width:"+q[1]+"%"})),el("span",{class:"gab-jue-nota"},q[2])))),
      el("p",{class:"gab-jue-nota"},C.cien_nota)];
  };
  const vistas={firma,giros,cuantos}, tabs=[["firma","Tu firma"],["giros","Quién cambió"],["cuantos","Cuántos son"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]())};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-bul"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}
/* Widget de un congreso (x.cortes): cómo se reparte el orden del día, qué promesas siguen sin cumplirse y cuánto hay que esperar por una herencia. */
function gabCortesEl(x){
  const j=x&&x.cortes;
  if(!j||!Array.isArray(j.asuntos))return null;
  const panel=el("div",{class:"gab-jue-panel"}), pon={}, S=j.asuntos.map(a=>a.id);
  let tab="mesa", anos=0;
  j.asuntos.forEach(a=>{pon[a.id]=j.modos[0].id});
  const cod=id=>{const i=(x.opciones||[]).findIndex(o=>o.id===id);return i<0?null:el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" ");};
  const chips=(op,sel,fn)=>el("div",{class:"gab-jue-ctl"},...op.map(m=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(m.id===sel),onclick:()=>fn(m.id)},m.t)));
  /* Primer final cuyas condiciones se cumplen: con.<asunto>=modo exacto; min.<modo>=número mínimo de asuntos en ese modo. */
  const final=()=>j.finales.find(f=>Object.entries(f.con||{}).every(([a,m])=>pon[a]===m)&&Object.entries(f.min||{}).every(([m,n])=>S.filter(a=>pon[a]===m).length>=n));
  const mesa=()=>{
    const filas=el("div",{class:"gab-con-asuntos"}), sillas=el("div",{class:"gab-con-sillas","aria-live":"polite"}), fin=el("div",{class:"gab-bul-fin","aria-live":"polite"});
    const pinta=()=>{
      filas.replaceChildren(...j.asuntos.map(a=>el("div",{class:"gab-bul-frase"},el("p",{},el("strong",{},a.t+". "),a.d),chips(j.modos,pon[a.id],m=>{pon[a.id]=m;pinta()}))));
      sillas.replaceChildren(...j.cortes.map(c=>{
        const v=j.asuntos.map(a=>[a.t,...(a.voz[pon[a.id]][c.id]||[0,""])]), n=v.reduce((s,q)=>s+q[1],0), e=n>=1?"si":n<=-3?"no":"medio";
        const peor=v.filter(q=>q[2]).sort((p,q)=>e==="si"?q[1]-p[1]:p[1]-q[1])[0];
        return el("div",{class:"gab-con-silla "+e},gabRetratoEl(c.p,c.t),el("div",{},el("span",{class:"gab-bar-cab"},el("strong",{},c.t),el("span",{class:"gab-tru-est","data-est":e},j.estados[e])),peor?el("p",{},peor[2]):null));
      }));
      const f=final();
      fin.replaceChildren(el("div",{},el("strong",{},f.op?cod(f.op):null,f.t),el("p",{},f.d)));
    };
    pinta();
    return [el("p",{class:"gab-jue-nota"},j.intro),filas,sillas,fin];
  };
  const deudas=()=>{
    const D=j.deudas, mx=Math.max(...D.espera.map(q=>q[1]));
    return [el("p",{class:"gab-jue-nota"},D.intro),
      el("div",{class:"gab-con-deudas"},...D.filas.map(q=>el("div",{class:"gab-con-deuda"},el("span",{class:"gab-bar-cab"},el("strong",{},q.t),el("span",{class:"gab-tru-est","data-est":q.e},D.estados[q.e])),el("p",{},el("b",{},q.de+" → "+q.a+". "),q.d)))),
      el("span",{class:"gab-exp-k"},"Meses de espera, a mediados de enero de 1722"),
      el("div",{class:"gab-jue-filas"},...D.espera.map(q=>el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},q[0]),el("b",{},q[2])),el("div",{class:"gab-jue-barra","aria-hidden":"true"},el("i",{class:"ban",style:"width:"+q[1]/mx*100+"%"}))))),
      el("p",{class:"gab-jue-nota"},D.nota)];
  };
  const herencia=()=>{
    const H=j.herencia, hoy=Date.parse(H.hoy), caja=el("div",{class:"gab-con-casas"}), rot=el("strong",{});
    const edad=n=>{const f=new Date(hoy), b=new Date(n);f.setUTCFullYear(f.getUTCFullYear()+anos);let e=f.getUTCFullYear()-b.getUTCFullYear();if(f.getUTCMonth()<b.getUTCMonth()||(f.getUTCMonth()===b.getUTCMonth()&&f.getUTCDate()<b.getUTCDate()))e--;return e;};
    const pinta=()=>{
      rot.textContent=anos?"Dentro de "+anos+(anos===1?" año":" años")+", si nadie muere antes":"Hoy";
      caja.replaceChildren(...H.casas.map(c=>el("div",{class:"gab-jue-filas"},el("span",{class:"gab-exp-k"},c.t),...c.gente.map(q=>{const e=edad(q.n);
        return el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},q.t),el("b",{},e+" años")),el("div",{class:"gab-jue-barra","aria-hidden":"true"},el("i",{class:c.k,style:"width:"+Math.min(e,100)+"%"})),el("span",{class:"gab-jue-nota"},q.d));}))));
    };
    const r=el("input",{type:"range",min:"0",max:"20",step:"1",value:String(anos),"aria-label":"Años de espera",oninput:e=>{anos=+e.target.value;pinta()}});
    pinta();
    return [el("p",{class:"gab-jue-nota"},H.intro),el("label",{class:"gab-con-anos"},rot,r),caja,el("p",{class:"gab-jue-nota"},H.nota)];
  };
  const vistas={mesa,deudas,herencia}, tabs=[["mesa","Sienta a las cortes"],["deudas","Quién debe qué"],["herencia","La herencia"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]())};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-bul gab-con"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}

/* Widget del confesionario (x.confesionario): quién puede confesar al Rey y en qué diócesis, cómo acabaron los confesores anteriores y cuánto falta para cada fiesta. */
function gabConfesorEl(x){
  const j=x&&x.confesionario;
  if(!j||!Array.isArray(j.lugares))return null;
  const panel=el("div",{class:"gab-jue-panel"});
  let tab="llaves", quien=j.gente[0].id, donde=j.lugares[0].id;
  const cod=id=>{const i=(x.opciones||[]).findIndex(o=>o.id===id);return i<0?null:el("span",{class:"gab-exp-op-cod"},gabOpcionCodigo(x,i)+" ");};
  const barra=(k,p)=>el("div",{class:"gab-jue-barra","aria-hidden":"true"},el("i",{class:k,style:"width:"+p+"%"}));
  /* Permiso: el del lugar para esa clase de confesor; "propio" pisa el general en la diócesis de París. */
  const permiso=(g,l)=>l.paris?g.paris:l.da;
  const llaves=()=>{
    const gen=el("div",{class:"gab-jue-ctl"}), lug=el("div",{class:"gab-cfs-lugares"}), fin=el("div",{class:"gab-bul-fin","aria-live":"polite"}), voz=el("div",{class:"gab-con-sillas"});
    const mx=Math.max(...j.lugares.map(l=>l.km));
    const pinta=()=>{
      const g=j.gente.find(q=>q.id===quien), l=j.lugares.find(q=>q.id===donde), v=permiso(g,l);
      gen.replaceChildren(...j.gente.map(q=>el("button",{type:"button",class:"gab-jue-chip","aria-pressed":String(q.id===quien),onclick:()=>{quien=q.id;pinta()}},q.t)));
      lug.replaceChildren(...j.lugares.map(q=>{const e=permiso(g,q)[0];return el("button",{type:"button",class:"gab-cfs-lugar","aria-pressed":String(q.id===donde),onclick:()=>{donde=q.id;pinta()}},
        el("span",{class:"gab-bar-cab"},el("span",{},q.t),el("b",{},q.km?q.km+" km":"aquí vive el Rey")),barra(e==="si"?"pob":e==="medio"?"rey":"ban",Math.max(q.km/mx*100,2)),el("span",{class:"gab-jue-nota"},q.dio+": "+j.estados[e].toLowerCase()));}));
      fin.replaceChildren(gabRetratoEl(g.p,g.t),el("div",{},el("span",{class:"gab-bar-cab"},el("strong",{},cod(g.op),g.t+", en "+l.en),el("span",{class:"gab-tru-est","data-est":v[0]},j.estados[v[0]])),el("p",{},v[1]),el("p",{},(l.paris?g.cerca:g.lejos)||"")));
      voz.replaceChildren(...j.miran.map(m=>{const r=g.voz[m.id];return el("div",{class:"gab-con-silla "+r[0]},m.p?gabRetratoEl(m.p,m.t):null,el("div",{},el("span",{class:"gab-bar-cab"},el("strong",{},m.t),el("span",{class:"gab-tru-est","data-est":r[0]},j.animo[r[0]])),el("p",{},r[1])));}));
    };
    pinta();
    return [el("p",{class:"gab-jue-nota"},j.intro),el("span",{class:"gab-exp-k"},"El confesor"),gen,el("span",{class:"gab-exp-k"},"El lugar, por su distancia a las Tullerías"),lug,fin,voz,el("p",{class:"gab-jue-nota"},j.nota)];
  };
  const antes=()=>{
    const A=j.antes, mx=Math.max(...A.filas.map(q=>q.a));
    return [el("p",{class:"gab-jue-nota"},A.intro),el("div",{class:"gab-jue-filas"},...A.filas.map(q=>el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},el("strong",{},q.t)," · "+q.f),el("b",{},q.v)),barra(q.k,q.a/mx*100),el("span",{class:"gab-jue-nota"},q.d)))),
      el("div",{class:"gab-globo-ley gab-sit-ley"},...A.ley.map(q=>el("span",{},el("i",{class:"c-"+q[0]}),q[1]))),el("p",{class:"gab-jue-nota"},A.nota)];
  };
  const prisa=()=>{
    const H=j.prisa, mx=Math.max(...H.filas.map(q=>q[2]));
    return [el("p",{class:"gab-jue-nota"},H.intro),el("div",{class:"gab-jue-filas"},...H.filas.map(q=>el("div",{class:"gab-jue-fila"},el("span",{class:"gab-bar-cab"},el("span",{},el("strong",{},q[0])," · "+q[1]),el("b",{},q[2]+" días")),barra(q[4]||"rey",q[2]/mx*100),el("span",{class:"gab-jue-nota"},q[3])))),el("p",{class:"gab-jue-nota"},H.nota)];
  };
  const vistas={llaves,antes,prisa}, tabs=[["llaves","Quién y dónde"],["antes","Cómo acabaron"],["prisa","Cuánto falta"]];
  const bs=tabs.map(([k,t])=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>{tab=k;pinta()}},t));
  const pinta=()=>{bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(tabs[i][0]===tab)));panel.replaceChildren(...vistas[tab]())};
  pinta();
  return el("div",{class:"gab-ali gab-jue gab-bul gab-con gab-cfs"},el("div",{class:"gab-ali-tabs"},...bs),panel);
}

function gabMiradasEl(x){
  const cfs=gabConfesorEl(x);
  if(cfs)return {tit:x.confesionario.titulo||"El confesonario",el:cfs};
  const con=gabCortesEl(x);
  if(con)return {tit:x.cortes.titulo||"El congreso",el:con};
  const bul=gabBulaEl(x);
  if(bul)return {tit:x.bula.titulo||"La bula",el:bul};
  const sit=gabSitioEl(x);
  if(sit)return {tit:x.sitio.titulo||"El sitio",el:sit};
  const visa=gabVisaEl(x);
  if(visa)return {tit:x.visa.titulo||"El visa",el:visa};
  const bar=gabBarreraEl(x);
  if(bar)return {tit:x.barrera.titulo||"La barrera",el:bar};
  const tru=gabTruequesEl(x);
  if(tru)return {tit:x.trueques.titulo||"Otros trueques posibles",el:tru};
  const esp=gabEsperaEl(x);
  if(esp)return {tit:x.espera.titulo||"La espera",el:esp};
  const ali=gabAlianzasEl(x);
  if(ali)return {tit:"Alianzas y ligas",el:ali};
  const ple=gabPleitoEl(x);
  if(ple)return {tit:"El pleito",el:ple};
  const jue=gabJuegoEl(x);
  if(jue)return {tit:"La mesa de juego",el:jue};
  const est=gabEstimasEl(x?.estimas);
  return est?{tit:"Cómo se miran",el:est}:null;
}
/* Asunto elegido en una mesa sin columnas de partidos: su carta ocupa el tapete. */
function gabTapisCartaSecs(cartaR,opts={}){
  const carta=cartaR&&!gabConflictoFuturo(cartaR.item)?cartaR.item.expediente?.carta:null;
  if(!carta)return [];
  return [el("div",{class:"gab-tapis-sec gab-tapis-carta"},
    el("button",{type:"button",class:"btn sm",onclick:()=>opts.alElegirTema(cartaR)},"← Volver a los asuntos del mes"),
    gabExpCartaImgEl(cartaR.item,carta.destinatario||""),
    gabCartaPapelEl(carta,cartaR.item.expediente.membrete))];
}
let gabCostasProm=null;
const gabMapaBases={};
function gabMapaBase(id){
  const v=typeof DATOS_V!=="undefined"?DATOS_V:"";
  return gabMapaBases[id]??=fetch("datos/mapas/"+id+".json"+v).then(r=>r.ok?r.json():null).catch(()=>null);
}
function gabCostas(){
  if(!gabCostasProm){
    const v=typeof DATOS_V!=="undefined"?DATOS_V:"";
    gabCostasProm=fetch("datos/mapas/costas-atlantico.json"+v).then(r=>r.ok?r.json():null).catch(()=>null);
  }
  return gabCostasProm;
}
/* Mapa del asunto: uno solo (expediente.lugares y mapa) o varias escalas del mismo sitio (mapa.vistas). */
function gabMapaVistasEl(x){
  const vs=x.mapa?.vistas;
  if(!Array.isArray(vs)||!vs.length)return Array.isArray(x.lugares)&&x.lugares.length?gabMapaLugaresEl(x.lugares,x.mapa):null;
  const panel=el("div",{class:"gab-mapa-vista"});
  const bs=vs.map((v,i)=>el("button",{type:"button",class:"gab-ali-tab",onclick:()=>pinta(i)},v.t));
  const pinta=i=>{
    bs.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));
    panel.replaceChildren(vs[i].nota?el("p",{class:"note"},vs[i].nota):"",gabMapaLugaresEl(vs[i].lugares,{...vs[i].mapa,titulo:vs[i].titulo||vs[i].t}));
  };
  pinta(vs[x.mapa.inicial]?x.mapa.inicial:0);
  return el("div",{class:"gab-mapa-vistas"},el("div",{class:"gab-ali-tabs",role:"group","aria-label":"Escala del mapa"},...bs),panel);
}
function gabMapaLugaresEl(lugares,mapa,ampliado=false){
  const pts=(lugares||[]).filter(l=>Number.isFinite(l.lat)&&Number.isFinite(l.lon));
  const box=el("figure",{class:"gab-mapa"});
  if(!pts.length&&!(mapa?.globos&&mapa.marco))return box;
  const W=640,H=mapa?.alto||(mapa?.marco?500:400),NS="http://www.w3.org/2000/svg";
  let lo0=Math.min(...pts.map(p=>p.lon)),lo1=Math.max(...pts.map(p=>p.lon));
  let la0=Math.min(...pts.map(p=>p.lat)),la1=Math.max(...pts.map(p=>p.lat));
  if(mapa?.marco)[lo0,la0,lo1,la1]=mapa.marco;
  const latm=(la0+la1)/2,k=Math.cos(latm*Math.PI/180);
  /* Margen y tamaño mínimo (unos 9° de ancho) para que un solo punto deje ver la región. */
  const mg=mapa?.marco?[1,1]:[1.35,1.45];
  let w=Math.max((lo1-lo0)*k,mapa?.marco?0:9*k)*mg[0], h=Math.max(la1-la0,mapa?.marco?0:3)*mg[1];
  if(w/h<W/H)w=h*W/H;else h=w*H/W;
  const cx=(lo0+lo1)/2*k, cy=(la0+la1)/2;
  const X=lon=>(lon*k-(cx-w/2))/w*W, Y=lat=>((cy+h/2)-lat)/h*H;
  const svg=document.createElementNS(NS,"svg");
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.setAttribute("class","gab-mapa-svg");svg.setAttribute("role","img");
  svg.setAttribute("aria-label","Mapa: "+[...pts.map(p=>p.nombre),...(mapa?.globos||[]).map(q=>q.t+", "+q.t2+" ("+q.clase+")")].join(", "));
  const mk=(tag,at)=>{const n=document.createElementNS(NS,tag);for(const[a,v]of Object.entries(at))n.setAttribute(a,v);return n;};
  svg.append(mk("rect",{x:0,y:0,width:W,height:H,class:"gab-mapa-mar"}));
  const gTierra=mk("g",{class:"gab-mapa-tierra"}); svg.append(gTierra);
  const gRot=mk("g",{class:"gab-mapa-rots"}); svg.append(gRot);
  const gPts=mk("g",{class:"gab-mapa-pts"}); svg.append(gPts);
  pts.forEach((p,i)=>{
    const x=X(p.lon),y=Y(p.lat), izq=x>W*0.72;
    const g=mk("g",{class:"gab-mapa-pt"+(p.principal?" principal":"")+(p.estado?" e-"+p.estado:"")});
    const t=mk("title",{});t.textContent=p.nombre+(p.papel?" · "+p.papel:"");g.append(t);
    if(mapa?.numeros){
      const mx=p.marca?X(p.marca[0]):x, my=p.marca?Y(p.marca[1]):y;
      if(p.marca)g.append(mk("line",{x1:x,y1:y,x2:mx,y2:my,class:"gab-mapa-guia"}),mk("circle",{cx:x,cy:y,r:4,class:"gab-mapa-sitio"}));
      g.append(mk("circle",{cx:mx,cy:my,r:p.principal?15:12.5}));
      const n=mk("text",{x:mx,y:my+5.5,"text-anchor":"middle",class:"gab-mapa-num"});n.textContent=i+1;g.append(n);
      gPts.append(g);return;
    }
    g.append(mk("circle",{cx:x,cy:y,r:p.principal?6.5:4.5}));
    const tx=mk("text",{x:izq?x-9:x+9,y:y+4,"text-anchor":izq?"end":"start"});tx.textContent=p.nombre;g.append(tx);
    gPts.append(g);
  });
  if(ampliado)box.append(svg);
  else{
    const abrir=()=>gabAmpliar(gabMapaLugaresEl(lugares,mapa,true),mapa?.titulo||"Dónde ocurre");
    svg.addEventListener("click",abrir);
    box.append(el("div",{class:"gab-mapa-marco"},svg,el("button",{type:"button",class:"btn sm gab-mapa-amplia",onclick:abrir},"⤢ Ampliar")));
  }
  const cap=pts.filter(p=>p.papel);
  if(mapa?.globos)box.append(el("figcaption",{class:"gab-globo-ley"},...[...new Set(mapa.globos.map(q=>q.clase))].map(c=>el("span",{},el("i",{class:"g-"+c}),c[0].toUpperCase()+c.slice(1)))));
  /* mapa.leyenda: qué camino es cada color de mapa.rutas ({clase,t}). */
  if(mapa?.leyenda)box.append(el("figcaption",{class:"gab-globo-ley gab-ruta-ley"},...mapa.leyenda.map(q=>el("span",{},el("i",{class:"r-"+q.clase}),q.t))));
  if(cap.length)box.append(el("figcaption",mapa?.numeros?{class:"numeros"}:{},...cap.map(p=>el("span",{class:"gab-mapa-ley"},
    mapa?.numeros?el("b",{class:"gab-mapa-n"+(p.principal?" principal":"")+(p.estado?" e-"+p.estado:"")},String(pts.indexOf(p)+1)):null,
    el("span",{},el("strong",{},p.nombre),": "+p.papel," ",gabConfEtq(p.conf))))));
  (mapa?.base?gabMapaBase(mapa.base):gabCostas()).then(d=>{
    if(!d)return;
    const path=r=>"M"+r.map(([lon,lat])=>X(lon).toFixed(1)+","+Y(lat).toFixed(1)).join("L")+"Z";
    gTierra.append(mk("path",{d:(d.tierra||[]).map(path).join(""),"fill-rule":"evenodd"}));
    const res=new Set(mapa?.resalta||[]);
    for(const e of d.estados||[]){
      const p=mk("path",{d:e.anillos.map(path).join(""),"fill-rule":"evenodd",class:"gab-mapa-estado"+(res.has(e.id)?" e-"+e.id:"")});
      if(e.nombre){const t=mk("title",{});t.textContent=e.nombre;p.append(t);}
      gTierra.append(p);
      if(e.rotulo){
        const r=mk("text",{x:X(e.rotulo[0]),y:Y(e.rotulo[1]),"text-anchor":"middle",class:"gab-mapa-rot"+(res.has(e.id)?" resalta":"")});
        r.textContent=e.nombre;gRot.append(r);
      }
    }
    const linea=r=>"M"+r.map(([lon,lat])=>X(lon).toFixed(1)+","+Y(lat).toFixed(1)).join("L");
    for(const c of d.capas||[])gTierra.append(mk("path",{d:c.lineas?c.lineas.map(linea).join(""):c.anillos.map(path).join(""),class:"gab-plano-"+c.clase}));
    for(const r of d.rotulos||[]){
      const x=X(r.lon),y=Y(r.lat),t=mk("text",{x,y,"text-anchor":"middle",class:"gab-mapa-rot plano",...(r.giro?{transform:`rotate(${r.giro} ${x} ${y})`}:{})});
      t.textContent=r.t;gRot.append(t);
    }
    /* mapa.ruta: el camino de un cortejo o un viaje, sobre cualquier base. */
    if(Array.isArray(mapa?.ruta))gTierra.append(mk("path",{d:linea(mapa.ruta),class:"gab-plano-ruta gab-mapa-ruta"}));
    /* mapa.rutas: varios caminos con su color ({clase,pts}). */
    for(const q of mapa?.rutas||[])gTierra.append(mk("path",{d:linea(q.pts),class:"gab-plano-ruta gab-mapa-ruta r-"+q.clase}));
    /* mapa.alcance: círculo de lo que se ve desde un punto ({lon,lat,km}). */
    for(const q of mapa?.alcance||[])gTierra.append(mk("circle",{cx:X(q.lon),cy:Y(q.lat),r:q.km/111.2/h*H,class:"gab-mapa-alcance"}));
    /* mapa.puntos: muchos sitios sin número, por color ({lon,lat,clase,t}). */
    for(const q of mapa?.puntos||[]){const c=mk("circle",{cx:X(q.lon),cy:Y(q.lat),r:6,class:"gab-mapa-punto p-"+q.clase}),t=mk("title",{});t.textContent=q.t;c.append(t);gRot.append(c);}
    /* mapa.globos: cantidades sobre el mapa; el área del círculo es proporcional a v. */
    if(mapa?.globos){
      const mx=Math.max(...mapa.globos.map(q=>q.v));
      for(const q of mapa.globos){
        const x=X(q.lon),y=Y(q.lat),r=Math.sqrt(q.v/mx)*100, g=mk("g",{class:"gab-mapa-globo g-"+q.clase});
        g.append(mk("circle",{cx:x,cy:y,r}));
        [q.t,q.t2].forEach((t,i)=>{const n=mk("text",{x,y:y+(i?18:-3),"text-anchor":"middle",class:i?"":"nom"});n.textContent=t;g.append(n)});
        gRot.append(g);
      }
    }
    if((d.lagos||[]).length)gTierra.append(mk("path",{d:d.lagos.map(path).join(""),class:"gab-mapa-lago"}));
  });
  return box;
}
function gabMesaConsejoTapisEl(sec,ym,mes,opts={}){
  const t=sec.tablero||{};
  const cab=el("div",{class:"gab-tapis-bar"},
    el("div",{class:"gab-tapis-bar-tit"},
      el("span",{class:"gab-mesa-lis"},"⚜"),
      el("span",{class:"gab-tapis-bar-nom"},
        el("strong",{class:"gab-mesa-tit"},opts.titulo||"El Rey en sus consejos"),
        el("span",{class:"gab-mesa-sub"},opts.sub||sec.nombre_fr||"Le Roi en ses conseils"))
    ),
    sec.ficha_mesa?el("button",{type:"button",class:"btn sm",onclick:()=>openFichaMesa(sec.id)},"▸ Ficha de la mesa"):null
  );
  const lista=(lbl,items)=>items.length?el("div",{class:"gab-tapis-sec"},
    el("span",{class:"gab-tapis-imp-lbl"},`${lbl} (${items.length} · pulsa para detalle)`),
    el("div",{class:"gab-tapis-list"},...items.map(r=>{
      const b=gabTapisItemBtn(r.sec||sec,r.tipo,r.item,(r.fac&&opts.alElegirTema)?()=>opts.alElegirTema(r):null);
      if(r.fac&&opts.temaActivo&&opts.temaActivo===(r.item.id||r.item.tema)){b.classList.add("cur");b.setAttribute("aria-pressed","true");}
      return b;
    }))):null;
  /* En Regencia (cartaAparte) todo asunto se abre en la barra lateral, tenga o no partidos;
     en las demás mesas, solo el marcado con mesa_facciones. */
  const conFac=(x,ym)=>{const r=gabTemaRefItem(sec,x,ym);if(r&&(opts.cartaAparte||(x.mesa_facciones&&gabFacBandos(r.item))))r.fac=true;return r;};
  const secs=[];
  if(mes){
    secs.push(el("div",{class:"gab-tapis-sec gab-tapis-mes"},
      el("span",{class:"gab-tapis-imp-lbl"},gabMesLargo(ym)),
      mes.resumen?el("p",{class:"gab-tab-tapis-nota"},mes.resumen):null
    ));
    /* Asunto elegido: su carta ocupa el tapete y eclipsa los demás temas del mes. */
    const cartaR=opts.temaActivo?mes.temas.map(x=>conFac(x,ym)).filter(Boolean).find(r=>r.fac&&(r.item.id||r.item.tema)===opts.temaActivo):null;
    const cartaSecs=cartaR&&!opts.cartaAparte?gabTapisCartaSecs(cartaR,opts):[];
    if(cartaSecs.length)secs.push(...cartaSecs);
    else secs.push(lista("Sobre la mesa",mes.temas.map(x=>conFac(x,ym)).filter(Boolean)));
    const fuera=opts.sinAgentes?[]:mes.agentes.filter(a=>!a.asiento_id);
    if(fuera.length)secs.push(el("div",{class:"gab-tapis-sec"},
      el("span",{class:"gab-tapis-imp-lbl"},"También en juego"),
      el("div",{class:"gab-tapis-agentes"},...fuera.map(a=>el("div",{class:"gab-tapis-agente"},
        gabPersonaBtn(a.id,a.nombre),
        a.papel?el("span",{class:"gab-tapis-agente-papel"},a.papel):null,
        gabConfEtq(a.conf)
      )))
    ));
  }else if(/^\d{4}$/.test(ym)){
    const A=gabAnioDatos(sec,ym);
    secs.push(el("div",{class:"gab-tapis-sec gab-tapis-mes"},
      el("span",{class:"gab-tapis-imp-lbl"},"Año "+ym),
      A.resumen?el("p",{class:"gab-tab-tapis-nota"},A.resumen):null
    ));
    secs.push(lista("Lo que pasó por la mesa",A.temas.map(({x,mes})=>conFac(x,mes)).filter(Boolean)));
  }else{
    const anioLbl=opts.anioLbl||"1722";
    if(sec.nota)secs.push(el("p",{class:"gab-tab-tapis-nota"},sec.nota));
    if(sec.importancia)secs.push(el("div",{class:"gab-tapis-sec"},
      el("span",{class:"gab-tapis-imp-lbl"},"Importancia en "+anioLbl),
      el("p",{class:"gab-tab-tapis-nota"},sec.importancia)));
    if(t.nota)secs.push(el("div",{class:"gab-tapis-sec"},
      el("span",{class:"gab-tapis-imp-lbl"},"Bajo esta mesa"),
      el("p",{class:"gab-tab-tapis-nota"},t.nota)));
    if(Array.isArray(t.conflictos)&&t.conflictos.length)secs.push(lista("Conflictos",t.conflictos.map(c=>({tipo:"conflicto",item:c,fac:Boolean(opts.cartaAparte)}))));
    if(Array.isArray(t.temas)&&t.temas.length)secs.push(lista("Temas en la mesa · "+anioLbl,t.temas.map(m=>({tipo:"tema",item:m,fac:Boolean(opts.cartaAparte)}))));
  }
  return el("div",{class:"gab-mesa-tapis gab-mesa-tapis-tablero gab-mesa-tapis-unica"+(opts.cls?" "+opts.cls:"")},
    el("div",{class:"gab-mesa-tapis-in"},cab,...secs.filter(Boolean)));
}

function gabMesaConsejoEl(sec){
  if(!sec||sec.id!=="gab-1"||!Array.isArray(sec.asientos)||sec.asientos.length<5)return null;
  const posDe={
    "c-rey":"cabecera",
    "c-regente":"izq-sup",
    "c-primer-ministro":"der-sup",
    "c-guardasellos":"izq-inf",
    "c-canciller":"der-inf"
  };
  const fallbackPos=["cabecera","izq-sup","der-sup","izq-inf","der-inf"];
  const ordenPos={"cabecera":0,"izq-sup":1,"der-sup":2,"izq-inf":3,"der-inf":4};
  const ym=gabMesSeleccionado(sec);
  const mes=ym!=="todo"?gabMesDatos(sec,ym):null;

  const sillas=sec.asientos.map((a,idx)=>{
    const pos=posDe[a.id]||fallbackPos[idx]||"der-inf";
    const esPreside=a.id==="c-rey"||a.id==="c-regente";
    if(mes)a=gabAsientoEnFecha(sec,a,gabMesFechaRef(ym));
    /* En un mes, los vínculos siguen a quien ocupa la silla ese mes, no al titular de los roles generales. */
    const base=sec.tablero?gabTableroDataParaAsiento(mes?{tablero:{...sec.tablero,roles:[]}}:sec,a):{rol:null,salientes:[],entrantes:[]};
    let rol=base.rol, fueraMes=false;
    if(mes){
      const ag=mes.agentes.find(x=>x.asiento_id===a.id);
      rol=ag||null;
      fueraMes=!ag;
    }
    const tabData={sec,...base,rol};
    return {pos,node:gabSillaMesaEl(sec.id,a,{pos,preside:esPreside,tablero:tabData,fueraMes,fijo:Boolean(mes)})};
  }).sort((x,y)=>(ordenPos[x.pos]??9)-(ordenPos[y.pos]??9)).map(x=>x.node);

  const blk=el("div",{class:"gab-mesa-block"});
  const elegir=val=>{
    if(gabMesSeleccionado(sec)===val)return;
    gabMesMesa[sec.id]=val;
    const nuevo=gabMesaConsejoEl(sec);
    if(nuevo&&blk.parentNode)blk.replaceWith(nuevo);
  };

  blk.append(
    el("div",{class:"gab-mesa-wrap modo-tablero","data-piso":"parquet-versailles","aria-label":"Mesa de Gobierno Supremo: el Rey en sus consejos (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("div",{class:"gab-mesa-head-txt"},
          el("span",{class:"label"},"Cúspide de la soberanía · Versalles, 1722"),
          el("span",{class:"note"},mes?"Temas y agentes de "+gabMesLargo(ym)+". Pulsa un asiento, tema o vínculo para abrirlo":"Elige un mes para ver lo que había sobre la mesa. Pulsa un asiento, tema o vínculo para abrirlo")
        )
      ),
      gabMesesBarEl(sec,ym,elegir),
      el("div",{class:"gab-mesa-stage modo-tablero"},
        gabMesaConsejoTapisEl(sec,ym,mes),
        ...sillas
      )
    ),
    gabRelevosEl(sec.relevos)
  );
  return blk;
}

/* ---------- Mesa de Gobierno Supremo: consejos enlazados y relevos ---------- */
const GAB_CONF_TXT={confirmado:"confirmado",probable:"probable",dudoso:"dudoso"};
function gabIrA(gabId,asientoId){
  if(asientoId){abrirGabinete(gabId);setTimeout(()=>openFichaAsiento(gabId,asientoId,true),0);}
  else abrirGabinete(gabId);
}
/* Los consejos del Rey: tarjetas por fecha. Cada consejo puede traer tramos [{desde, ...campos}] que cambian
   nombre, presidente y estado (el Conseil d'en haut pasa a Consejo de Regencia de 1715 a 1723). */
let gabHubSel=null;
function gabConsejoEnFecha(c,f){
  const r={...c};
  (Array.isArray(c.tramos)?c.tramos:[]).filter(t=>t.desde&&t.desde<=f).forEach(t=>Object.assign(r,t));
  delete r.tramos;
  return r;
}
function gabHubAnios(sec){
  const cf=sec.consejos_fechas||{};
  const anios=(cf.anios||["1722"]).map(String), abiertos=new Set((cf.abiertos||anios).map(String));
  return {anios,abiertos};
}
function gabHubAbierto(sec,y){return gabHubAnios(sec).abiertos.has(y)&&y<=gabAnioTope();}
function gabHubSeleccion(sec){
  const s=gabHubSel;
  if(s&&/^\d{4}$/.test(s)&&gabHubAbierto(sec,s))return s;
  if(s&&/^\d{4}-\d{2}$/.test(s)&&gabHubAbierto(sec,s.slice(0,4))&&s<=gabMesTope())return s;
  const hoyYm=gabHoyIso().slice(0,7);
  if(gabHubAbierto(sec,hoyYm.slice(0,4)))return hoyYm;
  const ab=gabHubAnios(sec).anios.filter(y=>gabHubAbierto(sec,y));
  return ab.length?ab[ab.length-1]:"1722";
}
function gabHubBarEl(sec,sel,elegir){
  const {anios}=gabHubAnios(sec);
  const hoyYm=gabHoyIso().slice(0,7), yAct=sel.slice(0,4);
  const meses=Array.from({length:12},(_,i)=>`${yAct}-${String(i+1).padStart(2,"0")}`);
  return el("div",{class:"gab-meses-multi gab-hub-fechas"},
    el("div",{class:"gab-meses gab-anios",role:"group","aria-label":"Los consejos por años",style:`grid-template-columns:repeat(${anios.length},minmax(0,1fr))`},
      ...anios.map(y=>{
        const ok=gabHubAbierto(sec,y), on=sel===y, dentro=sel!==y&&yAct===y;
        return el("button",{type:"button",class:"gab-mes-btn gab-anio-btn"+(on?" cur":"")+(dentro?" dentro":"")+(y===hoyYm.slice(0,4)?" hoy":""),
          "aria-pressed":String(on),disabled:ok?null:"",title:ok?"Año "+y:"Todavía no disponible",
          onclick:ok?()=>elegir(y):null},y);
      })
    ),
    el("div",{class:"gab-meses",role:"group","aria-label":"Meses de "+yAct,style:"grid-template-columns:repeat(12,minmax(0,1fr))"},
      ...meses.map((ym,i)=>{
        const ok=ym<=gabMesTope(), on=sel===ym;
        return el("button",{type:"button",class:"gab-mes-btn"+(on?" cur":"")+(ym===hoyYm?" hoy":""),
          "aria-pressed":String(on),disabled:ok?null:"",title:ok?gabMesLargo(ym):"Todavía no ha llegado",
          onclick:ok?()=>elegir(on?yAct:ym):null},GAB_MESES_CORTOS[i]);
      })
    )
  );
}
/* Fila de personas con retrato (secretario, asistentes): cada una abre su perfil; papel opcional debajo. */
function gabHubPersonasEl(ps){
  return el("dd",{class:"gab-hub-pers"},...ps.map(p=>{
    const b=gabPersonaBtn(p.id,p.nombre);
    const nom=b.lastElementChild;
    if(p.papel&&nom)nom.append(el("span",{class:"gab-hub-papel"},p.papel));
    return b;
  }));
}
function gabHubPresideEl(c){
  const ps=Array.isArray(c.preside_personas)?c.preside_personas:[];
  if(!ps.length)return el("dd",{},c.preside||"—");
  return el("dd",{class:"gab-hub-preside"},
    el("div",{class:"gab-hub-pers"},...ps.map(p=>gabPersonaBtn(p.id,p.nombre))),
    c.preside?el("span",{class:"gab-hub-preside-txt"},c.preside," ",gabConfBadge(c.conf)):null
  );
}
/* Los consejos del Rey como mesa (estilo de la mesa 1.II): cabecera Regente/Rey según la fecha, consejos y despachos
   alrededor con su presidente, y en el centro el resumen del mes y los relevos que caen en él. */
function gabHubCabecera(sec,f){
  const r={};
  (Array.isArray(sec.consejos_cabecera)?sec.consejos_cabecera:[]).filter(t=>t.desde&&t.desde<=f).forEach(t=>Object.assign(r,t));
  return r;
}
function gabHubCambios(sec,desde,hasta){
  const out=[];
  const fmt=d=>{const [y,m,dd]=d.split("-").map(Number);return `${dd} ${GAB_MESES_CORTOS[m-1]} ${y}`;};
  const antes=d=>{const x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()-1);return x.toISOString().slice(0,10);};
  (sec.consejos||[]).filter(c=>!c.en_cabecera).forEach(c=>(c.tramos||[]).forEach(t=>{
    if(!t.desde||t.desde<desde||t.desde>hasta)return;
    const prev=gabConsejoEnFecha(c,antes(t.desde)).nombre;
    const quien=(t.preside_personas||[]).map(p=>p.nombre).join(" y ");
    const que=t.nombre&&t.nombre!==prev?`pasa a ${t.nombre}`:(quien?"preside "+quien:(t.asisten_personas?"cambian los asistentes":t.estado_txt||""));
    if(que)out.push({f:t.desde,txt:`${fmt(t.desde)} · ${prev}: ${que}`,conf:t.conf});
  }));
  (sec.consejos_cabecera||[]).forEach(t=>{
    if(!t.desde||t.desde<desde||t.desde>hasta)return;
    if(t.persona)out.push({f:t.desde,txt:`${fmt(t.desde)} · Cabecera: ${t.cargo}, ${t.persona.nombre}`,conf:t.conf});
    if(t.primer_ministro)out.push({f:t.desde,txt:`${fmt(t.desde)} · Primer ministro: ${t.primer_ministro.nombre}`,conf:t.conf});
  });
  const vistos=new Set();
  return out.sort((x,y)=>x.f<y.f?-1:x.f>y.f?1:0).filter(x=>!vistos.has(x.txt)&&vistos.add(x.txt));
}
/* Ficha de consejo o secretaría: icono arriba a la izquierda; la ficha abre la barra lateral y la flecha → lleva a su pestaña. */
function gabHubFichaEl(sec,c0,f,cab,tipo){
  const c=gabConsejoEnFecha(c0,f);
  const dest=c.gabinete_id&&GAB_BY_ID[c.gabinete_id]?GAB_BY_ID[c.gabinete_id]:null;
  let ps=Array.isArray(c.preside_personas)?c.preside_personas:[];
  const esRegRey=p=>p&&(p.id==="p03"||p.id==="p01")&&!p.papel;
  ps=ps.map(p=>esRegRey(p)?{...p,papel:p.id==="p01"?"Rey":"Regente"}:p);
  const icono=c.sello?el("img",{class:"gab-hub-ico-img",src:c.sello,alt:""}):el("span",{"aria-hidden":"true"},c.insignia||(tipo==="secretaria"?"📜":"🏛"));
  const abrir=()=>openFichaConsejo(sec,c0,f);
  const flecha=dest?el("button",{type:"button",class:"gab-hub-ir",title:"Ir a "+dest.nombre,"aria-label":"Ir a "+dest.nombre,
    onclick:e=>{e.stopPropagation();gabIrA(dest.id,c.asiento_id)},onkeydown:e=>e.stopPropagation()},"→"):null;
  /* Director a la derecha: foto, nombre y cargo; abre su perfil. */
  const dirEl=(p,i)=>{
    const ab=p.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(p.id):null;
    const attrs={class:"gab-hub-dir-item"};
    if(ab)Object.assign(attrs,{role:"button",tabindex:"0",title:"Perfil de "+p.nombre,onclick:e=>{e.stopPropagation();ab()},onkeydown:e=>{e.stopPropagation();if(e.key==="Enter"||e.key===" "){e.preventDefault();ab()}}});
    return el("div",attrs,gabRetratoEl(p.id,p.nombre),el("span",{class:"gab-hub-dir-txt"},el("strong",{},p.nombre),el("span",{class:"gab-hub-dir-cargo"},p.papel||c.preside||"",i===ps.length-1?" ":null,i===ps.length-1?gabConfBadge(c.conf):null)));
  };
  const dir=ps.length?el("div",{class:"gab-hub-dir"},...ps.map(dirEl))
    :el("div",{class:"gab-hub-dir gab-hub-dir-vacio"},el("span",{class:"gab-hub-dir-cargo"},c.preside||"—"));
  return el("div",{class:"gab-hub-ficha","data-tipo":tipo,"data-estado":c.estado||"","data-consejo":c0.id,role:"button",tabindex:"0",
      onclick:abrir,onkeydown:e=>{if(e.target!==e.currentTarget)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();abrir()}}},
    el("span",{class:"gab-hub-ico"},icono),
    el("div",{class:"gab-hub-ficha-id"},
      el("strong",{class:"gab-hub-ficha-nom"},c.nombre," ",flecha),
      c.nombre_fr?el("span",{class:"gab-silla-fr"},c.nombre_fr):null,
      c.estado_txt?el("span",{class:"gab-hub-estado"},c.estado_txt):null,
      c.asuntos?el("p",{class:"gab-hub-ficha-asuntos"},c.asuntos):null,
      Array.isArray(c.secretario_personas)&&c.secretario_personas.length?el("div",{class:"gab-hub-ficha-preside"},el("span",{class:"gab-hub-fila-lbl"},"Secretario"),gabHubPersonasEl(c.secretario_personas)):null
    ),
    dir
  );
}
function openFichaConsejo(sec,c0,fRef,reset=false){
  const run=()=>{
    const fi=$("#ficha"); if(!fi)return; fi.innerHTML="";
    const c=gabConsejoEnFecha(c0,fRef);
    const dest=c.gabinete_id&&GAB_BY_ID[c.gabinete_id]?GAB_BY_ID[c.gabinete_id]:null;
    const blk=(tit,...nodes)=>el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},tit),...nodes);
    const pers=arr=>Array.isArray(arr)&&arr.length?el("div",{class:"gab-hub-pers"},...arr.map(p=>{const b=gabPersonaBtn(p.id,p.nombre);if(p.papel)b.lastElementChild?.append(el("span",{class:"gab-hub-papel"},p.papel));return b;})):null;
    const fmt=d=>{const [y,m,dd]=d.split("-").map(Number);return `${dd} ${GAB_MESES_CORTOS[m-1]} ${y}`;};
    const relevos=(c0.tramos||[]).filter(t=>t.desde&&t.desde<=fRef).map(t=>el("li",{},el("strong",{},fmt(t.desde)+" · "),
      [t.nombre&&t.nombre!==c0.nombre?t.nombre:null,(t.preside_personas||[]).map(p=>p.nombre).join(" y ")||null,t.estado_txt||null,t.asisten_personas&&!t.preside_personas?"cambian los asistentes":null].filter(Boolean).join(" · ")," ",gabConfBadge(t.conf)));
    const fecha=fRef?fmt(fRef):"";
    fi.append(...[
      typeof fichaNavBar==="function"?fichaNavBar():el("button",{class:"x","aria-label":"Cerrar",onclick:()=>{fi.hidden=true}},"×"),
      el("div",{class:"gab-hub-lat-sello"},c.sello?el("img",{src:c.sello,alt:"Sello: "+(c.nombre_fr||c.nombre)}):el("span",{"aria-hidden":"true"},c.insignia||(/^Secretar|^Interventor/.test(c.nombre)?"📜":"🏛"))),
      el("span",{class:"label"},"Los consejos del Rey · "+fecha),
      el("h2",{class:"gab-ficha-title"},el("span",{},c.nombre)),
      c.nombre_fr?el("p",{class:"tipo-fr"},el("em",{},c.nombre_fr)):null,
      c.estado_txt?el("span",{class:"gab-estado","data-estado":c.estado==="suspendido"?"vacante_prox":"ejercicio"},c.estado_txt):null,
      el("div",{class:"rule"}),
      blk(/^Secretar|^Interventor/.test(c.nombre)?"Titular":"Preside",pers(c.preside_personas)||el("p",{},c.preside||"—"),c.preside&&(c.preside_personas||[]).length?el("p",{class:"note"},c.preside," ",gabConfBadge(c.conf)):null),
      pers(c.secretario_personas)?blk("Secretario",pers(c.secretario_personas)):null,
      pers(c.asisten_personas)?blk("Asisten",pers(c.asisten_personas)):null,
      c.miembros?blk("Miembros",el("p",{},c.miembros)):null,
      c.asuntos?blk("Asuntos",el("p",{},c.asuntos)):null,
      c.ritmo&&c.ritmo!=="—"?blk("Reuniones",el("p",{},c.ritmo," ",gabConfBadge(c.ritmo_conf))):null,
      relevos.length?blk("Relevos",el("ul",{class:"gab-poderes-list"},...relevos)):null,
      dest?el("div",{class:"jer-subs"},el("button",{type:"button",class:"btn sm",onclick:()=>{gabIrA(dest.id,c.asiento_id);}},`→ Ir a ${dest.codigo} · ${dest.nombre}`)):null,
      c.fuente?el("span",{class:"note"},"Fuentes: "+c.fuente):null
    ].filter(Boolean));
    fi.hidden=false; fi.querySelector(".x")?.focus();
  };
  if(typeof fichaIr==="function")fichaIr(run,reset); else run();
}
function gabConsejosHubEl(sec){
  const lista=Array.isArray(sec?.consejos)?sec.consejos:[];
  if(!lista.length)return null;
  const sel=gabHubSeleccion(sec);
  const esAnio=/^\d{4}$/.test(sel);
  const f=esAnio?gabMesFechaRef(sel+"-12"):gabMesFechaRef(sel);
  const cuando=esAnio?"a finales de "+sel:"en "+gabMesLargo(sel);
  const cab=gabHubCabecera(sec,f);
  const blk=el("section",{class:"gab-sec gab-hub","aria-label":"Los consejos del Rey"});
  const elegir=v=>{gabHubSel=v;const n=gabConsejosHubEl(sec);if(n&&blk.parentNode)blk.replaceWith(n);};
  const porId=Object.fromEntries(lista.map(c=>[c.id,c]));
  const orden=sec.consejos_mesa||{};
  const usados=new Set([...(orden.izq||[]),...(orden.der||[]),...(orden.base||[])]);
  const resto=lista.filter(c=>!usados.has(c.id)&&!c.en_cabecera).map(c=>c.id);
  /* Cabecera: el Regente hasta la mayoría, después el Rey; a su lado, el primer ministro si lo hay. */
  const pm=cab.primer_ministro;
  const cabA={id:"cab",num_txt:"",nombre:cab.cargo||"Regente del Reino",nombre_fr:cab.cargo_fr||null,naturaleza:"soberania",insignia:"👑",
    titulares:cab.persona?[cab.persona]:[],resumen:cab.nota||null};
  /* El primer ministro ya sale entre los asesores del norte. */
  const cabExtra=pm&&!(cab.asesores_norte||[]).some(x=>x.id===pm.id)?[el("div",{class:"gab-hub-fila"},el("span",{class:"gab-hub-fila-lbl"},"Primer ministro"),gabHubPersonasEl([pm]))]:[];
  /* Asesores del centro: arriba y abajo de la cabecera, en fichas azul rey. */
  const asesorEl=x=>{
    const ab=x.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(x.id):null;
    const attrs={class:"gab-hub-asesor"};
    if(ab)Object.assign(attrs,{role:"button",tabindex:"0",title:"Perfil de "+x.nombre,onclick:ab,onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();ab()}}});
    return el("div",attrs,gabRetratoEl(x.id,x.nombre),
      el("span",{class:"gab-hub-asesor-txt"},el("strong",{},x.nombre),x.papel?el("span",{class:"gab-hub-asesor-papel"},x.papel," ",gabConfBadge(x.conf)):null));
  };
  const filaAses=(lst,lbl)=>Array.isArray(lst)&&lst.length?el("div",{class:"gab-hub-asesores","aria-label":lbl},...lst.map(asesorEl)):null;
  const cabN=gabSillaMesaEl(sec.id,cabA,{fijo:true,pos:"cabecera",preside:true,extra:cabExtra,
    alPulsar:cab.ficha?()=>openFichaAsiento(cab.ficha.gab,cab.ficha.asiento):()=>{}});
  /* Centro: resumen del mes (o del año) y los relevos que caen en ese periodo, sin pasar de la fecha de la partida. */
  const desde=esAnio?sel+"-01-01":sel+"-01";
  const cambios=gabHubCambios(sec,desde,f);
  const mesD=!esAnio?gabMesDatos(sec,sel):null;
  const anioD=esAnio?(sec.tablero?.anios||[]).find(x=>String(x.anio)===sel):null;
  const resumen=mesD?.resumen||anioD?.resumen||"";
  const resumenEl=el("div",{class:"gab-hub-resumen"},
    el("strong",{class:"gab-hub-resumen-tit"},esAnio?"Año "+sel:gabMesLargo(sel)),
    resumen?el("p",{class:"gab-silla-desc"},resumen):null,
    el("span",{class:"gab-hub-fila-lbl"},esAnio?"Cambios del año":"Cambios del mes"),
    cambios.length?el("ul",{class:"gab-hub-cambios"},...cambios.map(x=>el("li",{},x.txt," ",gabConfBadge(x.conf))))
      :el("p",{class:"gab-silla-desc"},"Sin relevos en los consejos ni en las secretarías.")
  );
  const col=(lbl,sub,ids,tipo)=>el("div",{class:"gab-hub-col","data-tipo":tipo},
    el("div",{class:"gab-hub-col-head"},el("span",{class:"label"},lbl),el("span",{class:"note"},sub)),
    ...ids.map(id=>porId[id]).filter(Boolean).map(c=>gabHubFichaEl(sec,c,f,cab,tipo)));
  blk.append(
    el("div",{class:"gab-mesa-wrap gab-mesa-secs","data-piso":"marqueterie-dore","aria-label":"Los consejos del Rey "+cuando},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Los consejos del Rey "+cuando),
        el("span",{class:"note"},"Pulsa una ficha para ver su detalle; la flecha → lleva a su pestaña")
      ),
      gabHubBarEl(sec,sel,elegir),
      el("div",{class:"gab-hub-cima"},
        el("div",{class:"gab-hub-centro"},filaAses(cab.asesores_norte,"Asesores"),cabN,filaAses(cab.asesores_sur,"Quien intercede")),
        resumenEl
      ),
      el("div",{class:"gab-hub-org"},
        col("Consejos","Órganos colegiados",[...(orden.izq||[]),...resto],"consejo"),
        col("Secretarios de Estado","Despacho a solas con el "+(cab.persona&&cab.persona.id==="p01"?"Rey":"Regente"),orden.der||[],"secretaria")
      )
    )
  );
  return blk;
}
function gabAbrirPersona(id){
  const L=typeof LIBRO!=="undefined"?LIBRO.find(c=>c.id===id||c.escritorio_id===id):null;
  if(L&&typeof openFichaL==="function")return ()=>openFichaL(L);
  const p=typeof PERSONAJES!=="undefined"?PERSONAJES.find(x=>x.id===id):null;
  if(p&&typeof openFicha==="function")return ()=>openFicha(p);
  return null;
}
function gabMesIdx(ym){const [y,m]=String(ym).split("-").map(Number);return y*12+(m-1);}
function gabRelevosEl(rel){
  if(!rel||!Array.isArray(rel.filas)||!rel.filas.length)return null;
  const t0=gabMesIdx(rel.desde), t1=gabMesIdx(rel.hasta)+1, span=Math.max(1,t1-t0);
  const pct=ym=>Math.min(100,Math.max(0,(gabMesIdx(ym)-t0)/span*100));
  const anios=[];for(let y=Math.ceil(t0/12);y*12<t1;y++)anios.push(y);
  const marca=rel.marca?pct(rel.marca):null;
  const TIPO={ejercicio:"En ejercicio",exilio:"Desterrado",vacante:"Vacante o sin titular propio"};
  const filas=rel.filas.map(f=>el("div",{class:"gab-rel-row"},
    el("span",{class:"gab-rel-lab"},f.etiqueta),
    el("div",{class:"gab-rel-track"},
      ...f.tramos.map(t=>{
        const l=pct(t.desde), w=Math.max(.6,pct(t.hasta)-l);
        const tip=`${f.etiqueta}: ${t.nombre} · ${t.desde} → ${t.hasta}${t.nota?" · "+t.nota:""}${(t.confianza==="confirmado")?" · histórico":""}`;
        const attrs={class:"gab-rel-bar","data-tipo":t.tipo||"ejercicio",style:`left:${l}%;width:${w}%`,title:tip,"aria-label":tip,tabindex:"0"};
        const abrir=t.id?gabAbrirPersona(t.id):null;
        if(abrir){attrs.role="button";attrs.onclick=abrir;attrs.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();abrir()}};}
        return el("span",attrs,el("span",{class:"gab-rel-txt"},t.nombre));
      }),
      marca!==null?el("span",{class:"gab-rel-marca",style:`left:${marca}%`,"aria-hidden":"true"}):null
    )
  ));
  const eje=el("div",{class:"gab-rel-row gab-rel-eje"},el("span",{class:"gab-rel-lab"}),
    el("div",{class:"gab-rel-track"},...anios.map(y=>el("span",{class:"gab-rel-anio",style:`left:${pct(`${y}-01`)}%`},String(y)))));
  const tabla=el("details",{class:"gab-rel-tabla"},el("summary",{},"Ver como tabla"),
    el("table",{},el("thead",{},el("tr",{},...["Asiento","Titular","Desde","Hasta","Situación","Histórico"].map(h=>el("th",{},h)))),
      el("tbody",{},...rel.filas.flatMap(f=>f.tramos.map(t=>el("tr",{},
        el("td",{},f.etiqueta),el("td",{},t.nombre),el("td",{},t.desde),el("td",{},t.hasta),
        el("td",{},TIPO[t.tipo]||t.tipo||""),el("td",{},gabConfBadge(t.confianza))))))));
  return el("div",{class:"gab-rel"},
    el("div",{class:"gab-hub-head"},
      el("span",{class:"label"},rel.titulo||"Relevos"),
      el("span",{class:"gab-rel-ley"},
        ...Object.entries(TIPO).map(([k,v])=>el("span",{class:"gab-rel-ley-it"},el("span",{class:"gab-rel-sw","data-tipo":k,"aria-hidden":"true"}),v)),
        rel.marca_txt?el("span",{class:"gab-rel-ley-it"},el("span",{class:"gab-rel-sw gab-rel-sw-marca","aria-hidden":"true"}),rel.marca_txt):null
      )
    ),
    el("div",{class:"gab-rel-plot"},...filas,eje),
    tabla
  );
}
function gabEstamentoDeAsiento(a){
  const n=(a.nombre||"")+" "+(a.titular_nombre||"");
  if(/Regente|Jefe del Consejo|Príncipe/i.test(n))return "sangre";
  if(/Cardenal|Obispo|Arzobispo/i.test(n))return "clero";
  if(/Mariscal/i.test(n))return "mariscal";
  if(/Par\b|Duque/i.test(n))return "par";
  return "ministro";
}
/* Quién está sentado en el Consejo de Regencia en una fecha (la de la mesa elegida). */
function gabRegenciaComposicionEl(f=null,lbl=null){
  const reg=GAB_BY_ID["gab-regencia"];
  if(!reg||!Array.isArray(reg.asientos)||!reg.asientos.length)return null;
  const EST=[["sangre","Sangre real"],["clero","Cardenales"],["par","Duques y pares"],["mariscal","Mariscales"],["ministro","Ministros y secretario"]];
  const ver=a=>f?gabAsientoEnFecha(reg,a,f):gabAsientoHoy(a);
  const todos=reg.asientos.map(ver);
  const grupos=[
    {k:"dentro",tit:"En sesión",as:todos.filter(a=>!a._fuera&&a.estado!=="exilio")},
    {k:"fuera",tit:"Apartados o desterrados",as:todos.filter(a=>a.estado==="exilio")}
  ];
  const total=Math.max(1,grupos[0].as.length+grupos[1].as.length);
  const sinAsiento=todos.filter(a=>a._fuera&&a.estado!=="exilio");
  const orden=Object.fromEntries(EST.map(([k],i)=>[k,i]));
  const fila=g=>el("div",{class:"gab-comp-row","data-grupo":g.k},
    el("span",{class:"gab-rel-lab"},`${g.tit} (${g.as.length})`),
    el("div",{class:"gab-comp-bar"},
      ...g.as.slice().sort((x,y)=>orden[gabEstamentoDeAsiento(x)]-orden[gabEstamentoDeAsiento(y)]).map(a=>{
        const e=gabEstamentoDeAsiento(a), lab=EST.find(x=>x[0]===e)?.[1]||e;
        const est=a.capsula?.texto||a.estado_txt;
        const tip=`${a.titular_nombre||a.nombre} · ${lab}${est?" · "+est:""}`;
        /* Tarjeta: retrato, nombre completo y sello del puesto; el color de estamento va en el borde. */
        const L=a.titular_id&&typeof LIBRO!=="undefined"?LIBRO.find(c=>c.id===a.titular_id||c.escritorio_id===a.titular_id):null;
        const ir=()=>gabIrA("gab-regencia",a.id);
        return el("span",{class:"gab-comp-seg","data-est":e,title:tip,"aria-label":tip,tabindex:"0",role:"button",onclick:ir,
          onkeydown:ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();ir()}}},
          gabRetratoEl(L?.id||a.titular_id,a.titular_nombre),
          el("span",{class:"gab-comp-nom"},a.titular_nombre||a.nombre),
          a.sello?el("img",{class:"gab-comp-sello",src:a.sello,alt:"Sello: "+(a.nombre_fr||a.nombre),loading:"lazy"}):null);
      })
    )
  );
  return el("div",{class:"gab-rel gab-comp"},
    el("div",{class:"gab-hub-head"},
      el("span",{class:"label"},`Consejo de Regencia${lbl?" en "+lbl:" en 1722"}: quién sigue sentado`),
      el("span",{class:"gab-rel-ley"},...EST.map(([k,v])=>el("span",{class:"gab-rel-ley-it"},el("span",{class:"gab-comp-sw","data-est":k,"aria-hidden":"true"}),v)))
    ),
    ...grupos.filter(g=>g.as.length).map(fila),
    el("p",{class:"note"},`Calculado sobre las sillas de la mesa 1.R.${sinAsiento.length?" Aún sin asiento o lejos del consejo: "+sinAsiento.map(a=>a.titular_nombre).join(", ")+".":""} La Vrillière se cuenta como secretario del consejo.`)
  );
}
function openFichaMesa(gabId,reset=false,opts={}){
  const g=GAB_BY_ID[gabId]; const fm=g?.ficha_mesa;
  if(!g||!fm)return;
  const run=()=>{
    const f=$("#ficha"); if(!f)return; f.innerHTML="";
    const blk=(tit,...nodes)=>el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},tit),...nodes);
    const sec=[];
    if(Array.isArray(fm.contexto))sec.push(blk("Contexto",...fm.contexto.map((t,i)=>el("p",{},t," ",gabConfBadge(fm.contexto_conf?.[i])))));
    if(Array.isArray(fm.datos_clave))sec.push(blk("Datos clave",el("ul",{class:"gab-poderes-list"},...fm.datos_clave.map(d=>el("li",{},d.texto," ",gabConfBadge(d.confianza))))));
    if(gabHitosHoy(g.hitos).length)sec.push(blk("Cronología",el("ul",{class:"gab-poderes-list"},...gabHitosHoy(g.hitos).map(h=>el("li",{},el("strong",{},h.fecha+" · "),h.titulo,h.detalle?el("span",{class:"note"}," "+h.detalle):null)))));
    if(Array.isArray(g.asientos))sec.push(blk("Personajes",el("div",{class:"jer-subs"},...g.asientos.map(a=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaAsiento(g.id,a.id)},`#${a.num} ${a.titular_nombre||a.nombre}`)))));
    if(Array.isArray(fm.debates))sec.push(blk("Debates historiográficos",el("ul",{class:"gab-poderes-list"},...fm.debates.map(d=>el("li",{},d.texto," ",gabConfBadge(d.tipo))))));
    f.append(
      typeof fichaNavBar==="function"?fichaNavBar():el("button",{class:"x","aria-label":"Cerrar",onclick:()=>{f.hidden=true}},"×"),
      el("span",{class:"label"},`Mesa ${g.codigo} · ${g.nombre}`),
      el("h2",{class:"gab-ficha-title"},el("span",{},fm.titulo||g.nombre)),
      fm.subtitulo?el("p",{class:"tipo-fr"},el("em",{},fm.subtitulo)):null,
      el("div",{class:"rule"}),
      ...sec,
      Array.isArray(fm.fuentes)&&fm.fuentes.length?el("span",{class:"note"},"Fuentes: "+fm.fuentes.join(" · ")):null
    );
    f.hidden=false; if(!opts.noFocus)f.querySelector(".x")?.focus();
  };
  if(typeof fichaIr==="function")fichaIr(run,reset); else run();
}
function gabCongresoEl(cong){
  if(!cong||!Array.isArray(cong.sectores)||!cong.sectores.length)return null;
  const NS="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(NS,"svg");
  svg.setAttribute("viewBox","0 0 640 330");
  svg.setAttribute("class","gab-cong-svg");
  svg.setAttribute("role","img");
  svg.setAttribute("aria-label",cong.titulo||"Hemiciclo de recaudación y gran finanza");

  const sectores=cong.sectores;
  const total=sectores.reduce((s,x)=>s+(x.escanos||0),0);
  const radii=total>155?[116,139,162,185,208,231,254]:total>125?[106,136,166,196,226,256]:[122,156,190,224,258];
  const dotR=total>155?"4.8":total>125?"5.8":"7.2";
  const sumR=radii.reduce((s,r)=>s+r,0);
  const counts=radii.map(r=>Math.max(1,Math.round((r/sumR)*total)));
  let diff=total-counts.reduce((s,n)=>s+n,0);
  let ri=counts.length-1;
  while(diff!==0){
    counts[ri]+=diff>0?1:-1;
    diff+=diff>0?-1:1;
    ri=(ri-1+counts.length)%counts.length;
  }

  const pts=[];
  radii.forEach((r,idx)=>{
    const cnt=counts[idx];
    for(let i=0;i<cnt;i++){
      const theta=cnt===1?Math.PI/2:(Math.PI-0.09)-(i/(cnt-1))*(Math.PI-0.18);
      pts.push({
        theta,
        r,
        x:320+r*Math.cos(theta),
        y:304-r*Math.sin(theta)
      });
    }
  });
  pts.sort((a,b)=>(b.theta-a.theta)||(a.r-b.r));

  let offset=0;
  sectores.forEach(sec=>{
    const slice=pts.slice(offset,offset+(sec.escanos||0));
    offset+=sec.escanos||0;
    const g=document.createElementNS(NS,"g");
    g.setAttribute("class","gab-cong-sector");
    g.setAttribute("role","button");
    g.setAttribute("tabindex","0");
    const lblEsc=sec.etiqueta||`${sec.escanos} escaños`;
    g.setAttribute("aria-label",`${sec.nombre}: ${lblEsc}`);
    const titleEl=document.createElementNS(NS,"title");
    titleEl.textContent=`${sec.nombre} (${lblEsc} · clic para ficha)`;
    g.appendChild(titleEl);
    g.addEventListener("click",()=>openFichaAsiento(sec.gab_id,sec.asiento_id));
    g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openFichaAsiento(sec.gab_id,sec.asiento_id)}});
    slice.forEach(pt=>{
      const c=document.createElementNS(NS,"circle");
      c.setAttribute("cx",pt.x.toFixed(1));
      c.setAttribute("cy",pt.y.toFixed(1));
      c.setAttribute("r",dotR);
      c.setAttribute("fill",sec.color||"#dbb65e");
      c.setAttribute("stroke","#0b152a");
      c.setAttribute("stroke-width","1.3");
      g.appendChild(c);
    });
    svg.appendChild(g);
  });

  const ca=cong.centro_asiento;
  const caA=ca?GAB_BY_ID[ca.gab_id]?.asientos?.find(a=>a.id===ca.asiento_id):null;
  let centroEl=null;
  if(ca&&caA){
    const caTits=Array.isArray(caA.titulares)?caA.titulares.slice(0,4):[];
    const avRow=el("div",{class:"gab-cong-centro-avs"+(caTits.length===1?" unico":"")},...caTits.map(t=>{
      const L=t?.id&&typeof LIBRO!=="undefined"?LIBRO.find(c=>c.id===t.id||c.escritorio_id===t.id):null;
      const src=typeof RETR!=="undefined"&&(L?.id||t?.id)?RETR[L?.id||t?.id]:null;
      return el("span",{class:"gab-cong-centro-av",title:t.nombre},
        src?el("img",{class:"pt",src,alt:t.nombre}):(typeof bust==="function"?bust():"")
      );
    }));
    centroEl=el("button",{
      type:"button",
      class:"gab-cong-centro",
      onclick:()=>openFichaAsiento(ca.gab_id,ca.asiento_id)
    },
      avRow,
      el("strong",{class:"gab-cong-centro-tit"},ca.titulo||caA.nombre),
      el("span",{class:"gab-cong-centro-sub"},ca.subtitulo||`${caTits.length} asientos · pulsa para ficha`)
    );
  } else {
    const pod=document.createElementNS(NS,"path");
    pod.setAttribute("d","M 250 304 A 70 70 0 0 1 390 304 Z");
    pod.setAttribute("fill","rgba(219,182,94,0.14)");
    pod.setAttribute("stroke","rgba(219,182,94,0.55)");
    pod.setAttribute("stroke-width","1.4");
    svg.appendChild(pod);

    const podNum=document.createElementNS(NS,"text");
    podNum.setAttribute("x","320");
    podNum.setAttribute("y","279");
    podNum.setAttribute("text-anchor","middle");
    podNum.setAttribute("fill","#dbb65e");
    podNum.setAttribute("font-size","18");
    podNum.setAttribute("font-weight","600");
    podNum.textContent=String(total);
    svg.appendChild(podNum);

    const podLbl=document.createElementNS(NS,"text");
    podLbl.setAttribute("x","320");
    podLbl.setAttribute("y","295");
    podLbl.setAttribute("text-anchor","middle");
    podLbl.setAttribute("fill","#b4bcd0");
    podLbl.setAttribute("font-size","10");
    podLbl.textContent=cong.etiqueta_centro||"ESCAÑOS FISCALES";
    svg.appendChild(podLbl);
  }

  const leyenda=el("div",{class:"gab-cong-legend"},
    ...sectores.map(sec=>{
      const targetA=GAB_BY_ID[sec.gab_id]?.asientos?.find(a=>a.id===sec.asiento_id);
      return el("button",{
        type:"button",
        class:"gab-cong-pill",
        onclick:()=>openFichaAsiento(sec.gab_id,sec.asiento_id)
      },
        targetA?.sello?el("img",{class:"gab-cong-sello",src:targetA.sello,alt:""}):null,
        el("span",{class:"gab-cong-swatch",style:`background:${sec.color||"#dbb65e"}`,"aria-hidden":"true"}),
        el("span",{class:"gab-cong-nom"},sec.nombre),
        el("strong",{class:"gab-cong-n"},sec.etiqueta||`${sec.escanos} escaños`)
      );
    })
  );

  const finIds=Array.isArray(cong.financieros)?cong.financieros:[];
  const banca=finIds.length?el("div",{class:"gab-fin-banca"},
    el("span",{class:"label"},cong.etiqueta_banca||"Financieros y banqueros de la corte (en la base)"),
    el("div",{class:"gab-fin-banca-list"},...finIds.map(id=>gabPersonaBtn(id,null,false)))
  ):null;

  return el("div",{class:"gab-congreso-wrap"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},cong.titulo||"Cuerpo de Recaudación y Gran Finanza"),
      cong.subtitulo?el("span",{class:"note"},cong.subtitulo):null
    ),
    el("div",{class:"gab-cong-stage"+(centroEl?" con-centro":"")},svg,centroEl),
    leyenda,
    banca
  );
}

function gabMesaFinanzasEl(sec){
  if(!sec||sec.id!=="gab-finanzas"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false)=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside}):null;

  const cab=mk("cf-controleur","cabecera",true);
  const izq=[mk("cf-int-1","izq-1"),mk("cf-int-2","izq-2"),mk("cf-int-3","izq-3")].filter(Boolean);
  const der=[mk("cf-int-4","der-1"),mk("cf-int-5","der-2"),mk("cf-int-6","der-3")].filter(Boolean);
  const base=[mk("cf-conseil-finanzas","base-0"),mk("cf-tesoro","base-1"),mk("cf-int-comercio","base-2"),mk("cf-commis","base-3")].filter(Boolean);

  return el("div",{class:"gab-mesa-block gab-mesa-fin-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-fin","data-piso":"chantilly","aria-label":"Mesa de Finanzas (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Contrôle général des finances · Versalles y París, 1722"),
        el("span",{class:"note"},"Pulsa cualquier silla o bloque del hemiciclo para abrir su ficha completa")
      ),
      el("div",{class:"gab-fin-stage"},
        cab,
        el("div",{class:"gab-fin-col-izq"},...izq),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-fin"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚖"),
            el("strong",{class:"gab-mesa-tit"},"Mesa de Finanzas"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Contrôle général · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        el("div",{class:"gab-fin-col-der"},...der),
        el("div",{class:"gab-fin-base"},...base)
      )
    ),
    gabCongresoEl(sec.congreso)
  );
}

function gabMesaCancilleriaEl(sec){
  if(!sec||sec.id!=="gab-2-canc"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const secSello=byId["c1a-sec-sello"]?gabSillaMesaEl(sec.id,byId["c1a-sec-sello"],{pos:"izq"}):null;
  const audienciers=byId["c1a-audienciers"]?gabSillaMesaEl(sec.id,byId["c1a-audienciers"],{pos:"der"}):null;
  const controleurs=byId["c1a-controleurs"]?gabSillaMesaEl(sec.id,byId["c1a-controleurs"],{pos:"base"}):null;

  return el("div",{class:"gab-mesa-block gab-mesa-canc-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-canc","data-piso":"damero-marmol","aria-label":"Mesa del Sello de la Gran Cancillería (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Grande Chancellerie · Audience du Sceau, 1722"),
        el("span",{class:"note"},"Pulsa cualquier silla o sector del hemiciclo para abrir su ficha completa")
      ),
      el("div",{class:"gab-canc-stage"},
        secSello,
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-canc"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚖"),
            el("strong",{class:"gab-mesa-tit"},"Grande Chancellerie"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Audiencia del Sello · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        audienciers,
        controleurs
      )
    ),
    gabCongresoEl(sec.congreso)
  );
}

/* Consejo Privado o de las Partes (2.A): sillón vacío del Rey a la cabecera, el Guardasellos a su derecha,
   consejeros sentados y maîtres des requêtes relatando de pie. Los asientos que no caben en la mesa ni en el
   hemiciclo se muestran debajo como tarjetas. */
function gabMesaConsejoPrivadoEl(sec){
  if(!sec||sec.id!=="gab-1a"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const posDe={"cp-fauteuil-rey":"cabecera","cp-presidente":"izq-sup","c1a-decano":"der-sup","c1a-maitres-requetes":"izq-inf","c1a-escribano":"der-inf"};
  const sillas=Object.entries(posDe).filter(([id])=>byId[id]).map(([id,pos])=>
    gabSillaMesaEl(sec.id,byId[id],{pos,preside:id==="cp-presidente",maxAv:id==="c1a-escribano"?4:2}));
  const enCongreso=new Set((sec.congreso?.sectores||[]).map(s=>s.asiento_id));
  const resto=sec.asientos.filter(a=>!posDe[a.id]&&!enCongreso.has(a.id));
  const grid=resto.length?el("div",{class:"gab-grid"},...resto.map(a=>tarjetaAsientoEl(sec,a))):null;

  return el("div",{class:"gab-mesa-block gab-mesa-cp-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-jus","data-piso":"damero-marmol","aria-label":"Mesa del Consejo Privado o de las Partes (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Conseil des parties · Versalles, 1722"),
        el("span",{class:"note"},"Pulsa cualquier asiento o sector del hemiciclo para abrir su ficha completa")
      ),
      el("div",{class:"gab-mesa-stage"},
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-jus"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚖"),
            el("strong",{class:"gab-mesa-tit"},"Conseil des parties"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Consejo Privado · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        ...sillas
      )
    ),
    gabCongresoEl(sec.congreso),
    grid
  );
}

/* Consejo de Regencia: sala y tablero en un solo tapete, con agenda por años (1715–1723) y meses,
   como el Conseil du roi. Las sillas cambian de estado según la fecha (tablero.ocupacion). */
function gabMesaRegenciaEl(sec){
  if(!sec||sec.id!=="gab-regencia"||!Array.isArray(sec.asientos))return null;
  const t=sec.tablero||{};
  const sel=gabMesSeleccionado(sec);
  const esMes=/^\d{4}-\d{2}$/.test(sel), esAnio=/^\d{4}$/.test(sel);
  const mes=esMes?gabMesDatos(sec,sel):null;
  const f=sel==="todo"?null:gabSelFechaRef(sec,sel);
  const conRoles=!f||!t.roles_desde||f.slice(0,7)>=t.roles_desde;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false,num=null)=>{
    let a=byId[id]; if(!a)return null;
    if(f)a=gabAsientoEnFecha(sec,a,f);
    if(num)a=num==="–"?{...a,num_txt:"—"}:{...a,num};
    /* Los papeles y vínculos generales describen 1722: antes de roles_desde no se pintan. */
    const base=conRoles?gabTableroDataParaAsiento(sec,a,f):{rol:null,salientes:[],entrantes:[]};
    const ag=mes?mes.agentes.find(x=>x.asiento_id===id):null;
    const rol=ag||(mes&&!conRoles?null:base.rol);
    return gabSillaMesaEl(sec.id,a,{pos,preside,fijo:Boolean(f),fueraMes:Boolean(a._fuera),tablero:{sec,...base,rol}});
  };
  /* Orden de asiento (Saint-Simon, t. XIII): sillón del Rey vacío en la cabecera; el Regente primero a la derecha
     del sillón (izquierda de la pantalla), Monsieur le Duc enfrente, y el resto alternando por rango.
     Quien aún no tiene asiento en la fecha va al final; el secretario, al pie. Número = puesto en la mesa (el Rey es #1). */
  const fOrden=f||gabHoyIso();
  const prec=(Array.isArray(t.precedencia)?t.precedencia:[]).filter(x=>!x.desde||x.desde<=fOrden).pop();
  const orden=(prec?.orden||sec.asientos.map(a=>a.id).filter(id=>id!=="cr-lavrilliere")).filter(id=>byId[id]);
  const sinAsiento=id=>{const a=gabAsientoEnFecha(sec,byId[id],fOrden);return a.estado==="vacante_prox"&&a._fuera;};
  const ordenFecha=[...orden.filter(id=>!sinAsiento(id)),...orden.filter(sinAsiento)];
  /* Gráfica de precedencia: cada consejero con su tarjeta completa, envuelta en el color de su estamento
     (sangre, cardenales, duques, mariscales, ministros) y ordenada por estamento y por el orden de Saint-Simon. */
  const EST=[["sangre","Sangre real"],["clero","Cardenales"],["par","Duques y pares"],["mariscal","Mariscales"],["ministro","Ministros y secretario"]];
  const ordEst=Object.fromEntries(EST.map(([k],i)=>[k,i]));
  const precIdx=Object.fromEntries(orden.map((id,i)=>[id,i]));
  const vistos=sec.asientos.map(a0=>({id:a0.id,a:gabAsientoEnFecha(sec,a0,fOrden)}));
  const est=v=>gabEstamentoDeAsiento(v.a);
  const porPrec=(x,y)=>(ordEst[est(x)]??9)-(ordEst[est(y)]??9)||(precIdx[x.id]??99)-(precIdx[y.id]??99);
  /* Solo quien asiste en la fecha: apartados y desterrados no salen en la lista. */
  const gDentro=vistos.filter(v=>!v.a._fuera&&v.a.estado!=="exilio").sort(porPrec);
  let nPrec=0;
  const tarjeta=(v,num)=>el("div",{class:"gab-comp-card","data-est":est(v)},mk(v.id,"prec",v.id==="cr-orleans",num));
  const grupoPrec=(tit,lista,numerar)=>lista.length?el("div",{class:"gab-prec-grupo"},
    el("span",{class:"gab-rel-lab"},`${tit} (${lista.length})`),
    el("div",{class:"gab-prec-grid"},...lista.map(v=>tarjeta(v,numerar?++nPrec:"–")))):null;
  const blk=el("div",{class:"gab-mesa-block gab-mesa-reg-block"});
  const repintar=()=>{const nuevo=gabMesaRegenciaEl(sec);if(nuevo&&blk.parentNode)blk.replaceWith(nuevo);};
  gabTrasEleccion=()=>{if(blk.isConnected&&gabFacMesa[sec.id])repintar();};
  const elegir=val=>{
    if(gabMesSeleccionado(sec)===val)return;
    gabMesMesa[sec.id]=val;
    delete gabFacMesa[sec.id];
    repintar();
  };
  /* Tema elegido: la mesa se reorganiza por partidos; pulsarlo otra vez (o «Volver») la deja como estaba. */
  const facSel=gabFacMesa[sec.id];
  const elegirTema=r=>{
    const k=r.item.id||r.item.tema;
    if(gabFacMesa[sec.id]?.id===k)delete gabFacMesa[sec.id];
    else gabFacMesa[sec.id]={id:k,sel,r};
    repintar();
    /* El tema abre también su ficha en la barra lateral, como cualquier otro tema. */
    if(gabFacMesa[sec.id]?.id!==k)return;
    gabAbrirAsunto(sec,r);
  };
  const facActivo=facSel&&facSel.sel===sel?facSel.r:null;
  const lbl=esMes?gabMesLargo(sel):esAnio?sel:null;
  blk.append(
    el("div",{class:"gab-mesa-wrap gab-mesa-reg modo-tablero","data-piso":"parquet-versailles","aria-label":"Mesa del Consejo de Regencia (1715–1723)"},
      el("div",{class:"gab-mesa-head"},
        el("div",{class:"gab-mesa-head-txt"},
          el("span",{class:"label"},"Conseil de Régence · Tullerías y Versalles, 1715–1723"),
          el("span",{class:"note"},lbl?`Lo que había sobre la mesa en ${lbl}. Pulsa un asiento, tema o vínculo para abrirlo`:"Elige un año o un mes para ver la mesa en esa fecha. Pulsa un asiento, tema o vínculo para abrirlo")
        )
      ),
      gabMesesBarEl(sec,sel,elegir),
      /* Al mismo nivel: a la izquierda los asuntos del periodo; a la derecha, quién se sienta. El asunto elegido se lee en la barra lateral. */
      el("div",{class:"gab-reg-trabajo"},
        el("div",{class:"gab-reg-trab-izq"},
          gabMesaConsejoTapisEl(sec,sel,mes,{titulo:"Conseil de Régence",sub:"Consejo de Regencia · 1715–1723",cls:"gab-mesa-tapis-reg",anioLbl:"1722",sinAgentes:true,cartaAparte:true,alElegirTema:elegirTema,temaActivo:facActivo?(facActivo.item.id||facActivo.item.tema):null})),
        el("div",{class:"gab-reg-trab-der"},
        el("div",{class:"gab-rel gab-comp gab-prec"},
          el("div",{class:"gab-hub-head"},
            el("span",{class:"label"},`Consejo de Regencia${lbl?" en "+lbl:" en 1722"}: quién sigue sentado, por precedencia`),
            el("span",{class:"gab-rel-ley"},...EST.map(([k,v])=>el("span",{class:"gab-rel-ley-it"},el("span",{class:"gab-comp-sw","data-est":k,"aria-hidden":"true"}),v)))),
          grupoPrec("En sesión",gDentro,true),
          el("p",{class:"note"},"Por estamento (sangre real, cardenales, duques y pares, mariscales, ministros) y, dentro de cada uno, por el orden de asiento de Saint-Simon (t. XIII). La Vrillière se cuenta como secretario del consejo.")))),
      /* Debajo, a todo el ancho, las propuestas y sus partidos. */
      facActivo&&gabFacBandos(facActivo.item)?gabFacStageEl(sec,facActivo,f,()=>elegirTema(facActivo)):gabFacVacioEl(Boolean(facActivo))
    )
  );
  return blk;
}


/* ---------- Partidos del asunto: una columna por propuesta ----------
   Cada columna reúne lo que antes estaba en dos vistas (Partidos y Opciones): retrato de su principal valedor,
   cómo surgió, frase de la carta, partidarios con su comentario, requisitos, deseos, temores y consecuencias.
   Los asuntos cuyos bandos todavía no apoyan una opción (bando.apoya) llevan una columna por bando. */
const gabFacMesa=Object.create(null);
const gabFacOrden=Object.create(null);
const GAB_FAC_LADOS={nobleza:"Nobleza",curia:"Curia",extranjero:"Extranjeros"};
const GAB_FAC_TONOS=["#4ade80","#c084fc","#22d3ee","#fb923c","#f472b6","#a3e635"];
const GAB_FAC_INGENIO=["AAA","AA","A","B","C","D","F","FF"];
const GAB_FAC_COLS=4;
function gabFacBandos(item){
  if(!item||gabConflictoFuturo(item))return null;
  const b=item.expediente?.bandos;
  return Array.isArray(b)&&b.length?b:null;
}
/* Quién se sienta en el consejo en la fecha del expediente (los «sin asiento» no cuentan). */
function gabFacEnConsejo(sec,f){
  const m=new Map();
  (sec?.asientos||[]).forEach(a0=>{
    const a=gabAsientoEnFecha(sec,a0,f);
    if(!a.titular_id||a.estado==="vacante_prox")return;
    m.set(a.titular_id,{a,sub:a.nombre+(a._fuera&&a.capsula?.texto?" · "+a.capsula.texto:"")});
  });
  return m;
}
/* Color de una persona: consejero en la fecha; si no, el estamento que le da su bando; si no, su rango. */
function gabFacLadoDe(x,id,enConsejo,m,b){
  if(id&&enConsejo.has(id))return "consejo";
  const est=(m,b)=>{const e=m.estamento||b.estamento||((m.extranjero||b.extranjero)?"extranjero":"nobleza");return GAB_FAC_LADOS[e]?e:"nobleza";};
  if(m&&b)return est(m,b);
  for(const b of (x.bandos||[]))for(const m of (b.miembros||[]))if(id&&m.id===id)return est(m,b);
  const L=typeof LIBRO!=="undefined"&&LIBRO?LIBRO.find(c=>c.id===id||c.escritorio_id===id):null;
  const rg=L?.rangos||[];
  return rg.includes("eglise")?"curia":(rg.includes("etranger")||rg.includes("ambassade"))?"extranjero":"nobleza";
}
/* Columnas del asunto, ya normalizadas. Una persona que es valedor no se repite entre los partidarios. */
function gabFacFichas(x){
  const bandos=Array.isArray(x.bandos)?x.bandos:[], ops=Array.isArray(x.opciones)?x.opciones:[];
  const fz=b=>Number(b.fuerza)||0;
  if(!ops.length||!bandos.some(b=>b.apoya))return bandos.map((b,i)=>{
    const [v,...resto]=b.miembros||[];
    return {i,titulo:b.nombre,conf:b.conf,origen:b.razon||b.nota||null,valedor:v?{...v,b,m:v}:null,
      grupos:resto.length?[{b,miembros:resto}]:[],cartas:b.carta?[{de:b.nombre,carta:b.carta}]:[],desean:b.quiere,temen:b.teme?[{txt:b.teme}]:[]};
  });
  return ops.map((o,i)=>{
    const bs=bandos.filter(b=>b.apoya===o.id).sort((p,q)=>fz(q)-fz(p));
    let val=o.apoyador?{...o.apoyador}:null;
    if(!val&&bs[0]?.miembros?.length)val={...bs[0].miembros[0]};
    if(val)for(const b of bs)for(const m of (b.miembros||[]))if(val.id?m.id===val.id:m.nombre===val.nombre){
      val.b=val.b||b; val.m=val.m||m; val.comentario=val.comentario||m.comentario; val.papel=val.papel||m.papel;
    }
    const esVal=m=>val&&(val.id?m.id===val.id:m.nombre===val.nombre);
    return {i,o,cod:gabOpcionCodigo(x,i),titulo:o.opcion,conf:o.conf,fuerza:bs.reduce((t,b)=>t+fz(b),0),
      origen:o.origen||null,valedor:val,
      grupos:bs.map(b=>({b,miembros:(b.miembros||[]).filter(m=>!esVal(m))})),
      /* La primera carta da la frase de la columna: la del valedor, si escribe por su cuenta. */
      cartas:[...(o.carta?[{de:val?.nombre||o.opcion,carta:o.carta}]:[]),...bs.filter(b=>b.carta).map(b=>({de:b.nombre,carta:b.carta}))],
      req:o.requisitos?.texto||null,
      desean:o.desean||bs.map(b=>b.quiere).filter(Boolean).join(" "),
      temen:o.temen?[{txt:o.temen}]:bs.filter(b=>b.teme).map(b=>({de:bs.length>1?b.nombre:null,txt:b.teme}))};
  });
}
function gabFacFotoEl(id,nombre){
  const L=typeof LIBRO!=="undefined"&&LIBRO?LIBRO.find(c=>c.id===id||c.escritorio_id===id):null;
  const src=typeof RETR!=="undefined"&&id?(RETR[L?.id||id]||RETR[id]):null;
  if(src)return el("img",{class:"gab-fac-foto",src,alt:"Retrato de "+nombre,loading:"lazy"});
  return el("span",{class:"gab-fac-foto gab-fac-foto-ini","aria-hidden":"true"},String(nombre||"?").replace(/^(Los|Las|El|La|Duque|Marqués|Cardenal|Conde|Príncipe) (de |del )?/i,"").charAt(0).toUpperCase());
}
/* Efectos de una opción como fichas: verde si favorece a la Corona, rojo si la perjudica (la hostilidad cuenta al revés). */
function gabFacEfectosEl(p){
  const ef=p&&Array.isArray(p.efectos)?p.efectos:[];
  if(!ef.length)return el("p",{class:"gab-fac-q note"},"Sin cambios notables.");
  return el("div",{class:"gab-fac-efectos"},...ef.map(e=>{
    if(e.rasgo)return el("span",{class:"gab-fac-ef gab-fac-ef-rasgo","data-signo":e.signo||"0"},
      el("span",{},e.contador+" · rasgo"),el("strong",{},e.rasgo));
    const d=Number(e.delta)||0, bueno=e.eje==="hostilidad"?d<0:d>0;
    return el("span",{class:"gab-fac-ef","data-signo":d===0?"0":bueno?"+":"-"},
      el("span",{},e.contador+(e.eje?" · "+e.eje:"")),
      el("strong",{},(d>0?"+":d<0?"−":"±")+Math.abs(d)));
  }));
}
function gabCartaPapelEl(c,membrete){
  return el("div",{class:"gab-exp-carta"},
    membrete?el("p",{class:"gab-exp-membrete"},membrete," ",gabConfEtq(c.conf)):null,
    c.destinatario?el("p",{class:"gab-exp-dest"},c.destinatario):null,
    ...(c.parrafos||[]).map(t=>el("p",{},t)),
    c.firma?el("p",{class:"gab-exp-firma"},c.firma):null);
}
/* Frase que se lee en la columna: carta.frase o, si falta, la primera oración de cierto cuerpo. */
function gabCartaFrase(c){
  if(c.frase)return c.frase;
  const os=(c.parrafos||[]).join(" ").match(/[^.!?]+[.!?]+/g)||[];
  return (os.map(s=>s.trim()).find(s=>s.length>45&&s.length<170&&!/^(Monseñor|Primo)/.test(s))||os[0]||"Leer la carta").trim();
}
/* Abre el asunto en la barra lateral; compacto si las columnas de la mesa ya cuentan las propuestas. */
function gabAbrirAsunto(sec,r){
  openFichaTableroItem(r.sec||sec,r.tipo,r.item,false,{compacto:Boolean(gabFacBandos(r.item))});
}
/* Explicaciones (cartas) de los partidos, plegadas en la barra lateral; se abren aquí o desde su columna. */
function gabFacExplicacionesEl(x,item){
  const filas=gabFacFichas(x).flatMap(p=>(p.cartas.length||p.o?p.cartas:[gabFacCartaSuplente(x.bandos[p.i])]).map(c=>
    el("details",{class:"gab-fac-pliegue gab-fac-explicacion","data-carta":gabFacCartaClave(item,p,c),style:`--fac:${GAB_FAC_TONOS[p.i%GAB_FAC_TONOS.length]}`},
      el("summary",{},p.cod?el("span",{class:"gab-exp-op-cod"},p.cod):null,
        el("span",{class:"gab-fac-explicacion-tit"},el("strong",{class:"gab-fac-col-tit"},c.de),p.o?el("span",{class:"gab-fac-sub"},p.titulo):null)),
      gabCartaPapelEl(c.carta,c.carta.membrete||c.de))));
  return filas.length?el("div",{class:"gab-fac-pliegues"},...filas):null;
}
/* Partido sin escrito propio: lo que quiere y lo que teme, en primera persona. */
function gabFacCartaSuplente(b){
  return {de:b.nombre,carta:{parrafos:[b.quiere?"Queremos: "+b.quiere:null,b.teme?"Tememos: "+b.teme:null,b.nota||null].filter(Boolean),firma:(b.miembros||[]).map(m=>m.nombre).join(", "),conf:b.conf}};
}
function gabFacCartaClave(item,p,c){return [gabExpClave(item),p.i,c.de].join("|");}
/* Despliega una explicación en la barra lateral y la trae a la vista; si el asunto no está abierto allí, lo abre antes. */
function gabFacAbrirCarta(sec,r,p,c){
  const f=$("#ficha"), clave=gabFacCartaClave(r.item,p,c);
  const buscar=()=>f&&!f.hidden?[...f.querySelectorAll("[data-carta]")].find(d=>d.dataset.carta===clave):null;
  let d=buscar();
  if(!d){gabAbrirAsunto(sec,r);d=buscar();}
  if(!d)return;
  f.querySelectorAll("[data-carta][open]").forEach(o=>{if(o!==d)o.open=false;});
  for(let n=d;n&&n!==f;n=n.parentElement)if(n.tagName==="DETAILS")n.open=true;
  const ver=()=>{f.scrollTop+=d.getBoundingClientRect().top-f.getBoundingClientRect().top-12;};
  /* El banner y el mapa cargan después y empujan la carta: se recoloca una vez. */
  ver(); setTimeout(ver,350);
}
/* Una persona: la foto y el nombre abren su ficha; el resto de la caja despliega su comentario. */
function gabFacPersonaEl(x,p,enConsejo,grande=false){
  const c=p.id&&enConsejo.get(p.id), lado=gabFacLadoDe(x,p.id,enConsejo,p.m,p.b);
  const sub=p.papel||(c?c.sub:({nobleza:"Fuera del consejo",curia:"Iglesia",extranjero:"Corte extranjera"})[lado]);
  const ab=p.id&&typeof gabAbrirPersona==="function"?gabAbrirPersona(p.id):null;
  const abrir=e=>{e.stopPropagation();ab();};
  const foto=gabFacFotoEl(p.id,p.nombre);
  const dice=p.comentario?el("p",{class:"gab-fac-dice",hidden:""},"«"+p.comentario+"»"):null;
  const flecha=dice?el("button",{type:"button",class:"gab-fac-abre","aria-expanded":"false","aria-label":"Lo que dice "+p.nombre},"▾"):null;
  const alternar=()=>{
    const abierta=dice.hidden; dice.hidden=!abierta;
    caja.classList.toggle("abierta",abierta); flecha.setAttribute("aria-expanded",String(abierta));
  };
  const caja=el("div",{class:"gab-fac-per"+(grande?" grande":"")+(dice?" habla":""),"data-lado":lado,title:dice?"Lee lo que dice":null,onclick:dice?alternar:null},
    ab?el("button",{type:"button",class:"gab-fac-foto-btn",title:"Ficha de "+p.nombre,"aria-label":"Ficha de "+p.nombre,onclick:abrir},foto):foto,
    el("div",{class:"gab-fac-per-txt"},
      grande?el("span",{class:"gab-exp-k"},"Su principal valedor ",gabConfEtq(p.conf)):null,
      ab?el("button",{type:"button",class:"gab-fac-nom",onclick:abrir},p.nombre):el("strong",{class:"gab-fac-nom"},p.nombre),
      sub?el("span",{class:"gab-fac-sub"},sub):null),
    flecha,dice);
  return caja;
}
/* Cuerpo de una columna. Con opts.abrirCarta la frase abre la carta en la barra lateral; sin él, las cartas se despliegan en su sitio. */
function gabFacCuerpo(x,p,item,enConsejo,opts={}){
  const vis=gabDecisionVisible(item), o=p.o||{}, P=o.puntajes||{};
  const fila=(k,...n)=>el("div",{class:"gab-fac-fila"},el("span",{class:"gab-exp-k"},k),...n);
  const txt=t=>el("p",{class:"gab-fac-q"},t.charAt(0).toUpperCase()+t.slice(1));
  const cons=(o.consecuencias||[]).map(k=>typeof k==="string"?{texto:k}:k);
  const [c1,...mas]=p.cartas;
  const cartaEl=(c,breve)=>{
    if(!opts.abrirCarta)return el("details",{class:"gab-exp-bando-carta","data-carta":gabFacCartaClave(item,p,c)},el("summary",{},"Carta de "+c.de),gabCartaPapelEl(c.carta,c.carta.membrete));
    return el("button",{type:"button",class:"gab-fac-carta"+(breve?" breve":""),title:"Leer la carta en la barra lateral",onclick:()=>opts.abrirCarta(p,c)},
      breve?null:el("span",{class:"gab-fac-carta-frase"},"«"+gabCartaFrase(c.carta).replace(/[.…]$/,"")+"»"),
      el("span",{class:"gab-fac-carta-de"},(breve?"✉ Carta de ":"✉ ")+c.de));
  };
  return [
    p.origen?fila("Cómo y por qué surgió",txt(p.origen)):null,
    c1?el("div",{class:"gab-fac-cartas"},cartaEl(c1),...mas.map(c=>cartaEl(c,true))):null,
    p.valedor?gabFacPersonaEl(x,p.valedor,enConsejo,true):null,
    p.grupos.length?fila("Partidarios",...p.grupos.map(g=>el("div",{class:"gab-fac-grupo"},
      p.o?el("div",{class:"gab-fac-grupo-cab"},el("strong",{},g.b.nombre," ",gabConfEtq(g.b.conf)),g.b.fuerza!=null?el("span",{class:"gab-fac-pts",title:"Fuerza del partido"},String(g.b.fuerza)):null):null,
      p.o&&g.b.razon?el("p",{class:"gab-fac-q note"},g.b.razon):null,
      ...g.miembros.map(m=>gabFacPersonaEl(x,{...m,m,b:g.b},enConsejo))))):p.o?fila("Partidarios",el("p",{class:"gab-fac-q note"},"Nadie más la apoya en la mesa.")):null,
    p.o?fila("Requisitos para proponerla",txt(p.req||"Ninguno.")):null,
    p.desean?fila("Lo que desean los partidarios",txt(p.desean)):null,
    p.temen.length?fila("Lo que temen los partidarios",...p.temen.map(t=>el("p",{class:"gab-fac-q"},t.de?el("strong",{},t.de+": "):null,t.txt))):null,
    p.o?fila("Consecuencias inmediatas · 2 meses",cons.length?el("ul",{class:"gab-fac-cons"},...cons.map(k=>el("li",{},k.texto," ",gabConfEtq(k.conf)))):null,gabFacEfectosEl(P.inmediatos)):null,
    p.o?fila("Consecuencias próximas · 2 años",gabFacEfectosEl(P.prolongados)):null,
    o.calificacion&&vis?fila("Ingenio · "+o.calificacion,o.calificacion_nota?txt(o.calificacion_nota):null):null
  ].filter(Boolean);
}
function gabFacMarcasEl(p,item){
  const vis=gabDecisionVisible(item), o=p.o;
  if(!o)return null;
  return el("span",{class:"gab-fac-marcas"},
    el("span",{class:"gab-fac-pts",title:"Fuerza sumada de sus partidos"},"Fuerza "+p.fuerza),
    o.historica&&vis?el("img",{class:"gab-fac-op-sello",src:GAB_SELLO_HISTORICA,alt:"Sello real: fue el camino que se tomó",title:"Fue el camino que se tomó"}):null,
    o.calificacion&&vis?el("span",{class:"gab-exp-calif-ico","data-calif":o.calificacion,title:"Ingenio "+o.calificacion},o.calificacion):null);
}
function gabFacColumnaEl(x,p,item,enConsejo,abrirCarta){
  return el("section",{class:"gab-fac-col"+(p.o?.historica&&gabDecisionVisible(item)?" historica":""),style:`--fac:${GAB_FAC_TONOS[p.i%GAB_FAC_TONOS.length]}`,"aria-label":p.titulo},
    el("header",{class:"gab-fac-col-cab"},
      el("div",{class:"gab-fac-col-top"},p.cod?el("span",{class:"gab-exp-op-cod"},p.cod):null,gabFacMarcasEl(p,item)),
      el("strong",{class:"gab-fac-col-tit"},p.titulo," ",gabConfEtq(p.conf))),
    el("div",{class:"gab-fac-col-cuerpo"},...gabFacCuerpo(x,p,item,enConsejo,{abrirCarta})));
}
/* La misma información dentro de la tarjeta completa: una propuesta por pliegue. */
function gabFacPlieguesEl(x,item,sec){
  const enConsejo=gabFacEnConsejo(sec,x.fecha_iso||gabHoyIso());
  return el("div",{class:"gab-fac-pliegues"},...gabFacFichas(x).map(p=>el("details",{class:"gab-fac-pliegue",style:`--fac:${GAB_FAC_TONOS[p.i%GAB_FAC_TONOS.length]}`},
    el("summary",{},p.cod?el("span",{class:"gab-exp-op-cod"},p.cod):null,el("strong",{class:"gab-fac-col-tit"},p.titulo," ",gabConfEtq(p.conf)),gabFacMarcasEl(p,item)),
    ...gabFacCuerpo(x,p,item,enConsejo))));
}
/* Columnas en fila: cuatro a la vista como mucho; con más, barra deslizable arriba y abajo. */
function gabFacFilaEl(sec,x,item,enConsejo,abrirCarta){
  const fichas=gabFacFichas(x), vis=gabDecisionVisible(item);
  const cols=fichas.map(p=>({p,nodo:gabFacColumnaEl(x,p,item,enConsejo,abrirCarta)}));
  const fila=el("div",{class:"gab-fac-cols",style:`--cols:${Math.min(GAB_FAC_COLS,cols.length)}`,tabindex:"0",role:"group","aria-label":"Propuestas y partidos"});
  const relleno=el("div"), barra=el("div",{class:"gab-fac-barra","aria-hidden":"true",hidden:""},relleno);
  barra.addEventListener("scroll",()=>{if(Math.abs(fila.scrollLeft-barra.scrollLeft)>1)fila.scrollLeft=barra.scrollLeft;});
  fila.addEventListener("scroll",()=>{if(Math.abs(fila.scrollLeft-barra.scrollLeft)>1)barra.scrollLeft=fila.scrollLeft;});
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{barra.hidden=fila.scrollWidth<=fila.clientWidth+1;relleno.style.width=fila.scrollWidth+"px";}).observe(fila);
  const conFuerza=fichas.some(p=>p.o), conIngenio=vis&&fichas.some(p=>p.o?.calificacion);
  const nota=p=>{const i=GAB_FAC_INGENIO.indexOf(p.o?.calificacion);return i<0?99:i;};
  const ordenar=k=>{
    const por=k==="ingenio"&&conIngenio?(a,b)=>nota(a.p)-nota(b.p)||b.p.fuerza-a.p.fuerza||a.p.i-b.p.i:(a,b)=>(b.p.fuerza||0)-(a.p.fuerza||0)||a.p.i-b.p.i;
    fila.append(...[...cols].sort(por).map(c=>c.nodo)); fila.scrollLeft=0;
  };
  const actual=()=>gabFacOrden[sec.id]==="ingenio"&&conIngenio?"ingenio":"fuerza";
  const btns=conFuerza?[["fuerza","Por fuerza","La más plausible a la izquierda"],["ingenio","Por ingenio",conIngenio?"La mejor jugada a la izquierda (AAA a FF)":"Se sabrá cuando el asunto esté decidido"]].map(([k,t,tip])=>{
    const b=el("button",{type:"button",class:"btn sm",title:tip,disabled:k==="ingenio"&&!conIngenio?"":null,onclick:()=>{gabFacOrden[sec.id]=k;pintar();}},t); b.dataset.k=k; return b;}):[];
  const pintar=()=>{const a=actual();btns.forEach(b=>{b.classList.toggle("cur",b.dataset.k===a);b.setAttribute("aria-pressed",String(b.dataset.k===a));});ordenar(a);};
  pintar();
  return {orden:btns.length?el("div",{class:"gab-fac-vista",role:"group","aria-label":"Ordenar las propuestas"},...btns):null,nodos:[barra,fila]};
}
function gabFacStageEl(sec,r,fRef,cerrar){
  const item=r.item, x=item.expediente||{};
  const enConsejo=gabFacEnConsejo(sec,x.fecha_iso||fRef||gabHoyIso());
  const usados=new Set();
  (gabFacBandos(item)||[]).forEach(b=>(b.miembros||[]).forEach(m=>m.id&&usados.add(m.id)));
  (x.opciones||[]).forEach(o=>o.apoyador?.id&&usados.add(o.apoyador.id));
  const neutros=[...enConsejo.entries()].filter(([id,c])=>!usados.has(id)&&!c.a._fuera&&c.a.estado!=="exilio").map(([id,c])=>({id,nombre:c.a.titular_nombre,sub:c.sub}));
  const titulo=r.tipo==="conflicto"?gabConflictoTitulo(item):item.tema;
  const fecha=r.tipo==="conflicto"?gabConflictoFecha(item):item.fecha;
  const {orden,nodos}=gabFacFilaEl(sec,x,item,enConsejo,(p,c)=>gabFacAbrirCarta(sec,r,p,c));
  return el("div",{class:"gab-fac-stage gab-fac-franja"},
    el("div",{class:"gab-fac-cab"},
      el("div",{class:"gab-fac-cab-txt"},
        el("span",{class:"gab-tapis-imp-lbl"},"Partidos en este asunto"+(fecha?" · "+fecha:"")),
        el("strong",{class:"gab-mesa-tit"},titulo),
        x.pregunta?el("p",{class:"gab-tab-tapis-nota"},x.pregunta):null,
        ...(Array.isArray(x.explica)?x.explica:[]).map(t=>el("p",{class:"gab-fac-explica"},t))
      ),
      el("div",{class:"gab-fac-cab-btns"},
        orden,
        el("button",{type:"button",class:"btn sm",onclick:()=>openFichaTableroItem(r.sec||sec,r.tipo,item)},"▸ Ver tarjeta completa"),
        el("button",{type:"button",class:"btn sm",onclick:cerrar},"× Cerrar")
      ),
      el("div",{class:"gab-fac-leyenda"},
        el("span",{"data-lado":"consejo"},"Consejo de Regencia"),
        ...Object.entries(GAB_FAC_LADOS).map(([k,v])=>el("span",{"data-lado":k},v+" (fuera del consejo)")))
    ),
    ...nodos,
    /* Consejeros que asisten sin tomar partido: solo el retrato; el nombre al pasar el ratón y la ficha al pulsar. */
    neutros.length?el("div",{class:"gab-fac-sin"},
      el("span",{class:"gab-exp-k"},"Sin partido en este asunto"),
      el("div",{class:"gab-fac-neutros"},...neutros.map(p=>{
        const L=typeof LIBRO!=="undefined"&&LIBRO?LIBRO.find(c=>c.id===p.id||c.escritorio_id===p.id):null;
        const ab=typeof gabAbrirPersona==="function"?gabAbrirPersona(p.id):null;
        const tip=p.nombre+(p.sub?" · "+p.sub:"");
        return el("button",{type:"button",class:"gab-fac-neutro",title:tip,"aria-label":"Ficha de "+tip,onclick:ab||null,disabled:ab?null:"disabled"},gabRetratoEl(L?.id||p.id,p.nombre));
      }))):null
  );
}
/* Hueco de la franja cuando no hay asunto elegido: espera el clic en un tema marcado con ⚑. */
function gabFacVacioEl(sinPartidos=false){
  return el("div",{class:"gab-fac-stage gab-fac-franja gab-fac-vacio"},
    el("span",{class:"gab-tapis-imp-lbl"},"Partidos en este asunto"),
    el("p",{class:"note"},sinPartidos?"Nadie ha tomado partido todavía en este asunto. Los marcados con ⚑ sí tienen partidos.":"Pulsa un asunto de la mesa marcado con ⚑ para ver aquí sus partidos: qué quiere y qué teme cada uno, y quién lo forma."));
}

/* ---------- Consejo de Regencia: ficha de mesa, movimientos de 1722 y precedencia ---------- */
function gabTapisBtnAttrs(sec){
  if(!sec?.ficha_mesa)return {"aria-hidden":"true"};
  return {role:"button",tabindex:"0","aria-label":"Abrir la ficha de la mesa",
    onclick:()=>openFichaMesa(sec.id),
    onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openFichaMesa(sec.id)}}};
}
function gabMesaExteriorEl(sec){
  if(!sec||sec.id!=="gab-exterior"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false)=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside}):null;

  const cab=mk("ce-secretario","cabecera",true);
  const izq=[mk("ce-en-haut","izq-1"),mk("ce-commis","izq-2")].filter(Boolean);
  const der=[mk("ce-embajadores","der-1"),mk("ce-enviados","der-2")].filter(Boolean);
  const base=mk("ce-agentes","base");

  return el("div",{class:"gab-mesa-block gab-mesa-ext-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-ext","data-piso":"marqueterie-dore","aria-label":"Mesa de Exteriores (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Secrétairerie d'État des Affaires étrangères · 1722"),
        el("span",{class:"note"},"Pulsa cualquier puesto o sector diplomático para abrir su ficha completa")
      ),
      el("div",{class:"gab-ext-stage"},
        cab,
        el("div",{class:"gab-ext-col-izq"},...izq),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-ext"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚜"),
            el("strong",{class:"gab-mesa-tit"},"Affaires étrangères"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Diplomacia · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        el("div",{class:"gab-ext-col-der"},...der),
        base
      )
    ),
    gabCongresoEl(sec.congreso)
  );
}

function gabMesaEjercitoEl(sec){
  if(!sec||sec.id!=="gab-3"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false)=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside}):null;

  const top=[mk("e-sec-guerra","top-1",true),mk("e-sec-marina","top-2",true)].filter(Boolean);
  const izq=[mk("e-fortificaciones","izq-1"),mk("e-artilleria","izq-2")].filter(Boolean);
  const der=[mk("e-col-infanteria","der-1"),mk("e-col-caballeria","der-2")].filter(Boolean);
  const extras=["e-mariscales","e-col-suizos","e-plume-guerra","e-almirante"]
    .map(id=>byId[id]).filter(Boolean).map(a=>tarjetaAsientoEl(sec,a));

  return el("div",{class:"gab-mesa-block gab-mesa-ej-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-ej","data-piso":"calcaire","aria-label":"Mesa Principal del Alto Mando de Ejército y Marina (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Alto Mando de Armas y Marina · Versalles, 1722"),
        el("span",{class:"note"},"Pulsa cualquier silla o sector de los hemiciclos para abrir su ficha completa")
      ),
      el("div",{class:"gab-ej-stage"},
        el("div",{class:"gab-ej-top"},...top),
        el("div",{class:"gab-ej-col-izq"},...izq),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-ej"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚔"),
            el("strong",{class:"gab-mesa-tit"},"Armées & Marine"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Mando Militar · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        el("div",{class:"gab-ej-col-der"},...der)
      )
    ),
    gabCongresoEl(sec.congreso),
    gabCongresoEl(sec.congreso_2),
    extras.length?el("div",{class:"gab-ej-extras"},
      el("span",{class:"label"},"Colegio de Mariscales, Suizos, Almirantazgo y subgabinetes de armas"),
      el("div",{class:"gab-grid"},...extras)
    ):null
  );
}

function gabMesaJusticiaEl(sec){
  if(!sec||sec.id!=="gab-2"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false)=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside}):null;

  const top=[mk("j-parlamento-paris","top-1",true),mk("j-grand-conseil","top-2")].filter(Boolean);
  const izq=[mk("j-parlamentos-prov","izq-1"),mk("j-chambre-comptes","izq-2")].filter(Boolean);
  const der=[mk("j-aides-monnaies","der-1"),mk("j-chatelet-ordinaria","der-2")].filter(Boolean);

  return el("div",{class:"gab-mesa-block gab-mesa-jus-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-jus","data-piso":"damero-marmol","aria-label":"Mesa de la Cúspide Judicial del Reino (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Cours souveraines & Justice du Royaume · 1722"),
        el("span",{class:"note"},"Pulsa cualquier corte o tribunal para abrir su ficha completa")
      ),
      el("div",{class:"gab-ej-stage"},
        el("div",{class:"gab-ej-top"},...top),
        el("div",{class:"gab-ej-col-izq"},...izq),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-jus"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚖"),
            el("strong",{class:"gab-mesa-tit"},"Cúspide Judicial"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Justicia del Reino · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        el("div",{class:"gab-ej-col-der"},...der)
      )
    )
  );
}

function gabMesaParlamentoParisEl(sec){
  if(!sec||sec.id!=="gab-2a"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false)=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside}):null;

  const cab=mk("j2a-premier-pres","cabecera",true);
  const izq=mk("j2a-mortier","izq");
  const der=mk("j2a-gens-du-roi","der");
  const base=mk("j2a-greffiers","base");
  const salIds=Array.isArray(sec.salones)?sec.salones:["j2a1-grand-chambre","j2a1-enquetes","j2a1-requetes","j2a1-tournelle"];
  const salones=salIds.map(id=>byId[id]).filter(Boolean);

  return el("div",{class:"gab-mesa-block gab-mesa-parl-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-jus","data-piso":"damero-marmol","aria-label":"Mesa Directiva del Parlamento de París (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Parlement de Paris · Mesa Directiva, Palais de la Cité (1722)"),
        el("span",{class:"note"},"Pulsa cualquier silla o sala del Palacio para abrir su ficha completa")
      ),
      el("div",{class:"gab-parl-stage"},
        cab,
        izq,
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-jus"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚖"),
            el("strong",{class:"gab-mesa-tit"},"Parlement de Paris"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Palais de la Cité · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        der,
        base
      )
    ),
    salones.length?el("div",{class:"gab-salones-wrap","aria-label":"Plano arquitectónico de las Salas del Parlamento de París"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Plano Arquitectónico · Salas del Palais de la Cité"),
        el("span",{class:"note"},"Grand'Chambre arriba · Cámaras de Encuestas, Súplicas y Tournelle abajo")
      ),
      el("div",{class:"gab-salones-plan"},
        ...salones.map(s=>el("button",{
          type:"button",
          class:"gab-salon"+(s.id==="j2a1-grand-chambre"?" grand-chambre":""),
          onclick:()=>openFichaAsiento(sec.id,s.id)
        },
          el("div",{class:"gab-salon-top"},
            el("span",{class:"gab-salon-meta"},s.sala_meta||"Cámara del Parlamento"),
            s.estado_txt?el("span",{class:"gab-estado","data-estado":s.estado||"ejercicio"},s.estado_txt):null
          ),
          el("strong",{class:"gab-salon-tit"},s.nombre),
          s.nombre_fr?el("span",{class:"gab-silla-fr"},s.nombre_fr):null,
          s.resumen?el("p",{class:"gab-salon-desc"},s.resumen):null
        ))
      )
    ):null
  );
}

function gabMesaParlamentosProvEl(sec){
  if(!sec||sec.id!=="gab-2b"||!Array.isArray(sec.asientos))return null;
  const half=Math.ceil(sec.asientos.length/2);
  const izq=sec.asientos.slice(0,half).map((a,i)=>gabSillaMesaEl(sec.id,a,{pos:"izq-"+(i+1)}));
  const der=sec.asientos.slice(half).map((a,i)=>gabSillaMesaEl(sec.id,a,{pos:"der-"+(i+1)}));

  return el("div",{class:"gab-mesa-block gab-mesa-prov-parl-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-jus","data-piso":"damero-marmol","aria-label":"Mesa de los 14 Parlamentos Provinciales y Consejos Soberanos (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Parlements provinciaux & Conseils souverains · 14 Cortes (1722)"),
        el("span",{class:"note"},"Pulsa cualquier parlamento para abrir la ficha de su corte y Primer Presidente")
      ),
      el("div",{class:"gab-prov-parl-stage"},
        el("div",{class:"gab-prov-parl-col-izq"},...izq),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-jus"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚖"),
            el("strong",{class:"gab-mesa-tit"},"14 Cortes Soberanas"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Parlamentos Provinciales · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        el("div",{class:"gab-prov-parl-col-der"},...der)
      )
    )
  );
}

function gabPoliciaParisEl(sec){
  if(!sec||sec.id!=="gab-1h"||!sec.congreso)return null;
  const cong=gabCongresoEl(sec.congreso);
  const imp=gabTapisImpEl(sec);
  if(cong&&imp)cong.append(imp);
  return el("div",{class:"gab-mesa-block gab-mesa-pol-block"},cong);
}

function gabMapaDiocesisPanelEl(){
  if(typeof DIOCESIS_LIST==="undefined"||!Array.isArray(DIOCESIS_LIST))return null;
  const canvas=el("canvas",{class:"gab-dioc-canvas",role:"img","aria-label":"Mapa de Francia de las 36 Diócesis (1722)"});
  const listEl=el("div",{class:"gab-dioc-list"});
  const qInp=el("input",{type:"search",class:"gab-dioc-q",placeholder:"Filtrar diócesis, prelado o metrópoli…","aria-label":"Filtrar diócesis"});
  let ctrl=null;
  const btnMap=new Map();

  const marcar=id=>{
    btnMap.forEach((btn,k)=>btn.classList.toggle("cur",k===id));
  };

  const renderLista=()=>{
    const norm=s=>typeof normTxt==="function"?normTxt(s):String(s||"").toLowerCase();
    const q=norm(qInp.value).trim();
    listEl.innerHTML="";
    btnMap.clear();
    const items=DIOCESIS_LIST.filter(d=>!q||norm([d.n,d.corto,d.titular,d.cargo,d.provinciaEcl||"",d.sufraganeas||""].join(" ")).includes(q));
    items.forEach(d=>{
      const part=typeof DIOCESIS_PARTIDOS!=="undefined"?DIOCESIS_PARTIDOS[d.partido]:null;
      const dotCol=part?.color?`rgb(${part.color.join(",")})`:"#dbb65e";
      const slug=d.id.replace(/^dioc-/,"");
      const escImg=el("img",{class:"gab-dioc-sede",src:`datos/sedes/${slug}.svg`,alt:""});
      escImg.onerror=()=>{escImg.onerror=null;escImg.src="datos/sedes/pendiente.svg";};
      const btn=el("button",{
        type:"button",
        class:"gab-dioc-item"+(typeof selDioc!=="undefined"&&selDioc===d.id?" cur":""),
        onclick:()=>{
          marcar(d.id);
          if(ctrl)ctrl.redraw(d.id);
          if(typeof openFichaDiocesisLateral==="function")openFichaDiocesisLateral(d.id);
        }
      },
        escImg,
        el("div",{class:"gab-dioc-meta"},
          el("div",{class:"gab-dioc-top"},
            el("span",{class:"gab-dioc-dot",style:`background:${dotCol}`,title:part?.n||""}),
            el("strong",{class:"gab-dioc-nom"},d.n)
          ),
          el("span",{class:"gab-dioc-sub"},`${d.metropoli?"Metrópoli":"Sufragánea"} · ${d.titular||"Por verificar"}`)
        )
      );
      btnMap.set(d.id,btn);
      listEl.append(btn);
    });
    if(!items.length)listEl.append(el("p",{class:"note"},"Ninguna diócesis coincide con el filtro."));
  };

  qInp.addEventListener("input",renderLista);
  renderLista();

  if(typeof mountMapaDiocesisEmbebido==="function"){
    mountMapaDiocesisEmbebido(canvas,d=>{
      marcar(d.id);
      const b=btnMap.get(d.id);
      if(b)b.scrollIntoView({block:"nearest",behavior:"smooth"});
      if(typeof openFichaDiocesisLateral==="function")openFichaDiocesisLateral(d.id);
    }).then(c=>{ctrl=c;}).catch(()=>{});
  }

  const leg=typeof DIOCESIS_PARTIDOS!=="undefined"?el("div",{class:"gab-dioc-leg"},
    ...Object.values(DIOCESIS_PARTIDOS).map(p=>el("span",{class:"gab-dioc-leg-item"},
      el("span",{class:"gab-dioc-dot",style:`background:rgb(${p.color.join(",")})`,"aria-hidden":"true"}),
      el("span",{},p.n.split(" (")[0])
    ))
  ):null;

  return el("div",{class:"gab-dioc-wrap"},
    el("div",{class:"gab-mesa-head"},
      el("div",{},
        el("span",{class:"label"},`Mapa de Francia de Diócesis · ${DIOCESIS_LIST.length} Sedes (1722)`),
        leg
      ),
      el("button",{type:"button",class:"btn sm",onclick:()=>irMapaDesdeGabinete("diocesis")},"Abrir mapa completo →")
    ),
    el("div",{class:"gab-dioc-split"},
      el("div",{class:"gab-dioc-map-col"},canvas),
      el("div",{class:"gab-dioc-list-col"},qInp,listEl)
    )
  );
}

function gabMesaReligionEl(sec){
  if(!sec||sec.id!=="gab-religion"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false,extra={})=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside,...extra}):null;

  const conciencia=mk("rel-conciencia","cabecera",false,{maxAv:3});
  const granLim=mk("rel-gran-limosnero","izq",true);
  const confesor=mk("rel-confesor","der",true);

  const oraIzq=[mk("rel-primer-limosnero","izq-1"),mk("rel-8-limosneros","izq-2",false,{maxAv:4})].filter(Boolean);
  const oraDer=[mk("rel-maestre-oratorio","der-1"),mk("rel-capellanes-oratorio","der-2")].filter(Boolean);

  return el("div",{class:"gab-mesa-block gab-mesa-rel-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-rel","data-piso":"chapelle-royale","aria-label":"Consejo de Conciencia y Cabecera de la Maison Ecclésiastique (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Conseil de conscience & Presidencia de la Maison Ecclésiastique · 1722"),
        el("span",{class:"note"},"Pulsa cualquier silla o bloque para abrir su ficha completa")
      ),
      el("div",{class:"gab-rel-cab-stage"},
        conciencia,
        granLim,
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-rel"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"✚"),
            el("strong",{class:"gab-mesa-tit"},"Maison Ecclésiastique"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Iglesia de Francia · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        confesor
      )
    ),
    el("div",{class:"gab-mesa-wrap gab-mesa-rel","data-piso":"chapelle-royale","aria-label":"Mesa del Oratorio y Limosneros del Rey (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Mesa del Oratorio y Limosneros · Servicio Litúrgico del Rey"),
        el("span",{class:"note"},"9 Limosneros (Primer Limosnero + 8 por cuartel), Maestre y Capellanes del Oratorio")
      ),
      el("div",{class:"gab-rel-ora-stage"},
        el("div",{class:"gab-rel-col-izq"},...oraIzq),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-rel","aria-hidden":"true"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚜"),
            el("strong",{class:"gab-mesa-tit"},"Oratorio y Limosneros"),
            el("span",{class:"gab-mesa-sub"},"Culto diario y limosnas · 1722")
          )
        ),
        el("div",{class:"gab-rel-col-der"},...oraDer)
      )
    ),
    gabCongresoEl(sec.congreso),
    gabMapaDiocesisPanelEl()
  );
}

function gabMesaMaisonEl(sec){
  if(!sec||sec.id!=="gab-5"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false,extra={})=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside,...extra}):null;

  const irAMesa=targetId=>{
    const node=document.getElementById(targetId);
    if(!node)return;
    node.scrollIntoView({behavior:"smooth",block:"start"});
    node.classList.remove("gab-mesa-flash");
    void node.offsetWidth;
    node.classList.add("gab-mesa-flash");
    setTimeout(()=>node.classList.remove("gab-mesa-flash"),1250);
  };

  const orgNodos=[
    {id:"maison-religion",tit:"Religión",sub:"Limosnero · Confesor",ico:"✚"},
    {id:"maison-recepcion",tit:"Recepción",sub:"6 cargos · Séquito",ico:"⚜"},
    {id:"maison-caballeria",tit:"Caballería",sub:"6 cargos",ico:"🐎"},
    {id:"maison-arquitectura",tit:"Arquitectura",sub:"9 cargos",ico:"🏛"},
    {id:"maison-educacion",tit:"Educación",sub:"7 cargos",ico:"📜"},
    {id:"maison-seguridad",tit:"Seguridad",sub:"Interior · Exterior",ico:"⚔"}
  ];

  const organigrama=el("div",{class:"gab-maison-org","aria-label":"Mini organigrama horizontal de la Maison du Roi"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Organigrama · Six Départements de la Maison du Roi (1722)"),
      el("span",{class:"note"},"Pulsa una rama para saltar directamente a su mesa")
    ),
    el("div",{class:"gab-morg-wrap"},
      el("div",{class:"gab-morg-root"},"⚜ Maison du Roi · Casa del Rey (1722)"),
      el("div",{class:"gab-morg-stem","aria-hidden":"true"}),
      el("div",{class:"gab-morg-row"},
        ...orgNodos.map(n=>el("button",{
          type:"button",
          class:"gab-morg-node",
          onclick:()=>irAMesa(n.id)
        },
          el("span",{class:"gab-morg-ico","aria-hidden":"true"},n.ico),
          el("strong",{class:"gab-morg-tit"},n.tit),
          el("span",{class:"gab-morg-sub"},n.sub)
        ))
      )
    ),
    gabTapisImpEl(sec)
  );

  const mesaReligion=el("div",{id:"maison-religion",class:"gab-mesa-wrap gab-mesa-rel","data-piso":"chapelle-royale","aria-label":"Mesa 1 · Religión de la Maison du Roi (1722)"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Mesa 1 · Religión · Presidencia de la Maison Ecclésiastique (1722)"),
      el("button",{type:"button",class:"btn sm",onclick:()=>setGabRama("religion")},"Abrir pestaña Religión →")
    ),
    el("div",{class:"gab-maison-rel-stage"},
      mk("m-limosnero","izq",true),
      el("div",{class:"gab-mesa-tapis gab-mesa-tapis-rel","aria-hidden":"true"},
        el("div",{class:"gab-mesa-tapis-in"},
          el("span",{class:"gab-mesa-lis"},"✚"),
          el("strong",{class:"gab-mesa-tit"},"Religión en la Corte"),
          el("span",{class:"gab-mesa-sub"},"Limosnero y Confesor · 1722")
        )
      ),
      mk("m-confesor","der",true)
    )
  );

  const mesaRecepcion=el("div",{id:"maison-recepcion",class:"gab-mesa-wrap gab-mesa-maison","data-piso":"parquet-versailles","aria-label":"Mesa 2 · Recepción, Cámara y Ceremonial (1722)"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Mesa 2 · Recepción · Maestre, Chambelán, Ceremonias y Hôtel (1722)"),
      el("span",{class:"note"},"6 grandes cargos en mesa · Hemiciclo del Séquito de la Corte debajo")
    ),
    el("div",{class:"gab-maison-6-stage"},
      el("div",{class:"gab-ej-top"},
        mk("m-gran-maestre","top-1",true),
        mk("m-gran-chambelan","top-2",true)
      ),
      el("div",{class:"gab-ej-col-izq"},
        mk("m-ceremonias","izq-1"),
        mk("m-introductores","izq-2")
      ),
      el("div",{class:"gab-mesa-tapis gab-mesa-tapis-maison","aria-hidden":"true"},
        el("div",{class:"gab-mesa-tapis-in"},
          el("span",{class:"gab-mesa-lis"},"⚜"),
          el("strong",{class:"gab-mesa-tit"},"Mesa de Recepción"),
          el("span",{class:"gab-mesa-sub"},"La Bouche, Cámara y Protocolo · 1722")
        )
      ),
      el("div",{class:"gab-ej-col-der"},
        mk("m-alojamientos","der-1"),
        mk("m-gran-prevot","der-2")
      )
    )
  );

  const mesaCaballeria=el("div",{id:"maison-caballeria",class:"gab-mesa-wrap gab-mesa-maison","data-piso":"gres","aria-label":"Mesa 3 · Caballerizas y Caza (1722)"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Mesa 3 · Caballería · Écuries et Vénerie du Roi (1722)"),
      el("span",{class:"note"},"6 grandes oficios ecuestres y cinegéticos")
    ),
    el("div",{class:"gab-maison-6-stage"},
      el("div",{class:"gab-ej-top"},
        mk("m-gran-caballerizo","top-1",true),
        mk("m-primer-caballerizo","top-2")
      ),
      el("div",{class:"gab-ej-col-izq"},
        mk("m-gran-montero","izq-1"),
        mk("m-capitan-cazas","izq-2")
      ),
      el("div",{class:"gab-mesa-tapis gab-mesa-tapis-maison","aria-hidden":"true"},
        el("div",{class:"gab-mesa-tapis-in"},
          el("span",{class:"gab-mesa-lis"},"🐎"),
          el("strong",{class:"gab-mesa-tit"},"Caballerizas y Caza"),
          el("span",{class:"gab-mesa-sub"},"Écuries, Vénerie y Cetrería · 1722")
        )
      ),
      el("div",{class:"gab-ej-col-der"},
        mk("m-gran-halconero","der-1"),
        mk("m-gran-lobero","der-2")
      )
    )
  );

  const mesaArquitectura=el("div",{id:"maison-arquitectura",class:"gab-mesa-wrap gab-mesa-maison","data-piso":"faience-lisieux","aria-label":"Mesa 4 · Arquitectura, Bâtiments y Versalles (1722)"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Mesa 4 · Arquitectura · Bâtiments du Roi y Gobierno de Versalles (1722)"),
      el("span",{class:"note"},"9 cargos de obras reales, academias y custodia del dominio")
    ),
    el("div",{class:"gab-maison-cab-stage"},
      mk("m-dir-edificios","cabecera",true),
      el("div",{class:"gab-maison-col-izq"},
        mk("m-primer-arquitecto","izq-1"),
        mk("m-int-edificios","izq-2"),
        mk("m-academias-manuf","izq-3"),
        mk("m-gob-versalles","izq-4")
      ),
      el("div",{class:"gab-mesa-tapis gab-mesa-tapis-maison","aria-hidden":"true"},
        el("div",{class:"gab-mesa-tapis-in"},
          el("span",{class:"gab-mesa-lis"},"🏛"),
          el("strong",{class:"gab-mesa-tit"},"Edificios y Versalles"),
          el("span",{class:"gab-mesa-sub"},"Bâtiments, Artes y Parque · 1722")
        )
      ),
      el("div",{class:"gab-maison-col-der"},
        mk("m-bailio-versalles","der-1"),
        mk("m-conserje-palacio","der-2"),
        mk("m-gob-aguas","der-3"),
        mk("m-primer-jardinero","der-4")
      )
    )
  );

  const mesaEducacion=el("div",{id:"maison-educacion",class:"gab-mesa-wrap gab-mesa-maison","data-piso":"espiga","aria-label":"Mesa 5 · Educación del Rey e Hijos de Francia (1722)"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Mesa 5 · Educación · Minoría de Luis XV y Casa de la Infanta (1722)"),
      el("span",{class:"note"},"7 asientos educativos y de tutela de la persona regia")
    ),
    el("div",{class:"gab-maison-cab-stage"},
      mk("m-sup-educacion","cabecera",true),
      el("div",{class:"gab-maison-col-izq"},
        mk("m-gob-rey","izq-1"),
        mk("m-subgob-rey","izq-2"),
        mk("m-preceptor-rey","izq-3")
      ),
      el("div",{class:"gab-mesa-tapis gab-mesa-tapis-maison","aria-hidden":"true"},
        el("div",{class:"gab-mesa-tapis-in"},
          el("span",{class:"gab-mesa-lis"},"📜"),
          el("strong",{class:"gab-mesa-tit"},"Educación Real"),
          el("span",{class:"gab-mesa-sub"},"Rey Niño e Infanta-Reina · 1722")
        )
      ),
      el("div",{class:"gab-maison-col-der"},
        mk("m-subpreceptor-lectores","der-1"),
        mk("m-aya-hijos","der-2"),
        mk("m-subayas-hijos","der-3")
      )
    )
  );

  const mesaSeguridad=el("div",{id:"maison-seguridad",class:"gab-mesa-wrap gab-mesa-seg","data-piso":"calcaire","aria-label":"Mesa 6 · Seguridad y Casa Militar del Rey (1722)"},
    el("div",{class:"gab-mesa-head"},
      el("span",{class:"label"},"Mesa 6 · Seguridad · Maison Militaire du Roi (1722)"),
      el("span",{class:"note"},"Mesa rectangular vertical: Guardia del Interior a la izquierda · Guardia del Exterior a la derecha")
    ),
    el("div",{class:"gab-seg-stage"},
      el("div",{class:"gab-seg-col-izq"},
        el("span",{class:"gab-seg-col-lbl interior"},"← Guardia del Interior"),
        mk("m-cap-guardias-corps","izq-1",true),
        mk("m-guardias-corps","izq-2"),
        mk("m-cien-suizos","izq-3"),
        mk("m-guardias-puerta","izq-4"),
        mk("m-guardias-prevot","izq-5")
      ),
      el("div",{class:"gab-mesa-tapis gab-mesa-tapis-seg","aria-hidden":"true"},
        el("div",{class:"gab-mesa-tapis-in"},
          el("span",{class:"gab-mesa-lis"},"⚔"),
          el("strong",{class:"gab-mesa-tit"},"Maison Militaire"),
          el("span",{class:"gab-mesa-sub"},"← Interior · Exterior →")
        )
      ),
      el("div",{class:"gab-seg-col-der"},
        el("span",{class:"gab-seg-col-lbl exterior"},"Guardia del Exterior →"),
        mk("m-mando-exterior","der-1",true,{maxAv:4}),
        mk("m-mosqueteros","der-2"),
        mk("m-gendarmes","der-3"),
        mk("m-caballos-ligeros","der-4"),
        mk("m-granaderos-caballo","der-5"),
        mk("m-guardias-francesas","der-6"),
        mk("m-guardias-suizos","der-7")
      )
    )
  );

  return el("div",{class:"gab-mesa-block gab-mesa-maison-block"},
    organigrama,
    mesaReligion,
    mesaRecepcion,
    gabCongresoEl(sec.congreso),
    mesaCaballeria,
    mesaArquitectura,
    mesaEducacion,
    mesaSeguridad
  );
}

/* La mesa 1.II (Secretarías y Finanzas) se fusionó con «Los consejos del Rey» (2026-12-14): se pinta la mesa fusionada.
   Sus asientos siguen en los datos para fichas, búsqueda y enlaces. */
function gabMesaSecretariasEl(sec){
  if(!sec||sec.id!=="gab-1-despachos")return null;
  return GAB_BY_ID["gab-1"]?gabConsejosHubEl(GAB_BY_ID["gab-1"]):null;
}

function gabMesaDespachosEl(sec){
  if(!sec||sec.id!=="gab-despachos"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const mk=(id,pos,preside=false)=>byId[id]?gabSillaMesaEl(sec.id,byId[id],{pos,preside}):null;

  return el("div",{class:"gab-mesa-block gab-mesa-prov-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-prov","data-piso":"espiga","aria-label":"Mesa del Consejo de Despachos (Conseil des dépêches, 1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Conseil des dépêches · Despacho de Provincias y Reino Interior (1722)"),
        el("span",{class:"note"},"Pulsa cualquier silla para abrir su ficha completa")
      ),
      el("div",{class:"gab-maison-cab-stage"},
        mk("cd-orleans","cabecera",true),
        el("div",{class:"gab-maison-col-izq"},
          mk("cd-armenonville","izq-1"),
          mk("cd-dubois","izq-2"),
          mk("cd-leblanc","izq-3")
        ),
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-prov"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"📜"),
            el("strong",{class:"gab-mesa-tit"},"Consejo de Despachos"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Provincias y Reino · 1722"),
            gabTapisImpEl(sec)
          )
        ),
        el("div",{class:"gab-maison-col-der"},
          mk("cd-morville","der-1"),
          mk("cd-maurepas","der-2"),
          mk("cd-lavrilliere","der-3")
        )
      )
    )
  );
}

function gabMesaComercioEl(sec){
  if(!sec||sec.id!=="gab-comercio"||!Array.isArray(sec.asientos))return null;
  const byId=Object.fromEntries(sec.asientos.map(a=>[a.id,a]));
  const consejo=byId["com-conseil"]?gabSillaMesaEl(sec.id,byId["com-conseil"],{pos:"cabecera",preside:true}):null;

  return el("div",{class:"gab-mesa-block gab-mesa-com-block"},
    el("div",{class:"gab-mesa-wrap gab-mesa-com","data-piso":"larges-lames","aria-label":"Mesa del Consejo Real de Comercio (1722)"},
      el("div",{class:"gab-mesa-head"},
        el("span",{class:"label"},"Conseil royal de commerce · Manufacturas, Aranceles y Navegación (1722)"),
        el("span",{class:"note"},"Sección inicial · pulsa para abrir la ficha completa del Consejo")
      ),
      el("div",{class:"gab-com-stage"},
        consejo,
        el("div",{class:"gab-mesa-tapis gab-mesa-tapis-com"},
          el("div",{class:"gab-mesa-tapis-in"},
            el("span",{class:"gab-mesa-lis"},"⚓"),
            el("strong",{class:"gab-mesa-tit"},"Consejo Real de Comercio"),
            sec.nota?el("p",{class:"gab-mesa-nota"},sec.nota):el("span",{class:"gab-mesa-sub"},"Comercio del Reino · 1722"),
            gabTapisImpEl(sec)
          )
        )
      )
    )
  );
}

const GAB_MESA_IDS=new Set(["gab-1","gab-regencia","gab-1a","gab-1-despachos","gab-2-canc","gab-finanzas","gab-exterior","gab-3","gab-2","gab-2a","gab-2b","gab-1h","gab-religion","gab-despachos","gab-5","gab-comercio"]);

function gabMesaVisualEl(sec){
  return gabMesaConsejoEl(sec)
    ||gabMesaRegenciaEl(sec)
    ||gabMesaSecretariasEl(sec)
    ||gabMesaConsejoPrivadoEl(sec)
    ||gabMesaCancilleriaEl(sec)
    ||gabMesaFinanzasEl(sec)
    ||gabMesaExteriorEl(sec)
    ||gabMesaEjercitoEl(sec)
    ||gabMesaJusticiaEl(sec)
    ||gabMesaParlamentoParisEl(sec)
    ||gabMesaParlamentosProvEl(sec)
    ||gabPoliciaParisEl(sec)
    ||gabMesaReligionEl(sec)
    ||gabMesaDespachosEl(sec)
    ||gabMesaMaisonEl(sec)
    ||gabMesaComercioEl(sec);
}

function cabeceraGabineteEl(gab,padre,conSubir=true){
  const counts=contarDescendientes(gab.id);
  const sinNiv=gabSinNiveles(gab);
  const subCount=sinNiv?0:(gab.asientos||[]).filter(a=>a.subgabinete_id).length;
  const boxAttrs={class:"gab-head-box gab-banner"+(gab.banner?" con-img":"")};
  if(gab.banner)boxAttrs.style=`background-image:linear-gradient(90deg,rgba(11,21,42,.88) 0%,rgba(11,21,42,.66) 46%,rgba(11,21,42,.18) 100%),url('${gab.banner}')`;
  return el("div",boxAttrs,
    el("div",{class:"gab-head-top"},
      el("div",{class:"gab-head-tags"},
        el("span",{class:"tag ej"},`Sección ${gab.codigo}`),
        sinNiv?null:el("span",{class:"tag"},`Nivel ${gab.nivel}`),
        el("span",{class:"note"},`${counts.directos} directos`+(!sinNiv&&counts.total>counts.directos?` · ${counts.total} con subgabinetes`:"")+(subCount?` · ${subCount} con gabinete propio`:""))
      ),
      conSubir&&padre?el("button",{type:"button",class:"btn sm",onclick:()=>abrirGabinete(padre.id)},`↑ Subir a ${padre.codigo}. ${padre.nombre}`):null
    ),
    el("h2",{},gab.nombre),
    gab.nombre_fr?el("p",{class:"gab-head-fr"},el("em",{},gab.nombre_fr)):null,
    el("p",{class:"gab-preside"},el("span",{class:"label"},"Preside: "),gab.preside||"—"),
    !GAB_MESA_IDS.has(gab.id)&&gab.nota?el("p",{class:"note"},gab.nota):null,
    !GAB_MESA_IDS.has(gab.id)&&gab.importancia?el("div",{class:"gab-importancia"},
      el("span",{class:"label"},"Importancia en 1722"),
      el("p",{},gab.importancia)
    ):null
  );
}

let gabQUsuario="";
function drawGabinete(){
  if(!gabInit){
    gabInit=true;
    /* El navegador puede restaurar una búsqueda vieja al volver a la página: se arranca siempre vacía. */
    const gq=$("#gab-q"); if(gq)gq.value="";
    window.addEventListener("pageshow",e=>{if(e.persisted&&gq&&gq.value){gq.value="";gabQUsuario="";drawGabinete()}});
    /* Solo vale lo que el jugador escribe con el foco en el campo; el autorrelleno del navegador
       o de un gestor de contraseñas cambia el valor sin foco y se descarta. */
    gq?.addEventListener("input",()=>{
      if(document.activeElement===gq)gabQUsuario=gq.value;
      else gq.value=gabQUsuario;
      drawGabinete();
    });
    $("#gab-nat")?.addEventListener("change",drawGabinete);
    $("#gab-subtabs")?.addEventListener("click",e=>{
      const b=e.target.closest("[role=tab][data-rama]");
      if(b)setGabRama(b.dataset.rama);
    });
    $("#gab-btn-raiz")?.addEventListener("click",()=>{
      const r=GAB_RAMA_BY_ID[gabRamaActual];
      if(r)abrirGabinete(r.raiz_id);
    });
  }

  const crumb=$("#gab-crumb"), head=$("#gab-head"), seats=$("#gab-seats"), indice=$("#gab-indice"), subEl=$("#gab-rama-sub");
  if(!GAB_DATA||!seats)return;
  const rama=GAB_RAMA_BY_ID[gabRamaActual]||GAB_DATA.ramas?.[0];
  if(!rama)return;
  if(subEl)subEl.textContent=rama.subtitulo||"";
  const btnRaiz=$("#gab-btn-raiz"); if(btnRaiz)btnRaiz.hidden=gabSinNiveles(rama);
  document.querySelectorAll("#gab-subtabs [role=tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.rama===rama.id)));

  const gqEl=$("#gab-q");
  if(gqEl&&gqEl.value!==gabQUsuario&&document.activeElement!==gqEl)gqEl.value=gabQUsuario;
  const q=(typeof normTxt==="function"?normTxt(gabQUsuario):gabQUsuario.toLowerCase()).trim();
  const fnat=$("#gab-nat")?.value||"";
  const words=q?q.split(/\s+/):[];
  const gabId=gabActualPorRama[rama.id]||rama.raiz_id;
  const gab=GAB_BY_ID[gabId]||GAB_BY_ID[rama.raiz_id];

  if(crumb)crumb.innerHTML="";
  if(head){head.innerHTML="";head.hidden=false;}
  seats.innerHTML="";
  if(rama.id==="panorama"){
    if(head)head.hidden=true;
    if(indice)indice.innerHTML="";
    const hub=GAB_BY_ID[rama.raiz_id]?gabConsejosHubEl(GAB_BY_ID[rama.raiz_id]):null;
    seats.append(hub||el("p",{class:"note"},"Cargando…"));
    if(typeof window.syncFichaIdle==="function")window.syncFichaIdle();
    return;
  }

  /* Si hay búsqueda o filtro por naturaleza, busca en todos los niveles de la rama actual */
  if(words.length||fnat){
    const gabsRama=(GAB_DATA.gabinetes||[]).filter(g=>g.rama===rama.id&&(!gabSinNiveles(rama)||g.nivel===1));
    const hits=[];
    gabsRama.forEach(g=>{
      (g.asientos||[]).forEach(a=>{
        if(fnat&&a.naturaleza!==fnat)return;
        if(words.length){
          const titTxt=(a.titulares||[]).map(t=>`${t.nombre} ${t.nota||""}`).join(" ");
          const candTxt=(a.siguientes_candidatos||[]).map(c=>`${c.nombre} ${c.nota||""}`).join(" ");
          const podTxt=Array.isArray(a.poderes)?a.poderes.join(" "):(a.poderes||"");
          const hayStr=[a.nombre,a.nombre_fr,natLabel(a.naturaleza),a.plazas,a.escalafon,a.resumen,a.oficio,a.profesiograma,podTxt,a.relevo,a.titular_nombre,titTxt,candTxt,g.nombre,g.nombre_fr,g.codigo].join(" ");
          const hay=typeof normTxt==="function"?normTxt(hayStr):hayStr.toLowerCase();
          if(!words.every(w=>hay.includes(w)))return;
        }
        hits.push({g,a});
      });
    });
    if(head){
      head.append(
        el("div",{class:"gab-head-top"},
          el("span",{class:"tag ej"},`Búsqueda en ${rama.nombre}`),
          el("span",{class:"note"},`${hits.length} asiento${hits.length===1?"":"s"} encontrado${hits.length===1?"":"s"}`)
        )
      );
    }
    if(!hits.length){
      seats.append(el("p",{class:"note"},"Ningún asiento coincide con el filtro en esta rama."));
    } else {
      const grid=el("div",{class:"gab-grid"});
      hits.forEach(({g,a})=>{
        const ruta=rutaDeGabinete(g.id).map(x=>`${x.codigo} ${x.nombre}`).join(" › ");
        grid.append(tarjetaAsientoEl(g,a,ruta));
      });
      seats.append(grid);
    }
    drawIndiceRama(rama,gab?.id);
    return;
  }

  if(!gab){
    seats.append(el("p",{class:"note"},"Cargando gabinete…"));
    if(indice)indice.innerHTML="";
    return;
  }

  /* 1. Migas de pan */
  const ruta=rutaDeGabinete(gab.id);
  if(crumb){
    ruta.forEach((n,i)=>{
      if(i>0)crumb.append(el("span",{class:"gab-sep","aria-hidden":"true"},"›"));
      const ultimo=i===ruta.length-1;
      crumb.append(el("button",{
        type:"button",
        class:"gab-crumb-btn"+(ultimo?" cur":""),
        "aria-current":ultimo?"location":null,
        onclick:()=>{if(!ultimo)abrirGabinete(n.id)}
      },`${n.codigo}. ${n.nombre}`));
    });
  }

  /* 2. Si estamos en la raíz de la rama y hay múltiples secciones de nivel 1, mostrarlas en bloques */
  const seccionesN1=(GAB_DATA.gabinetes||[]).filter(g=>g.rama===rama.id&&g.nivel===1).sort((a,b)=>(a.orden_seccion??1)-(b.orden_seccion??1));
  const autoAbrirMesa=()=>{
    const esDesktop=typeof window!=="undefined"&&window.matchMedia("(min-width: 1120px)").matches;
    const enGab=typeof current!=="undefined"&&current==="gabinete";
    if(esDesktop&&enGab&&gabAutoFichaVista!==rama.id){
      gabAutoFichaVista=rama.id;
      /* En la raíz de la rama se abre la ficha de la primera mesa que se ve. */
      const target=gab?.id!==rama.raiz_id&&gab?.ficha_mesa?gab:seccionesN1.find(s=>s.ficha_mesa);
      if(target&&$("#ficha")?.hidden)openFichaMesa(target.id,true,{noFocus:true});
    }
    if(typeof window.syncFichaIdle==="function")window.syncFichaIdle();
  };

  if(gab.id===rama.raiz_id&&seccionesN1.length>1){
    if(head)head.hidden=true;
    seccionesN1.forEach(sec=>{
      /* 1.II vive fusionada en Panorama. */
      if(sec.id==="gab-1-despachos"&&GAB_RAMA_BY_ID.panorama)return;
      const mesa=gabMesaVisualEl(sec);
      const grid=mesa?null:el("div",{class:"gab-grid"+((sec.asientos||[]).length===5?" gab-grid-5":"")});
      if(grid)(sec.asientos||[]).forEach(a=>grid.append(tarjetaAsientoEl(sec,a)));
      seats.append(
        el("section",{class:"gab-sec"},
          el("div",{class:"gab-head"},cabeceraGabineteEl(sec,null,false)),
          mesa||grid,
          gabTimelineEl(sec.hitos)
        )
      );
    });
    drawIndiceRama(rama,gab.id);
    autoAbrirMesa();
    return;
  }

  /* 3. Cabecera del gabinete abierto + rejilla única (o mesa visual) */
  const padre=gab.padre_id?GAB_BY_ID[gab.padre_id]:null;
  if(head)head.append(cabeceraGabineteEl(gab,padre,true));
  const mesa=gabMesaVisualEl(gab);
  if(mesa){
    seats.append(mesa);
  } else {
    const grid=el("div",{class:"gab-grid"+((gab.asientos||[]).length===5?" gab-grid-5":"")});
    (gab.asientos||[]).forEach(a=>grid.append(tarjetaAsientoEl(gab,a)));
    seats.append(grid);
  }
  const tl=gabTimelineEl(gab.hitos);
  if(tl)seats.append(tl);

  /* 4. Índice plegable de la rama */
  drawIndiceRama(rama,gab.id);
  autoAbrirMesa();
}

function openFichaAsiento(gabId,asientoId,reset=false){
  const g=GAB_BY_ID[gabId];
  /* Si la mesa fecha sus sillas (tablero.ocupacion), la ficha se lee en la fecha elegida en la barra de meses. */
  const a0=g?.asientos?.find(x=>x.id===asientoId);
  const selM=a0&&g?.tablero?.ocupacion?.[asientoId]?gabMesSeleccionado(g):null;
  const fR=selM&&selM!=="todo"?gabSelFechaRef(g,selM):null;
  const a=fR?gabAsientoEnFecha(g,a0,fR):gabAsientoHoy(a0);
  if(!g||!a)return;
  const run=()=>{
    const f=$("#ficha"); if(!f)return; f.innerHTML="";
    const sub=gabSubDe(g,a);
    const enl=a.enlace_gabinete_id?GAB_BY_ID[a.enlace_gabinete_id]:null;
    const rama=GAB_RAMA_BY_ID[g.rama];
    const ruta=rutaDeGabinete(g.id);

    const dl=el("dl",{});
    [
      ["Rama",rama?.nombre||g.rama],
      ["Gabinete",`${g.codigo} · ${g.nombre}`],
      ["Preside el gabinete",g.preside||"—"],
      ["Naturaleza",natLabel(a.naturaleza)],
      ["Plazas / alcance",a.plazas||"—"],
      [a.tipo_asiento==="colectivo"?"Escalafón / plazas":"Titular (1722)",gabPortadorEl(a,false)]
    ].forEach(([k,v])=>dl.append(el("dt",{},k),el("dd",{},v instanceof Node?v:String(v))));

    const rutaBtns=el("div",{class:"jer-subs"});
    ruta.forEach(n=>rutaBtns.append(el("button",{type:"button",class:"btn sm",onclick:()=>{abrirGabinete(n.id);if(typeof fichaCerrar==="function")fichaCerrar();else f.hidden=true}},`${n.codigo}. ${n.nombre}`)));

    let subBox=null;
    if(sub){
      subBox=el("div",{class:"jerarquia-list"},
        el("div",{class:"jer-row"},
          el("button",{type:"button",class:"btn sm gab-btn-sub",onclick:()=>{abrirGabinete(sub.id);if(typeof fichaCerrar==="function")fichaCerrar();else f.hidden=true}},`▸ Abrir gabinete ${sub.codigo} · ${sub.nombre}`)
        ),
        el("div",{class:"jer-subs"},...(sub.asientos||[]).map(s=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaAsiento(sub.id,s.id)},`#${s.num} ${s.nombre}`)))
      );
    }

    const fuentes=[...new Set([
      ...(a.titulares||[]).map(t=>t.fuente),
      ...(a.siguientes_candidatos||[]).map(c=>c.fuente)
    ].filter(Boolean))];
    const poderesEl=Array.isArray(a.poderes)&&a.poderes.length
      ? el("ul",{class:"gab-poderes-list"},...a.poderes.map(p=>el("li",{},p)))
      : a.poderes?el("p",{},a.poderes):null;
    const candsEl=Array.isArray(a.siguientes_candidatos)&&a.siguientes_candidatos.length
      ? el("div",{class:"gab-cand-list"},...a.siguientes_candidatos.map(c=>
          el("div",{class:"gab-cand-item"},
            el("div",{class:"gab-cand-head"},
              c.id?gabPersonaBtn(c.id,c.nombre,false):el("strong",{class:"gab-cand-nom"},c.nombre),
              gabConfBadge(c.confianza)
            ),
            c.nota?el("p",{class:"note"},c.nota):null
          )
        ))
      : null;
    const tieneDetalle=Boolean(a.oficio||a.profesiograma||poderesEl||a.relevo||candsEl);
    let detalleEl=null;
    if(tieneDetalle){
      const tabs=[];
      if(a.oficio||a.profesiograma||a.resumen){
        tabs.push({id:"oficio",label:"Oficio",nodes:[
          a.oficio||a.resumen?el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Oficio"),el("p",{},a.oficio||a.resumen)):null,
          a.profesiograma?el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Profesiograma (1722)"),el("p",{},a.profesiograma)):null
        ].filter(Boolean)});
      }
      if(poderesEl){
        tabs.push({id:"poderes",label:"Poderes",nodes:[
          el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Poderes y atribuciones"),poderesEl)
        ]});
      }
      if(a.relevo||a.estado_txt){
        tabs.push({id:"relevo",label:"Relevo",nodes:[
          a.estado_txt?el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Situación en 1722"),el("span",{class:"gab-estado","data-estado":a.estado||""},a.estado_txt)):null,
          a.relevo?el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Cómo se cambia de puesto"),el("p",{},a.relevo)):null
        ].filter(Boolean)});
      }
      if(candsEl){
        tabs.push({id:"candidatos",label:"Candidatos",nodes:[
          el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Siguiente candidato posible (1722)"),candsEl)
        ]});
      }
      const tabBtns=[], panels=[];
      const tabBar=el("div",{class:"gab-ficha-tabs",role:"tablist","aria-label":"Detalles del cargo"});
      const panelWrap=el("div",{class:"gab-ficha-panels"});
      tabs.forEach((t,idx)=>{
        const b=el("button",{type:"button",role:"tab",class:"btn sm","aria-selected":String(idx===0)},t.label);
        const p=el("div",{class:"gab-ficha-panel",hidden:idx!==0},...t.nodes);
        b.onclick=()=>{
          tabBtns.forEach((x,j)=>x.setAttribute("aria-selected",String(j===idx)));
          panels.forEach((x,j)=>{x.hidden=j!==idx});
        };
        tabBtns.push(b); panels.push(p);
        tabBar.append(b); panelWrap.append(p);
      });
      detalleEl=el("div",{class:"gab-ficha-sec"},tabBar,panelWrap);
    }else{
      detalleEl=el("div",{class:"gab-ficha-blk"},el("span",{class:"label"},"Competencias y función"),el("p",{},a.resumen||"—"));
    }
    f.append(
      typeof fichaNavBar==="function"?fichaNavBar():el("button",{class:"x","aria-label":"Cerrar",onclick:()=>{f.hidden=true}},"×"),
      el("span",{class:"label"},`Asiento #${a.num} · ${g.codigo} ${g.nombre}`),
      el("h2",{class:"gab-ficha-title"},gabSelloEl(a,true),el("span",{},a.nombre)),
      a.nombre_fr?el("p",{class:"tipo-fr"},el("em",{},a.nombre_fr)):null,
      el("div",{class:"row"},
        el("span",{class:"tag"},natLabel(a.naturaleza)),
        a.estado_txt?el("span",{class:"gab-estado","data-estado":a.estado||""},a.estado_txt):null,
        sub?el("button",{type:"button",class:"btn sm gab-btn-sub",onclick:()=>{abrirGabinete(sub.id);if(typeof fichaCerrar==="function")fichaCerrar();else f.hidden=true}},`▸ Subgabinete (${(sub.asientos||[]).length})`):null,
        enl?el("button",{type:"button",class:"btn sm",onclick:()=>{abrirGabinete(enl.id);if(typeof fichaCerrar==="function")fichaCerrar();else f.hidden=true}},`↗ Ir a ${enl.codigo}`):null,
        a.enlace_mapa?.capa?el("button",{type:"button",class:"btn sm",onclick:()=>{if(typeof fichaCerrar==="function")fichaCerrar();else f.hidden=true;irMapaDesdeGabinete(a.enlace_mapa.capa)}},"Ver en el mapa de Francia →"):null
      ),
      el("div",{class:"rule"}),
      dl,
      detalleEl,
      el("span",{class:"label"},"Ruta jerárquica"),rutaBtns,
      sub?el("span",{class:"label"},`Subgabinete directo (${(sub.asientos||[]).length} asientos)`):null,
      subBox,
      fuentes.length?el("span",{class:"note"},"Fuente: "+fuentes.join(" · ")):null
    );
    f.hidden=false; f.querySelector(".x")?.focus();
  };
  if(typeof fichaIr==="function")fichaIr(run,reset); else run();
}
