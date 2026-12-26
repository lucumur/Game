/* Copia las tablas del artefacto «Sistema cortesano» a web/datos/rasgos.json, que es lo que consulta el Perfil.
   Uso:  node herramientas/exportar_rasgos.cjs <artefacto.html>      (necesita Playwright con Chromium)
   No edites rasgos.json a mano: cambia el artefacto y vuelve a correr esto.
   El artefacto expone window.SISTEMA_RASGOS = {rejillas, nombre(g,o,i,x,y), rasgos(g,o,i,x,y)}. */
const fs=require("fs"), path=require("path"), {pathToFileURL}=require("url");
const {chromium}=require("playwright");
const SALIDA=path.join(__dirname,"..","web","datos","rasgos.json");

/* ---------- Femenino de los nombres ---------- */
const FRASES={"Figurín":"Dama de moda","Galán codiciado":"Dama codiciada","Marido sereno":"Esposa serena"};
const PALABRAS={hombre:"mujer",padre:"madre",rey:"reina","príncipe":"princesa",marido:"esposa",yerno:"nuera","héroe":"heroína",actor:"actriz",
  profeta:"profetisa",caballero:"dama",padrino:"madrina",padrazo:"madraza",fraile:"monja",monje:"monja",abad:"abadesa","galán":"dama",
  juez:"jueza",jefe:"jefa",jefecillo:"jefecilla",sirviente:"sirvienta",pariente:"parienta",patriarca:"matriarca",compadre:"comadre",
  dios:"diosa","semidiós":"semidiosa",buen:"buena",mal:"mala",primer:"primera",un:"una","marqués":"marquesa","burgués":"burguesa",
  "español":"española","francés":"francesa","inglés":"inglesa",donjuán:"seductora",intendente:"intendenta",infante:"infanta",varón:"mujer",conde:"condesa",duque:"duquesa"};
/* Sustantivos que no cambian: ni ellos ni los adjetivos que los siguen. */
const FIJAS=new Set("amor amparo azote bolsillo brazo cargo centro conejillo corazón correo cuerpo cuidado desastre desplante eco enlace escudo espíritu estorbo genio individuo instrumento juguete mando martillo mecenas miembro muro pilar poder portazo quijote rayo refugio régimen soldado talento testigo títere volcán voto nadie bien besamanos buenos manos".split(" "));
const CORTE=new Set("de del a al en con sin por para contra entre ante tras hasta desde sobre según que hacia como el la los las su sus más menos fuera".split(" "));
const mayus=(m,p)=>/^\p{Lu}/u.test(m)?p[0].toUpperCase()+p.slice(1):p;
function palabraF(w){
  const m=w.match(/^(\P{L}*)(\p{L}+)(\P{L}*)$/u); if(!m)return w;
  const b=m[2], l=b.toLowerCase(); let r=l;
  if(Object.hasOwn(PALABRAS,l))r=PALABRAS[l];
  else if(/(superior|inferior|mayor|menor|mejor|peor|anterior|posterior|interior|exterior|bon|figurín)$/.test(l))r=l;
  else if(/o$/.test(l))r=l.slice(0,-1)+"a";
  else if(/or$/.test(l))r=l+"a";
  else if(/ón$/.test(l))r=l.slice(0,-2)+"ona";
  else if(/ín$/.test(l))r=l.slice(0,-2)+"ina";
  else if(/án$/.test(l))r=l.slice(0,-2)+"ana";
  return m[1]+mayus(b,r)+m[3];
}
function femenino(n){
  if(Object.hasOwn(FRASES,n))return FRASES[n];
  const ws=n.split(" "), out=[];
  for(let i=0;i<ws.length;i++){
    const l=ws[i].toLowerCase().replace(/[^\p{L}]/gu,"");
    if(CORTE.has(l)||(i===0&&FIJAS.has(l)))return out.concat(ws.slice(i)).join(" ");
    out.push(palabraF(ws[i]));
  }
  return out.join(" ");
}

/* ---------- Femenino de los efectos ----------
   Solo donde «él» o «lo» es la propia persona. «+0,10 con él» habla del otro y no se toca. */
const VERBOS_LO="quiere|quieren|quería|visita|visitan|trata|tratan|cuida|cuidan|invita|invitan|ve|ven|ven adulador|esperaba|espera|necesitaba|necesita|convence|aprecia|ayude|pretendía|sufre|defiende|acusan|miran|siguen|toman|empujan|usan|provocan|eligen|respetan|escucha|escuchan|oyen|estorba|estorbe|cambian|admiran|vigile|señala|identifiquen|comprometan|adula|culpan|hacen faltar|conoce|hace parar|encuentra preparado|dejan|mantiene él|acompaña|acusa|convida|castigan|engaña|estafan|multan|arrastran|propone|recomienda|atacan|atacó|invitó|ofendió|presentó|asusta|tienta|altera|mueve|mueven|ampara|saca|llaman|buscan|creen|tienen|toma|ablanda|consoló|contradice|felicite|presenta|llevan|evitan|envidian|envidia|corrige|imita|sigue|ayuda|aparta|sorprende|afecta|tienen por|echa de menos|reciben|noten|alcanza|olvida|arrastra|insulta|insultan|critican|acepta el grupo";
const LO=new RegExp("\\blo (?="+"(?:"+VERBOS_LO+")(?![\\p{L}]))","gu");
function efectoF(t){
  return t.replace(LO,"la ").replace(/(?<!quien )\blo (?=recibe(?!\p{L}))/gu,"la ")
    .replace(/(confía en|confiar en|depende de|dependía de|desconfía de|enamora de|fija en|mal de|nada de|ríen de|responde por|pensar en|culpa a|a|librarse de|decidir sin|sin que|contar con|cuentan con|hablan con|tratos con|reunión con) él(?!\p{L})/gu,"$1 ella").replace(/\bdefenderlo\b/g,"defenderla")
    .replace(/(?<!\p{L})(gracias a|por debajo de|por encima de|menos que|más que|mejor que|ante|delante de|más de|espera de|esperaba de|habla de|ríe de|contra|opinión de los demás sobre|a quien|donde|si|paga|mantiene|decide por|deciden por|decidan por|paga por|supera por|aprovechan de|creen a|eligen a|miran a|culpan a|toca a|qué hizo|que fue|que ganó|tampoco|y|para) él(?!\p{L})/gu,"$1 ella")
    .replace(/((?:habla|negocios|come|reza|divierte|está|trabaja|cuenta|contar|contaba|empeora|corre|va|enfada|noche|baila|juega|bebe) con) él(?!\p{L})/gu,"$1 ella")
    .replace(/\binsultarlo\b/g,"insultarla").replace(/\benfadarlo\b/g,"enfadarla").replace(/\bverlo\b/g,"verla")
    .replace(/\bsale herido\b/g,"sale herida").replace(/\bqueda descolocado\b/g,"queda descolocada").replace(/\bencuentra preparado\b/g,"encuentra preparada")
    .replace(/\bmetido\b/g,"metida").replace(/\bpor cobarde\b/g,"por cobarde").replace(/\bfingiéndose enfermo\b/g,"fingiéndose enferma").replace(/\bque está enfermo\b/g,"que está enferma")
    .replace(/\bsí mismo\b/g,"sí misma").replace(/\bser el primero\b/g,"ser la primera").replace(/\bes honrado\b/g,"es honrada");
}

(async()=>{
  const src=process.argv[2]; if(!src){console.error("Falta la ruta del artefacto");process.exit(1)}
  const nav=await chromium.launch(), pag=await nav.newPage();
  await pag.goto(pathToFileURL(path.resolve(src)).href);
  const datos=await pag.evaluate(()=>{
    const S=window.SISTEMA_RASGOS, OB=["demas","propio","dios","rey","casa","riqueza","gloria","amor","placer","vida"], out=[];
    for(const g of S.rejillas)for(const o of OB)for(const i of [2,1,0,-1,-2])
      (g.id==="oficio"?[-2,-1,1,2,3]:[-2,-1,1,2]).forEach((y,fi)=>[-2,-1,1,2].forEach((x,ci)=>
        out.push({g:g.id,o,i,k:fi*4+ci,n:S.nombre(g,o,i,x,y),r:S.rasgos(g,o,i,x,y).map(r=>({c:r.c,n:r.n,d:r.d||"",f:r.f||"",e:r.e||"",niv:/^Del nivel/.test(r.w||"")}))})));
    return out;
  });
  await nav.close();
  const efectos=[], ix=new Map(), casillas={};
  const id=r=>{
    const d=r.d?r.d.slice(r.d.indexOf(": ")+2):r.f+"; en contra, "+r.e, f=efectoF(d), e=f===d?[r.c,r.n,d]:[r.c,r.n,d,f], q=JSON.stringify(e);
    if(!ix.has(q)){ix.set(q,efectos.length);efectos.push(e)}
    return ix.get(q);
  };
  for(const z of datos){
    if(!z.n||!z.r.length)throw new Error("Casilla vacía: "+[z.g,z.o,z.i,z.k]);
    const F=femenino(z.n), t=((casillas[z.g]??={})[z.o]??={})[z.i]??=[];
    /* [nombre, efectos propios de la casilla, efectos del nivel, femenino si cambia] */
    t[z.k]=[z.n,z.r.filter(r=>!r.niv).map(id),z.r.filter(r=>r.niv).map(id),...(F===z.n?[]:[F])];
  }
  const vistos=new Map(); datos.forEach(z=>vistos.set(z.g+z.n,(vistos.get(z.g+z.n)||0)+1));
  const rep=[...vistos].filter(v=>v[1]>1); if(rep.length)console.warn("Nombres repetidos en una rejilla:",rep);
  /* Una línea por nivel y por efecto, para que los cambios se lean en el PR */
  const J=JSON.stringify;
  const txt='{\n"version":1,\n"nota":"Generado por herramientas/exportar_rasgos.cjs desde el artefacto Sistema cortesano. No editar a mano.",\n"casillas":{\n'
    +Object.entries(casillas).map(([g,os])=>J(g)+":{\n"+Object.entries(os).map(([o,ns])=>J(o)+":{\n"+["2","1","0","-1","-2"].map(i=>J(i)+":"+J(ns[i])).join(",\n")+"}").join(",\n")+"}").join(",\n")
    +'},\n"efectos":[\n'+efectos.map(e=>J(e)).join(",\n")+"\n]}\n";
  JSON.parse(txt); fs.writeFileSync(SALIDA,txt);
  console.log(datos.length+" casillas, "+efectos.length+" efectos, "+Math.round(Buffer.byteLength(txt)/1024)+" KB → web/datos/rasgos.json");
})().catch(e=>{console.error(e);process.exit(1)});
