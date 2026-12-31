/* ---------- Libro de caras unificado (Casas, Símbolos, Habilidades, Ficha con pestañas e historial) ---------- */
const fichaHist=[];
let fichaActual=null, perSubVista="per", simFiltro=new Set(), fichaTab="resumen", guiaHab="erudicion", SIM_LOCAL={}, ESCUDOS_IMG={}, ESCUDOS_LOCAL={};

function fichaIr(renderFn,reset=false){
  const f=$("#ficha");
  if(reset)fichaHist.length=0;
  else if(f&&!f.hidden&&fichaActual)fichaHist.push({fn:fichaActual,scroll:f.scrollTop});
  fichaActual=renderFn;
  renderFn();
  if(f)f.scrollTop=0;
}
function fichaCerrar(){
  const f=$("#ficha"); if(f)f.hidden=true;
  fichaHist.length=0; fichaActual=null;
}
function fichaNavBar(){
  const row=el("div",{class:"ficha-nav"});
  if(fichaHist.length){
    row.append(el("button",{type:"button",class:"btn sm",onclick:()=>{
      const prev=fichaHist.pop(); if(!prev)return;
      fichaActual=prev.fn; prev.fn(); $("#ficha").scrollTop=prev.scroll||0;
    }},"← Volver"));
  }
  row.append(el("button",{type:"button",class:"x","aria-label":"Cerrar",onclick:fichaCerrar},"×"));
  return row;
}

const RES_FULL={
  residente_palacio:"Residente en Versalles (palacio, por gracia del rey)",
  habitante_versalles:"Habitante de Versalles (ciudad)",
  habitante_ile:"Habitante de l'Île (cercanías de la corte)",
  habitante_paris:"Habitante de París (visita Versalles)",
  provinciano:"Provinciano (vive en su provincia)",
  extranjero:"Extranjero (fuera del reino)",
  por_verificar:"Por verificar"
};
const HAB=[["intriga","Intriga"],["diplomacia","Diplomacia"],["armas","Armas"],["erudicion","Erudición"],["devocion","Devoción"],["galanteria","Galantería"]];
const HAB_ESCALA={
  erudicion:[
    "Rural analfabeto, sin letras ni nociones.",
    "Sabe comportarse, es analfabeto/a.",
    "Sabe leer, no escribe casi nada; no conoce autores, no estudió.",
    "Sabe leer y escribir, como adolescente; conoce de la Biblia.",
    "Lee la Biblia, conoce autores, lee panfletos.",
    "Nivel adecuado: sabe un poco de otro idioma y un poquito de latín.",
    "Sobre la media: sabe latín o 2 idiomas extra; escribe mucho.",
    "Tiene pequeña biblioteca en casa, ha escrito alguna obra o sobresale como profesor.",
    "Es escritor o profesor importante; su cargo y su nivel son sobresalientes.",
    "Es famoso, escritor, reconocido por su sabiduría; especialista en algo único.",
    "El más famoso, el mejor escritor, el más erudito, el mejor profesor."
  ],
  intriga:[
    "Inocencia total (niño o quien dice todo sin filtro).",
    "Calla lo básico por educación, pero no detecta maquinaciones.",
    "Nota chismes y favoritos, pero cae en engaños simples.",
    "Lee alianzas visibles de su entorno y guarda un secreto propio.",
    "Usa un rumor, devuelve un desaire con disimulo y evita trampas obvias.",
    "Nivel adecuado: maneja confidentes o criados y lee el tablero de la corte.",
    "Sobre la media: coordina maniobras entre varios bandos sin dejar rastro directo.",
    "Tiende trampas políticas o de alcoba y coloca piezas en casas ajenas.",
    "Mueve ministros, parlamentos o confesores sin mostrar la mano.",
    "Maestro de camarillas enteras (Prie, Richelieu, Mesmes).",
    "Artífice en la sombra a escala de Estado (Dubois)."
  ],
  diplomacia:[
    "Torpeza absoluta; ofende rangos y rompe cualquier trato.",
    "Sabe las reverencias básicas; cede o choca en cuanto hay conflicto.",
    "Sostiene conversación formal en asuntos menores sin capacidad de pacto.",
    "Cortesía firme ante iguales y superiores; pide favores sin insolencia.",
    "Maneja precedencias, mediaciones familiares y compromisos locales.",
    "Nivel adecuado: negocia acuerdos estables y representa con solvencia a su casa.",
    "Sobre la media: desactiva choques graves de etiqueta o intereses sin ruptura.",
    "Negociador de confianza en Estados provinciales, Parlamentos o legaciones.",
    "Embajador de peso o mediador entre príncipes y potencias.",
    "Gran diplomático del reino (Dubois, Beauvau).",
    "Artífice histórico de tratados europeos y equilibrio entre coronas."
  ],
  armas:[
    "Nunca ha empuñado arma (niño, clérigo, civil ajeno a la milicia).",
    "Porte básico de espada de gala o defensa instintiva, sin instrucción.",
    "Monta y esgrime lo elemental de joven caballero, sin campaña real.",
    "Academia o campaña menor; conoce el mando de compañía o un duelo formal.",
    "Oficial fogueado; ha visto fuego y sostiene tropa o guardia.",
    "Nivel adecuado: oficial competente de línea o guardia; domina táctica y duelo.",
    "Sobre la media: jefe de regimiento o brigadier probado en combate.",
    "Oficial general experimentado; dirige sitios, marchas y fronteras.",
    "Teniente general victorioso en grandes campañas.",
    "Mariscal de Francia de gran prestigio (Berwick).",
    "El mayor capitán vivo del reino, vencedor de batallas decisivas (Villars)."
  ],
  devocion:[
    "Irreligioso o impío abierto; ni siquiera finge las formas.",
    "Cumple lo mínimo por apariencia social (Orleans, Dubois, Richelieu, Charolais).",
    "Oye misa por costumbre de corte, sin lectura ni disciplina.",
    "Practicante regular de sacramentos y ayunos corrientes.",
    "Piedad sincera o austera; frecuenta sermones y dirección espiritual.",
    "Nivel adecuado: observancia sólida y respetada; conoce liturgia y doctrina común.",
    "Sobre la media: piedad ejemplar o militante (devoto, jansenista o jesuita activo).",
    "Predica, escribe o dirige conciencias con autoridad reconocida.",
    "Referente espiritual de una diócesis, orden o partido religioso.",
    "Piedad extrema que rige su vida y gobierno (Felipe V, Colbert de Montpellier).",
    "Autoridad espiritual venerada en todo el reino (Noailles, Soanen, Belsunce)."
  ],
  galanteria:[
    "Desabrido o apartado por voto/edad de todo comercio mundano (Linières).",
    "Grave, seco o torpe en salón; ajeno a los cumplidos de corte.",
    "Etiqueta fría y correcta, sin chispa ni atractivo social.",
    "Sostiene un cumplido, baila el minué y resulta agradable sin destacar.",
    "Soltura de salón, conversación amena y buena presencia.",
    "Nivel adecuado: cortesano pulido; domina el esprit, los madrigales y las veladas.",
    "Sobre la media: seductor o anfitriona brillante cuya compañía se disputa.",
    "Árbitro del gusto y del encanto en círculos selectos.",
    "Célebre en la corte por sus conquistas, ingenio y magnetismo.",
    "Figura mítica de la Regencia en salones y alcobas (Orleans, Prie, Parabère).",
    "El seductor/encantador legendario de su siglo (Richelieu)."
  ]
};
const INN=[["temperamento","Temperamento"],["salud","Salud"],["aspecto","Aspecto"],["intelecto","Intelecto"]];
const RAS=[["soc","Sociabilidad","Retraído","Gregario"],["hos","Hospitalidad","Frío","Anfitrión"],["tem","Templanza","Colérico","Imperturbable"],["com","Competitividad","Conformista","Debe ser el primero"],["amb","Ambición","Satisfecho","Insaciable"],["dis","Discreción","Indiscreto","Tumba"],["van","Vanidad","Modesto","Vanidoso"],["org","Orgullo de sangre","Llano","Obsesionado con el rango"],["cer","Ceremonia","Desenvuelto","Puntilloso"],["ren","Rencor","Olvida","Nunca perdona"],["gen","Generosidad","Avaro","Pródigo con otros"],["gas","Gasto","Austero","Derrochador"],["cre","Credulidad","Desconfiado","Crédulo"],["val","Valor","Cobarde","Temerario"],["pru","Prudencia","Impulsivo","Calculador"],["pie","Piedad","Libertino","Devoto"],["sen","Sensualidad","Casto","Voluptuoso"],["esp","Esprit","Torpe","Ingenioso"],["hum","Humor","Grave","Burlón"],["lea","Lealtad","Veleta","Fiel hasta caer"],["fra","Franqueza","Taimado","Sincero"],["cmp","Compasión","Cruel","Compasivo"],["ani","Ánimo","Melancólico","Optimista"],["lab","Laboriosidad","Indolente","Infatigable"],["cur","Curiosidad","Indiferente","Curioso"],["cst","Constancia","Voluble","Constante"],["cel","Celos","Confiado","Celoso"],["obe","Obediencia","Rebelde","Sumiso"]];
const CUAL=[["belleza","Belleza"],["constitucion","Constitución"],["fertilidad","Fertilidad"],["intelecto","Intelecto"],["memoria","Memoria"],["voz","Voz"],["oido","Oído musical"],["estatura","Estatura"],["marcas","Marcas"],["taras","Taras"]];
const nacAnio=c=>{const m=String(c.anio||"").match(/\d{4}/);return m?+m[0]:9999};
const ORD_KEY={riqueza:c=>+c.riqueza||0,edad:c=>-nacAnio(c),rango:c=>+c.rango||0};
const ORD_VAL={riqueza:c=>"Fortuna "+(c.riqueza??"?")+"/10",edad:c=>(c.edad||"?")+" años",rango:c=>c.estatus_familia||""};

/* ---------- Atributos v2 (datos/atributos.json) ----------
   Habilidad efectiva = base + Σ peso×(rasgo−neutro), modificador acotado a ±tope, resultado 0–10.
   Solo se muestra la efectiva; base y pesos son mecánica interna (REGLAS §0). */
let ATRIB=null;
function setAtributosData(a){ATRIB=a&&a.version===2?a:null}
function atribModificador(a,k){
  if(!ATRIB)return 0;
  const w=ATRIB.pesos?.[k]||{}, n=ATRIB.rasgo_neutro??3, t=ATRIB.tope_modificador??3;
  let m=0; for(const r in w){const v=a.rasgos?.[r]; if(v!=null)m+=w[r]*(v-n)}
  return Math.max(-t,Math.min(t,m));
}
function atribEfectiva(a,k){
  const b=a.habilidades_base?.[k]; if(b==null)return null;
  return Math.max(0,Math.min(10,b+atribModificador(a,k)));
}
function perfilV2El(c,body){
  const a=c.atributos, doc=a.doc||[];
  const hdl=el("dl",{});
  (ATRIB.habilidades||[]).forEach(h=>{
    const e=atribEfectiva(a,h.id); if(e==null)return;
    const n=Math.round(e);
    const w=el("div",{class:"bar"+(n>=6?" elite":""),"aria-label":h.nombre+": "+n+" de 10"});
    const fill=el("i"); fill.style.width=(e*10)+"%";
    w.append(fill,el("b",{},String(n)));
    if(doc.includes(h.id))w.append(docMark());
    hdl.append(el("dt",{title:h.desc||""},h.nombre),el("dd",{},w));
  });
  if(hdl.childElementCount)body.append(el("span",{class:"label"},"Habilidades (0–10)"),hdl);
  const rdl=el("dl",{});
  if(!c.caracter)(ATRIB.rasgos||[]).forEach(r=>{
    const v=+a.rasgos?.[r.id]; if(!v)return;
    dlPair(rdl,r.nombre,dotsEl(v,v<3?r.bajo:v>3?r.alto:"",doc.includes(r.id)));
  });
  if(rdl.childElementCount)body.append(el("span",{class:"label"},"Rasgos (1–5)"),rdl);
  /* Corporal va en «Cualidades innatas» en palabras; intelecto retirado (lo cubre la rejilla El oficio). */
}

/* ---------- Sistema cortesano (datos/caracter.json) ----------
   8 ejes en 4 rejillas 4×4 (−2, −1, +1, +2) + objetos. Los rasgos visibles son derivados. */
let CARACTER=null;
function setCaracterData(d){CARACTER=d&&d.version===1?d:null}
/* Tablas de rasgos (datos/rasgos.json); la pestaña que las muestra está en 29-rasgos.js */
let RASGOS=null;
function setRasgosData(d){RASGOS=d&&d.version===1?d:null}
function carValor(k,c){
  if(k.startsWith("obj:"))return c.objetos?.[k.slice(4)];
  return c.ejes?.[k];
}
function carCumple(v,want){
  if(v==null)return false;
  if(Array.isArray(want))return want.some(w=>carCumple(v,w));
  if(typeof want==="string")return v===Number(want);
  if(want===1)return v>0; if(want===-1)return v<0; return v===want;
}
function carDerivados(c){
  const out=[];
  (CARACTER.derivados||[]).forEach(d=>{
    const ks=Object.keys(d.cond||{});
    if(!ks.length||!ks.every(k=>carCumple(carValor(k,c),d.cond[k])))return;
    if(d.excluye&&Object.keys(d.excluye).some(k=>carCumple(carValor(k,c),d.excluye[k])))return;
    const ejes=ks.filter(k=>!k.startsWith("obj:"));
    const muy=d.fuerte_si?Object.keys(d.fuerte_si).every(k=>carCumple(carValor(k,c),d.fuerte_si[k])):ejes.length>0&&ejes.every(k=>Math.abs(carValor(k,c))===2)&&ks.every(k=>typeof d.cond[k]==="number"&&Math.abs(d.cond[k])!==2);
    out.push({id:d.id,nombre:(c.sexo==="F"&&d.nombre_f)||d.nombre,fuerte:muy,familia:CARACTER.familias?.[d.familia]?.nombre||"",desc:[d.desc,d.moderno?"Hoy: "+d.moderno:""].filter(Boolean).join(" · "),doc:(c.doc||[]).includes(d.id)});
  });
  const sust=new Set((CARACTER.derivados||[]).filter(d=>d.sustituye&&out.some(o=>o.id===d.id)).flatMap(d=>d.sustituye));
  for(let i=out.length-1;i>=0;i--)if(sust.has(out[i].id))out.splice(i,1);
  (c.objetos?.personas||[]).forEach(p=>{
    if(!p||p.v==null)return;
    const esp=(CARACTER.personas_especiales||[]).find(e=>e.tipo===p.tipo&&e.v===p.v&&Object.keys(e.cond||{}).every(k=>carCumple(carValor(k,c),e.cond[k])));
    const t=esp?esp.nombre:CARACTER.personas_tipos?.[p.tipo]?.[String(p.v)];
    if(t)out.push({id:"persona",nombre:t.replace("{n}",p.nombre||p.id||"?"),persona:p.id||null,doc:!!p.doc});
  });
  return out;
}
function carCasilla(v){return v==null?null:(v<0?v+2:v+1)} /* −2,−1,+1,+2(,+3) → 0..3(4) */
function carConEntrada(cond,c,e){
  return Object.keys(cond||{}).every(k=>k==="per"?(e?.pericia??-9)>=cond[k]:k==="v"?(e?.v??-9)>=cond[k]:carCumple(carValor(k,c),cond[k]));
}
function carEspecieTxt(e,c){
  const sp=(CARACTER.especies||[]).find(x=>x.id===e.especie); if(!sp)return null;
  const est=(sp.estilos||[]).find(x=>carConEntrada(x.cond,c,e));
  const g=e.pericia!=null?(CARACTER.pericia_grados||{})[String(e.pericia)]||"":"";
  return {txt:sp.nombre+(g?" "+g:"")+(est?" · "+est.nombre:""),obj:sp.objeto};
}
/* El mundo: el eje principal decide cuál de las cuatro variantes de la casilla es la suya */
function carVariante(r,eje){return (r.variantes||[]).find(v=>v.ejes.includes(eje))||null}
function carRejillaEl(r,c,et){
  const EJ=et?.ejes||CARACTER.ejes, ex=EJ.find(e=>e.id===r.x), ey=EJ.find(e=>e.id===r.y);
  const cx=carCasilla(c.ejes?.[r.x]), cy=carCasilla(c.ejes?.[r.y]);
  const g=el("div",{class:"car-grid",role:"img"}), R=r.casillas.length;
  g.style.gridTemplateRows="repeat("+R+",18px)";
  let nombre="", base=""; const va=carVariante(r,c.eje);
  for(let row=0;row<R;row++)for(let col=0;col<4;col++){
    const yIdx=R-1-row, on=cx===col&&cy===yIdx, n=((c.sexo==="F"&&r.casillas_f)||r.casillas)[row][col];
    const cls="car-cell"+(on?" on":"")+((row===0||row===R-1)&&(col===0||col===3)?" corner":(row>0&&row<R-1&&col>0&&col<3)?" inner":"");
    g.append(el("i",{class:cls,title:n}));
    if(on){const z=va?.casillas[row][col]; nombre=z?(c.sexo==="F"&&z.f||z.n):n; if(z)base=[va,z]}
  }
  g.setAttribute("aria-label",r.nombre+": "+(nombre||"sin dato"));
  /* Cuánto tiene de cada característica, en palabras y con su emoji */
  const gr=(e,v)=>{
    const n=v==null?-1:carCasilla(v), t=v==null?"sin dato":((c.sexo==="F"&&e.grados_f)||e.grados||[])[n]||"";
    const ef=v==null?"":((c.sexo==="F"&&e.efectos_f)||e.efectos||[])[n];
    return el("li",{},el("span",{class:"car-emo","aria-hidden":"true"},(e.emojis||[])[n]||"·"),el("span",{},e.nombre+": ",el("b",{},t),v==null?"":" ("+(v>0?"+":"−")+Math.abs(v)+")",ef?el("small",{class:"car-efecto-eje"},ef):null));
  };
  return el("div",{class:"car-rej"},
    el("div",{class:"car-fig"},el("div",{class:"car-box"},el("span",{class:"car-y"},ey.nombre),g),el("span",{class:"car-x"},ex.nombre)),
    el("div",{class:"car-txt"},
      el("small",{class:"car-tit"},r.nombre),
      el("strong",{class:"car-nom"+(nombre?"":" vacio")},nombre||"sin dato"),
      base?el("small",{class:"car-efecto-eje"},base[0].emoji+" "+base[0].nombre+". "+base[1].d):null,
      el("ul",{class:"car-grados"},gr(ex,c.ejes?.[r.x]),gr(ey,c.ejes?.[r.y])),
      c.explica?.[r.id]?el("p",{class:"car-exp"},c.explica[r.id]):null,
      et?null:carRasgosEl(c,r.id)));
}
const CAR_RASGO={cu:["🟢","Cualidad"],am:["🟡","Ambigua"],de:["🔴","Defecto"]};
const CAR_SIG={"2":"++","1":"+","0":"±","-1":"−","-2":"−−"};
const CAR_ROL={axial:"Axial",favor:"A favor",contra:"Contrapeso"};
function carObjNombre(o,v2){return (v2&&o.nombre_v2)||o.nombre}
/* Vicio es un solo objeto con una rama por persona (caracter.ramas.vicio = "juego"): la clave del nombre
   de la casilla se cambia por esa rama, o por «su vicio» si no tiene. */
function carRama(txt,objeto,rama){
  const o=(CARACTER.objetos||[]).find(x=>x.id===objeto); if(!o?.clave)return txt;
  const v=(o.ramas||[]).find(x=>x.id===rama)?.txt||o.generico;
  return txt.replaceAll(o.clave,v).replace(/(^| )de el /g,"$1del ").replace(/(^| )a el /g,"$1al ");
}
/* Tres rasgos por rejilla, junto a su cuadrícula. El rasgo es quién es (nombre de su casilla): el axial
   (su eje), el más favorable y el contrapeso (ambiguo o negativo). Nada de esto se escribe en el personaje:
   se consulta en RASGOS con sus grados y pasiones; él solo dice qué objetos lo favorecen y cuáles lo compensan. */
const CAR_ELIGE={ /* [campo de la casilla, color] por orden de preferencia; 1 = propios, 2 = del nivel */
  axial:[[2,"cu"],[2,"am"],[2,"de"],[1,"cu"],[1,"am"],[1,"de"]],
  favor:[[1,"cu"],[2,"cu"],[1,"am"],[2,"am"]],
  contra:[[1,"de"],[2,"de"],[1,"am"],[2,"am"]]};
function carRasgos(k,rejilla){
  const g=(CARACTER.rejillas||[]).find(r=>r.id===rejilla), T=RASGOS?.casillas?.[rejilla]; if(!g||!T||!k.eje)return [];
  const c=carCasilla(k.ejes?.[g.x]), f=carCasilla(k.ejes?.[g.y]); if(c==null||f==null)return [];
  const q=k.compensa?.[rejilla]||{}, F=k.sexo==="F";
  return [["axial",k.eje],["favor",q.favor],["contra",q.contra]].map(([rol,o])=>{
    const z=T[o]?.[k.objetos?.[o]]?.[f*4+c]; if(!z)return null;
    let e=null;
    for(const [campo,color] of CAR_ELIGE[rol]){e=z[campo].map(i=>RASGOS.efectos[i]).find(x=>x[0]===color);if(e)break}
    return {rol,objeto:o,n:carRama(F&&z[3]||z[0],o,k.ramas?.[o]),efecto:e?{c:e[0],n:e[1],d:F&&e[3]||e[2]}:null};
  }).filter(Boolean);
}
function carRasgosEl(k,rejilla){
  const rs=carRasgos(k,rejilla); if(!rs.length)return null;
  const u=el("ul",{class:"car-rasgos"});
  rs.forEach(r=>{
    const e=r.efecto, m=CAR_RASGO[e?.c]||["",""], o=(CARACTER.objetos||[]).find(x=>x.id===r.objeto), v=k.objetos?.[r.objeto];
    u.append(el("li",{class:r.rol==="axial"?"axial":null},
      el("span",{class:"car-emo","aria-hidden":"true"},o?.emojis?.[v]||"·"),
      el("span",{},
        el("b",{},r.n),
        el("small",{class:"car-rol"},CAR_ROL[r.rol]+(o?" · "+carObjNombre(o,true)+" "+(CAR_SIG[v]||""):"")),
        e?el("small",{class:"car-efecto"},el("span",{role:"img","aria-label":m[1],title:m[1]},m[0])," "+e.n+": "+e.d+"."):null)));
  });
  return u;
}
/* Sistema 2: las pasiones */
function carPasionesEl(k,body){
  const obj=(CARACTER.objetos||[]), ul=el("ul",{class:"car-pasiones"});
  obj.map(o=>[o,k.objetos?.[o.id]]).filter(x=>x[1]!=null).sort((a,b)=>(b[0].id===k.eje)-(a[0].id===k.eje)||b[1]-a[1]).forEach(([o,v])=>{
    const sig=CAR_SIG[v], rama=(o.ramas||[]).find(x=>x.id===k.ramas?.[o.id])?.nombre;
    ul.append(el("li",{class:o.id===k.eje?"eje":null,title:o.desc||""},el("span",{class:"car-emo","aria-hidden":"true"},o.emojis?.[v]||"·"),el("b",{},carObjNombre(o,true)+(rama?" ("+rama.toLowerCase()+")":"")),el("span",{},sig+" "+((CARACTER.interes_v2||{})[v]||""))));
  });
  body.append(el("span",{class:"label"},"Pasiones"),ul);
}
/* Niñez: rejillas y objetos de cada etapa ya vivida (caracter.etapas.{infancia|escuela}) */
function carEtapasEl(c,body){
  const k0=c.caracter, hoy=k0.etapa;
  body.append(el("span",{class:"label"},"Carácter en formación"));
  (CARACTER.etapas||[]).forEach(et=>{
    const v=k0.etapas?.[et.id]; if(!v)return;
    const k={ejes:v.ejes||{},sexo:c.sexo};
    body.append(el("p",{class:"car-eje"},el("b",{},et.nombre),", "+et.edades+(et.id===hoy?" · etapa actual":"")));
    body.append(el("div",{class:"car-rejillas"},...et.rejillas.map(r=>carRejillaEl(r,k,et))));
    const ul=el("ul",{class:"car-pasiones"});
    et.objetos.map(o=>[o,v.objetos?.[o.id]]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]).forEach(([o,n])=>
      ul.append(el("li",{title:o.desc+(o.pasa?". Pasa: "+o.pasa:"")},el("span",{class:"car-emo","aria-hidden":"true"},o.emoji),el("b",{},o.nombre),el("span",{},CAR_SIG[n]+" "+((CARACTER.interes_v2||{})[n]||"")))));
    body.append(ul);
  });
  return true;
}
function caracterEl(c,body){
  const k0=c.caracter; if(!k0||!CARACTER)return false;
  if(k0.etapa&&k0.etapa!=="adulto")return carEtapasEl(c,body);
  const k={...k0,ejes:{...k0.ejes},sexo:c.sexo}, v2=k0.sistema===2;
  if(k.ejes.pericia==null&&k0.oficios?.length&&k0.oficios[0].pericia!=null)k.ejes.pericia=k0.oficios[0].pericia;
  body.append(el("span",{class:"label"},"Carácter"));
  const eje=k0.eje&&(CARACTER.objetos||[]).find(o=>o.id===k0.eje);
  if(eje)body.append(el("p",{class:"car-eje"},el("span",{class:"car-emo","aria-hidden":"true"},eje.emojis?.[v2?k0.objetos?.[eje.id]??1:2]||""),el("span",{},"Eje principal: ",el("b",{},carObjNombre(eje,true)))));
  body.append(el("div",{class:"car-rejillas"},...CARACTER.rejillas.map(r=>carRejillaEl(r,k))));
  if(v2&&RASGOS)body.append(el("p",{class:"note car-ley"},"Efecto de cada rasgo: 🟢 cualidad · 🟡 ambiguo · 🔴 defecto"));
  if(v2)carPasionesEl(k,body);
  const ds=v2?[]:carDerivados(k);
  if(ds.length){
    const chips=el("div",{class:"car-chips"});
    ds.forEach(d=>{const ch=el("span",{class:"car-chip"+(d.persona!==undefined?" persona":"")+(d.fuerte?" fuerte":""),title:[d.fuerte?"Intenso":"",d.familia?"Familia: "+d.familia:"",d.desc||""].filter(Boolean).join(" · ")},d.nombre);if(d.doc)ch.append(docMark());chips.append(ch)});
    body.append(el("span",{class:"label"},"Rasgos"),chips);
  }
  /* Objetos en palabras: interés y, si tiene oficio en ese objeto, su pericia */
  const odl=el("dl",{});
  (v2?[]:CARACTER.objetos||[]).filter(o=>!o.solo_v2).forEach(o=>{
    const v=k0.objetos?.[o.id];
    const ofo=(k0.oficios||[]).concat(k0.vicios||[]).filter(e=>(CARACTER.especies||[]).find(x=>x.id===e.especie)?.objeto===o.id&&e.pericia!=null);
    const best=ofo.sort((a,b)=>b.pericia-a.pericia)[0];
    const parts=[v==null?"indiferente":(CARACTER.interes_grados||{})[String(v)]||String(v)];
    if(best)parts.push((CARACTER.pericia_grados||{})[String(best.pericia)]||"");
    const d=el("span",{title:o.desc||""},parts.filter(Boolean).join(" · "));
    if(v==null&&!best)d.className="car-muted";
    odl.append(el("dt",{title:o.desc||""},o.nombre),el("dd",{},d));
  });
  const vin=(k0.objetos?.personas||[]).filter(p=>p&&p.nombre);
  if(vin.length)odl.append(el("dt",{},"Vínculos"),el("dd",{},vin.map(p=>((CARACTER.personas_tipos?.[p.tipo]?.[String(p.v)])||"{n}").replace("{n}",p.nombre)+" ("+p.tipo+")").join(" · ")));
  if(odl.childElementCount)body.append(el("span",{class:"label"},v2?"Personas":"Objetos"),odl);
  const ofs=(k0.oficios||[]).map(e=>carEspecieTxt(e,k)).filter(Boolean);
  if(ofs.length){
    const ch=el("div",{class:"car-chips"});
    ofs.slice(0,3).forEach((o,i)=>ch.append(el("span",{class:"car-chip oficio"+(i===0?" fuerte":""),title:i===0?"Oficio principal":""},o.txt)));
    if(ofs.length>3)ch.append(el("span",{class:"car-chip",title:ofs.slice(3).map(o=>o.txt).join(" · ")},"+"+(ofs.length-3)));
    body.append(el("span",{class:"label"},"Oficio"),ch);
  }
  const vis=(k0.vicios||[]).filter(e=>e.v>0).map(e=>carEspecieTxt(e,k)).filter(Boolean);
  if(vis.length){
    const ch=el("div",{class:"car-chips"});
    vis.forEach(o=>ch.append(el("span",{class:"car-chip vicio"},o.txt)));
    body.append(el("span",{class:"label"},"Vicios"),ch);
  }
  return true;
}

/* Palabras en lugar de puntos y barras (Perfil) */
const CUAL_PAL={belleza:["ninguna","escasa","corriente","notable","extraordinaria"],constitucion:["débil","frágil","regular","robusta","férrea"],
  fertilidad:["nula","baja","media","alta","muy alta"],voz:["pobre","débil","correcta","buena","excepcional"],_:["muy pobre","pobre","normal","buena","excelente"]};
const NIVEL_PAL={idiomas:["nociones","básico","competente","fluido","perfecto"],talentos:["escaso","discreto","notable","brillante","excepcional"],
  aficiones:["ocasional","frecuente","asidua","apasionada","absorbente"]};
function nivelPalabra(k,v){const n=+v||0;return (NIVEL_PAL[k]||NIVEL_PAL.talentos)[Math.max(0,Math.min(4,Math.ceil(n/2)-1))]}
function perfilCorporalPalabras(c,dl){
  const a=c.atributos||{}, vals=a.corporal||{}, notas=a.corporal_notas||{}, doc=a.doc||[];
  (ATRIB?.corporal||[]).forEach(x=>{
    const v=+vals[x.id]; if(!v)return;
    const t=notas[x.id]||(x.id==="cara"?CUAL_PAL.belleza:CUAL_PAL._)[Math.max(1,Math.min(5,v))-1];
    dlPair(dl,x.nombre,el("span",{},t,doc.includes(x.id)?docMark():null));
  });
}
/* Marca de dato documentado: ✅ como en el resto del juego (la clase "doc" es la de los papeles del escritorio). */
function docMark(){return el("span",{class:"conf-ok doc-mark",title:"Documentado en fuentes","aria-label":"Documentado en fuentes"},"✅")}
function dotsEl(v,word,doc){
  const w=el("div",{class:"dots","aria-label":v+" de 5"+(word?", "+word:"")});
  for(let i=1;i<=5;i++)w.append(el("i",{class:i<=v?"on":null}));
  if(word)w.append(el("span",{},word));
  if(doc)w.append(docMark());
  return w;
}
function nivelBarEl(x){
  const w=el("div",{class:"bar"+(x.v>=6?" elite":""),"aria-label":x.n+": "+x.v+" de 10"});
  const fill=el("i"); fill.style.width=(x.v*10)+"%";
  w.append(fill,el("b",{},String(x.v)));
  if(x.doc)w.append(docMark());
  return w;
}
function dlPair(dl,k,v){
  if(v==null||v===""||v==="—")return;
  dl.append(el("dt",{},k),el("dd",{},v instanceof Node?v:String(v)));
}

/* ---------- Guía de habilidades (0–10) ---------- */
function renderGuiaHab(){
  const tabs=$("#guia-tabs"), list=$("#guia-list"); if(!tabs||!list)return;
  tabs.innerHTML="";
  HAB.forEach(([k,l])=>tabs.append(el("button",{type:"button",class:"chip","aria-pressed":String(k===guiaHab),onclick:()=>{guiaHab=k;renderGuiaHab()}},l)));
  list.innerHTML="";
  (HAB_ESCALA[guiaHab]||[]).forEach((txt,n)=>list.append(el("li",{class:n>=6?"elite":null},el("b",{},String(n)),el("span",{},txt))));
}
function abrirGuiaHab(k){if(k)guiaHab=k;renderGuiaHab();$("#guia-modal").hidden=false;$("#guia-close").focus()}
function cerrarGuiaHab(){const m=$("#guia-modal");if(m)m.hidden=true}

/* ---------- Subpestañas de Personajes (solo Mundo) ---------- */
function setPerSubVista(v){
  perSubVista=v;
  if($("#vista-per"))$("#vista-per").hidden=v!=="per";
  if($("#vista-casas"))$("#vista-casas").hidden=v!=="cas";
  if($("#vista-simbolos"))$("#vista-simbolos").hidden=v!=="sim";
  if($("#vista-otros"))$("#vista-otros").hidden=v!=="otros";
  if($("#vista-rasgos"))$("#vista-rasgos").hidden=v!=="ras";
  $("#sub-ras")?.setAttribute("aria-selected",String(v==="ras"));
  if(v==="ras"&&typeof renderRasgos==="function")renderRasgos();
  $("#sub-per")?.setAttribute("aria-selected",String(v==="per"));
  $("#sub-cas")?.setAttribute("aria-selected",String(v==="cas"));
  $("#sub-sim")?.setAttribute("aria-selected",String(v==="sim"));
  $("#sub-otros")?.setAttribute("aria-selected",String(v==="otros"));
  if(v==="per")drawFaces();
  if(v==="cas")renderCasas();
  if(v==="sim")renderSimbolos();
  if(v==="otros")renderOtrosPersonajes();
}

function renderOtrosPersonajes(){
  const list=$("#otros-lista");
  const query=normTxt($("#otros-q").value).trim();
  const records=Object.entries(LINAJE.referencias).filter(([,r])=>r.fuera_de_corte);
  const casaNom=cid=>cid&&typeof Heraldica!=="undefined"?Heraldica.nombre(cid):"";
  const visible=records.filter(([,r])=>!query||normTxt([r.nombre,...(r.variantes||[]),r.origen,r.nota,r.nacimiento,r.muerte,casaNom(r.casa_id)].join(" ")).includes(query));
  visible.sort((a,b)=>a[1].nombre.localeCompare(b[1].nombre,"es"));
  $("#otros-count").textContent=`${visible.length} de ${records.length} personajes`;
  list.replaceChildren(...visible.map(([id,r])=>{
    const hasEsc=r.casa_id&&typeof Heraldica!=="undefined"&&Heraldica.get(r.casa_id);
    const esc=hasEsc?Heraldica.escudoEl(r.casa_id,{size:36,rol:r.nombre}):null;
    const fechas=r.nacimiento&&r.muerte?`${r.nacimiento}–${r.muerte} †`:r.muerte?`† ${r.muerte}`:r.nacimiento?`n. ${r.nacimiento}`:"";
    const sub=[fechas,r.origen].filter(Boolean).join(" · ");
    return el("button",{type:"button",class:"kin otro-personaje"+(r.muerte?" dead":""),onclick:()=>openFichaOtro(id)},
      esc||"",
      el("span",{class:"otro-meta"},el("strong",{},r.nombre),sub?el("small",{},sub):null));
  }));
  if(!visible.length)list.append(el("p",{class:"note"},query?"Nadie coincide con la búsqueda.":"Aún no hay otros personajes registrados."));
}

function openFichaOtro(id){
  const record=LINAJE.referencias[id];
  if(!record?.fuera_de_corte)return;
  fichaIr(()=>{
    const f=$("#ficha"), dl=el("dl");
    dlPair(dl,"También citado como",record.variantes?.join(", "));
    dlPair(dl,"Origen",record.origen);
    dlPair(dl,"Nacimiento",record.nacimiento);
    dlPair(dl,"Fallecimiento",record.muerte);
    dlPair(dl,"Confianza histórica",record.conf);
    f.replaceChildren(fichaNavBar(),el("span",{class:"label"},"Otros personajes"),el("h2",{},record.nombre));
    const casaObj=record.casa_id&&typeof Heraldica!=="undefined"?Heraldica.get(record.casa_id):null;
    if(casaObj){
      const chip=el("button",{type:"button",class:"kin casa-chip otro-casa",onclick:()=>openFichaCasa(casaObj.id)},
        Heraldica.escudoEl(casaObj.id,{size:30,rol:casaObj.nombre}),
        el("span",{class:"otro-casa-txt"},el("small",{},"Casa"),el("strong",{},casaObj.nombre)));
      f.append(chip);
    }
    if(dl.childElementCount)f.append(dl);
    if(record.nota)f.append(el("p",{},record.nota));
    const [father,mother]=parentsOf(id);
    const family=[father?kin(father,"Padre"):null,mother?kin(mother,"Madre"):null,...childrenOf(id).map(child=>kin(child,"Hijo/a"))].filter(Boolean);
    if(family.length)f.append(el("span",{class:"label"},"Familia"),el("div",{class:"kgrid"},...family));
    const sources=(record.fuentes||[]).filter(({url})=>/^https:\/\//i.test(url));
    if(sources.length)f.append(el("span",{class:"label"},"Fuentes"),el("ul",{class:"ficha-list"},...sources.map(({url,nombre})=>
      el("li",{},el("a",{href:url,target:"_blank",rel:"noopener noreferrer"},nombre)))));
    f.hidden=false;
    f.querySelector(".x")?.focus();
  });
}

/* ---------- Filtros y vista de Casas ---------- */
function renderCasaFiltros(){
  if(typeof Heraldica!=="undefined"&&LIBRO)Heraldica.poblarSelect($("#f-casa"),LIBRO,"Toda casa");
  const cc=$("#ccat"), ce=$("#cest");
  if(cc&&cc.options.length<=1&&typeof Heraldica!=="undefined")Object.entries(Heraldica.CATEGORIAS).forEach(([k,v])=>cc.append(el("option",{value:k},v)));
  if(ce&&ce.options.length<=1&&typeof Heraldica!=="undefined")Object.entries(Heraldica.ESTADOS).forEach(([k,v])=>ce.append(el("option",{value:k},v)));
}
function setCasaMsg(txt,statusEl){
  if($("#cmsg"))$("#cmsg").textContent=txt;
  if(statusEl)statusEl.textContent=txt;
}
async function subirEscudoCasa(id,f,statusEl){
  if(!f)return;
  try{
    const img=await Heraldica.procesarArchivo(f);
    if(OWNER&&(db||GH?.tiene())){
      setCasaMsg("Subiendo escudo de "+id+"…",statusEl);
      await (db||GH).doc("escudos/"+id).set({img});
      delete ESCUDOS_LOCAL[id]; ESCUDOS_IMG[id]=img;
      Heraldica.setEscudoPropio(id,img);
      setCasaMsg("Escudo de "+id+" guardado.",statusEl);
    }else{
      ESCUDOS_LOCAL[id]=img;
      Heraldica.setEscudoPropio(id,img);
      setCasaMsg("Vista previa local para "+id+" (sin llave activa: se perderá al recargar).",statusEl);
    }
    renderCasas(); drawFaces(); refrescarFichaCasa();
  }catch(err){setCasaMsg("No se pudo procesar: "+(err&&err.message||err),statusEl)}
}
async function quitarEscudoCasa(id,statusEl){
  try{
    if(ESCUDOS_LOCAL[id]&&!(OWNER&&ESCUDOS_IMG[id])){
      delete ESCUDOS_LOCAL[id];
    }else{
      setCasaMsg("Quitando escudo de "+id+"…",statusEl);
      await (db||GH).doc("escudos/"+id).delete();
      delete ESCUDOS_IMG[id]; delete ESCUDOS_LOCAL[id];
    }
    Heraldica.setEscudoPropio(id,null);
    setCasaMsg("Escudo propio de "+id+" quitado.",statusEl);
    renderCasas(); drawFaces(); refrescarFichaCasa();
  }catch(err){setCasaMsg("No se pudo quitar: "+(err&&err.message||err),statusEl)}
}
function renderCasas(){
  const wrap=$("#cas-wrap"); if(!wrap)return; wrap.innerHTML="";
  if($("#cas-gh-st"))$("#cas-gh-st").textContent=db?"Conectado con Claude.":OWNER?"Llave de GitHub activa: los escudos se guardan en el repositorio.":"Sin llave activa: solo consulta y vista previa local.";
  if(typeof Heraldica==="undefined"){wrap.append(el("p",{class:"note"},"Cargando catálogo de casas…"));return}
  const all=Heraldica.all(), chars=LIBRO||[];
  if(!all.length){$("#ccount").textContent="";wrap.append(el("p",{class:"note"},"Cargando catálogo de casas…"));return}
  const q=normTxt($("#qc")?.value||"").trim(), ccat=$("#ccat")?.value||"", cest=$("#cest")?.value||"";
  const vis=all.filter(c=>(!ccat||c.categoria===ccat)&&(!cest||Heraldica.estadoEfectivo(c)===cest)&&(!q||normTxt([c.nombre,c.id,c.rama_de||"",c.blason||"",c.fuente||""].join(" ")).includes(q)));
  $("#ccount").textContent=`${vis.length} de ${all.length} casas`;
  const ordenCat=["real","principe_extranjero","noble_alta","noble_espada","toga","finanzas","servicio_ennoblecido","extranjera","plebeya"];
  ordenCat.forEach(cat=>{
    const items=vis.filter(c=>c.categoria===cat).sort((a,b)=>{
      const ga=Heraldica.personajesDeCasa(a.id,chars).todos.length, gb=Heraldica.personajesDeCasa(b.id,chars).todos.length;
      return gb-ga||a.nombre.localeCompare(b.nombre,"es");
    });
    if(!items.length)return;
    const grid=el("div",{class:"casa-grid"});
    items.forEach(cas=>{
      const g=Heraldica.personajesDeCasa(cas.id,chars), partes=[];
      if(g.pat.length)partes.push(g.pat.length+" pat.");
      if(g.mat.length)partes.push(g.mat.length+" mat.");
      if(g.ali.length)partes.push(g.ali.length+" al.");
      const est=Heraldica.estadoEfectivo(cas);
      const sub=(partes.length?partes.join(" · "):"0 vínculos")+" · "+(Heraldica.ESTADOS[est]||est);
      const tienePropio=Heraldica.tieneEscudoPropio(cas.id);
      const inp=el("input",{type:"file",accept:".svg,.png,image/svg+xml,image/png",hidden:""});
      inp.onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)subirEscudoCasa(cas.id,f)};
      const openBtn=el("button",{type:"button",class:"casa-open",onclick:()=>openFichaCasa(cas.id)},
        el("div",{class:"casa-emblema"},Heraldica.escudoEl(cas.id,{size:78})),
        el("div",{class:"casa-card-meta"},el("span",{class:"casa-card-nom"},cas.nombre),el("span",{class:"casa-card-sub"},sub)));
      const acts=el("div",{class:"casa-acts"},
        el("button",{type:"button",class:"btn sm",onclick:()=>inp.click()},tienePropio?"Cambiar escudo":"Subir escudo"));
      if(ESCUDOS_LOCAL[cas.id]||(OWNER&&ESCUDOS_IMG[cas.id])){
        acts.append(el("button",{type:"button",class:"btn sm danger",onclick:()=>quitarEscudoCasa(cas.id)},"Quitar"));
      }
      grid.append(el("div",{class:"casa-card"},openBtn,inp,acts));
    });
    wrap.append(el("div",{class:"rama"},el("h3",{},(Heraldica.CATEGORIAS[cat]||cat)+" ",el("span",{class:"note"},items.length+" casas")),grid));
  });
  if(!vis.length)wrap.append(el("p",{class:"note"},"Ninguna casa coincide con el filtro."));
}

function openFichaCasa(cid,reset=false){
  if(typeof Heraldica==="undefined")return;
  const cas=Heraldica.get(cid); if(!cas)return;
  fichaIr(()=>{
    const f=$("#ficha"); f.innerHTML="";
    const chars=esPartida()?(LIBRO||[]).filter(caraConocida):(LIBRO||[]);
    const subCat=Heraldica.CATEGORIAS[cas.categoria]||cas.categoria||"Casa";
    const metaTop=subCat+(cas.rama_de?" · "+Heraldica.ramaNombre(cas.rama_de):"");
    const estEf=Heraldica.estadoEfectivo(cas);
    const dl=el("dl",{});
    if(cas.blason)dlPair(dl,"Blasonamiento",el("p",{class:"casa-blason"},cas.blason));
    dlPair(dl,"Estado del escudo",Heraldica.ESTADOS[estEf]||estEf||"");
    if(cas.escudo_estado==="plebeya_generico"&&cas.plebeya_diseno){
      const PAT_LAB={partido_horizontal:"partido horizontal",partido_vertical:"partido vertical",grid_2x2:"grid 2×2",rayas_horizontales:"rayas horizontales",rayas_verticales:"rayas verticales",moteado:"moteado",grid_2x2_tricolor:"grid 2×2 (dos oscuros)",tres_bandas:"tres bandas"};
      dlPair(dl,"Diseño",PAT_LAB[cas.plebeya_diseno.patron]||cas.plebeya_diseno.patron.replace(/_/g," "));
      if(cas.plebeya_diseno.lectura)dlPair(dl,"Lectura del emblema",cas.plebeya_diseno.lectura);
    }
    dlPair(dl,"Fuente",cas.fuente);

    const fichaMsg=el("div",{class:"status","aria-live":"polite"});
    if(ESCUDOS_LOCAL[cas.id]&&!(OWNER&&ESCUDOS_IMG[cas.id])){
      fichaMsg.textContent="Vista previa local (sin llave activa: se perderá al recargar).";
    }
    const tienePropio=Heraldica.tieneEscudoPropio(cas.id);
    const inp=el("input",{type:"file",accept:".svg,.png,image/svg+xml,image/png",hidden:""});
    inp.onchange=e=>{const file=e.target.files[0];e.target.value="";if(file)subirEscudoCasa(cas.id,file,fichaMsg)};

    f.append(
      fichaNavBar(),
      el("span",{class:"label"},metaTop),
      el("div",{class:"sim-ficha-cabecera"},Heraldica.escudoEl(cas.id,{size:78}),
        el("div",{},el("h2",{},cas.nombre),
          el("div",{class:"row"},
            typeof confBadgeEl==="function"?confBadgeEl(cas.confianza):null,
            !esPartida()?el("button",{type:"button",class:"btn sm",onclick:()=>{fichaCerrar();$("#f-casa").value=cas.id;setPerSubVista("per")}},"Filtrar en Personajes →"):null,
            inp,
            el("button",{type:"button",class:"btn sm",onclick:()=>inp.click()},tienePropio?"Cambiar escudo (SVG/PNG)":"Subir escudo (SVG/PNG)"),
            (ESCUDOS_LOCAL[cas.id]||(OWNER&&ESCUDOS_IMG[cas.id]))?el("button",{type:"button",class:"btn sm danger",onclick:()=>quitarEscudoCasa(cas.id,fichaMsg)},"Quitar escudo propio"):null))),
      fichaMsg,
      el("div",{class:"rule"}),
      dl
    );

    if(cas.rama_de){
      const hermanas=Heraldica.all().filter(x=>x.rama_de===cas.rama_de&&x.id!==cas.id);
      if(hermanas.length){
        f.append(el("span",{class:"label"},"Otras ramas del tronco ("+Heraldica.ramaNombre(cas.rama_de)+")"),
          el("div",{class:"jer-subs"},...hermanas.map(h=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaCasa(h.id)},h.nombre))));
      }
    }

    const grupos=Heraldica.personajesDeCasa(cas.id,chars);
    const secGrupo=(tit,lista)=>{
      if(!lista.length)return;
      const g=el("div",{class:"sim-personas"});
      lista.forEach(p=>g.append(el("button",{type:"button",class:"plate",onclick:()=>openFichaL(p)},plateFaceEl(p,!esPartida()),el("span",{class:"nm"},p.nombre_nac||p.nombre))));
      f.append(el("span",{class:"label"},tit+" ("+lista.length+")"),g);
    };
    if(!grupos.todos.length)f.append(el("p",{class:"note"},esPartida()?"Aún no conoces a nadie de esta casa.":"Ningún personaje cargado está vinculado todavía a esta casa."));
    else{secGrupo("Casa paterna / nacimiento",grupos.pat);secGrupo("Línea materna",grupos.mat);secGrupo("Alianza marital",grupos.ali)}

    if(!esPartida()&&typeof TITULOS!=="undefined"&&TITULOS.length){
      const patIds=new Set();
      grupos.pat.forEach(p=>{patIds.add(p.id);if(p.escritorio_id)patIds.add(p.escritorio_id)});
      const nomLow=cas.nombre.toLowerCase();
      const ts=TITULOS.filter(t=>(t.titular_id&&patIds.has(t.titular_id))||(t.casa&&t.casa.toLowerCase().includes(nomLow)));
      if(ts.length){
        f.append(el("span",{class:"label"},"Títulos vinculados ("+ts.length+")"),
          el("div",{class:"jer-subs"},...ts.map(t=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaTitulo(t.id)},t.nombre))));
      }
    }
    f.hidden=false; f.querySelector(".x")?.focus();
  },reset);
}

/* ---------- Símbolos: catálogo y ficha ---------- */
function simIcoEl(id){
  const s=(SIMBOLOS||[]).find(x=>x.id===id)||{id,nombre:id,desc:""};
  const sp=el("span",{class:"sim-ico",title:s.desc?s.nombre+" — "+s.desc:s.nombre});
  const imgSrc=SIM_LOCAL[id]||SIM_IMG[id];
  if(imgSrc)sp.append(el("img",{src:imgSrc,alt:s.nombre}));
  else{const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.innerHTML=s.svg||"<circle cx='12' cy='12' r='6'/>";sp.append(svg)}
  return sp;
}
/* Símbolos y escudos de origen en la ficha: columna vertical a la derecha de la foto. */
function simColumnaFichaEl(c){
  const ids=simbolosDe(c), par=esPartida();
  const orig=[];
  if(typeof renderEscudoHeraldicoEl==="function"){
    const pop=c.ciudad_nacimiento_id&&typeof getPoblacion==="function"?getPoblacion(c.ciudad_nacimiento_id):null;
    if(pop){
      const tit="Ciudad de nacimiento: "+pop.nombre;
      const ico=renderEscudoHeraldicoEl("poblaciones",pop.id,36);
      orig.push(par?el("span",{class:"ficha-sim-btn ficha-esc-col-btn",title:tit},ico)
        :el("button",{type:"button",class:"ficha-sim-btn ficha-esc-col-btn",title:tit,"aria-label":tit,onclick:()=>openFichaPoblacion(pop.id)},ico));
    }
    (Array.isArray(c.nacionalidades)?c.nacionalidades:[]).forEach(n=>{
      const info=n?.id&&typeof getNacionalidad==="function"?getNacionalidad(n.id):null;
      if(!info)return;
      const tit="Nacionalidad: "+info.nombre+(n.rol==="naturalizado"?" (naturalizado)":"");
      const ico=renderEscudoHeraldicoEl("coronas",n.id,36);
      orig.push(par?el("span",{class:"ficha-sim-btn ficha-esc-col-btn",title:tit},ico)
        :el("button",{type:"button",class:"ficha-sim-btn ficha-esc-col-btn",title:tit,"aria-label":tit,onclick:()=>openFichaNacionalidad(n.id)},ico));
    });
  }
  if(!orig.length&&!ids.length)return null;
  const total=orig.length+ids.length;
  const w=el("div",{class:"ficha-sims-col","data-n":String(Math.min(total,10)),"aria-label":"Origen y símbolos"});
  orig.forEach(x=>w.append(x));
  if(orig.length&&ids.length)w.append(el("span",{class:"ficha-sims-sep","aria-hidden":"true"}));
  ids.forEach(id=>{
    const s=(SIMBOLOS||[]).find(x=>x.id===id)||{id,nombre:id};
    w.append(par?el("span",{class:"ficha-sim-btn"},simIcoEl(id))
      :el("button",{type:"button",class:"ficha-sim-btn","aria-label":s.nombre,onclick:()=>openFichaSimbolo(id)},simIcoEl(id)));
  });
  return w;
}
function achicarSimboloImg(f){return new Promise((ok,ko)=>{const u=URL.createObjectURL(f),i=new Image();
  i.onload=()=>{const n=Math.max(i.naturalWidth,i.naturalHeight),c=document.createElement("canvas");c.width=c.height=256;
    const x=c.getContext("2d"),w=i.naturalWidth/n*256,h=i.naturalHeight/n*256;
    x.drawImage(i,(256-w)/2,(256-h)/2,w,h);URL.revokeObjectURL(u);ok(c.toDataURL("image/png"))};
  i.onerror=()=>{URL.revokeObjectURL(u);ko(new Error("No se pudo leer la imagen"))};i.src=u})}
async function subirSimboloImg(id,f){
  if(!f)return;
  if(!/^image\//.test(f.type)){$("#smsg").textContent="Ese archivo no es una imagen.";return}
  if(f.size>10*1024*1024){$("#smsg").textContent="La imagen pesa demasiado.";return}
  try{
    const img=await achicarSimboloImg(f);
    if(OWNER&&(db||GH?.tiene())){
      $("#smsg").textContent="Subiendo símbolo "+id+"…";
      await (db||GH).doc("simbolos/"+id).set({img});
      delete SIM_LOCAL[id]; SIM_IMG[id]=img;
      $("#smsg").textContent="Símbolo "+id+" guardado.";
    } else {
      SIM_LOCAL[id]=img;
      $("#smsg").textContent="Vista previa local para "+id+" (sin llave activa: se perderá al recargar).";
    }
    renderSimbolos(); drawFaces();
  }catch(err){$("#smsg").textContent="No se pudo procesar: "+(err&&err.message||err)}
}
function renderSimbolos(){
  const wrap=$("#sim-wrap"); if(!wrap)return; wrap.innerHTML="";
  if($("#sim-gh-st"))$("#sim-gh-st").textContent=db?"Conectado con Claude.":OWNER?"Llave de GitHub activa: los cambios se guardan en el repositorio.":"Sin llave activa: solo consulta y vista previa local.";
  if(!(SIMBOLOS||[]).length){wrap.append(el("p",{class:"note"},"No hay símbolos cargados."));return}
  const grupos=[...new Set(SIMBOLOS.map(s=>s.grupo||"Otros"))];
  grupos.forEach(g=>{
    const grid=el("div",{class:"sim-grid"});
    SIMBOLOS.filter(s=>(s.grupo||"Otros")===g).forEach(s=>{
      const cur=SIM_LOCAL[s.id]||SIM_IMG[s.id];
      const inp=el("input",{type:"file",accept:"image/*",hidden:""});
      inp.onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)subirSimboloImg(s.id,f)};
      const box=el("span",{class:"sim-box","aria-hidden":"true"},cur?el("img",{src:cur,alt:s.nombre}):simIcoEl(s.id));
      const openBtn=el("button",{type:"button",class:"sim-open",onclick:()=>openFichaSimbolo(s.id)},box,
        el("span",{class:"sim-meta"},el("b",{},s.nombre),el("code",{},"datos/simbolos/"+s.id+".png"),el("span",{class:"sim-desc"},s.desc||"")));
      const nUsos=(LIBRO||[]).filter(c=>simbolosDe(c).includes(s.id)).length;
      const acts=el("div",{class:"sim-acts"},
        el("button",{type:"button",class:"btn sm",onclick:()=>{simFiltro=new Set([s.id]);setPerSubVista("per")}},nUsos+" personajes"),
        el("button",{type:"button",class:"btn sm",onclick:()=>inp.click()},cur?"Cambiar imagen":"Subir imagen"));
      if(OWNER&&SIM_IMG[s.id]){
        acts.append(el("button",{type:"button",class:"btn sm danger",onclick:async()=>{try{await (db||GH).doc("simbolos/"+s.id).delete();delete SIM_IMG[s.id];delete SIM_LOCAL[s.id];$("#smsg").textContent="Símbolo "+s.id+" quitado.";renderSimbolos();drawFaces()}catch(e){$("#smsg").textContent="No se pudo quitar."}}},"Quitar"));
      }
      grid.append(el("div",{class:"sim-card"},openBtn,inp,acts));
    });
    wrap.append(el("div",{class:"rama"},el("h3",{},g),grid));
  });
  if(NACIONALIDADES.length){
    const grid=el("div",{class:"sim-grid"});
    NACIONALIDADES.forEach(n=>{
      const usos=personajesDeNacionalidad(n.id,LIBRO).todos.length, acts=escudoPobCorActs("coronas",n.id);
      acts.classList.add("sim-acts");
      acts.prepend(el("button",{type:"button",class:"btn sm",onclick:()=>{simFiltro=new Set(["nac:"+n.id]);setPerSubVista("per")}},usos+" personajes"));
      grid.append(el("div",{class:"sim-card"},
        el("button",{type:"button",class:"sim-open",onclick:()=>openFichaNacionalidad(n.id)},
          el("span",{class:"sim-box sim-box-nac","aria-hidden":"true"},renderEscudoHeraldicoEl("coronas",n.id,78)),
          el("span",{class:"sim-meta"},el("b",{},n.nombre),el("span",{class:"sim-desc"},n.nota||n.gentilicio||""))),
        acts));
    });
    wrap.append(el("div",{class:"rama"},el("h3",{},"Nacionalidades"),grid));
  }
}
function openFichaSimbolo(sid,reset=false){
  const s=(SIMBOLOS||[]).find(x=>x.id===sid); if(!s)return;
  fichaIr(()=>{
    const f=$("#ficha"); f.innerHTML="";
    const data=s.ficha||{};
    const ico=simIcoEl(s.id); ico.classList.add("grande");
    f.append(
      fichaNavBar(),
      el("span",{class:"label"},s.grupo||"Símbolo"),
      el("div",{class:"sim-ficha-cabecera"},ico,el("div",{},el("h2",{},s.nombre),s.desc?el("p",{class:"note"},s.desc):null)),
      el("div",{class:"rule"})
    );
    const bloque=(tit,cont)=>{if(!cont)return;f.append(el("span",{class:"label"},tit),typeof cont==="string"?el("p",{},cont):cont)};
    bloque("Qué significa",data.significado);
    bloque("El símbolo",data.motivo);
    if(data.color){
      const p=el("p");
      if(/^#[0-9a-f]{6}$/i.test(data.color.muestra||"")){
        const m=el("span",{class:"sim-muestra","aria-hidden":"true"}); m.style.backgroundColor=data.color.muestra; p.append(m);
      }
      p.append(el("b",{},data.color.nombre),data.color.texto?". "+data.color.texto:"");
      bloque("Color asociado",p);
    }
    bloque("Contexto",data.contexto);
    /* Notas ligadas a una fecha: solo si la partida ya la alcanzó. */
    const H=simHoyIso();
    (data.notas_fechadas||[]).filter(n=>n&&n.texto&&(!n.desde_iso||n.desde_iso<=H)).forEach(n=>{
      const p=el("p",{},n.texto);
      if(n.conf==="confirmado")p.append(" ",el("span",{class:"conf-ok",title:"Histórico verificado","aria-label":"Histórico verificado"},"✅"));
      else if(n.conf==="licencia")p.append(" ",el("span",{class:"conf-fic",title:"Ficción del juego","aria-label":"Ficción del juego"},"▲"));
      bloque(n.titulo||"Más adelante",p);
    });
    if(data.fuentes?.length){
      const ul=el("ul",{class:"ficha-list"});
      data.fuentes.forEach(({nombre,url})=>{if(/^https:\/\//i.test(url))ul.append(el("li",{},el("a",{href:url,target:"_blank",rel:"noopener noreferrer"},nombre)))});
      if(ul.childElementCount)bloque("Fuentes",ul);
    }
    const port=(LIBRO||[]).filter(c=>simbolosDe(c).includes(s.id));
    if(!port.length)f.append(el("span",{class:"label"},"Personajes (0)"),el("p",{class:"note"},"Ninguna ficha lleva este símbolo."));
    else{
      const g=el("div",{class:"sim-personas"});
      port.forEach(c=>g.append(el("button",{type:"button",class:"plate",onclick:()=>openFichaL(c)},plateFaceEl(c,!esPartida()),el("span",{class:"nm"},c.nombre_nac||c.nombre))));
      f.append(el("span",{class:"label"},"Personajes ("+port.length+")"),g);
    }
    f.hidden=false; f.querySelector(".x")?.focus();
  },reset);
}

function ciudadNacimientoEl(c){
  const pop=c.ciudad_nacimiento_id&&typeof getPoblacion==="function"?getPoblacion(c.ciudad_nacimiento_id):null;
  const conf=c.ciudad_nacimiento_conf;
  const wrap=el("div",{class:"jer-subs"});
  if(pop){
    const ico=typeof tieneEscudoHeraldico==="function"&&tieneEscudoHeraldico("poblaciones",pop.id)?renderEscudoHeraldicoEl("poblaciones",pop.id,18):null;
    const btn=el("button",{type:"button",class:"btn sm"+(ico?" btn-con-esc":""),onclick:()=>openFichaPoblacion(pop.id)},ico,el("span",{},pop.nombre));
    wrap.append(btn);
    if(c.ciudad_nacimiento_nota)wrap.append(el("span",{class:"note"},c.ciudad_nacimiento_nota));
    if(conf&&conf!=="confirmado")wrap.append(el("span",{class:"ap-tag conf",title:"Confianza histórica: "+conf},conf));
    return wrap;
  }
  return el("span",{class:"note"},c.ciudad_nacimiento_nota||"Por verificar");
}
function nacionalidadesEl(c){
  const ns=Array.isArray(c.nacionalidades)?c.nacionalidades:[];
  if(!ns.length)return null;
  const wrap=el("div",{class:"jer-subs"});
  ns.forEach(n=>{
    const info=typeof getNacionalidad==="function"?getNacionalidad(n.id):null;
    const label=(info?info.nombre:n.id)+(n.rol==="naturalizado"?" (naturalizado)":"");
    const ico=typeof tieneEscudoHeraldico==="function"&&tieneEscudoHeraldico("coronas",n.id)?renderEscudoHeraldicoEl("coronas",n.id,18):null;
    const btn=el("button",{type:"button",class:"btn sm"+(ico?" btn-con-esc":""),title:n.nota||info?.nota||label,onclick:()=>openFichaNacionalidad(n.id)},ico,el("span",{},label));
    wrap.append(btn);
  });
  return wrap;
}
function openFichaPoblacion(popId,reset=false){
  if(typeof getPoblacion!=="function")return;
  const pop=getPoblacion(popId); if(!pop)return;
  fichaIr(()=>{
    const f=$("#ficha"); f.innerHTML="";
    const par=esPartida();
    const chars=par?(LIBRO||[]).filter(caraConocida):(LIBRO||[]);
    const nac=typeof getNacionalidad==="function"?getNacionalidad(pop.estado_1722):null;
    const provObj=pop.prov&&typeof PROV_DEF!=="undefined"?PROV_DEF.find(r=>r.id===pop.prov):null;
    const dl=el("dl",{});
    dlPair(dl,"Ámbito",pop.en_francia?"Reino de Francia (señalada en el mapa)":"Fuera de Francia (no señalada en el mapa)");
    if(provObj)dlPair(dl,"Provincia",provObj.nombre);
    if(nac){
      const nIco=typeof tieneEscudoHeraldico==="function"&&tieneEscudoHeraldico("coronas",nac.id)?renderEscudoHeraldicoEl("coronas",nac.id,18):null;
      dlPair(dl,"Corona / Estado (1722)",el("button",{type:"button",class:"btn sm"+(nIco?" btn-con-esc":""),onclick:()=>openFichaNacionalidad(nac.id)},nIco,el("span",{},nac.nombre)));
    }
    if(pop.escudo?.blason)dlPair(dl,"Blasón",pop.escudo.blason);
    if(pop.escudo?.fuente&&/^https:\/\//i.test(pop.escudo.fuente))dlPair(dl,"Fuente heráldica",el("a",{href:pop.escudo.fuente,target:"_blank",rel:"noopener noreferrer"},"Wikimedia Commons"));
    dlPair(dl,"Confianza histórica",pop.conf);
    dlPair(dl,"Fuente",pop.fuente);
    const escBig=typeof renderEscudoHeraldicoEl==="function"?renderEscudoHeraldicoEl("poblaciones",pop.id,72):null;
    f.append(
      fichaNavBar(),
      el("span",{class:"label"},pop.en_francia?"Población de Francia":"Población fuera de Francia"),
      el("div",{class:"sim-ficha-cabecera"},escBig,
        el("div",{},el("h2",{},pop.nombre),
          !par?el("div",{class:"row"},
            el("button",{type:"button",class:"btn sm",onclick:()=>{
              fichaCerrar();
              capaFrancia="poblaciones";
              selPob=pop.id;
              go("francia");
            }},"Ver en Francia → Poblaciones")):null)),
      !par&&typeof escudoPobCorActs==="function"?escudoPobCorActs("poblaciones",pop.id):null,
      el("div",{class:"rule"}),
      dl,
      pop.nota?el("p",{},pop.nota):null
    );
    const nacidos=typeof personajesDePoblacion==="function"?personajesDePoblacion(pop.id,chars):[];
    if(!nacidos.length){
      f.append(el("span",{class:"label"},"Personajes (0)"),el("p",{class:"note"},par?"Todavía no conoces a nadie nacido aquí.":"Ningún personaje registrado en esta población."));
    } else {
      const g=el("div",{class:"sim-personas"});
      nacidos.forEach(p=>{
        const nota=p.ciudad_nacimiento_nota||(p.ciudad_nacimiento_conf&&p.ciudad_nacimiento_conf!=="confirmado"?p.ciudad_nacimiento_conf:"");
        g.append(el("button",{type:"button",class:"plate",onclick:()=>openFichaL(p)},plateFaceEl(p,!par),el("span",{class:"nm"},p.nombre_nac||p.nombre),nota?el("span",{class:"tt"},nota):null));
      });
      f.append(el("span",{class:"label"},`Nacidos aquí (${nacidos.length})`),g);
    }
    f.hidden=false; f.querySelector(".x")?.focus();
  },reset);
}
function openFichaNacionalidad(nacId,reset=false){
  if(typeof getNacionalidad!=="function")return;
  const nac=getNacionalidad(nacId); if(!nac)return;
  fichaIr(()=>{
    const f=$("#ficha"); f.innerHTML="";
    const par=esPartida();
    const chars=par?(LIBRO||[]).filter(caraConocida):(LIBRO||[]);
    const grupos=typeof personajesDeNacionalidad==="function"?personajesDeNacionalidad(nac.id,chars):{origen:[],naturalizado:[],todos:[]};
    const dl=el("dl",{});
    if(nac.gentilicio)dlPair(dl,"Gentilicio",nac.gentilicio);
    if(nac.escudo?.blason)dlPair(dl,"Armas / Blasón",nac.escudo.blason);
    if(nac.escudo?.fuente&&/^https:\/\//i.test(nac.escudo.fuente))dlPair(dl,"Fuente heráldica",el("a",{href:nac.escudo.fuente,target:"_blank",rel:"noopener noreferrer"},"Wikimedia Commons"));
    dlPair(dl,"Confianza histórica",nac.conf);
    const escBig=typeof renderEscudoHeraldicoEl==="function"?renderEscudoHeraldicoEl("coronas",nac.id,72):null;
    f.append(
      fichaNavBar(),
      el("span",{class:"label"},"Corona / Estado en 1722"),
      el("div",{class:"sim-ficha-cabecera"},escBig,
        el("div",{},el("h2",{},nac.nombre),
          !par?el("div",{class:"row"},
            el("button",{type:"button",class:"btn sm",onclick:()=>{
              fichaCerrar();
              simFiltro=new Set(["nac:"+nac.id]);
              if(current!=="personajes")go("personajes");
              if(typeof setPerSubVista==="function")setPerSubVista("per");
              else drawFaces();
            }},"Filtrar en Personajes →")):null)),
      !par&&typeof escudoPobCorActs==="function"?escudoPobCorActs("coronas",nac.id):null,
      el("div",{class:"rule"}),
      dl,
      nac.nota?el("p",{},nac.nota):null
    );
    const secGrupo=(tit,lista)=>{
      if(!lista.length)return;
      const g=el("div",{class:"sim-personas"});
      lista.forEach(p=>{
        const hit=(p.nacionalidades||[]).find(x=>x.id===nac.id);
        g.append(el("button",{type:"button",class:"plate",onclick:()=>openFichaL(p)},plateFaceEl(p,!par),el("span",{class:"nm"},p.nombre_nac||p.nombre),hit?.nota?el("span",{class:"tt"},hit.nota):null));
      });
      f.append(el("span",{class:"label"},tit+` (${lista.length})`),g);
    };
    if(!grupos.todos.length){
      f.append(el("p",{class:"note"},par?"Todavía no conoces a nadie de esta corona o estado.":"Ningún personaje registrado."));
    } else {
      secGrupo("De origen",grupos.origen);
      secGrupo("Naturalizados / por matrimonio o servicio",grupos.naturalizado);
    }
    const pops=(typeof POBLACIONES!=="undefined"?POBLACIONES:[]).filter(p=>p.estado_1722===nac.id);
    if(pops.length){
      f.append(el("span",{class:"label"},`Poblaciones registradas (${pops.length})`),
        el("div",{class:"jer-subs"},...pops.map(p=>{
          const pIco=typeof tieneEscudoHeraldico==="function"&&tieneEscudoHeraldico("poblaciones",p.id)?renderEscudoHeraldicoEl("poblaciones",p.id,18):null;
          return el("button",{type:"button",class:"btn sm"+(pIco?" btn-con-esc":""),onclick:()=>openFichaPoblacion(p.id)},pIco,el("span",{},p.nombre));
        })));
    }
    f.hidden=false; f.querySelector(".x")?.focus();
  },reset);
}

/* ---------- Ficha de personaje unificada: pestañas en Mundo ---------- */
const NOMB_TIPO={orden:"Orden",titulo_secundario:"Título",cargo:"Cargo",grado:"Grado",privilegio:"Privilegio"};
/* Posesiones (c.patrimonio), por grupos y en este orden. */
const PATR_GRUPOS=[["tierra","Tierras y señoríos"],["residencia","Palacios y casas"],["beneficio","Beneficios"],["renta","Rentas y cargos"],["bien","Bienes"]];
/* Ya poseídas en la fecha de la partida: lo que llega después (desde_iso) no se enseña. */
function posesionesDe(c){
  const H=simHoyIso();
  return (c?.patrimonio||[]).filter(x=>x&&x.nombre&&x.estado!=="futura"&&(!x.desde_iso||x.desde_iso<=H));
}
function posesionesEl(c){
  const xs=posesionesDe(c); if(!xs.length)return null;
  const libras=n=>String(n).replace(/\B(?=(\d{3})+$)/g,".");
  const box=el("div",{class:"poses"},el("span",{class:"label"},"Posesiones"));
  PATR_GRUPOS.forEach(([tipo,tit])=>{
    const g=xs.filter(x=>x.tipo===tipo); if(!g.length)return;
    const total=g.reduce((n,x)=>n+(+x.renta||0),0);
    const ul=el("ul",{class:"poses-lista"});
    g.forEach(x=>{
      const ti=x.titulo_id&&typeof TITULO_BY_ID!=="undefined"?TITULO_BY_ID[x.titulo_id]:null;
      const marca=x.conf==="confirmado"?docMark():x.conf==="dudoso"?el("span",{class:"conf-fic",title:"Se dice, sin prueba","aria-label":"Se dice, sin prueba"},"▲"):null;
      const datos=[x.regimen,x.fecha&&x.fecha!=="—"?x.fecha:"",x.estado==="anterior"?"ya no la tiene":""].filter(Boolean).join(" · ");
      ul.append(el("li",{},
        el("div",{class:"poses-cab"},
          el("span",{class:"poses-nom"},ti?el("button",{type:"button",class:"poses-tit",onclick:()=>openFichaTitulo(ti.id)},x.nombre):x.nombre,marca?" ":null,marca),
          x.renta?el("span",{class:"poses-renta"},libras(x.renta)):null),
        datos||x.nota?el("div",{class:"ap-nota"},[datos,x.nota].filter(Boolean).join(". ")):null));
    });
    box.append(el("div",{class:"poses-grupo"},el("strong",{},tit),total?el("span",{class:"poses-renta"},libras(total)+" libras al año"):null),ul);
  });
  const fs=[...new Set(xs.flatMap(x=>String(x.fuente||"").split("; ")).filter(Boolean))];
  if(fs.length)box.append(el("details",{class:"poses-fuentes"},el("summary",{},"Fuentes ("+fs.length+")"),el("ul",{class:"ficha-list"},...fs.map(f=>el("li",{},f)))));
  return box;
}
function renderListaCorteEl(items,tipoMap){
  const dl=el("dl",{});
  items.forEach(x=>{
    const line=el("div",{class:"ap-line"});
    if(x.tipo)line.append(el("span",{class:"ap-tag tipo"},tipoMap[x.tipo]||x.tipo));
    line.append(el("span",{class:"corte-nom"+(x.estado==="vigente"?" vig":x.estado==="futura"?" fut":"")},x.nombre));
    if(x.estado==="vigente")line.append(el("span",{class:"ap-tag vig"},"1722"));
    else if(x.estado==="anterior")line.append(el("span",{class:"ap-tag"},"anterior"));
    else if(x.estado==="futura")line.append(el("span",{class:"ap-tag fut"},"futura"));
    if(x.conf&&x.conf!=="confirmado")line.append(el("span",{class:"ap-tag conf",title:"Confianza histórica: "+x.conf},x.conf));
    dlPair(dl,x.fecha||"—",el("div",{class:"ap-dd"},line,x.nota?el("div",{class:"ap-nota"},x.nota):null,x.fuente?el("div",{class:"ap-fuente"},"Fuente: "+x.fuente):null));
  });
  return dl;
}
function renderFichaPersonajeTabs(c,container){
  const TABS=[["resumen","Resumen"],["familia","Familia"],["perfil","Perfil"],["expediente","Expediente"]];
  const bar=el("div",{class:"tabs ficha-tabs",role:"tablist","aria-label":"Secciones de la ficha"});
  const body=el("div",{class:"ficha-tab-body"});

  const pintarTab=t=>{
    fichaTab=t;
    [...bar.children].forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===t)));
    body.innerHTML="";
    if(t==="resumen"){
      const dl=el("dl",{});
      const rs=Array.isArray(c.residencia)?c.residencia:c.residencia?[c.residencia]:[];
      if((c.rangos||[]).length)dlPair(dl,"Rango",rangosEl(c.rangos));
      if(c.cuna)dlPair(dl,"Cuna",cunaEl(c));
      dlPair(dl,"Título",c.titulo_nob||c.titulo);
      dlPair(dl,"Puesto",c.puesto||c.cargo);
      dlPair(dl,"Nació",c.nacimiento);
      dlPair(dl,"Ciudad de nacimiento",ciudadNacimientoEl(c));
      dlPair(dl,"Nacionalidad",nacionalidadesEl(c));
      dlPair(dl,"Muere",c.muerte);
      if(c.edad)dlPair(dl,"Edad",c.edad+" años");
      if(rs.length)dlPair(dl,"Residencia",rs.map(r=>RES_FULL[r]||r).join(" · "));
      dlPair(dl,"Facción",c.faccion);
      dlPair(dl,"Con el rey",c.relacion_rey);
      dlPair(dl,"Datos",c.estatus);
      if(c.casa_alianza_id&&typeof Heraldica!=="undefined"){
        const cas=Heraldica.get(c.casa_alianza_id);
        if(cas)dlPair(dl,"Alianza marital",el("button",{type:"button",class:"btn sm",onclick:()=>openFichaCasa(c.casa_alianza_id)},cas.nombre));
      }
      if(dl.childElementCount)body.append(dl);
      if(!c.casa_id&&c.casa)body.append(el("span",{class:"label"},"Casa"),el("p",{},c.casa));
      if(typeof titulosDePersonaje==="function"){
        const ts=titulosDePersonaje(c);
        if(ts.length)body.append(el("span",{class:"label"},"Títulos que porta"),el("div",{class:"jer-subs"},...ts.map(ti=>el("button",{type:"button",class:"btn sm",onclick:()=>openFichaTitulo(ti.id)},ti.nombre))));
      }
      {const ps=posesionesEl(c); if(ps)body.append(ps)}
      if(c.apelaciones?.length){
        const adl=el("dl",{});
        c.apelaciones.forEach(a=>{
          const line=el("div",{class:"ap-line"},el("span",{class:"ap-nom"+(a.estado==="vigente"?" vig":a.estado==="futura"?" fut":"")},"«"+a.texto+"»"));
          if(a.estado==="vigente")line.append(el("span",{class:"ap-tag vig"},"1722"));
          else if(a.estado==="futura")line.append(el("span",{class:"ap-tag fut"},"futura"));
          if(a.conf&&a.conf!=="confirmado")line.append(el("span",{class:"ap-tag conf",title:"Confianza histórica: "+a.conf},a.conf));
          dlPair(adl,a.fecha||"—",el("div",{class:"ap-dd"},line,a.nota?el("div",{class:"ap-nota"},a.nota):null));
        });
        body.append(el("span",{class:"label"},"Apelaciones"),adl);
      }
      {
        /* Corte: debajo del resumen, en la misma pestaña */
        const dl=el("dl",{});
        [["Presencia",PRES[c.presencia_versalles]||""],["Dónde vive",c.ubicacion],["En la corte",c.llegada_corte],["Estudios",c.educacion],["Vocación",c.vocacion],["Religión",c.religion],["Lengua",c.lengua],["Riqueza",c.riqueza!=null?c.riqueza+"/10":""],["Favor",c.favor!=null?String(c.favor):""],["Quiere",c.quiere],["Oculta",c.oculta],["1722–23",c.hitos]]
          .forEach(([k,v])=>dlPair(dl,k,v));
        if(dl.childElementCount)body.append(el("span",{class:"label"},"Corte"),dl);
        if(c.nombramientos?.length)body.append(el("span",{class:"label"},"Nombramientos"),renderListaCorteEl(c.nombramientos,NOMB_TIPO));
      }
      return;
    }
    if(t==="familia"){
      const dl=el("dl",{});
      [["Rango familiar",c.estatus_familia],["Casa",c.casa],["Padre",c.padre],["Madre",c.madre],["Lugar en la familia",c.lugar_familia],["Cónyuge",c.conyuge],["Hijos",c.hijos]]
        .forEach(([k,v])=>dlPair(dl,k,v));
      if(dl.childElementCount)body.append(dl);
      if(c.escritorio_id&&LINAJE.padres)body.append(el("span",{class:"label"},"Árbol genealógico"),familyBlock(c.escritorio_id));
      else if(!dl.childElementCount)body.append(el("p",{class:"note"},"Sin datos familiares registrados."));
      return;
    }
    if(t==="perfil"){
      let algo=false;
      const v2=!!(c.atributos&&ATRIB);
      if(caracterEl(c,body))algo=true;
      if(v2){algo=true;perfilV2El(c,body)}
      if(!v2&&c.habilidades){
        algo=true;
        const hdl=el("dl",{});
        HAB.forEach(([k,l])=>{
          const n=+c.habilidades[k]||0, esc=(HAB_ESCALA[k]||[])[n]||"";
          const w=el("div",{class:"bar"+(n>=6?" elite":""),title:esc?n+": "+esc:"","aria-label":l+": "+n+" de 10"});
          const fill=el("i"); fill.style.width=(n*10)+"%";
          w.append(fill,el("b",{},String(n)));
          dlPair(hdl,l,w);
        });
        body.append(el("div",{class:"pane-h"},el("span",{class:"label"},"Habilidades (0–10)"),el("button",{type:"button",class:"btn sm",onclick:()=>abrirGuiaHab("erudicion")},"? Guía 0–10")),hdl);
      }
      if(!v2&&!(c.caracter&&CARACTER)&&c.rasgos&&Object.keys(c.rasgos).length){
        const rdl=el("dl",{}), rd=c.rasgos_doc||[];
        RAS.forEach(([k,n,a,b])=>{const v=+c.rasgos[k];if(!v||v===3)return;dlPair(rdl,n,dotsEl(v,v<3?a:b,rd.includes(k)))});
        if(rdl.childElementCount){algo=true;body.append(el("span",{class:"label"},"Rasgos (1–5 · los demás, neutros)"),rdl)}
      }
      {
        /* Cualidades innatas en palabras (sin gráficos): belleza, constitución, estatura, salud, aspecto… */
        const cdl=el("dl",{}), cd=c.cualidades_doc||[];
        const word=(t,v,doc)=>el("span",{},t,doc?docMark():null);
        if(v2)perfilCorporalPalabras(c,cdl);
        else if(c.cualidades){
          CUAL.forEach(([k,l])=>{
            if(k==="intelecto"||k==="memoria")return;
            const v=c.cualidades[k]; if(v==null||v==="")return;
            const t=typeof v==="number"?(CUAL_PAL[k]||CUAL_PAL._)[Math.max(1,Math.min(5,v))-1]:v===true?"Sí":String(v);
            dlPair(cdl,l,word(t,v,cd.includes(k)));
          });
        }
        if(c.innatos){
          dlPair(cdl,"Salud",c.innatos.salud);
          dlPair(cdl,"Aspecto",c.innatos.aspecto);
          if(!(c.caracter&&CARACTER)||c.caracter.sistema===2)dlPair(cdl,"Temperamento",c.innatos.temperamento);
        }
        if(cdl.childElementCount){algo=true;body.append(el("span",{class:"label"},"Cualidades innatas"),cdl)}
      }
      [["aficiones","Aficiones"],["talentos","Talentos"],["idiomas","Idiomas"]].forEach(([k,tit])=>{
        const xs=c[k]||[]; if(!xs.length)return; algo=true;
        const ldl=el("dl",{});
        xs.forEach(x=>{
          if(typeof x==="string"){ldl.append(el("dt",{},x.charAt(0).toUpperCase()+x.slice(1)),el("dd",{},""));return}
          dlPair(ldl,x.n,el("span",{},nivelPalabra(k,x.v),x.doc?docMark():null));
        });
        if(ldl.childElementCount)body.append(el("span",{class:"label"},tit),ldl);
      });
      if(!algo)body.append(el("p",{class:"note"},"Sin perfil de habilidades ni rasgos cargado."));
      return;
    }
    if(t==="expediente"){
      body.append(typeof gabCasosPersonaEl==="function"&&GAB_DATA?gabCasosPersonaEl(c):el("p",{class:"note"},"Cargando los casos de gabinete…"));
      return;
    }
  };

  TABS.forEach(([k,tit])=>bar.append(el("button",{type:"button",role:"tab","data-tab":k,"aria-selected":String(k===fichaTab),onclick:()=>pintarTab(k)},tit)));
  container.append(bar,body);
  pintarTab(TABS.some(([k])=>k===fichaTab)?fichaTab:"resumen");
}

/* ---------- Listeners del libro unificado ---------- */
$("#sub-per")?.addEventListener("click",()=>setPerSubVista("per"));
$("#sub-cas")?.addEventListener("click",()=>setPerSubVista("cas"));
$("#sub-sim")?.addEventListener("click",()=>setPerSubVista("sim"));
$("#sub-otros")?.addEventListener("click",()=>setPerSubVista("otros"));
$("#otros-q")?.addEventListener("input",renderOtrosPersonajes);
$("#b-guia-hab")?.addEventListener("click",()=>abrirGuiaHab("erudicion"));
$("#guia-close")?.addEventListener("click",cerrarGuiaHab);
$("#guia-modal")?.addEventListener("click",e=>{if(e.target.id==="guia-modal")cerrarGuiaHab()});
$("#qc")?.addEventListener("input",renderCasas);
$("#ccat")?.addEventListener("change",renderCasas);
$("#cest")?.addEventListener("change",renderCasas);
$("#f-orden")?.addEventListener("change",drawFaces);
$("#f-res")?.addEventListener("change",drawFaces);
$("#ns-gen")?.addEventListener("click",()=>{
  const id=$("#ns-id").value.trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-|-$/g,"");
  const nom=$("#ns-nom").value.trim(), grp=$("#ns-grp").value.trim()||"Papel en la corte", desc=$("#ns-desc").value.trim();
  const out=$("#ns-out"); if(!out)return; out.hidden=false;
  if(!id||!nom){out.textContent="Escribe al menos un id y un nombre.";return}
  out.textContent="Añade esta entrada a web/datos/simbolos.json y guarda tu imagen en web/datos/simbolos/"+id+".png:\n\n"+JSON.stringify({id,nombre:nom,grupo:grp,desc:desc||nom},null,2);
});
