'use strict';
// Sólo en la casa. Se baja gradualmente el coste del lienzo en pantallas de alta densidad.
// La interfaz mantiene sus píxeles CSS. Las comparaciones a resolución fija omiten este ajuste.
const CalidadCasa=(()=>{
  const tactil=matchMedia('(pointer:coarse)').matches;
  const q=new URLSearchParams(location.search),manual=q.get('prueba')==='casa' && q.get('calidad');
  let base=0,prev=0,n=0,ms=0,lento=0,rapido=0,activa=false;
  const cambia=(r,d)=>{if(Math.abs(r.getPixelRatio()-d)>.01)r.setPixelRatio(d);};
  function medir(r){
    if(!base)base=r.getPixelRatio();
    if(manual==='fija'||(!manual&&(base<=1||!tactil)))return;
    if(!Jardin.dentro||Casa.editando||document.hidden){
      if(activa)cambia(r,base);activa=false;prev=n=ms=lento=rapido=0;return;
    }
    activa=true;
    if(manual==='baja'){cambia(r,Math.min(1,base*.78));return;}
    const t=performance.now(),d=t-prev;prev=t;
    if(d>200||d<1)return;
    n++;ms+=d;if(ms<2400)return;
    const media=ms/n;ms=n=0;
    lento=media>36?lento+1:0;rapido=media<19?rapido+1:0;
    if(lento>=3){cambia(r,Math.max(1,r.getPixelRatio()-.2));lento=0;}
    if(rapido>=6){cambia(r,Math.min(base,r.getPixelRatio()+.1));rapido=0;}
  }
  return medir;
})();
// Se llama desde el render existente. Sin panel en partidas normales.
const MedidorCasa=(()=>{
  const q=new URLSearchParams(location.search);
  if(q.get('prueba')!=='casa'||q.get('fps')!=='1')return null;
  const b=document.createElement('button');b.id='medidor-casa';b.type='button';
  b.title='Pulsa para empezar otra prueba de 30 segundos';
  document.body.appendChild(b);
  let tiempos=[],total=0,ultimo=0,pintado=0,lentos=0,max=0,fin=false;
  const reiniciar=()=>{tiempos=[];ultimo=total=pintado=lentos=max=0;fin=false;};
  b.onclick=reiniciar;b.onpointerdown=e=>e.stopPropagation();
  document.addEventListener('visibilitychange',()=>{ultimo=0;});
  return r=>{
    b.hidden=!(G.player && Jardin.dentro && !Casa.editando);
    if(b.hidden||document.hidden){ultimo=0;return;}
    if(fin)return;
    const ahora=performance.now();
    if(!ultimo){ultimo=ahora;return;}
    const ms=ahora-ultimo;ultimo=ahora;tiempos.push(ms);total+=ms;max=Math.max(max,ms);
    if(ms>100)lentos++;
    fin=total>=30000;
    if(ahora-pintado<400&&!fin)return;
    pintado=ahora;
    const n=tiempos.length,p95=tiempos.slice().sort((a,b)=>a-b)[Math.ceil(n*.95)-1],i=r.info;
    b.textContent=(n*1000/total).toFixed(1)+' FPS · '+(total/n).toFixed(1)+' ms · P95 '+p95.toFixed(1)+'\n'+
      lentos+' >100 ms · máx '+Math.round(max)+' ms\n'+
      i.render.calls+' dibujos · '+Math.round(i.render.triangles/1000)+'k Δ · '+i.memory.geometries+' G · '+i.memory.textures+' T\n'+
      r.domElement.width+'×'+r.domElement.height+' · '+(r.shadowMap.enabled?'sombras':'sin sombras')+' · '+r.getPixelRatio().toFixed(2)+'×\n'+
      (fin?'✓ 30 s':'● '+Math.floor(total/1000)+' / 30 s')+'    ↻ Reiniciar';
  };
})();
