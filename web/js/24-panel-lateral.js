/* ---------- Panel lateral ----------
   En pantallas anchas (>= 1120 px), la barra lateral permanece fija a la derecha
   para no tapar ni reconfigurar el escritorio al abrir o cerrar fichas.
   En pantallas estrechas sigue siendo una hoja superpuesta. */
(()=>{
  const f=$("#ficha"); if(!f)return;
  const idle=document.createElement("aside");
  idle.id="ficha-idle";
  idle.className="ficha-idle";
  idle.setAttribute("aria-label","Panel lateral en reposo");
  f.before(idle);

  const renderIdle=()=>{
    const isGab=typeof current!=="undefined"&&current==="gabinete"&&typeof GAB_RAMA_BY_ID!=="undefined";
    let secMesa=null;
    if(isGab){
      const rama=GAB_RAMA_BY_ID[typeof gabRamaActual!=="undefined"?gabRamaActual:"consejos"];
      const gabId=typeof gabActualPorRama!=="undefined"&&rama?gabActualPorRama[rama.id]:rama?.raiz_id;
      const g=typeof GAB_BY_ID!=="undefined"?(GAB_BY_ID[gabId]||GAB_BY_ID[rama?.raiz_id]):null;
      secMesa=g?.ficha_mesa?g:(typeof GAB_DATA!=="undefined"?(GAB_DATA?.gabinetes||[]).find(x=>x.rama===rama?.id&&x.nivel===1&&x.ficha_mesa):null);
    }
    idle.innerHTML="";
    idle.append(
      el("span",{class:"label"},"⚜ Barra lateral · Versalles 1722"),
      el("h3",{class:"ficha-idle-tit"},"Ficha de detalle"),
      el("p",{class:"note"},"Pulsa cualquier personaje, silla, consejo, conflicto o tema para consultar su ficha completa aquí sin mover la sala."),
      secMesa&&typeof openFichaMesa==="function"?el("button",{type:"button",class:"btn sm",onclick:()=>openFichaMesa(secMesa.id,true)},`▸ Abrir ficha: ${secMesa.nombre}`):null
    );
  };

  window.syncFichaIdle=renderIdle;
  const sync=()=>{
    document.body.classList.toggle("con-ficha",!f.hidden);
    renderIdle();
  };
  new MutationObserver(sync).observe(f,{attributes:true,attributeFilter:["hidden"]});
  sync();
})();
