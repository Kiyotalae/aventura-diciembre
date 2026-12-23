'use strict';
// BASE DE PUNTOS · Cada partida terminada suma, de cualquier lado, gane o pierda.
// Dentro del portal guarda la aventura; por su cuenta, el navegador.
const puntos31=(()=>{
 const RANGOS=[[0,'Recién llegada'],[2500,'Pasajera frecuente'],[8000,'Trasnochadora'],[18000,'Dueña del andén'],[40000,'Leyenda de la Terminal 09']];
 const VACIA={total:0,partidas:0,escapes:0,sacrificios:0,mejor:0};
 const enPortal=parent!==window&&new URLSearchParams(location.search).get('portal')==='31';
 let base={...VACIA},ultima=null;
 const limpia=b=>Object.fromEntries(Object.keys(VACIA).map(k=>[k,Math.max(0,Math.floor(Number(b?.[k])||0))]));
 if(!enPortal)try{base=limpia(JSON.parse(localStorage.getItem('dv09Puntos')||'null'))}catch{}
 const rango=n=>RANGOS.filter(([m])=>n>=m).pop()[1];
 const varios=(n,t)=>n+' '+t+(n===1?'':'s');
 const cifra=n=>n.toLocaleString('es-GT');
 const caja=document.createElement('div');caja.id='base31';caja.hidden=true;$('roles').after(caja);
 function pinta(){
  caja.hidden=!base.partidas;if(!base.partidas)return;
  const sig=RANGOS.find(([m])=>m>base.total);
  caja.innerHTML='<strong>'+cifra(base.total)+' <small>puntos</small></strong><span>'+rango(base.total)+(sig?' · faltan '+cifra(sig[0]-base.total)+' para '+sig[1]:'')+'</span>'+
   '<span>'+varios(base.partidas,'partida')+' · '+varios(base.escapes,'escape')+' · '+varios(base.sacrificios,'sacrificio')+' · mejor noche '+cifra(base.mejor)+'</span>'+
   (ultima?'<ul>'+ultima.lineas.map(([t,n])=>'<li>'+t+' <b>+'+n+'</b></li>').join('')+'</ul>':'')
 }
 // Se llama una vez, cuando la partida termina de verdad.
 function cierra(){
  const L=[['Partida jugada',100]],gen=5-remaining,suma=(t,n)=>{if(n>0)L.push([t,n])};
  let escapo=0,caidos=0;
  if(role){
   caidos=survivors.filter(a=>a.state==='dead').length;
   suma('Fases de gancho',100*survivors.reduce((s,a)=>s+Math.min(3,a.phase||0),0));suma('Sacrificios',250*caidos);suma('Nadie escapó',caidos===4?500:0)
  }else{
   escapo=+(me.state==='escaped');
   suma('Generadores del equipo',80*gen);suma('Escapaste',600*escapo);suma('Compañeros a salvo',100*survivors.filter(a=>a!==me&&a.state==='escaped').length)
  }
  const total=L.reduce((s,[,n])=>s+n,0);
  ultima={total,lineas:L};
  base={total:base.total+total,partidas:base.partidas+1,escapes:base.escapes+escapo,sacrificios:base.sacrificios+caidos,mejor:Math.max(base.mejor,total)};
  if(enPortal)parent.postMessage({canal:'dann.31',tipo:'partida',base},location.origin==='null'?'*':location.origin);
  else try{localStorage.setItem('dv09Puntos',JSON.stringify(base))}catch{}
  pinta();return total
 }
 pinta();
 return {cierra,lee(b){base=limpia(b);pinta()},get base(){return base},get ultima(){return ultima}}
})();
