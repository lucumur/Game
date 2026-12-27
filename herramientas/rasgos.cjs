/* Edita y revisa web/datos/rasgos.json, la única fuente de los rasgos (pestaña Personajes › Rasgos y ficha de Perfil).
   Uso:  node herramientas/rasgos.cjs nombre "<nombre actual>" "<nuevo>" ["<femenino>"]
         node herramientas/rasgos.cjs efecto "<rasgo>" "<texto actual>" "<texto nuevo>" ["<rasgo nuevo>"] [cu|am|de]
         node herramientas/rasgos.cjs revisar
   Casilla: [nombre, efectos propios, efectos del nivel, femenino o null, números o null]; índice = fila*4+columna, desde −2.
   Efecto: [cu cualidad | am ambigua | de defecto, nombre, texto, texto en femenino si cambia].
   {v} en un nombre es la rama del vicio de cada persona (la botella, los naipes…); ver «ramas» en caracter.json.
   El femenino se propone solo; si no suena bien, se da a mano. */
const fs=require("fs"), path=require("path");
const RUTA=path.join(__dirname,"..","web","datos","rasgos.json");

/* ---------- Femenino de los nombres ---------- */
const FRASES={"Figurín":"Dama de moda","Galán codiciado":"Dama codiciada","Marido sereno":"Esposa serena"};
const PALABRAS={hombre:"mujer",padre:"madre",rey:"reina","príncipe":"princesa",marido:"esposa",yerno:"nuera","héroe":"heroína",actor:"actriz",
  profeta:"profetisa",caballero:"dama",padrino:"madrina",padrazo:"madraza",fraile:"monja",monje:"monja",abad:"abadesa","galán":"dama",
  juez:"jueza",jefe:"jefa",jefecillo:"jefecilla",sirviente:"sirvienta",pariente:"parienta",patriarca:"matriarca",compadre:"comadre",
  dios:"diosa","semidiós":"semidiosa",buen:"buena",mal:"mala",primer:"primera",un:"una","marqués":"marquesa","burgués":"burguesa",
  "español":"española","francés":"francesa","inglés":"inglesa",donjuán:"seductora",intendente:"intendenta",infante:"infanta",varón:"mujer",conde:"condesa",duque:"duquesa"};
/* Sustantivos que no cambian: ni ellos ni los adjetivos que los siguen. */
const FIJAS=new Set("amor amparo azote bolsillo brazo cargo centro conejillo corazón correo cuerpo cuidado desastre desplante eco enlace escudo espíritu estorbo genio individuo instrumento juguete mando martillo mecenas miembro muro pilar poder portazo quijote rayo refugio régimen soldado talento testigo títere volcán voto nadie bien besamanos buenos manos".split(" "));
const CORTE=new Set("de del a al en con sin por para contra entre ante tras hasta desde sobre según que hacia como consigo el la los las su sus más menos fuera".split(" "));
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

const D=JSON.parse(fs.readFileSync(RUTA,"utf8")), J=JSON.stringify;
function guardar(){
  /* Una línea por nivel y por efecto, para que los cambios se lean en el PR */
  const txt='{\n"version":1,\n"nota":'+J(D.nota)+',\n"casillas":{\n'
    +Object.entries(D.casillas).map(([g,os])=>J(g)+":{\n"+Object.entries(os).map(([o,ns])=>J(o)+":{\n"+["2","1","0","-1","-2"].map(i=>J(i)+":"+J(ns[i])).join(",\n")+"}").join(",\n")+"}").join(",\n")
    +'},\n"efectos":[\n'+D.efectos.map(e=>J(e)).join(",\n")+"\n]}\n";
  JSON.parse(txt); fs.writeFileSync(RUTA,txt);
}
const casillas=()=>Object.entries(D.casillas).flatMap(([g,os])=>Object.entries(os).flatMap(([o,ns])=>Object.entries(ns).flatMap(([i,zs])=>zs.map((z,k)=>({g,o,i,k,z})))));
function revisar(){
  const mal=[], vistos=new Map();
  for(const {g,o,i,k,z} of casillas()){
    const d=[g,o,i,k].join("/");
    if(!z?.[0])mal.push("Sin nombre: "+d);
    if(!z[1].length&&!z[2].length)mal.push("Sin efectos: "+d);
    if([...z[1],...z[2]].some(x=>!D.efectos[x]))mal.push("Efecto inexistente: "+d);
    const q=g+"|"+z[0]; if(vistos.has(q))mal.push("Nombre repetido en la rejilla: "+z[0]+" ("+vistos.get(q)+" y "+d+")"); vistos.set(q,d);
  }
  console.log(mal.length?mal.join("\n"):"Bien: "+casillas().length+" casillas y "+D.efectos.length+" efectos."); return !mal.length;
}
const salir=m=>{console.error(m);process.exit(1)};
const [orden,...a]=process.argv.slice(2);
if(orden==="nombre"){
  const hay=casillas().filter(c=>c.z[0]===a[0]);
  if(hay.length!==1||!a[1])salir(hay.length+" casillas se llaman «"+a[0]+"»; tiene que ser una, y hace falta el nombre nuevo.");
  const f=a[2]||femenino(a[1]), z=hay[0].z; z[0]=a[1]; z[3]=f===a[1]?null:f;
  if(revisar()){guardar();console.log(a[0]+" → "+a[1]+" / "+f)}else process.exit(1);
}else if(orden==="efecto"){
  const hay=D.efectos.filter(e=>e[1]===a[0]&&e[2]===a[1]);
  if(hay.length!==1||!a[2])salir(hay.length+" efectos coinciden; tiene que ser uno, y hace falta el texto nuevo.");
  if(a[4]&&!["cu","am","de"].includes(a[4]))salir("El tipo es cu, am o de.");
  const e=hay[0], f=efectoF(a[2]), n=casillas().filter(c=>[...c.z[1],...c.z[2]].includes(D.efectos.indexOf(e))).length;
  e.length=3; e[2]=a[2]; if(a[3])e[1]=a[3]; if(a[4])e[0]=a[4]; if(f!==a[2])e[3]=f;
  guardar(); console.log("Cambia en "+n+" casillas: "+J(e));
}else if(orden==="revisar"){if(!revisar())process.exit(1)}
else salir("Uso: nombre | efecto | revisar (ver el comienzo del archivo)");
