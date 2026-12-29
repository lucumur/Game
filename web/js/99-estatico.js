/* ---------- Modo estático (GitHub Pages / archivo local) ----------
   Fuera de Claude no hay base de datos en vivo: se cargan los personajes,
   retratos e imágenes de estancias desde la carpeta datos/. Edición desactivada. */
const DATOS_V=(document.currentScript?.src?.match(/\?v=\d+/)||[""])[0];
const fetchDato=u=>fetch(u+DATOS_V,{cache:"no-cache"});
ready.then(async()=>{
  if(db)return;
  try{
    const [per,idx,sim,ocu,cas,tit,gab,atr,pob]=await Promise.all([
      fetchDato("datos/personajes.json").then(r=>r.json()),
      fetchDato("datos/indice.json").then(r=>r.json()),
      fetchDato("datos/simbolos.json").then(r=>r.ok?r.json():[]).catch(()=>[]),
      fetchDato("datos/ocupantes.json").then(r=>r.ok?r.json():{}).catch(()=>({})),
      fetchDato("datos/casas.json").then(r=>r.ok?r.json():[]).catch(()=>[]),
      fetchDato("datos/titulos.json").then(r=>r.ok?r.json():null).catch(()=>null),
      fetchDato("datos/gabinete.json").then(r=>r.ok?r.json():null).catch(()=>null),
      fetchDato("datos/atributos.json").then(r=>r.ok?r.json():null).catch(()=>null),
      fetchDato("datos/poblaciones.json").then(r=>r.ok?r.json():null).catch(()=>null)
    ]);
    if(typeof setAtributosData==="function")setAtributosData(atr);
    await fetchDato("datos/caracter.json").then(r=>r.ok?r.json():null).then(d=>{if(typeof setCaracterData==="function")setCaracterData(d)}).catch(()=>{});
    await fetchDato("datos/rasgos.json").then(r=>r.ok?r.json():null).then(d=>{if(typeof setRasgosData==="function")setRasgosData(d)}).catch(()=>{});
    LIBRO=per;
    SIMBOLOS=Array.isArray(sim)?sim:[];
    OCUP_DB=ocu||{};
    if(tit&&typeof setTitulosData==="function"){setTitulosData(tit);if(!$("#game").hidden&&current==="titulos")drawTitulos()}
    if(gab&&typeof setGabineteData==="function"){setGabineteData(gab)}
    if(typeof Heraldica!=="undefined"){Heraldica.setCasas(Array.isArray(cas)?cas:[]);if(typeof renderCasaFiltros==="function")renderCasaFiltros();else Heraldica.poblarSelect($("#f-casa"),LIBRO,"Toda casa")}
    if(pob&&typeof setPoblacionesData==="function")setPoblacionesData(pob);
    if(typeof renderNacFilter==="function")renderNacFilter();
    if(typeof renderSimFilter==="function")renderSimFilter();
    RETR={};(idx.retratos||[]).forEach(f=>{RETR[f.replace(/\.\w+$/,"")]="datos/retratos/"+f});
    ESTANCIAS={};(idx.estancias||[]).forEach(f=>{ESTANCIAS[f.replace(/\.\w+$/,"")]="datos/estancias/"+f});
    if(typeof gabSetExpImg==="function")gabSetExpImg(idx.expedientes);
    SIM_IMG={};(idx.simbolos||[]).forEach(f=>{SIM_IMG[f.replace(/\.\w+$/,"")]="datos/simbolos/"+f});
    ESCUDOS_IMG={};(idx.escudos||[]).forEach(f=>{ESCUDOS_IMG[f.replace(/\.\w+$/,"")]="datos/escudos/"+f});
    if(typeof Heraldica!=="undefined")Heraldica.setEscudosPropios(ESCUDOS_IMG);
    const ducMap={};(idx.ducados||[]).forEach(f=>{ducMap[f.replace(/\.\w+$/,"")]="datos/ducados/"+f});
    if(typeof setEscudosDucados==="function")setEscudosDucados(ducMap);
    const sedMap={};(idx.sedes||[]).forEach(f=>{sedMap[f.replace(/\.\w+$/,"")]="datos/sedes/"+f});
    if(typeof setEscudosSedesPropios==="function")setEscudosSedesPropios(sedMap);
    const corMap={};(idx.coronas||[]).forEach(f=>{corMap[f.replace(/\.\w+$/,"")]="datos/coronas/"+f});
    if(typeof setEscudosCoronasPropios==="function")setEscudosCoronasPropios(corMap);
    const pobMap={};(idx.poblaciones||[]).forEach(f=>{pobMap[f.replace(/\.\w+$/,"")]="datos/poblaciones/"+f});
    if(typeof setEscudosPoblacionesPropios==="function")setEscudosPoblacionesPropios(pobMap);
    try{drawFaces();if(!$("#game").hidden&&current==="gabinete"&&typeof drawGabinete==="function")drawGabinete();if(!$("#game").hidden&&current==="personajes"&&typeof perSubVista!=="undefined"){if(perSubVista==="cas")renderCasas();if(perSubVista==="sim")renderSimbolos();if(perSubVista==="ras")renderRasgos()}}catch(e){}
    fetchDato("datos/escudos.json").then(r=>r.ok?r.json():null).then(esc=>{
      if(esc&&esc.files&&typeof Heraldica!=="undefined"){
        Heraldica.setEscudos(esc.files);
        try{if(!$("#game").hidden&&current==="personajes"){if(perSubVista==="cas")renderCasas();else drawFaces()}if(typeof refrescarFichaCasa==="function")refrescarFichaCasa()}catch(e){}
      }
    }).catch(()=>{});
    try{if(!$("#selector").hidden&&modo==="existente")renderExistentes();if(!$("#game").hidden&&appMode==="partida"&&player?.existente){buildBar();if(current==="bio")drawBio()}}catch(e){}
    try{
      if(!$("#game").hidden&&(current==="palacio"||current==="dominio")){
        if(mapSel)goRoom(mapSel.id);
        else drawMap(current);
      }
    }catch(e){}
    activarEditorGH();
  }catch(e){console.warn("Modo estático: no se pudieron cargar los datos",e)}
});

/* Edición con llave de GitHub: subir retratos, imágenes de estancias y ocupantes al repositorio. */
async function activarEditorGH(){
  const st=$("#p-llave-st");
  if(db){st.textContent="En Claude se edita con tu cuenta de Claude; la llave no hace falta aquí.";return}
  if(!GH.tiene()){GH_OK=OWNER=false;st.textContent="Sin llave: solo lectura.";return}
  st.textContent="Comprobando la llave…";
  GH_OK=OWNER=await GH.comprobar();
  st.textContent=GH_OK?"Llave válida: puedes subir imágenes y asignar ocupantes. Los cambios tardan unos minutos en verse en otros dispositivos.":GH.error();
  if(mapSel&&mapSel.id&&document.querySelector(".zone.sel"))showRoom(mapSel.id,mapSel.n,mapSel.d);
  try{
    if(!$("#game").hidden&&current==="personajes"&&typeof perSubVista!=="undefined"){
      if(perSubVista==="cas"&&typeof renderCasas==="function")renderCasas();
      if(perSubVista==="sim"&&typeof renderSimbolos==="function")renderSimbolos();
    }
    if(!$("#game").hidden&&current==="francia"&&typeof showFranciaSelection==="function")showFranciaSelection();
    if(typeof refrescarFichaCasa==="function")refrescarFichaCasa();
  }catch(e){}
}
window.ghCambio=(col,id,d)=>{
  if(col==="retratos"){if(d)RETR[id]=d.img;else delete RETR[id];try{drawFaces();if(!$("#game").hidden&&current==="gabinete"&&typeof drawGabinete==="function")drawGabinete()}catch(e){}}
  if(col==="simbolos"){if(d)SIM_IMG[id]=d.img;else delete SIM_IMG[id];try{drawFaces();if(!$("#game").hidden&&current==="personajes"&&typeof perSubVista!=="undefined"&&perSubVista==="sim")renderSimbolos()}catch(e){}}
  if(col==="escudos"){if(d)ESCUDOS_IMG[id]=d.img;else delete ESCUDOS_IMG[id];if(typeof Heraldica!=="undefined")Heraldica.setEscudoPropio(id,d?d.img:null);try{drawFaces();if(!$("#game").hidden&&current==="personajes"&&typeof perSubVista!=="undefined"&&perSubVista==="cas")renderCasas();if(typeof refrescarFichaCasa==="function")refrescarFichaCasa()}catch(e){}}
  if(col==="ducados"){if(typeof setEscudoDucadoPropio==="function")setEscudoDucadoPropio(id,d?d.img:null)}
  if(col==="sedes"){if(typeof setEscudoSedePropio==="function")setEscudoSedePropio(id,d?d.img:null)}
  if(col==="coronas"){if(typeof setEscudoCoronaPropio==="function")setEscudoCoronaPropio(id,d?d.img:null)}
  if(col==="poblaciones"){if(typeof setEscudoPoblacionPropio==="function")setEscudoPoblacionPropio(id,d?d.img:null)}
  if(col==="estancias"){if(d)ESTANCIAS[id]=d.img;else delete ESTANCIAS[id]}
  if(col==="expedientes"){if(d)EXP_IMG[id]=d.img;else delete EXP_IMG[id];try{if(!$("#game").hidden&&current==="gabinete"&&typeof drawGabinete==="function")drawGabinete()}catch(e){}}
  if(col==="ocupantes"){if(d)OCUP_DB[id]=d;else delete OCUP_DB[id]}
  if((col==="estancias"||col==="ocupantes")&&!$("#game").hidden&&!$("#map-view").hidden&&$("#map-box .zone.sel")){
    if(col==="ocupantes"&&current==="palacio")goRoom(mapSel.id);
    else showRoom(mapSel.id,mapSel.n,mapSel.d);
  }
};
$("#p-llave-ok").onclick=()=>{const v=$("#p-llave").value.trim();if(!v)return;GH.guardar(v);$("#p-llave").value="";activarEditorGH()};
$("#p-llave-x").onclick=()=>{GH.quitar();activarEditorGH()};
