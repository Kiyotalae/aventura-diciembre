'use strict';
// EL ÚLTIMO TREN · Llegada a la Terminal 09 antes de jugar.
// Cada toma se calcula a partir del segundo t, sin estado acumulado: se puede saltar o revisar cualquier punto.
const historia31=window.historia31=(()=>{
 const Y=400,PISO=.145,FIN=57.6;          // El viaje ocurre en un decorado aparte, muy por encima del mapa.
 const TOMAS={viaje:0,ventana:5,miran:10,vagon:14,crece:17,via:22,freno:26.5,caida:29.5,negro:35,pollo:35.8,suelo:42,ciudad:47.8,salida:52.8,juego:55};
 const NOMBRE={Vera:'#ffb38c',Leo:'#7fd7e8',Inés:'#f1d878',Sol:'#c9a4f2'};
 const DICE=[
  [5.6,9.6,'Vera','¡Miren! Ya empezaron los fuegos artificiales.'],
  [10.4,13.7,'Inés','Qué bonitos… Valió la pena tomar el último tren.'],
  [14.3,16.8,'Leo','Feliz Año Nuevo, equipo.'],
  [17.6,21.7,'Vera','Esperen… La ciudad se está haciendo más alta.'],
  [23,24.8,'Sol','¡El puente! ¡Está cortado!'],
  [24.9,26.6,'Leo','¡Agárrense!'],
  [44.5,47.5,'Vera','¿Están todos bien? ¿Dónde… caímos?'],
  [48.3,52.5,'Inés','Los edificios taparon la vía. Ya no hay por dónde volver.'],
  [52.9,54.9,'Sol','Ahí hay una salida, pero no tiene energía.'],
  [55.1,57.6,'','Enciende cinco generadores, abre la salida y escapa.']
 ];

 // Lugares donde caen. El primero es para quien lleva el jugador, mirando a la salida.
 const CAEN=[[-24.2,-24.4,1.29],[-26.9,-25.9,1.05],[-22.3,-26.1,1.5],[-27.2,-23.9,1.75]];
 // obra: null mientras corre la del tren; la de Jacket vive en jacket.js.
 let on=false,desdeTren=false,obra=null,jacket=null,fase=0,eligiendo=false,t=0,previo=0,seguido=0,plato=null,capa=null,vozTren=null,dicho=null,paso=0,camara=null;
 const u01=(a,b)=>clamp((t-a)/(b-a),0,1),suave=(a,b)=>phase01(t,a,b);
 const mezcla=(a,b,k)=>a+(b-a)*k;
 const V3=(x,y,z)=>new V(x,y,z);

 /* ------------------------------------------------------------ Recorrido */
 // Metros recorridos por el tren: 18 m/s y frenada desde que ven el puente cortado.
 function metros(q){
  const f=24.4,a=Math.min(q,f)*18;
  if(q<=f)return a;
  const s=Math.min(q-f,5.1);return a+18*s-.8*s*s
 }
 const rapidez=()=>t<24.4?18:Math.max(0,18-1.6*(t-24.4));
 const borde=()=>metros(TOMAS.freno)+11.5-metros(t);   // Metros hasta el corte del puente.
 // Curva suave por puntos [segundo, valores…].
 function curva(P,q){
  let i=1;while(i<P.length-1&&q>P[i][0])i++;
  const a=P[i-1],b=P[i],k=clamp((q-a[0])/(b[0]-a[0]),0,1),h=b[0]-a[0];
  const dif=(j,n)=>{const l=P[Math.max(0,j-1)],r=P[Math.min(P.length-1,j+1)];return j===0||j===P.length-1?0:(r[n]-l[n])/(r[0]-l[0])};
  return a.slice(1).map((v,m)=>{
   const n=m+1,A=i===1?(b[n]-v)/h:dif(i-1,n),B=dif(i,n),k2=k*k,k3=k2*k;
   return (2*k3-3*k2+1)*v+(k3-2*k2+k)*h*A+(3*k2-2*k3)*b[n]+(k3-k2)*h*B
  })
 }
 const [r1,r2]=REPOSO31;
 //            seg   x     y    z      balanceo giro  cabeceo
 const VUELO=[[[0,-62,8.1,-19,0,0,0],[.7,-48,8.1,-19,0,0,0],[1.1,-40.6,7.8,-19,.02,0,-.12],[1.5,-34.8,5.3,-19,.05,.02,-.42],[1.85,-31.8,2.1,-19.1,.1,.04,-.41],
   [2.3,-29.6,.62,-19.5,.3,.1,-.04],[2.8,-27.6,.2,-20.1,.02,.17,-.05],[3.5,...r1.p,...r1.r]],
  [[0,-73,8.1,-19,0,0,0],[.7,-59,8.1,-19,0,0,0],[1.1,-51.6,8.1,-19,0,0,0],[1.5,-45.6,8.1,-19,0,0,-.03],[1.9,-41.7,7.5,-19,.03,0,-.3],[2.3,-39,4.9,-19,.06,0,-.62],[2.65,-37.8,3.42,-19,.07,0,-.76],[3,...r2.p,...r2.r]]];
 function coloca(g,[x,y,z,a,b,c]){g.position.set(x,y,z);g.rotation.set(a,b,c)}

 /* ------------------------------------------------------------- Decorado */
 // Humo en puntos: [tamaño, opacidad] por partícula y dos colores de mezcla.
 function nubes(N){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('dato',new T.BufferAttribute(new Float32Array(N*2),2));
  const p=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{mapa:{value:vapor},alto:{value:600},ca:{value:new T.Color(.24,.25,.29)},cb:{value:new T.Color(.52,.49,.47)}},
   vertexShader:'attribute vec2 dato;varying float a;varying vec2 q;uniform float alto;void main(){a=dato.y;q=fract(position.xz*.37);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(700.,dato.x*alto/max(.4,-m.z));}',
   fragmentShader:'uniform sampler2D mapa;uniform vec3 ca,cb;varying float a;varying vec2 q;void main(){vec2 c=gl_PointCoord-.5;float d=1.-smoothstep(.05,.5,length(c));float n=texture2D(mapa,fract(q+gl_PointCoord*.4)).r*.6+texture2D(mapa,fract(q*1.7+gl_PointCoord*1.1)).r*.5;n=smoothstep(.13,.46,n);gl_FragColor=vec4(mix(ca,cb,n),min(1.,a*d*(.12+1.35*n)));}'}));
  p.frustumCulled=false;return p
 }
 function cartel(w,h,color,lineas){
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:paint(768,Math.round(768*h/w),(c,W,H)=>{
   c.fillStyle='#10171c';c.fillRect(0,0,W,H);c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
   lineas.forEach(([s,k,y])=>{c.font='bold '+k*H+'px monospace';c.fillText(s,W/2,y*H,W*.94)})
  })}))
 }
 function monta(){
  const g=new T.Group(),azar=landscapeRandom(3112),M=c=>new T.MeshLambertMaterial({color:c});
  g.position.y=Y;scene.add(g);g.visible=false;
  const pieza=(x,y,z,w,h,d,c,p=g)=>{const m=new T.Mesh(cube,c.isMaterial?c:M(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m};
  const largo=340,tablero=[];
  const tira=(...a)=>tablero.push(pieza(...a));
  tira(0,-.36,0,largo,.7,5.6,0x4b5058);
  for(const s of [-1,1]){
   tira(0,.33,s*2.68,largo,.72,.2,0x363e49);tira(0,.71,s*2.68,largo,.06,.27,0xa8803f);
   tira(0,.1,s*.89,largo,.11,.14,0xa9b0ac);tira(0,5.1,s*.3,largo,.03,.03,0x12161d)
  }
  // Piezas que pasan: durmientes cada 0,76 m; postes y pilares cada 14 m.
  function repite(L,cada,mat){
   const n=Math.ceil(largo/cada),m=new T.InstancedMesh(cube,mat,n*L.length);
   let k=0;for(let i=0;i<n;i++)for(const [x,y,z,w,h,d] of L){
    dummy.position.set(-largo/2+i*cada+x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();m.setMatrixAt(k++,dummy.matrix)
   }
   m.frustumCulled=false;m.userData.grupo=L.length;g.add(m);return m
  }
  const pasa=[
   [repite([[0,.02,0,.24,.07,2.5]],.76,M(0x3d3029)),.76],
   [repite([[0,2.7,-2.55,.16,5.4,.16],[0,5.25,-1.2,.1,.1,2.8],[0,-8,0,1.6,15,2.6],[0,-1,0,2.4,.7,5]],14,M(0x2a323d)),14],
   [repite([[0,5.02,-1.75,.5,.09,.22]],14,new T.MeshBasicMaterial({color:0xffd49a})),14]
  ];
  // Ciudad: fachadas quietas y gigantes que brotan durante el viaje. Usan el material de las torres del mapa.
  const casas=[],gigantes=[];
  for(let i=0;i<104;i++){
   const s=i%2?1:-1;casas.push({x:azar()*largo,z:s*(17+azar()*58),w:8+azar()*7,d:8+azar()*6,top:-7+azar()*(i%5?11:20)})
  }
  for(let i=0;i<52;i++){
   const s=i%2?1:-1;gigantes.push({x:i*largo/52+azar()*3,z:s*(13.5+azar()*13),w:7+azar()*5,d:8+azar()*5,top:26+azar()*36,e:azar()})
  }
  const ciudad=new T.InstancedMesh(torres31.geo,torres31.mat,casas.length+gigantes.length);
  ciudad.frustumCulled=false;ciudad.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(ciudad);
  // Luces de la calle, muy abajo.
  const xyz=[],rgb=[];
  for(let i=0;i<420;i++){
   xyz.push(azar()*largo*2-largo,-13+azar()*2,(azar()-.5)*130);
   const c=new T.Color([0xffb060,0xffd9a0,0x86d9e0,0xff5a3c][Math.floor(azar()*4)]);rgb.push(c.r,c.g,c.b)
  }
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(xyz,3));lg.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const luces=new T.Points(lg,new T.PointsMaterial({map:halo,size:2.1,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  luces.frustumCulled=false;g.add(luces);
  // Letrero de la próxima parada, dentro del vagón.
  // Fuegos artificiales: explosiones con hora, sitio y color fijos.
  const FN=1500,fg=new T.BufferGeometry();
  for(const [k,n] of [['position',3],['tono',3],['tam',1]])fg.setAttribute(k,new T.BufferAttribute(new Float32Array(FN*n),n));
  const fuegos=new T.Points(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{mapa:{value:halo},alto:{value:600}},
   vertexShader:'attribute vec3 tono;attribute float tam;varying vec3 c;uniform float alto;void main(){c=tono;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,max(1.6,tam*alto/max(.4,-m.z)));}',
   fragmentShader:'uniform sampler2D mapa;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(mapa,gl_PointCoord).a*1.35,1.);}'}));
  fuegos.frustumCulled=false;g.add(fuegos);
  const letrero=cartel(1.5,.42,'#ffb84f',[['PRÓXIMA PARADA',.27,.28],['TERMINAL 09',.42,.69]]);
  letrero.position.set(3.9,2.42,0);letrero.rotation.y=-Math.PI/2;g.add(letrero);
  // Borde roto del puente: concreto partido, varillas y rieles colgando sobre el vacío.
  const corte=new T.Group(),avisos=[];g.add(corte);
  for(let i=0;i<16;i++){
   const s=.35+azar()*.75,m=new T.Mesh(rock,M([0x5c6067,0x4b4e55,0x6d6f74][i%3]));
   m.position.set(-.35+azar()*.9,-.15-azar()*.7,-2.7+i*.36);m.scale.set(s,s*.8,s);m.rotation.set(azar()*6,azar()*6,0);corte.add(m)
  }
  for(const s of [-1,1]){
   for(let j=0;j<5;j++){pieza(.3+j*.5,.08-j*j*.11,s*(.89+.06*j),.62,.1,.14,0x8f6a52,corte).rotation.z=-.16-.2*j}
   for(let j=0;j<6;j++){const v=pieza(.35+azar()*.5,-.35-azar()*.35,s*(.25+j*.42),1.1,.045,.045,0x7a4432,corte);v.rotation.z=.5-azar()*1.3;v.rotation.y=azar()-.5}
   pieza(-.5,.75,s*2.68,.9,.3,.34,0x6b6e75,corte).rotation.z=.3*s;
   const l=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffa024,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
   l.position.set(-.8,1.25,s*2.65);corte.add(l);avisos.push(l);
   pieza(-.8,.95,s*2.68,.16,.5,.16,0x272b32,corte)
  }
  // Oscuridad donde aparece el pollo: brillo rojo al fondo y humo negro delante.
  const vacio=new T.Group();vacio.position.y=2*Y;scene.add(vacio);vacio.visible=false;
  const brasa=new T.Sprite(new T.SpriteMaterial({map:halo,color:0x7d1410,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));vacio.add(brasa);
  const ojos=[-1,1].map(()=>{const o=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffa133,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,fog:false}));o.renderOrder=60;vacio.add(o);return o});
  const faro=new T.Sprite(brasa.material.clone());faro.material.color.set(0xffe2ae);faro.material.opacity=.8;faro.scale.setScalar(3.2);g.add(faro);
  // Chispas y polvo, compartidos por las dos partes.
  const chispas=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xffc26a}),150);chispas.frustumCulled=false;scene.add(chispas);
  const trozos=new T.InstancedMesh(rock,M(0x77787f),70);trozos.frustumCulled=false;scene.add(trozos);
  const polvo=nubes(150);scene.add(polvo);
  const semillas=Array.from({length:150},()=>[azar(),azar(),azar(),azar(),azar()]);
  plato={g,largo,tablero,pasa,casas,gigantes,ciudad,luces,letrero,corte,avisos,vacio,brasa,ojos,fuegos,faro,chispas,trozos,polvo,semillas}
 }
 /* --------------------------------------------------- Fuegos artificiales */
 // Cada uno: [segundo, x, y, z, color, radio, tipo]. Salen donde mira la cámara de ese momento.
 const COHETES=(()=>{
  const azar=landscapeRandom(20261),C=[0xffc65a,0xff5f7e,0x6fd0ff,0xb98bff,0x7dffb0,0xfff0cf,0xff8a3d],L=[];
  for(let s=-1.6,i=0;s<22;s+=.2+azar()*.24,i++){
   const q=s<4.6?[azar()*88-44,11+azar()*17,-58-azar()*20]:s<13.4?[azar()*62-31,9+azar()*19,52+azar()*20]:s<16.8?[8+azar()*46,8+azar()*20,34+azar()*24]:[58+azar()*34,18+azar()*20,azar()*62-36];
   L.push([s,...q,C[Math.floor(azar()*C.length)],9+azar()*8,i%4,azar()*6.28])
  }
  return L
 })();
 const tinte=new T.Color(),blanco=new T.Color(0xffffff),resplandor=new T.Color();
 function cielo(){
  const {fuegos}=plato,{position:P,tono:K,tam:Z}=fuegos.geometry.attributes;let n=0,luz=0;
  resplandor.setRGB(0,0,0);
  const punto=(x,y,z,c,k,s)=>{if(n<P.count&&k>.01){P.setXYZ(n,x,y,z);K.setXYZ(n,c.r*k*1.9,c.g*k*1.9,c.b*k*1.9);Z.setX(n++,s*2.1)}};
  for(const [s,x,y,z,color,radio,tipo,g] of COHETES){
   const e=t-s;if(e<-1||e>2.7)continue;tinte.set(color);
   if(e<0){
    // Estela que sube.
    const u=1+e;for(let j=0;j<8;j++){const w=Math.max(0,u-j*.035);punto(x+Math.sin(g+w*9)*.25,y-34*(1-w)*(1-w*.15),z,j?tinte:blanco,(1-j/8)*.8,.5)}
    continue
   }
   const abre=1-Math.exp(-2.9*e),apaga=(1-phase01(e,.9,2.6))*(tipo===3?1.15:1);
   if(e<.35)punto(x,y,z,tinte,.34*(1-e/.35),radio*1.5);
   const N=tipo===2?64:96;
   for(let j=0;j<N;j++){
    let a,b,c;
    if(tipo===2){const v=j/N*TAU;a=Math.cos(v);b=Math.sin(v)*.92;c=Math.sin(v+g)*.4}                 // anillo
    else{const h=1-2*(j+.5)/N,v=j*2.39996+g,r=Math.sqrt(1-h*h);a=r*Math.cos(v);b=h;c=r*Math.sin(v)}   // esfera
    const m=radio*abre*(tipo===1&&j%3===0?.5:1),cae=(tipo===3?3.4:1.5)*e*e,titila=e>1?.45+.55*Math.sin(t*31+j*7.1):1;
    const w=apaga*titila*(e<.25?1.3:1);
    if(tipo===1&&j%3===0)punto(x+a*m,y+b*m-cae,z+c*m,blanco,w,.62);
    else{punto(x+a*m,y+b*m-cae,z+c*m,tinte,w,.78);if(tipo===3&&j%2)punto(x+a*m*.9,y+b*m*.9-cae*.78,z+c*m*.9,tinte,w*.45,.6)}
   }
   const k=Math.exp(-3.1*e);luz+=k;resplandor.r+=tinte.r*k;resplandor.g+=tinte.g*k;resplandor.b+=tinte.b*k
  }
  if(luz>.001)resplandor.multiplyScalar(1/luz);
  fuegos.geometry.setDrawRange(0,n);P.needsUpdate=K.needsUpdate=Z.needsUpdate=true;
  fuegos.material.uniforms.alto.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5;
  plato.brillo=Math.min(1.5,luz)
 }
 function mueveCiudad(){
  const D=metros(t),{largo:L,g}=plato,vuelta=x=>((x-D)%L+L)%L-L/2,sube=clamp((t-16.7)/7,0,1);
  plato.pasa.forEach(([m,c])=>m.position.x=-(D%c));
  // El tablero, los rieles y los postes terminan en el corte.
  const fin=t>=TOMAS.via&&t<TOMAS.freno?Math.min(L/2,borde()):L/2;
  for(const m of plato.tablero){m.scale.x=fin+L/2;m.position.x=(fin-L/2)/2}
  plato.pasa.forEach(([m,c])=>m.count=clamp(Math.floor((fin-.4+L/2+D%c)/c)+1,0,Math.ceil(L/c))*m.userData.grupo);
  plato.corte.visible=fin<L/2;plato.corte.position.x=fin;
  for(const l of plato.avisos){const k=Math.sin(t*9)>-.2?1:.12;l.material.opacity=.9*k;l.scale.setScalar(1.5+2.6*clamp(fin/60,0,1))}
  plato.luces.position.x=-(D*.94%L);
  let k=0;dummy.rotation.set(0,0,0);
  for(const o of plato.casas){dummy.position.set(vuelta(o.x),o.top,o.z);dummy.scale.set(o.w,60,o.d);dummy.updateMatrix();plato.ciudad.setMatrixAt(k++,dummy.matrix)}
  for(const o of plato.gigantes){
   const v=phase01(sube*1.45-o.e*.45,0,1);
   dummy.position.set(vuelta(o.x),-16+(o.top+16)*v,o.z);dummy.scale.set(o.w,90,o.d);dummy.updateMatrix();plato.ciudad.setMatrixAt(k++,dummy.matrix)
  }
  plato.ciudad.instanceMatrix.needsUpdate=true
 }

 /* ------------------------------------------------------------- Efectos */
 function pieza(m,i,x,y,z,a,b,c,r=0,s=0){
  dummy.position.set(x,y,z);dummy.rotation.set(r,s,r*.7);dummy.scale.set(a,b,c);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
 }
 function efectos(){
  if(obra){obra.efectos();return}
  const {chispas,trozos,polvo,semillas}=plato;let n=0,k=0,h=0;
  const P=polvo.geometry.attributes.position,A=polvo.geometry.attributes.dato;
  const nube=(x,y,z,tam,op)=>{if(h<P.count&&op>.003){P.setXYZ(h,x,y,z);A.setXY(h++,tam,op)}};
  if(t>=24.4&&t<TOMAS.caida){
   // Ruedas bloqueadas: chispas hacia atrás a ambos lados.
   const f=clamp((t-24.4)*1.4,0,1);
   for(let i=0;i<120*f;i++){
    const [a,b,c,d]=semillas[i],q=(t*(1.7+b)+a)%1,s=i%2?1:-1,x=[3.5,1.5,-7,-13][i%4];
    pieza(chispas,n++,x-q*(5+6*c),Y+.16+(1.2+2.4*d)*q-3.4*q*q,s*(.95+q*(.3+1.3*b)),.3*(1-q),.022,.022,0,.2*s)
   }
  }
  if(t>=TOMAS.caida&&t<TOMAS.negro){
   const v=t-TOMAS.caida,c=vagones31[0].position;
   // Trozos del viaducto: caen por su peso y se quedan en el suelo.
   for(let i=0;i<70;i++){
    const [a,b,d,e,f]=semillas[i],q=v-(1+a*.75);if(q<0)continue;
    const x0=VIA31.fin+a*2,vy=1+3.4*b,y=8+vy*q-6.4*q*q,suelo=q>(vy+Math.sqrt(vy*vy+205))/12.8,s=.14+.55*e*e;
    const tq=suelo?(vy+Math.sqrt(vy*vy+205))/12.8:q;
    pieza(trozos,k++,x0+(3+9*d)*tq,suelo?s*.3:y,VIA31.z+(f-.5)*(3+5*tq),s,s*.8,s*.9,tq*(3+4*b),tq*2.6)
   }
   // Roce del primer vagón con el muro y el suelo.
   if(v>1.8&&v<3.6)for(let i=0;i<110;i++){
    const [a,b,d,e]=semillas[i],q=(v*(1.6+b)+a)%1,s=i%2?1:-1,w=1-phase01(v,2.7,3.6);
    pieza(chispas,n++,c.x-3+d*7-q*2.5,.12+(1.4+3*e)*q-4*q*q,c.z+s*(1.4+q*(1+2.2*b)),.26*(1-q)*w,.025,.025,0,s*.6)
   }
   for(let i=0;i<P.count;i++){
    const [a,b,d,e,f]=semillas[i],q=v-(1.75+a*1.7);if(q<0)continue;
    const x=mezcla(-34,-22,a)+(d-.5)*(2+3*q),z=mezcla(-19,-21,a)+(e-.5)*(3+4*q);
    nube(x,.4+q*(.35+.8*b),z,1.5+2.6*(1-Math.exp(-q)),.34*phase01(q,0,.3)*(1-phase01(q,1.6,4+f)))
   }
  }
  const u=polvo.material.uniforms,negro=t>=TOMAS.pollo&&t<TOMAS.suelo;
  if(negro){u.ca.value.setRGB(0,0,0);u.cb.value.setRGB(.06,.03,.034)}else{u.ca.value.setRGB(.24,.25,.29);u.cb.value.setRGB(.52,.49,.47)}
  if(negro){
   // Humo negro que hierve hacia arriba y se abre alrededor de la cara.
   const v=t-TOMAS.pollo,abre=phase01(v,1.6,3.6);
   for(let i=0;i<P.count;i++){
    const [a,b,d,e,f]=semillas[i],q=(v*(.13+.12*b)+a)%1,ang=f*TAU+v*(.25+.3*d)*(i%2?1:-1);
    const cerca=i%3===0,r=(cerca?.42+.3*abre:.75+.8*e)+.35*q;
    const x=Math.cos(ang)*r*1.25,y=2*Y+.2+2.6*q-(cerca?.75*abre:0),z=cerca?-.42-.3*d:Math.sin(ang)*r*.9+.35;
    // Jirones que cruzan por delante de la cara.
    if(i%8===0){nube(Math.sin(v*(.5+.4*d)+f*TAU)*.62,2*Y+1.25+1.05*((v*.11+b)%1),-.75,.42+.35*e,.8*Math.sin(Math.PI*((v*.11+b)%1)));continue}
    nube(x,y,z,.7+1.1*e,(cerca?.95-.3*abre:.78)*Math.sin(Math.PI*q))
   }
  }
  if(t>=TOMAS.suelo&&!negro){
   // Polvo que tarda en asentarse alrededor de los vagones.
   const v=t-TOMAS.suelo;
   for(let i=0;i<46;i++){
    const [a,b,d,e]=semillas[i];
    nube(mezcla(-36,-21,a)+Math.sin(t*.2+i)*.7,.3+1.7*b+.05*v,-20.4+(d-.5)*7,2.3+2*e,.12*(1-phase01(v,4+6*b,13+2*b)))
   }
   // La ciudad levanta tierra detrás del muro.
   if(t>TOMAS.ciudad&&t<TOMAS.salida&&!negro)for(let i=46;i<120;i++){
    const [a,b,d,e]=semillas[i],q=((t-TOMAS.ciudad)*.33+a)%1;
    nube(-44-6*b,4+q*7,-46+d*52,4+5*q,.22*Math.sin(q*Math.PI)*(1-phase01(t,51.4,52.8)))
   }
  }
  chispas.count=n;trozos.count=k;chispas.instanceMatrix.needsUpdate=trozos.instanceMatrix.needsUpdate=true;
  polvo.geometry.setDrawRange(0,h);P.needsUpdate=A.needsUpdate=true;
  polvo.material.uniforms.alto.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5
 }

 /* ------------------------------------------------------------ Personajes */
 const armado=a=>a.i?a.costume:skin,raiz=a=>a.i?a.model:skin.root,giro=new T.Euler(0,0,0,'YXZ');
 // Se aplica después del dibujado normal del juego, que ya dejó caras, manos y ropa en su sitio.
 function pose(a,o){
  const g=raiz(a),m=armado(a);
  if(o.p)g.position.copy(o.p);
  g.quaternion.setFromEuler(giro.set(o.cae||0,o.giro??a.model.rotation.y,o.lado||0));
  if(o.tronco)m.spine.rotation.set(...o.tronco);
  if(o.cabeza)m.head.rotation.set(o.cabeza[0],o.cabeza[1],0);
  if(o.baja){m.spine.position.y-=o.baja*(a.i?1:1/skin.root.scale.y);for(const l of m.limbs)l.hip.position.y=m.spine.position.y}
  m.limbs.forEach((l,i)=>{
   if(o.brazos){l.arm.rotation.set(o.brazos[i][0],0,o.brazos[i][1]);l.elbow.rotation.x=o.brazos[i][2]||0}
   if(o.piernas){l.hip.rotation.set(o.piernas[i][0],0,o.piernas[i][1]||0);l.knee.rotation.x=o.piernas[i][2]||0}
  })
 }
 const elenco=()=>[me,...survivors.filter(a=>a!==me)];
 function pon(a,x,y,z,yaw=0){a.pos.set(x,y,z);a.model.rotation.y=yaw;a.dir.set(0,0,0);a.sprint=false;a.grounded=true}
 const lejos=a=>pon(a,0,-60,0);
 // Del suelo a ponerse de pie. k=0 boca abajo, k=1 erguido.
 function levanta(a,k,[x,z,yaw],dolor=0){
  const s=Math.sin(Math.PI*k),e=phase01(k,.0,.38),r=phase01(k,.42,1),cae=-Math.PI/2*(1-phase01(k,.16,.8));
  const atras=.8*(1-r);
  pose(a,{p:V3(x+Math.sin(yaw)*atras,.17*(1-r)+.02*Math.sin(now*2+a.i)*(1-k),z+Math.cos(yaw)*atras),giro:yaw,cae,
   tronco:[.35*e*(1-r)-.42*s*r-dolor*.12,0,.06*Math.sin(now*1.7+a.i)*(1-r)],cabeza:[.25*(1-k)+.2*s,.7*(1-e)],
   brazos:[[mezcla(mezcla(2.3,.95,e),.2,r),-.35*(1-e)-.1,.5*(1-r)+.2],[mezcla(mezcla(1.7,.8,e),dolor?.7:.2,r),.3*(1-e)+.08,.7*(1-r)+(dolor?1.4:.2)]],
   piernas:[[1.2*s+.03,-.06,-2.05*s],[.85*s-.03,.06,-1.85*s-.04]],baja:.37*s*s})
 }
 const poses=[];                       // Se rellenan antes de dibujar y se aplican después.
 function gato(x,y,z,cara,accion,dt){
  const v=visitors[0];v.root.visible=true;v.root.position.set(x,y,z);v.root.rotation.y=cara;v.bag.visible=accion==='cargar'||accion==='reparto';
  playCat(v,accion);v.mixer.update(dt)
 }

 /* ------------------------------------------------------------------ Tomas */
 function escena(dt){
  const T0=TOMAS,D=metros(t),L=elenco(),viaje=t<T0.caida;
  poses.length=0;plato.g.visible=viaje;visitors[0].root.visible=false;
  survivors.forEach(lejos);lejos(killer);
  const [v1,v2]=vagones31,tiembla=viaje?clamp((t-24.4)/2.5,0,1):0;
  for(const v of vagones31)v.userData.hojas.visible=viaje||t<T0.caida+1.85;
  const c={fov:60,niebla:.02,luz:.5,roll:0,tiembla:0};
  if(viaje){
   const s=Math.sin(t*9.7)*.006+Math.sin(t*23)*.003,b=.05*tiembla;
   coloca(v1,[0,Y+Math.abs(s),0,s+Math.sin(t*31)*b,Math.sin(t*19)*b*.5,Math.sin(t*27)*b*.35]);
   coloca(v2,[-10.9,Y+Math.abs(s),0,-s+Math.sin(t*29+1)*b,Math.sin(t*17+2)*b*.6,0]);
   mueveCiudad();cielo();torres31.alza(0);
   plato.letrero.visible=t>=T0.vagon&&t<T0.crece;
   plato.fuegos.visible=t<24;plato.faro.visible=t<T0.ventana||t>=T0.freno;plato.faro.position.set(5.6,1.1,0);
   // Dentro del vagón: los cuatro pegados a la ventana, viendo los fuegos.
   const va=(a,x,z,yaw)=>{pon(a,x,Y+PISO,z,yaw)},[A,B,C,E]=L;
   if(t<T0.via){
    const atras=t>=T0.miran&&t<T0.vagon,pasillo=t>=T0.vagon,m=Math.sin(t*2.1)*.03,p=Math.PI;
    va(A,-.46,.6,p);va(C,.52,.58,p);
    va(B,atras?-1.32:pasillo?1.42:.06,atras?.2:pasillo?.34:-.42,atras?p*1.12:p);va(E,atras?1.36:pasillo?2.3:1.32,atras?.2:pasillo?.5:.05,atras?p*.88:p);
    // Siguen con la cabeza cada explosión; Inés señala y Leo levanta el brazo para brindar.
    const sigue=i=>.24+.09*Math.sin(t*.9+i*1.7),gira=i=>.15*Math.sin(t*.55+i*1.3),senala=suave(6.2,6.8)*(1-suave(9,9.6)),brinda=suave(14.4,15)*(1-suave(16.2,16.7));
    poses.push([A,{tronco:[-.06,0,m],cabeza:[sigue(0),gira(0)],brazos:[[.62,-.06,.75],[.62,.06,.75]]}],
     [B,{tronco:[-.02,0,m],cabeza:[sigue(1),gira(1)],brazos:[[pasillo?.2:2.95,-.12,.15],[mezcla(.15,2.5,brinda),.1,.35]]}],
     [C,{tronco:[-.05,0,-m],cabeza:[sigue(2),gira(2)-.35*brinda],brazos:[[.62,-.06,.75],[mezcla(.62,2.15,senala),.1,mezcla(.75,.1,senala)]]}],
     [E,{tronco:[-.02,0,m*.8],cabeza:[sigue(3),gira(3)+.5*brinda],brazos:[[.2,-.1,.3],[2.95,.12,.15]]}]);
    if(pasillo)gato(-1.05,Y+PISO,.62,.35,'quieto',dt)
   }
   if(t<T0.ventana){
    const u=suave(-.6,5.2);Object.assign(c,{p:V3(mezcla(30,-6,u),Y+mezcla(1.5,5.2,u),mezcla(7.4,10.5,u)),l:V3(mezcla(4,-2,u),Y+mezcla(2.6,5.4,u),0),fov:52,niebla:.016})
   }else if(t<T0.miran){
    const u=u01(5,10);Object.assign(c,{p:V3(mezcla(.75,-.05,u),Y+1.78,mezcla(4.1,3.25,u)),l:V3(.02,Y+1.68,.5),fov:34,niebla:.02})
   }else if(t<T0.vagon){
    // Por encima de sus hombros: la ventana llena de luces.
    const u=u01(10,14);Object.assign(c,{p:V3(mezcla(.16,-.02,u),Y+mezcla(1.98,2.06,u),mezcla(-1.1,-.86,u)),l:V3(.02,Y+mezcla(2.12,2.3,u),2),fov:66,niebla:.014,luz:.34})
   }else if(t<T0.crece){
    const u=u01(14,17);Object.assign(c,{p:V3(mezcla(-2.5,-1.75,u),Y+1.7,.05-.2*u),l:V3(3.4,Y+1.3,.05),fov:66,niebla:.02,tiembla:.012})
   }else if(t<T0.via){
    const u=u01(17,22);Object.assign(c,{p:V3(mezcla(-19,-11,u),Y+mezcla(6.2,4.6,u),mezcla(7.6,6.3,u)),l:V3(18,Y+mezcla(4,13,phase01(u,0,1)),-3),fov:62,niebla:.014,tiembla:.03*u})
   }else if(t<T0.freno){
    const u=u01(22,26.5);
    Object.assign(c,{p:V3(5.75,Y+2.35,0),l:V3(24,Y+mezcla(1.6,.9,u),0),fov:mezcla(50,27,suave(22.4,24))+25*suave(24.5,26.2),niebla:.012,tiembla:.02+.09*tiembla,roll:.03*tiembla*Math.sin(t*13)})
   }else{
    const u=u01(26.5,29.5);
    coloca(v1,[0,Y+.12*u,0,.24*u*u+Math.sin(t*33)*.05,-.09*u*u,.02*Math.sin(t*21)]);
    Object.assign(c,{p:V3(mezcla(12.5,8.6,u),Y+mezcla(1.15,1.5,u),mezcla(4.4,3.5,u)),l:V3(1.5,Y+1.3,.2),fov:58,niebla:.018,tiembla:.12+.1*u,roll:-.12*u})
   }
  }else{
   const v=t-T0.caida;
   VUELO.forEach((P,i)=>coloca(vagones31[i],curva(P,v)));
   torres31.alza(t<T0.ciudad?0:phase01(t,T0.ciudad+.2,T0.salida+.4));
   if(t<T0.negro){
    // Salen despedidos por la puerta y ruedan.
    L.forEach((a,i)=>{
     const q=clamp((v-1.95-i*.13)/1.15,0,1),[x,z,yaw]=CAEN[i],roz=phase01(v,3.1+i*.13,4.1+i*.13);
     if(q<=0)return;
     const x0=-29.4,z0=-20.7,w=1-(1-q)**1.6,xx=mezcla(x0,x,w)-(1-roz)*q*1.3,zz=mezcla(z0,z,w),y=q<1?1.7*(1-q)+5.6*q*(1-q):0;
     pon(a,xx,y,zz,yaw);const vuelta=q<1?q*(i%2?5.2:-6.4):0;
     poses.push([a,{p:V3(xx+Math.sin(yaw)*.8*q,y+.17,zz+Math.cos(yaw)*.8*q),giro:yaw+(1-q)*2,cae:-Math.PI/2*q+vuelta*(1-q),lado:(1-q)*1.4,
      tronco:[.3*(1-q),0,0],cabeza:[.25,.7*q],brazos:[[2.3+Math.sin(v*17+i)*.5*(1-q),-.6,.4],[1.7+Math.cos(v*15+i)*.6*(1-q),.6,.6]],piernas:[[.9*(1-q),-.1,-1.1*(1-q)],[-.5*(1-q),.1,-.6*(1-q)]]}])
    });
    const u=v/5.5,golpe=Math.exp(-Math.max(0,v-1.8)*1.5)*(v>1.8);
    Object.assign(c,{p:V3(mezcla(-20.2,-20.8,u),mezcla(2.1,1.4,suave(29.5,31.5)),mezcla(-26.8,-26.3,u)),fov:62,niebla:.017,luz:.52,tiembla:.02+.35*golpe,
     l:V3(...curva([[0,-46,8.8,-19],[1.1,-40,7.6,-19],[1.9,-31,2.6,-19.6],[3.2,-26.6,1.5,-21.6],[5.5,-25.4,.9,-23]],v))})
   }else if(t<T0.suelo){
    // Algo lo trae: humo negro, y solo su cara subiendo hacia la luz.
    const w=t-T0.pollo,sube=phase01(w,.9,3.5),grito=phase01(w,5.5,5.74),d=mezcla(2.5,1.62,phase01(w,0,5.4))-.86*grito;
    pon(killer,0,2*Y-1.7*(1-sube)+.012*Math.sin(t*2.3),0,0);
    c.vacio={baja:-1.05*(1-phase01(w,3.05,3.75))+.1*grito,ladea:.36*phase01(w,4.35,4.5)*(1-phase01(w,5.4,5.5))-.05*Math.sin(t*37)*(w>4.35&&w<4.75),luz:phase01(w,1.2,3.4),ojos:phase01(w,3.3,3.6),grito};
    Object.assign(c,{p:V3(0,2*Y+1.73,-d),l:V3(0,2*Y+1.75,0),fov:40,niebla:.02,luz:.02,tiembla:.01+.07*grito})
   }else{
    const de=[43.9,45.1,45.5,46.1];
    L.forEach((a,i)=>{
     const [x,z,yaw]=CAEN[i];pon(a,x,0,z,yaw);
     const k=u01(de[i],de[i]+2.5+.2*i);
     if(k<1)poses.push([a,()=>levanta(a,k,CAEN[i],i===1)]);
     else if(t<T0.salida)poses.push([a,{tronco:[.06*suave(47.8,49.3),0,.02*Math.sin(t+i)],cabeza:[.5*suave(48+.2*i,49.2+.2*i),.25*Math.sin(t*.6+i*2)],brazos:i===2?[[.2,-.1,.3],[1.9*suave(48.4,49.2),.2,.15]]:i===1?[[.2,-.1,.2],[.7,.08,1.4]]:[[.15,-.1,.2],[.15,.1,.2]]}])
    });
    if(t<T0.ciudad){
     // Rugby sale del vagón y se va corriendo a su escondite.
     const q=u01(43,46.2);if(q>0&&q<1)gato(mezcla(-28.4,-20.2,q),0,mezcla(-23.1,-23.4,q)+.35*Math.sin(q*3),Math.PI/2,'reparto',dt*1.7);
     const u=u01(42,47.8),s=suave(44.2,46.8);
     Object.assign(c,{p:V3(mezcla(-26.9,-27.2,u),mezcla(.36,1.3,s),-24.95),l:V3(-24.2,mezcla(.3,1.12,s),-24.5),fov:mezcla(46,54,s),niebla:.03,luz:.55,roll:.09*(1-s),tiembla:.012})
    }else if(t<T0.salida){
     const u=suave(47.8,52.4);
     Object.assign(c,{p:V3(mezcla(-19.6,-20.2,u),mezcla(1.5,1.05,u),mezcla(-25.6,-25.2,u)),l:V3(-44,mezcla(4.2,19,u),-20),fov:mezcla(58,72,u),niebla:.017,luz:.5,tiembla:.05*(1-suave(51.8,52.8))})
    }else if(t<T0.juego){
     const u=u01(52.8,55);Object.assign(c,{p:V3(mezcla(-30.4,-32.6,u),1.75,-29.2),l:V3(-39.5,2.3,-30),fov:52,niebla:.026,luz:.5})
    }else c.juego=suave(T0.juego,FIN)
   }
  }
  return c
 }

 /* --------------------------------------------------------------- Cámara */
 const vistaJuego=view,mira=new T.Object3D(),qa=new T.Quaternion();
 function vista(){
  const c=camara;
  if(c.juego!==undefined){
   // Últimos segundos: la toma baja hasta la cámara real de la partida.
   vistaJuego();
   const k=1-c.juego,s=Math.sin(yaw),d=Math.cos(yaw);
   camera.position.add(V3((s*2.6+d*1.1)*k,1.5*k,(d*2.6-s*1.1)*k));
   camera.position.x=Math.min(camera.position.x,-18.8);
   qa.setFromEuler(new T.Euler(-.16*k,.1*k,0,'YXZ'));camera.quaternion.multiply(qa);me.model.visible=true;return
  }
  // En pantallas angostas se abre el ángulo para que nadie quede cortado.
  const abre=c.vacio?1:clamp(1.5/camera.aspect,1,1.9);
  camera.fov=Math.min(92,2*Math.atan(Math.tan(c.fov*Math.PI/360)*abre)*180/Math.PI);camera.updateProjectionMatrix();
  camera.position.copy(c.p);
  if(c.tiembla)camera.position.add(V3(Math.sin(t*47)*c.tiembla,Math.sin(t*61+1)*c.tiembla,Math.sin(t*53+2)*c.tiembla).multiplyScalar(.5));
  if(c.up)camera.up.copy(c.up);else camera.up.set(0,1,0);
  camera.lookAt(c.l);camera.rotateZ(c.roll||0);
  closeView=false;bodyOpacity=1;me.model.visible=true;
  shadow.visible=!obra&&t>=TOMAS.suelo;shadow.position.set(me.pos.x,.034,me.pos.z);
  for(const q of signs)q.s.visible=true;
  setNight(0,0);emergencyLighting(0);
  scene.fog.density=c.niebla;ambient.intensity=c.luz;
  if(c.fondo!==undefined){sky.set(c.fondo);scene.fog.color.copy(sky);dome.visible=false;sun.intensity=c.sol||0}
  if(c.vacio){sky.setRGB(.003,.002,.004);scene.fog.color.copy(sky);dome.visible=false;sun.intensity=0}
 }
 // Solo la cabeza: el resto del cuerpo se queda en la oscuridad.
 const cuerpo=killer.model.children.filter(o=>o!==visor);
 let ocultos=null;
 function soloCara(si){
  if(si&&!ocultos){ocultos=cuerpo.map(o=>o.visible);cuerpo.forEach(o=>o.visible=false)}
  else if(!si&&ocultos){cuerpo.forEach((o,i)=>o.visible=ocultos[i]);ocultos=null;visor.rotation.set(0,0,0)}
 }
 function cara(q){
  plato.vacio.visible=!!q;soloCara(!!q);if(!q)return;
  redFan.visible=false;visor.rotation.set(q.baja,0,q.ladea);killer.model.updateMatrixWorld(true);
  const late=.86+.14*Math.sin(t*13)*Math.sin(t*5.1);
  plato.brasa.position.set(0,1.55,2.2);plato.brasa.scale.setScalar(7.5);plato.brasa.material.opacity=(.5+.5*q.luz)*late;
  plato.ojos.forEach((o,i)=>{o.position.copy(visor.localToWorld(V3(i?.134:-.134,.036,-.3)));o.position.y-=2*Y;o.scale.setScalar(.15+.13*q.grito);o.material.opacity=q.ojos*(.62+.25*late)});
  const [a,b]=serviceLights;
  a.position.set(.12,2*Y+1.12,-1.02);a.color.set(q.grito>.1?0xff5030:0xe9d2bd);a.intensity=(1.15*q.luz*late+1.1*q.grito);
  b.position.set(-.95,2*Y+2.25,.75);b.color.set(0xff2410);b.intensity=1.7*q.luz;
  torch.intensity=0;crimson.intensity=0;for(const l of lampsBelow)l.intensity=0
 }
 // Las luces móviles del juego se prestan a cada toma. El siguiente dibujado normal las recupera.
 function luces(){
  if(obra){obra.luces(...serviceLights,torch);return}
  const [a,b]=serviceLights,pon=(l,x,y,z,i,color)=>{l.position.set(x,y,z);l.intensity=i;if(color!==undefined)l.color.set(color)};
  const falla=t>17.2&&t<TOMAS.caida&&(Math.sin(t*41)>.72||Math.sin(t*17.3)>.93)?.18:1;
  if(t<TOMAS.caida){
   const barre=((metros(t)%14)+14)%14;
   if(t<TOMAS.via){
    pon(a,2.1,Y+2.5,0,1.15*falla,0xffe0b0);pon(b,-1.6,Y+2.5,0,.95*falla,0xffd29a);
    pon(torch,7-barre,Y+3.2,3.1,.5);
    // Los fuegos les pintan la cara y tiñen el vagón.
    if(t>=TOMAS.ventana&&t<TOMAS.crece){
     pon(b,.35,Y+2.35,2.75,.24+1*plato.brillo,0xffe6d0);b.color.lerp(resplandor,.75*Math.min(1,plato.brillo*1.6));
     if(t<TOMAS.vagon)a.intensity=t<TOMAS.miran?.75:.3
    }
   }else if(t<TOMAS.freno){const x=borde();pon(a,Math.min(x-2.5,60),Y+2.6,1.6,1.7,0xffb14a);pon(b,Math.min(x-1.5,60),Y+2.2,-1.8,1.5,0xffb14a);pon(torch,8.5,Y+2.4,0,1.2)}
   else{pon(a,6.4,Y+.6,2.2,1.9*(.6+.4*Math.sin(t*60)),0xffa850);pon(b,-1,Y+.6,2.3,1.6*(.6+.4*Math.sin(t*47)),0xff9a40);pon(torch,4,Y+2.8,4,.8)}
  }else{
   const v=t-TOMAS.caida,q=vagones31[0].position;
   if(t<TOMAS.negro){const z=v>1.8&&v<3.4;pon(a,q.x+2,q.y+1.2,q.z-2.6,z?2.2:.8,z?0xffa24a:0xffc98a);pon(b,q.x-3,q.y+2.6,q.z-2.4,.9,0xffb16a);pon(torch,-23.5,2.4,-25.5,.6)}
   else if(t<TOMAS.juego){pon(a,-21.4,1.9,-23,1.25,0xffb16a);pon(b,t<TOMAS.salida?-29.4:-37.6,2.4,t<TOMAS.salida?-24.6:-29.6,t<TOMAS.salida?.7:.9+.5*(Math.sin(t*23)>.2),t<TOMAS.salida?0x8fc4dd:0xff4a30);pon(torch,me.pos.x-1.6,1.9,me.pos.z-1.8,.75)}

  }
 }

 /* --------------------------------------------------------------- Sonido */
 function abreSonido(){
  try{
   unlock();mixLevel(true);if(!audio||!master)return;
   const n=audio.sampleRate*2,buf=audio.createBuffer(1,n,audio.sampleRate),d=buf.getChannelData(0);
   let e=0;for(let i=0;i<n;i++){e=e*.97+(Math.random()*2-1)*.17;d[i]=e}
   const fuente=(f,tipo)=>{const s=audio.createBufferSource(),q=audio.createBiquadFilter(),g=audio.createGain();s.buffer=buf;s.loop=true;q.type=tipo;q.frequency.value=f;g.gain.value=0;s.connect(q);q.connect(g);g.connect(master);s.start();return {s,q,g}};
   const osc=(f,tipo)=>{const s=audio.createOscillator(),q=audio.createBiquadFilter(),g=audio.createGain();s.type=tipo;s.frequency.value=f;q.type='lowpass';q.frequency.value=900;g.gain.value=0;s.connect(q);q.connect(g);g.connect(master);s.start();return {s,q,g}};
   vozTren={ruido:fuente(170,'lowpass'),viento:fuente(620,'bandpass'),freno:osc(1850,'sawtooth'),fondo:osc(49,'sawtooth'),quinta:osc(73.4,'triangle')};
   vozTren.freno.q.type='bandpass';vozTren.freno.q.frequency.value=2300;vozTren.freno.q.Q.value=4;vozTren.fondo.q.frequency.value=190
  }catch{vozTren=null}
 }
 function mezclaSonido(){
  if(!vozTren)return;
  const a=audio.currentTime,z=(k,v,d=.12)=>vozTren[k].g.gain.setTargetAtTime(v,a,d);
  if(obra){const base=obra.mezcla(z);vozTren.fondo.s.frequency.setTargetAtTime(base,a,.6);vozTren.quinta.s.frequency.setTargetAtTime(base*1.5,a,.6);return}
  const viaje=t<TOMAS.caida+1.2,dentro=t>=TOMAS.miran&&t<TOMAS.crece;
  z('ruido',viaje?.55*(.35+.65*rapidez()/18):t<TOMAS.negro?.5*Math.exp(-(t-31.3)):t>TOMAS.ciudad&&t<TOMAS.salida?.62*Math.sin(Math.PI*u01(47.8,52.8)):0);
  z('viento',viaje?(dentro?.05:.2):t>TOMAS.suelo?.035:t>TOMAS.pollo?.09*suave(36,39):0);
  z('freno',t>24.6&&t<TOMAS.caida+1?.05*suave(24.6,25.4):0,.05);
  vozTren.freno.s.frequency.setTargetAtTime(1900-260*u01(24.6,30.5)+45*Math.sin(t*37),a,.02);
  const f=t<TOMAS.crece?0:t<TOMAS.negro?.09*suave(17,24):t<TOMAS.pollo?0:t<TOMAS.suelo?.05+.12*suave(36,41)*(t<41.6):.045+.05*suave(47.8,55);
  z('fondo',f,.4);z('quinta',f*.6,.4);
  const base=t<TOMAS.negro?51.9:t<TOMAS.suelo?34.6+5*suave(38.5,41.4):t<TOMAS.salida?43.6:46.2;vozTren.fondo.s.frequency.setTargetAtTime(base,a,.6);vozTren.quinta.s.frequency.setTargetAtTime(base*1.5,a,.6)
 }
 const bocina=(g=.05)=>{for(const f of [277,349,415])tone(f,1.7,g,'sawtooth',f*.985)};
 const SUENA=[
  [.5,()=>bocina(.028)],[14.4,()=>{for(const [i,f] of [523,659,784,1047].entries())tone(f,.7,.022,'sine',f,i*.16)}],[17.4,()=>cue('fail',.14,null,1.3)],[17.6,()=>cue('gate',.3,null,.45)],[19.6,()=>cue('gate',.34,null,.38)],
  [22.9,()=>cue('heart',.5)],[23.7,()=>cue('heart',.55)],[24.5,()=>{bocina(.06);cue('hook',.3,null,.6)}],[26.6,()=>cue('fail',.42,null,.8)],[28.1,()=>cue('stun',.4,null,.6)],
  [30.5,()=>cue('gate',.5,null,.6)],[31.35,()=>{cue('hit',.95,null,.55);cue('fail',.8,null,.55);cue('wood',.8,null,.6);cue('gun',.5,null,.45)}],[31.8,()=>{cue('stun',.6,null,.5);cue('wood',.6,null,.8)}],
  [32.1,()=>{cue('hit',.7,null,.62);cue('hook',.5,null,.7)}],[33.1,()=>cue('gate',.35,null,.7)],[35,()=>tone(2950,2.6,.03,'sine',2600)],
  [36.2,()=>cue('heart',.5)],[36.9,()=>cue('groan',.3,null,.42)],[37.5,()=>cue('heart',.6)],[38.6,()=>cue('heart',.68)],[39,()=>{cue('gate',.35,null,.3);tone(62,2.4,.05,'sawtooth',88)}],[39.5,()=>cue('heart',.75)],
  [40.15,()=>{cue('ratchet',.4,null,.45);cue('hook',.2,null,.4)}],[40.5,()=>cue('heart',.85)],[41.3,()=>{cue('cry',.6,null,.42);cue('stun',.6,null,.45);cue('hit',.8,null,.5);tone(96,.5,.12,'sawtooth',310);tone(103,.5,.1,'sawtooth',334)}],
  [42.3,()=>cue('heart',.35)],[43.1,()=>cue('meow',.3)],[43.4,()=>cue('groan',.2,null,1.35)],
  [48,()=>cue('gate',.6,null,.32)],[49.4,()=>cue('fail',.35,null,.4)],[50.8,()=>cue('gate',.55,null,.28)],[52.5,()=>cue('hit',.7,null,.4)],
  [53.4,()=>cue('ratchet',.25,null,.7)],[54.2,()=>cue('warn',.14,null,.6)],[55.1,()=>cue('heart',.7)],[56,()=>cue('heart',.75)],[56.8,()=>cue('heart',.8)],[57.4,()=>cue('swing',.4)]
 ];
 // Silbido y tronido de cada cohete, lejanos.
 for(const [s] of COHETES){
  if(s>1)SUENA.push([s-.85,()=>tone(620+Math.random()*250,.7,.0045,'sine',1500)]);
  if(s>0)SUENA.push([s+.12,()=>{const g=t>=TOMAS.miran&&t<TOMAS.crece?.1:.15;cue('gun',g*(.7+.5*Math.random()),null,.42+.14*Math.random());if(Math.random()<.5)cue('gravel',g*.6,null,1.5,.45)}])
 }

 /* ---------------------------------------------------------------- Textos */
 function textos(){
  const d=(obra?obra.DICE:DICE).find(([a,b])=>t>=a&&t<b)||null;
  if(d!==dicho){
   dicho=d;const p=$('texto31');p.replaceChildren();p.hidden=!d;
   if(d){if(d[2]){const b=document.createElement('b');b.textContent=d[2];b.style.color=NOMBRE[d[2]]||'#ff8fc4';p.append(b)}p.append(d[3])}
  }
  $('titulo31').style.opacity=suave(.8,1.6)*(1-suave(4.2,4.9));
  if(obra){
   const f=$('fundido31').style;f.opacity=obra.telonNegro();f.background='#000';
   $('vhs31').style.opacity=obra.vhs();$('orden31').style.opacity=obra.orden();return
  }
  const corte=[5,10,14,17,22,26.5].reduce((m,q)=>Math.max(m,1-Math.abs(t-q)/.13),0);
  $('fundido31').style.opacity=Math.max(1-suave(0,1),clamp(corte,0,1)*.85,suave(34.3,35)*(1-suave(35.8,36.2)),suave(41.56,41.62)*(1-suave(42,43.4)));
  const luz=clamp(1-Math.abs(t-31.36)/.13,0,1);if(luz)$('fundido31').style.opacity=luz*.8;
  $('fundido31').style.background=luz?'#ffe9c4':'#000'
 }

 /* --------------------------------------------------------------- Control */
 let destino=null;
 function salida(){
  if(!desdeTren)return null;
  if(!destino){
   const orden=CAEN.map(([x,z,a])=>({p:V3(x,0,z),a})),points=[],angles=[];
   points[heroIndex]=orden[0].p;angles[heroIndex]=orden[0].a;
   let n=1;for(let i=0;i<4;i++)if(i!==heroIndex){points[i]=orden[n].p;angles[i]=orden[n++].a}
   const lejanos=spawnPool.filter(h=>points.every(q=>dist(q,h.center)>=MIN_START_GAP)),h=pickOne(lejanos).center;
   points[4]=h;angles[4]=spawnHeading(h);destino={points,angles}
  }
  return destino
 }
 // Un fotograma en el segundo t.
 function cuadro(dt){
  soloCara(false);now+=dt;camara=obra?obra.escena(dt):escena(dt);draw();
  for(const [a,o] of poses){
   if(typeof o==='function')o();
   else pose(a,o)
  }
  luces();cara(camara.vacio);efectos();hand.visible=arm.visible=false;renderer.render(scene,camera);textos()
 }
 function avanza(q){
  if(!on)return;
  const dt=clamp((q-previo)/1000,0,.14);previo=q;
  const antes=t;t+=dt;
  for(const [s,f] of obra?obra.SUENA:SUENA)if(s>antes&&s<=t)try{f()}catch{}
  if(obra)try{obra.ritmo(antes,t)}catch{}
  if(!obra&&t<TOMAS.caida&&metros(t)>paso){paso=metros(t)+10.9;const g=t>=10&&t<17?.1:.075;cue('metal',g,null,.62);cue('metal',g*.8,null,.58,.13)}
  try{mezclaSonido()}catch{}
  if(t>=(obra?obra.FIN:FIN)){termina();return}
  cuadro(dt);seguido=requestAnimationFrame(avanza)
 }
 const ayudas={get t(){return t},V3,mezcla,suave,u01,pon:(...a)=>pon(...a),lejos:a=>lejos(a),poses,nubes,CAEN,elenco:()=>elenco(),destino:()=>salida()};
 // Superviviente: la llegada en tren. Jacket: de dónde lo trae la niebla.
 function cuenta(hunter){
  if(on)return true;
  if(eligiendo){eligiendo=false;document.body.classList.remove('eligiendo31');arranca(false,null);return true}
  if(document.body.dataset.sinHistoria)return false;
  try{
   obra=hunter?jacket||(jacket=obraJacket(ayudas)):null;
   if(document.pointerLockElement)document.exitPointerLock();
   $('resume').hidden=true;desdeTren=true;destino=null;role=false;init();
   for(const a of actors)a.item=null;
   if(!plato)monta();
   obra?.prepara();
   const [cuando,nombre]=obra?obra.titulo:['31 DE DICIEMBRE · 23:59','El último tren'];
   capa=document.createElement('div');capa.id='cine31';
   capa.innerHTML='<div id="vhs31"></div><div id="fundido31"></div><div id="orden31">Mátalos</div><div id="titulo31"><small>'+cuando+'</small><strong>'+nombre+'</strong></div><p id="texto31" role="status" hidden></p><button id="saltar31">Saltar</button>';
   document.body.append(capa);$('saltar31').onclick=termina;
   view=vista;on=true;t=0;paso=0;dicho=null;previo=performance.now();
   $('menu').hidden=$('hud').hidden=true;if(document.activeElement)document.activeElement.blur();
   abreSonido();cuadro(0);seguido=requestAnimationFrame(avanza);return true
  }catch(e){
   // Si algo falla, la partida empieza igual.
   console.error('historia31',e);limpia();arranca(hunter,null);return true
  }
 }
 function limpia(){
  on=false;cancelAnimationFrame(seguido);view=vistaJuego;
  if(vozTren){const v=vozTren;vozTren=null;for(const {s,g} of Object.values(v))try{g.gain.setTargetAtTime(0,audio.currentTime,.08);s.stop(audio.currentTime+.6);s.onended=()=>g.disconnect()}catch{}}
  capa?.remove();capa=null;desdeTren=false;
  soloCara(false);
  if(plato){plato.g.visible=plato.vacio.visible=false;plato.chispas.count=plato.trozos.count=0;plato.polvo.geometry.setDrawRange(0,0)}
  VUELO.forEach((P,i)=>{const [,...f]=P[P.length-1];coloca(vagones31[i],f);vagones31[i].userData.hojas.visible=false});
  jacket?.limpia();obra=null;torres31.alza(1);camera.up.set(0,1,0);groveVisible=false
 }
 // Empezar de verdad, en los lugares que dejó la historia.
 function arranca(hunter,lugares){
  desdeTren=true;destino=lugares;
  try{start(hunter,true)}finally{desdeTren=false;destino=null}
 }
 function termina(){
  if(!on)return;
  const lugares=salida(),hunter=!!obra;limpia();
  if(hunter){arranca(true,lugares);return}
  // Al terminar la llegada se elige el equipo. «Jugar» vuelve a pasar por cuenta().
  eligiendo=true;mixLevel(false);document.body.classList.add('eligiendo31');$('gear').hidden=false;gearPanel(0)
 }

 /* ----------------------------------------------- Orden de la noche */
 // Fase 0: solo se puede jugar como superviviente. Fase 1: ya escapó y conoce a Jacket.
 const enPortal=parent!==window&&new URLSearchParams(location.search).get('portal')==='31';
 try{if(!enPortal&&localStorage.getItem('dv09Fase')==='1')fase=1}catch{}
 function pintaMenu(){
  document.body.classList.toggle('fase0',!fase);
  $('surv').innerHTML=fase?'Superviviente <span>Libre</span><em>Repara cinco generadores en equipo y escapa por una de las salidas.</em>'
   :'Jugar <span>Primera parte</span><em>Llega en el último tren, repara cinco generadores y escapa. Después verás el otro lado.</em>';
  if($('again').hidden)$('intro').textContent=fase?'Elige tu lado para el turno de noche.':'La noche empieza en el último tren del año.'
 }
 function ponFase(n){if(n!==fase){fase=n;pintaMenu()}}
 // Al escapar, la noche sigue con Jacket. Cuando el reto ya está completo se vuelve al menú normal.
 function gano(){
  const primera=!fase;
  if(!primera&&(!window.enlace31||window.enlace31.completo()))return false;
  ponFase(1);
  if(enPortal)window.enlace31?.escapo();else try{localStorage.setItem('dv09Fase','1')}catch{}
  active=false;clearKeys();if(document.pointerLockElement)document.exitPointerLock();
  $('hud').hidden=true;releaseScore();cue('good',.4);
  const v=document.createElement('div');v.id='escape31';v.innerHTML='<strong>Escapaste</strong><b>+'+(puntos31.ultima?.total||0)+' puntos</b><span>…pero alguien más estaba en la niebla.</span>';document.body.append(v);
  setTimeout(()=>{v.remove();cuenta(true)},4200);return true
 }
 pintaMenu();
 addEventListener('keydown',e=>{if(eligiendo&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation()}},true);
 addEventListener('keydown',e=>{if(on&&['Escape','Enter','Space'].includes(e.code)&&t>.6){e.preventDefault();e.stopPropagation();termina()}},true);
 document.addEventListener('visibilitychange',()=>{if(on){mixLevel(!document.hidden);previo=performance.now()}});
 return {cuenta,salida,termina,gano,ponFase,TOMAS,
  // Revisión de una toma concreta sin reproducir la secuencia.
  ver(s,hunter){if(on&&!!obra!==!!hunter)limpia();if(!on){eligiendo=false;cuenta(!!hunter)}cancelAnimationFrame(seguido);const dt=clamp(s-t,0,.05);t=s;cuadro(dt);cuadro(.016);return t}}
})();
