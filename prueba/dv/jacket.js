'use strict';
// DE DÓNDE VIENE JACKET · Se ve al ganar como superviviente y cada vez que se elige a Jacket.
// Homenaje propio al estilo de Hotline Miami: vista desde arriba, neón y cámara que se mece. Sin recursos de otros juegos.
// historia.js lo reproduce. H trae sus ayudas (tiempo, curvas, poses, humo).
function obraJacket(H){
 const M=1200,FIN=40;
 const C={calle:0,casa:5,mensaje:9.5,mascara:14,puesta:16,niebla:18,agarra:23,negro:26.4,despierta:27.6,cuatro:32.6,orden:36};
 const {V3,mezcla,suave,u01,pon,lejos,poses}=H;
 const DICE=[
  [9.8,11.5,'Contestadora','Tiene un mensaje nuevo.'],
  [11.7,14,'Contestadora','«Le dejamos un paquete en la mesa. Póngaselo… y espere al tren.»'],
  [32.9,35.8,'','Cuatro pasajeros bajaron del último tren.'],
  [37.4,39.8,'','Cuélgalos. Nadie sale de la Terminal 09.']
 ];
 let s=null,golpe=0;
 const t=()=>H.t;

 /* ------------------------------------------------------------ Escenario */
 function monta(){
  const g=new T.Group();g.position.y=M;scene.add(g);g.visible=false;
  const azar=landscapeRandom(19891);
  const mat=(c,e=.3)=>new T.MeshLambertMaterial({color:c,emissive:new T.Color(c).multiplyScalar(e)});
  const luz=c=>new T.MeshBasicMaterial({color:c,fog:false});
  const caja=(x,y,z,w,h,d,c,p=g)=>{const m=new T.Mesh(cube,c.isMaterial?c:mat(c));m.position.set(x,y+h/2,z);m.scale.set(w,h,d);p.add(m);return m};
  const brillo=(x,y,z,c,k,o=.6)=>{const m=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:o,fog:false}));m.position.set(x,y,z);m.scale.setScalar(k);g.add(m);return m};
  const piso=(x,z,w,d,fn,rx,rz)=>{
   const tex=paint(256,256,fn);tex.repeat.set(w/rx,d/rz);tex.magFilter=T.NearestFilter;
   const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map:tex,emissive:0x2a2030}));m.rotation.x=-Math.PI/2;m.position.set(x,.02,z);g.add(m)
  };
  const damero=(a,b)=>c=>{c.fillStyle=a;c.fillRect(0,0,256,256);c.fillStyle=b;c.fillRect(0,0,128,128);c.fillRect(128,128,128,128)};
  // Calle, banqueta y jardín.
  caja(0,-.2,14,90,.1,16,0x2a2440);caja(0,-.12,5.9,90,.14,2.1,0x6b4f86);caja(0,-.2,-10,90,.1,30,0x1d4a50);
  for(let i=-9;i<10;i++)caja(i*4.6,-.09,14.2,2.2,.02,.16,luz(0xffd46a));
  // Interior: sala, cocina y cuarto.
  piso(1.2,.0,9.4,8.8,damero('#1f8f95','#2fb0ae'),1.6,1.6);
  piso(-4.7,2,2.6,4.8,damero('#e0598f','#f4b6cf'),1.1,1.1);
  piso(-4.7,-2.5,2.6,4,c=>{c.fillStyle='#4a2374';c.fillRect(0,0,256,256);c.fillStyle='#e07a34';for(let i=0;i<4;i++)for(let j=0;j<4;j++)c.fillRect(i*64+(j%2)*32,j*64+20,30,22)},1.6,1.6);
  // Muros bajos con filo de neón, para mirar desde arriba.
  const muro=(x,z,w,d)=>{caja(x,0,z,w,1.25,d,0x3b1f5c);caja(x,1.25,z,w+.02,.05,d+.02,luz(0xff5fb0))};
  muro(0,-4.5,12.2,.22);muro(-6,0,.22,9);muro(6,0,.22,9);muro(-2.5,4.5,7.2,.22);muro(4.5,4.5,3.1,.22);
  muro(-3.35,-3.2,.18,2.5);muro(-3.35,3.6,.18,1.6);muro(-5.2,-.45,1.5,.18);
  // Sillón, alfombra, tele y consola.
  piso(.6,-1.4,4.4,3,c=>{c.fillStyle='#d33a75';c.fillRect(0,0,256,256);c.strokeStyle='#ffd27a';c.lineWidth=18;c.strokeRect(20,20,216,216);c.strokeStyle='#5ee0dc';c.lineWidth=9;c.strokeRect(52,52,152,152)},4.4,3);
  g.children[g.children.length-1].position.y=.035;
  caja(4.2,0,-1.5,1.1,.42,3,0xc42a5e);caja(4.75,.3,-1.5,.35,.6,3,0x971c4a);for(const z of [-2.85,-.15])caja(4.2,.2,z,1.1,.45,.32,0x971c4a);
  caja(-2.6,0,-1.5,.6,.45,1.9,0x5a3524);caja(-2.62,.45,-1.5,.55,.8,1.2,0x23202e);
  const tele=caja(-2.33,.55,-1.5,.03,.6,1,luz(0x9be8ff)),teleLuz=brillo(-2,1,-1.5,0x7fdcff,3.4,.5);
  // Mesa con el paquete y la máscara.
  caja(.6,0,-1.4,1.7,.5,.95,0x7a4a2c);caja(.6,.5,-1.4,1.5,.04,.8,0x9b623a);
  const paquete=new T.Group();g.add(paquete);paquete.position.set(.6,.54,-1.4);
  caja(0,0,0,.72,.05,.62,0xb98d58,paquete);for(const q of [-1,1]){caja(.36*q,0,0,.03,.22,.62,0xa67b48,paquete);caja(0,0,.31*q,.72,.22,.03,0xa67b48,paquete)}
  const mascara=new T.Group();g.add(mascara);rooster(mascara);mascara.position.set(.6,.93,-1.4);mascara.rotation.y=Math.PI;
  // Teléfono con contestadora.
  caja(-1.4,0,3.2,1,.72,.62,0x6b3f28);caja(-1.4,.72,3.2,.5,.1,.36,0xb92c3c);caja(-1.4,.84,3.2,.56,.07,.12,0x8d1c2c);caja(-.98,.72,3.2,.26,.07,.32,0x2a2733);
  const foco=brillo(-.98,.86,3.3,0xff2a20,.5,1),botoncito=caja(-.98,.79,3.28,.05,.03,.05,luz(0xff3020));
  // Cocina, cama y desorden.
  caja(-5.6,0,2.4,.7,.9,3.6,0xd8c9c0);caja(-5.55,0,.25,.8,1.5,.75,0xe9e4dc);caja(-5.6,.9,2.8,.5,.03,.9,0x3a3a44);
  caja(-4.9,0,-3.2,1.9,.45,2.2,0x5c3aa0);caja(-4.9,.45,-4,1.7,.14,.5,0xf3e3ee);caja(-4.9,.46,-2.9,1.92,.06,1.4,0xe8783a);
  for(let i=0;i<13;i++){const x=azar()*9-3,z=azar()*7.6-3.8;if(Math.abs(x-1.8)<.9&&z>-.5||Math.abs(x-.6)<1.3&&Math.abs(z+1.4)<1)continue;
   if(i%3)tube(g,x,.05,z,.05,.05,.26,[0x3f9b57,0xb7702c][i%2]).rotation.z=1.57;else caja(x,.03,z,.52,.05,.52,0xe3b26a).rotation.y=azar()*3}
  caja(5.5,0,3.4,.6,1.1,1.4,0x3a2a63);caja(5.18,.3,3.4,.03,.5,1.1,luz(0xffb347));
  // Letrero, palmeras y casas vecinas.
  const letrero=new T.Mesh(new T.PlaneGeometry(4.6,1.1),new T.MeshBasicMaterial({transparent:true,fog:false,map:paint(768,184,c=>{c.clearRect(0,0,768,184);c.shadowColor='#ff3f9e';c.shadowBlur=26;c.strokeStyle='#ffb3dc';c.lineWidth=7;c.font='italic bold 128px Arial';c.textAlign='center';for(let i=0;i<3;i++)c.strokeText('La Palma',384,134)})}));
  letrero.position.set(-2.6,1.95,4.68);g.add(letrero);brillo(-2.6,1.9,4.9,0xff3f9e,6,.35);
  for(const [x,z] of [[-8.5,6],[8.2,6.1],[-15,6.2],[15.5,6],[-9,-7],[9.5,-6.5]]){
   const p=new T.Group();p.position.set(x,0,z);g.add(p);
   for(let i=0;i<5;i++)tube(p,i*.1,.55+i*1.02,0,.13,.17,1.1,0x7a5145,7).rotation.z=-.1;
   for(let i=0;i<9;i++){const h=new T.Group();h.position.set(.5,5.2,0);h.rotation.y=i*.698+azar()*.2;p.add(h);
    for(let j=0;j<3;j++){const q=caja(.55+j*.72,-.02-j*j*.13,0,.85,.05,.5-j*.12,i%2?0x1f9d78:0x178a86,h);q.rotation.z=-.18-j*.24}}
  }
  for(const [x,c] of [[-19,0x7d2f74],[19,0x2f5f8f]]){caja(x,0,-1,12,1.6,9,c);caja(x,1.6,-1,12.1,.05,9.1,luz(x<0?0x54e0e6:0xffa64a))}
  // Coche: cuña de los ochenta.
  const coche=new T.Group();g.add(coche);
  caja(0,.28,0,4.3,.42,1.86,0xc9ced8,coche);caja(.2,.68,0,2.1,.44,1.6,0x20283a,coche);caja(.2,1.1,0,1.5,.05,1.5,0xc9ced8,coche);
  caja(1.55,.62,0,1.1,.1,1.74,0xaab0bd,coche);caja(-1.7,.66,0,.8,.12,1.8,0x8f95a3,coche);
  for(const a of [-1.35,1.35])for(const b of [-.84,.84]){const r=tube(coche,a,.32,b,.32,.32,.24,0x14121b);r.rotation.x=1.57}
  for(const b of [-.62,.62]){caja(2.15,.4,b,.03,.16,.4,luz(0xfff0c4),coche);caja(-2.15,.42,b,.03,.14,.5,luz(0xff2432),coche)}
  const faros=[-.62,.62].map(b=>{const f=brillo(0,0,0,0xffe7b0,2.6,.75);g.remove(f);coche.add(f);f.position.set(2.5,.5,b);return f});
  const haz=new T.Mesh(new T.PlaneGeometry(9,4.6),new T.MeshBasicMaterial({map:halo,color:0xffdf9a,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  haz.rotation.x=-Math.PI/2;haz.position.set(6.2,.03,0);coche.add(haz);
  // Él antes de la máscara: solo pelo y nuca, no se le ve la cara.
  const pelo=new T.Group();killer.model.add(pelo);pelo.position.y=1.7;pelo.visible=false;
  oval(pelo,0,0,-.01,.185,.22,.19,0xd8a37e);oval(pelo,0,.075,.03,.2,.2,.2,0xb98b4e);oval(pelo,0,.13,-.09,.17,.1,.13,0xc79a5c);
  const brasa=brillo(.7,1.6,-2.6,0x9c1812,7.5,.7);brasa.visible=false;
  // La niebla: humo denso en el borde y negro liso detrás.
  const niebla=H.nubes(380);scene.add(niebla);niebla.visible=false;
  niebla.material.uniforms.ca.value.setRGB(0,0,0);niebla.material.uniforms.cb.value.setRGB(.035,.012,.03);
  const telon=new T.Mesh(new T.RingGeometry(1,16,48),new T.MeshBasicMaterial({color:0,fog:false,side:T.DoubleSide}));
  telon.rotation.x=-Math.PI/2;telon.position.y=M+2.3;scene.add(telon);telon.visible=false;
  s={g,brasa,tele,teleLuz,mascara,foco,botoncito,letrero,coche,faros,pelo,niebla,telon,semillas:Array.from({length:380},()=>[azar(),azar(),azar(),azar()])}
 }

 /* ------------------------------------------------------------ Personaje */
 function camina(P,q,mira){
  // P: [segundo,x,z]. Las piernas se mueven solo si avanza.
  let i=1;while(i<P.length-1&&q>P[i][0])i++;
  const [a,x0,z0]=P[i-1],[b,x1,z1]=P[i],k=clamp((q-a)/(b-a),0,1),largo=Math.hypot(x1-x0,z1-z0),anda=k>0&&k<1&&largo>.05;
  const x=mezcla(x0,x1,k),z=mezcla(z0,z1,k),yaw=mira??(largo>.05?Math.atan2(x0-x1,z0-z1):0);
  pon(killer,x,M,z,yaw);
  if(anda){killer.dir.set(Math.sign(x1-x0)||.1,0,0);killer.walk=largo*k*3.1}
  return yaw
 }
 const brazos=(der,izq,ladoD=0,ladoI=0)=>{
  const [,l,,r]=killer.legs;l.rotation.x=der;l.rotation.z=ladoD;r.rotation.x=izq;r.rotation.z=ladoI
 };
 const sinMascara=si=>poses.push([killer,()=>{s.pelo.visible=si;visor.visible=!si;worldBat.visible=!si}]);

 /* ----------------------------------------------------------------- Tomas */
 function escena(dt){
  const T0=C,q=t(),mapa=q>=T0.negro,c={fov:50,niebla:.004,luz:.75,roll:0,tiembla:0,fondo:0x190a2c,sol:.12};
  poses.length=0;s.g.visible=!mapa;survivors.forEach(lejos);lejos(killer);torres31.alza(1);
  if(!mapa){
   // El fondo late entre morado, magenta y azul.
   const w=.5+.5*Math.sin(q*1.5),v=.5+.5*Math.sin(q*1.1+2);
   c.fondo=new T.Color().setRGB(.13+.2*w,.03+.05*v,.2+.16*v);
   const vaiven=.055*Math.sin(q*.85);
   s.mascara.visible=q<T0.puesta;s.mascara.position.y=.93+(q>15.15?6*(q-15.15)**2:0)+.004*Math.sin(q*2);
   const pasoCoche=1-(1-u01(.2,3.9))**2.4;s.coche.position.set(mezcla(-30,-1.2,pasoCoche),0,11.9);
   s.coche.children.forEach(o=>{if(o.isSprite||o.material?.map===halo)o.visible=q<4.4});
   const timbra=q>5.6&&q<9.6&&Math.sin(q*3.3)>-.1;
   s.foco.material.opacity=q<T0.mensaje?(timbra?1:.15):.55+.45*(Math.sin(q*11)>0);s.foco.scale.setScalar(timbra?.75:.5);
   s.tele.material.color.setHSL(.53+.04*Math.sin(q*13),.75,.5+.24*Math.abs(Math.sin(q*17)*Math.sin(q*7.7)));s.teleLuz.material.opacity=.25+.3*Math.abs(Math.sin(q*17));
   const apaga=suave(18.2,21.6);if(q>T0.niebla){s.tele.material.color.multiplyScalar(1-apaga);s.teleLuz.material.opacity*=1-apaga;s.foco.material.opacity*=1-apaga}
   s.brasa.visible=q>=T0.agarra;s.brasa.material.opacity=.75*suave(23,23.8)*(1-suave(25.35,25.8));
   s.letrero.material.opacity=(Math.sin(q*29)>.93?.4:1)*(1-apaga);
   if(q<T0.casa){
    const u=suave(-.5,5);
    Object.assign(c,{p:V3(mezcla(-7,-1,u),M+mezcla(16.5,11.5,u),mezcla(22,17.5,u)),l:V3(mezcla(-3,-.6,u),M,mezcla(7.5,6.4,u)),fov:46,roll:vaiven});
    if(q>4.05)camina([[4.05,-1.2,10.6],[5,1.2,7.2]],q),sinMascara(true)
   }else if(q<T0.mensaje){
    camina([[5,1.9,6.4],[6.5,1.9,3.2],[7.1,1.9,1.9],[8.5,-1.2,1.95],[8.75,-1.3,2.2]],q,q>8.5?Math.PI:undefined);sinMascara(true);
    const k=killer.pos;
    Object.assign(c,{p:V3(mezcla(.8,k.x*.55,suave(5,9)),M+mezcla(11.5,8.4,suave(5,9.4)),mezcla(1.4,1.2,suave(5,9))),up:V3(Math.sin(vaiven*1.6),0,-Math.cos(vaiven*1.6)),fov:52});
    c.l=c.p.clone().setY(M)
   }else if(q<T0.mascara){
    const u=u01(9.5,14);pon(killer,-1.35,M,2.25,Math.PI);sinMascara(true);poses.push([killer,()=>{brazos(.1,.75,-.08,.06)}]);
    Object.assign(c,{p:V3(mezcla(.55,.05,u),M+mezcla(1.28,1.12,u),mezcla(4.32,4.05,u)),l:V3(-1.12,M+.86,3.1),fov:mezcla(44,34,u),roll:vaiven*.7,luz:.6})
   }else if(q<T0.puesta){
    const u=u01(14,16);pon(killer,.6,M,-2.45,Math.PI);sinMascara(true);
    poses.push([killer,()=>{const a=suave(14.7,15.15);brazos(.35+.75*a+1.3*suave(15.15,15.7),.35+.75*a+1.3*suave(15.15,15.7),.2,-.2)}]);
    Object.assign(c,{p:V3(mezcla(1.2,.85,u),M+mezcla(1.12,1.02,u),mezcla(.75,.2,u)),l:V3(.6,M+.86,-1.4),fov:40,roll:-vaiven,luz:.5})
   }else if(q<T0.niebla){
    const u=u01(16,18);pon(killer,.6,M,-2.45,Math.PI);
    poses.push([killer,()=>{s.pelo.visible=false;brazos(.25,.1,-.05,.05);visor.rotation.z=.16*suave(16.7,16.95)*(1-suave(17.6,17.8))}]);
    Object.assign(c,{p:V3(mezcla(.95,.75,u),M+mezcla(1.15,1.3,u),mezcla(.1,-.55,u)),l:V3(.6,M+1.62,-2.45),fov:42,roll:.07*Math.sin(q*2),luz:.45})
   }else if(q<T0.agarra){
    // La niebla cierra el círculo. Retrocede y le tira dos batazos al vacío.
    camina([[18,.6,-.4],[19.5,1.9,2.2],[20.2,1.9,2.2],[21.6,.7,.5],[23,.7,.5]],q,q<19.6?undefined:q<21.9?Math.PI:Math.PI+suave(21.9,22.2)*2.5);
    golpe=q>=20.55&&q<21.3?q-20.55:q>=22.15&&q<22.9?q-22.15:-1;
    poses.push([killer,()=>{s.pelo.visible=false}]);
    Object.assign(c,{p:V3(1,M+mezcla(9.6,6.6,suave(18,23)),.9),fov:52,luz:mezcla(.6,.2,apaga),tiembla:.05*apaga});
    c.up=V3(Math.sin(vaiven*2+.1*apaga),0,-Math.cos(vaiven*2+.1*apaga));c.l=c.p.clone().setY(M);c.fondo.multiplyScalar(1-apaga)
   }else{
    const sube=phase01(q,23.5,25.3),jala=phase01(q,25.35,25.75),k=Math.sin(q*31)*.03*sube;
    pon(killer,.7+k,M+1.15*sube+.05*Math.sin(q*5),.5-7*jala*jala,Math.PI);
    poses.push([killer,()=>{s.pelo.visible=false;brazos(mezcla(.3,.9,sube)+.25*Math.sin(q*13)*sube,mezcla(.2,.8,sube)+.25*Math.sin(q*11+1)*sube,-1.15*sube,1.15*sube);
     killer.model.rotation.x=.28*sube+.5*jala;killer.legs[0].rotation.x=-.35*sube+.3*Math.sin(q*9)*sube;killer.legs[2].rotation.x=.25*sube-.3*Math.sin(q*9)*sube;visor.rotation.x=.45*sube}]);
    Object.assign(c,{p:V3(mezcla(1.6,1.1,u01(23,26.4)),M+mezcla(.85,.65,sube),mezcla(4.1,3.7,sube)),l:V3(.7,M+mezcla(1.35,2.1,sube),.4),fov:50,luz:.2,sol:0,tiembla:.03+.08*sube,fondo:0x020103,niebla:.03})
   }
  }else{
   const K=H.destino().points[4],yaw=H.destino().angles[4],f=V3(-Math.sin(yaw),0,-Math.cos(yaw)),r=V3(-f.z,0,f.x);
   c.fondo=undefined;
   if(q<T0.cuatro){
    // Despierta boca abajo y se levanta tieso, como si lo jalaran.
    const k=phase01(q,29.7,31.7),lado=(1-k)*.95,u=u01(27.6,32.6);
    pon(killer,K.x-f.x*lado,K.y,K.z-f.z*lado,yaw);
    poses.push([killer,()=>{s.pelo.visible=false;killer.model.position.y=K.y+.17*(1-k);killer.model.rotation.x=-Math.PI/2*(1-k);
     brazos(mezcla(2.5,.12,k)+.5*Math.sin(Math.PI*k),mezcla(2.2,.1,k),-.3*(1-k),.35*(1-k));visor.rotation.x=.5*(1-phase01(q,31.5,32.1))*k+.35*phase01(q,28.6,29.2)*(1-k);visor.rotation.z=.05*Math.sin(q*31)*(q>28.6&&q<29.3)}]);
    const cam=V3(K.x,K.y,K.z).addScaledVector(f,mezcla(2.7,3,u)).addScaledVector(r,mezcla(1.1,.6,u));
    Object.assign(c,{p:cam.setY(K.y+mezcla(.42,1.15,k)),l:V3(K.x+f.x*.35*(1-k),K.y+mezcla(.3,1.35,k),K.z+f.z*.35*(1-k)),fov:48,niebla:.045,luz:.4,roll:.08*(1-k),tiembla:.012})
   }else if(q<T0.orden){
    // Los cuatro, todavía junto al vagón.
    const u=u01(32.6,36);H.CAEN.forEach(([x,z,a],i)=>{const o=H.elenco()[i];pon(o,x,0,z,a);poses.push([o,{cabeza:[.05,.5*Math.sin(q*.9+i*2)]}])});
    Object.assign(c,{p:V3(mezcla(-19.2,-20,u),mezcla(3.4,2.9,u),mezcla(-29.6,-28.6,u)),l:V3(-25.2,1.15,-24.6),fov:mezcla(46,36,u),niebla:.03,luz:.34,roll:-.05,tiembla:.02})
   }else{
    const u=u01(36,FIN);pon(killer,K.x,K.y,K.z,yaw);
    poses.push([killer,()=>{s.pelo.visible=false;brazos(.2+.9*suave(37.2,38),.1,.1,.05);visor.rotation.x=-.16*(1-suave(36.3,37))}]);
    const d=mezcla(2.6,.62,u*u);
    Object.assign(c,{p:V3(K.x+f.x*d,K.y+mezcla(1.5,1.74,u),K.z+f.z*d),l:V3(K.x,K.y+1.75,K.z),fov:46,niebla:.05,luz:.24,tiembla:.012})
   }
  }
  killer.swingStart=golpe>=0?now-golpe:-10;golpe=-1;
  return c
 }

 /* ------------------------------------------------------------------ Luz */
 function luces(a,b,foco){
  const q=t(),L=(l,x,y,z,i,color)=>{l.position.set(x,y,z);l.intensity=i;l.color.set(color)},pulso=.5+.5*Math.sin(q*2.6);
  const guarda=foco.color.getHex();foco.intensity=0;
  if(q<C.casa){L(a,-2.6,M+2.4,6,1.8,0xff4fa8);L(b,s.coche.position.x+4,M+1.2,11.8,1.6,0xffe2a8)}
  else if(q<C.mensaje){L(a,-1,M+2.8,2.6,1.05,0xff7cc0);L(b,1.6,M+2.8,-1.2,1.05,0x6fe0ea)}
  else if(q<C.mascara){L(a,-.95,M+1.05,3.55,1.1+.7*(Math.sin(q*11)>0),0xff3a2c);L(b,1.8,M+2.2,1.5,.9,0x55d6e6)}
  else if(q<C.niebla){L(a,2.4,M+1.9,-.9,1.05+.5*pulso,0xff4fa8);L(b,-1.3,M+1.6,-1.2,1.05+.5*(1-pulso),0x58e0f0);foco.position.set(.7,M+2.2,.4);foco.intensity=.5}
  else if(q<C.agarra){const k=1-suave(18.4,22.6),f=Math.sin(q*37)>.4&&q>18.6?.25:1;L(a,1.2,M+2.6,1,.35+1.1*k*f,0xff7cc0);L(b,killer.pos.x,M+2.6,killer.pos.z,.9,0xffb0a0)}
  else if(q<C.negro){const y=killer.pos.y,k=1-phase01(q,25.4,25.9);L(a,1.7,y+1.1,2.3,2.3*k,0xffd2b0);L(b,-.5,y+2.3,-.9,2.6*k,0xff2414)}
  else if(q<C.cuatro||q>=C.orden){
   const k=killer.pos,y=killer.model.rotation.y,fx=-Math.sin(y),fz=-Math.cos(y),n=phase01(q,28,29.5);
   L(a,k.x+fx*1.5+fz*.8,k.y+(q<C.orden?1.1:1.25),k.z+fz*1.5-fx*.8,(q<C.orden?1.25:1.15)*n,0xffc49a);L(b,k.x-fx*1.1,k.y+2.3,k.z-fz*1.1,1.7*n,0xff2a14)
  }else{L(a,-21.4,1.9,-23,1.25,0xff7a4a);L(b,-25,2.6,-25.6,1.1,0xff4a30)}
  foco.color.setHex(guarda);
  redFan.visible=false;crimson.intensity=0
 }

 /* ---------------------------------------------------------------- Niebla */
 function efectos(){
  const q=t(),P=s.niebla.geometry.attributes.position,A=s.niebla.geometry.attributes.dato;let n=0;
  const pone=(x,y,z,k,o)=>{if(n<P.count&&o>.004){P.setXYZ(n,x,y,z);A.setXY(n++,k,o)}};
  s.telon.visible=false;
  if(q>=C.niebla&&q<C.agarra){
   const R=mezcla(9.5,1.75,phase01(q,18,23)),cx=mezcla(1.2,.7,suave(20,22)),cz=mezcla(.8,.5,suave(20,22));
   s.telon.visible=true;s.telon.position.set(cx,M+2.3,cz);s.telon.scale.setScalar(R+1.9);
   s.semillas.forEach(([a,b,d,e],i)=>{
    const w=a*TAU+q*(.12+.2*b)*(i%2?1:-1),lengua=.9*Math.sin(w*5+q*1.3+i%3)*(i%4===0),r=R+lengua*.8+2.6*d;
    pone(cx+Math.cos(w)*r,M+1.5+.7*e,cz+Math.sin(w)*r,2.2+1.5*b,.95)
   })
  }else if(q>=C.agarra&&q<C.negro){
   const k=killer.pos,cierra=phase01(q,23,25.6),z0=Math.max(k.z,-1.5);
   s.semillas.forEach(([a,b,d,e],i)=>{
    const w=a*TAU+q*(.9+1.6*b),h=(b+q*.23)%1,r=mezcla(2.3,.62,cierra*(i%3?1:.55))+.5*d;
    if(i%5<3)pone(.7+Math.cos(w)*r,M-.1+2.9*h+.9*cierra*h,z0+Math.sin(w)*r*.85,.45+.8*e,(Math.sin(w)>0?mezcla(.2,.42,cierra):.75)*Math.sin(Math.PI*h));
    else{const x=(a-.5)*9;pone(x,M+.2+3.4*b,1.9-d*4,1.9+1.5*e,(Math.abs(x-.7)<1.5?.03:mezcla(.12,.45,cierra))+.6*phase01(q,25.4,25.95))}
   })
  }else if(q>=C.despierta&&q<C.cuatro){
   const k=killer.pos,v=q-C.despierta;
   s.semillas.forEach(([a,b,d,e],i)=>{
    if(i>200)return;const w=a*TAU+v*.3*(i%2?1:-1),r=.9+2*d+.55*v;
    pone(k.x+Math.cos(w)*r,k.y+.15+1.3*b+.12*v,k.z+Math.sin(w)*r,1.3+1.2*e,.9*(1-phase01(v,.5+1.6*b,2.8+1.6*b)))
   })
  }else if(q>=C.orden){
   const k=killer.pos;s.semillas.forEach(([a,b,d,e],i)=>{
    if(i>150)return;const w=a*TAU+q*.35*(i%2?1:-1),r=1.05+1.2*d;
    pone(k.x+Math.cos(w)*r,k.y+.1+((b+q*.12)%1)*1.6,k.z+Math.sin(w)*r,.9+e,.55*Math.sin(Math.PI*((b+q*.12)%1)))
   })
  }
  s.niebla.visible=n>0;s.niebla.geometry.setDrawRange(0,n);P.needsUpdate=A.needsUpdate=true;
  s.niebla.material.uniforms.alto.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5
 }

 /* ---------------------------------------------------------------- Sonido */
 // Bajo sintetizado propio. Se hunde de tono cuando entra la niebla.
 const BAJO=[55,0,55,110,0,55,65.4,0,73.4,0,73.4,146.8,0,82.4,49,0],ALTO=[440,523.3,659.3,523.3,587.3,440,392,523.3];
 let pulso=-1;
 function ritmo(antes,q){
  if(q>=22.6)return;
  const baja=1-.55*phase01(q,18.2,22.4),paso=.142/(.55+.45*baja),n=Math.floor(q/paso);
  if(q<1||n===pulso)return;pulso=n;
  const v=q<C.mensaje||q>=C.mascara&&q<C.niebla?1:q<C.mascara?.3:.75*baja,f=BAJO[n%16]*baja;
  if(f)tone(f,.17,.085*v,'sawtooth',f*.985);
  if(n%4===0)tone(118*baja,.13,.13*v,'sine',42);
  if(n%8===4)cue('hit',.1*v,null,1.7);
  if(n%2===0&&q>2.4)tone(ALTO[(n>>1)%8]*baja*(n%32>15?.75:1),.2,.016*v,'square',ALTO[(n>>1)%8]*baja*.99)
 }
 const timbre=()=>{for(let i=0;i<9;i++)tone(i%2?1180:940,.05,.035,'square',i%2?1180:940,i*.055)};
 const SUENA=[
  [.3,()=>tone(70,3.4,.1,'sawtooth',46)],[3.9,()=>cue('gate',.18,null,.9)],[4.3,()=>cue('hit',.25,null,.8)],
  [5.7,timbre],[7.4,timbre],[6.4,()=>cue('wood',.18,null,1.2)],[8.8,()=>cue('ratchet',.22)],[9.6,()=>tone(1000,.5,.035,'sine')],[11.6,()=>cue('cock',.25,null,1.3)],[14,()=>cue('cock',.2,null,.8)],
  [15.15,()=>cue('gravel',.35,null,1.3)],[15.98,()=>{cue('mask',.8);cue('hit',.55,null,.8)}],[16.8,()=>cue('ratchet',.25,null,.6)],
  [18.3,()=>{cue('fail',.35,null,.7);cue('gate',.35,null,.3)}],[19.7,()=>cue('heart',.6)],[20.6,()=>cue('swing',.6)],[21.2,()=>cue('gate',.45,null,.27)],[21.4,()=>cue('heart',.7)],[22.2,()=>cue('swing',.6,null,.9)],
  [23.1,()=>{cue('stun',.5,null,.42);tone(58,3,.09,'sawtooth',104)}],[23.8,()=>cue('heart',.85)],[24.5,()=>cue('heart',.9)],[24.4,()=>cue('groan',.4,null,.5)],[25.2,()=>cue('heart',.95)],
  [25.36,()=>{cue('cry',.6,null,.45);cue('hit',.9,null,.5);cue('gate',.5,null,.45);tone(160,.8,.1,'sawtooth',34)}],[26.6,()=>tone(2850,2.4,.022,'sine',2500)],
  [28.2,()=>cue('heart',.45)],[28.9,()=>cue('ratchet',.3,null,.5)],[29.6,()=>cue('groan',.35,null,.45)],[30.4,()=>cue('heart',.55)],[31.7,()=>{cue('boot',.6);cue('hook',.2,null,.5)}],
  [32.65,()=>cue('stun',.4,null,.5)],[33.8,()=>cue('heart',.6)],[34.9,()=>cue('heart',.65)],[36,()=>{cue('hit',1,null,.5);cue('gate',.6,null,.35);tone(48,2.6,.12,'sawtooth',41)}],[37.3,()=>cue('swing',.5)],[38,()=>cue('heart',.8)],[38.7,()=>cue('heart',.85)],[39.4,()=>cue('heart',.95)]
 ];
 function mezcla2(z){
  const q=t();
  z('ruido',q<C.casa?.22*(1-suave(3,4.4)):q>=C.niebla&&q<C.negro?.75*suave(18,25):q>=C.orden?.25:0);
  z('viento',q>=C.niebla&&q<C.negro?.22*suave(18.5,24):q>C.despierta?.05:0);z('freno',0);
  const f=q<C.niebla?0:q<C.negro?.12*suave(18.5,24.5):q<C.despierta?0:.055+.05*suave(32,39);z('fondo',f,.3);z('quinta',f*.6,.3);
  return q<C.negro?36.7:41.2
 }
 function telonNegro(){
  const q=t(),corte=[5,9.5,14,16,18,32.6,36].reduce((m,x)=>Math.max(m,1-Math.abs(q-x)/.11),0);
  return Math.max(1-suave(0,.9),clamp(corte,0,1)*.9,suave(25.8,26.35)*(1-suave(27.7,28.9)),suave(39.5,FIN))
 }
 return {FIN,DICE,SUENA,CORTES:C,titulo:['MIAMI · 1989','Antes de la niebla'],
  prepara(){if(!s)monta();pulso=-1},
  escena,luces,efectos,ritmo,mezcla:mezcla2,telonNegro,
  vhs:()=>clamp(1-suave(18.5,23),0,1),
  orden:()=>suave(36.1,36.3)*(1-suave(37.1,37.35)),
  limpia(){if(!s)return;s.g.visible=s.niebla.visible=s.telon.visible=s.pelo.visible=false;visor.visible=true;visor.rotation.set(0,0,0);killer.swingStart=-10}
 }
}
