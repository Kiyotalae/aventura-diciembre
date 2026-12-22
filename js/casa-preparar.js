'use strict';
const Preparar=(()=>{
  const C=Comida,A=Acc,PI=Math.PI,{grupo:grupo,caja:B,bola:O,disco:D,parte:P,temporal,puesto,secuencia,curva,v,local,golpe,borrar}=Cocina;
  const clip=t=>clamp(t,0,1);
  const ritmo={crecer:3.4,enfriar:2.8,amasar:2.2,revolver:1.9,cacao:1.85,lavar:1.8,enjuagar:1.34,rasgar:.95,destapar:.75,soplar:.93};
  const sonido=()=>Sfx.noise(.11,.035,0,1450,'bandpass');
  function palo(g,x,z,y=.095){
    B(g,'#8e4e2e',x,y,z,.012,.19,.012);
    O(g,'#a7b0ba',x,.008,z,.041,.026,.058);
  }
  function chorro(g,c,w=.008){
    const o=D(g,c,0,0,0,w,1);
    return (p,q,ver=true)=>{
      o.visible=ver;if(!ver)return;
      o.position.lerpVectors(p,q,.5);o.scale.y=p.distanceTo(q);
      o.quaternion.setFromUnitVectors(v(0,1,0),q.clone().sub(p).normalize());
    };
  }
  async function gesto(e,t,ing=[],ref){
    const m=C.pintar(e),L=C.lugar(e),p=ref||L.p,a=G.player.yaw;
    const {g,mano,mirada,fin}=puesto(p,a),{fase,correr}=secuencia();
    const iz=(x,y,z,w)=>mano('A',x,y,z,w),de=(x,y,z,w)=>mano('B',x,y,z,w);
    let actual=()=>{iz(-.143,.069,-.03);de(.12,.11,-.04);};
    const m0=m.children.map(x=>[x,x.position.clone(),x.scale.clone(),x.rotation.clone(),x.visible]);
    const limpiar=temporal(()=>{
      m0.forEach(([x,p,s,r,b])=>{x.position.copy(p);x.scale.copy(s);x.rotation.copy(r);x.visible=b;});
      if(C.f[e.id]===e){if(t==='destapar')m.userData.f=''; C.pintar(e);}
    });
    const entra=(w)=>{
      mirada(w);if(A.mano.A)A.mano.A.k=w;if(A.mano.B)A.mano.B.k=w;
    };
    const sola=(dur,fn,hit=sonido,k=.5)=>{
      actual=fn;fase(dur,(s,u)=>fn(u,s),hit,k);
    };
    fase(.32,k=>{actual(0,0);entra(k);});
    if(['revolver','cacao','batir','mezclar','mezcla','salsa'].includes(t)){
      const taza=t==='cacao',olla=t==='revolver',r=taza?.023:olla?.076:.055,y=olla?.111:taza?.059:.047;
      const cuch=grupo(g);palo(cuch,0,0);
      const liquido=m.userData.superficie;
      if(taza && liquido){
        const original=liquido.material,temporalMat=original.clone();liquido.material=temporalMat;
        temporal(()=>{liquido.material=original;temporalMat.dispose();});
      }
      const mezcla=D(g,taza?'#85502d':t==='salsa'?'#da5427':'#f8cc89',0,y+.031,0,.001,.004);
      const sobre=grupo(g);if(t==='salsa')B(sobre,'#bf2639',0,0,0,.067,.081,.015);
      const hilo=chorro(g,'#9b3021');
      sola(ritmo[t]||2.15,u=>{
        const b=4*PI*u,x=r*Math.cos(b),z=r*Math.sin(b),h=y+.091*(1-clip(Math.min(u,1-u)*7));
        cuch.position.set(x,h,z);cuch.rotation.z=-.29;
        de(x+.047,h+.155,z);iz(taza?-.06:-.15,taza?.055:.12,0);
        if(taza){const q=local(L.p,L.g,.06,.052,0);A.mano.A.p.copy(q);}
        if(liquido)liquido.rotation.z=.037*Math.sin(b);
        mezcla.scale.setScalar(taza?65*u:t==='salsa'?142*u:1);mezcla.scale.y=1;
        if(taza&&liquido)liquido.material.color.setRGB(1-.56*u,1-.75*u,1-.86*u);
        sobre.position.set(-.105,.167,0);sobre.rotation.z=-.95;
        if(t==='salsa')iz(-.105,.167,0);
        hilo(v(-.071,.139,0),v(0,.071,0),t==='salsa'&&u<.43);
      });
    }else if(['picar','maki','partir','abrir','marcar','rebanar','pelar'].includes(t)){
      const n=t==='picar'?7:t==='maki'?6:t==='marcar'?3:t==='rebanar'?2:1;
      const k=Cocina.cuchillo(g),veg=t==='picar',roll=t==='maki',top=t==='rebanar'?.142:veg?.073:.105;
      if(veg)m.children.slice(1).forEach(o=>o.visible=false);
      const resto=grupo(g);if(veg){D(resto,'#f78523',0,.041,0,.041,.236,.041,[0,0,90]);D(resto,'#acd44d',0,.04,.05,.035,.236,.035,[0,0,90]);}
      if(roll){m.userData.plato.visible=false;Platos.base(g);D(resto,'#243f36',0,.054,0,.062,.24,.062,[0,0,90]);}
      const giro=t==='rebanar'?L.g-a+(e.q-1)*PI/4:0;
      const navaja=(i,u)=>{
        const x=n===1||t==='rebanar'?0:.118-(i+1)*.236/n;
        const b=t==='rebanar'?giro+(i-.5)*PI/4:0;
        const h=.074+top*(1-clip(Math.min(u,1-u)*2.6)),z=t==='rebanar'?-.08:-.151;
        k.position.set(x,h,z-.015*u).applyAxisAngle(v(0,1,0),b);k.rotation.y=b;
        de(k.position.x,h,k.position.z);iz(-.235,.081,-.04);
      };
      actual=u=>navaja(0,u);
      for(let i=0;i<n;i++){
        const trozo=grupo(g);trozo.visible=false;
        if(veg){D(trozo,i%2?'#90be54':'#fc8c27',0,.038,0,.04,.031,.04,[0,0,90]);D(trozo,'#ffdf75',.016,.038,0,.022,.002,.022,[0,0,90]);}
        if(roll)Platos.maki(trozo,e);
        fase(n>2?.39:.75,(s,u)=>{
          navaja(i,u);
          const r=clip((u-.5)*2);
          trozo.position.set(.118-(i+.5)*.236/n+r*.019,roll?.018:0,(i%2?1:-1)*r*.051);
        },()=>{golpe();resto.scale.x=Math.max(.001,1-(i+1)/n);resto.position.x=-.118*(i+1)/n;trozo.visible=true;},.5);
      }
    }else if(t==='amasar'||t==='crecer'){
      const masa=m.userData.plato||m.children[1],ini=masa.scale.clone();
      sola(ritmo[t],u=>{
        const w=Math.sin(4*PI*u)**2,f=t==='crecer'?1+.37*u:1+.91*u;
        masa.scale.set(ini.x*f,ini.y*(t==='crecer'?f:1-.59*u-.17*w),ini.z*f);
        if(!m.userData.plato)masa.position.y=.011+.048*masa.scale.y;
        for(const j of [-1,1])mano(j<0?'A':'B',j*(.043+.034*u),.129-.047*u-.026*w,.041*Math.sin(PI*u*8),t==='crecer'?.18:1);
      });
    }else if(t==='leches'){
      const ten=grupo(g);for(let j=-1;j<2;j++)B(ten,'#9caab4',.008*j,0,0,.004,.058,.005);
      B(ten,'#673a30',0,.079,0,.016,.116,.013);
      const puntos=Array.from({length:8},(_,i)=>D(g,'#b67841',.083*Math.cos(i*2.4),.117,.08*Math.sin(i*2.4),.01,.003));
      puntos.forEach(x=>x.visible=false);
      const jarra=grupo(g);D(jarra,'#e3f4f5',0,0,0,.084,.112);
      const hilo=chorro(g,'#fff6dd',.012),leche=D(g,'#fcebd0',0,.117,0,.255,.007);
      sola(3.25,u=>{
        let j=Math.min(7,Math.floor(16*u)),b=puntos[j].position;
        ten.position.set(b.x,.152+.04*Math.cos(PI*u*32),b.z);ten.visible=u<.5;
        puntos.forEach((o,i)=>o.visible=i<=j&&u<.77);
        const f=clip((u-.5)*2);jarra.position.set(-.085,.221,0);jarra.rotation.z=-Math.sin(f*PI)*1.61;
        iz(-.086,.225,0);de(b.x,ten.position.y+.085,b.z,u<.5?1:0);
        hilo(v(-.044,.209,0),v(0,.123,0),f>.12&&f<.82);
        leche.scale.set(clip(f*2),Math.sin(f*PI),clip(f*2));leche.visible=f>0;
      },sonido,.62);
    }else if(t==='glasear'||t==='salsapizza'||t==='untar'){
      const pizza=t==='salsapizza',icing=t==='glasear',y=pizza?.026:e.t==='pastel'?.132:e.t==='galletas'?.032:.091;
      const bolsa=grupo(g);
      if(icing)P(bolsa,'cono','#fc97ba',0,.084,0,.062,.151,.062,[180,0,0]);else palo(bolsa,0,0);
      const puntos=Array.from({length:36},(_,i)=>{
        const f=i/36,b=f*PI*9,r=(pizza?.137:.095)*f;
        let x=Math.cos(b)*r,z=Math.sin(b)*r;
        if(e.t==='galletas'){const j=i/6|0;x=(j%3-1)*.12+.023*Math.cos(i);z=(j<3?-.062:.062)+.023*Math.sin(i);}
        if(t==='untar'){x=f*.16-.08;z=.031*Math.sin(b);}
        const q=D(g,pizza?(e.salsa==='blanca'?'#fff2d3':'#ce3424'):icing?(ing[0]||'#fff3da'):t==='leches'?'#fff7db':e.vr==='pollo'?'#f4d29c':'#693526',x,y+.00012*i,z,icing?.018:.05,.004);q.visible=false;return q;
      });
      sola(2.25,u=>{
        const i=Math.min(35,Math.floor(u*36));bolsa.position.copy(puntos[i].position);
        puntos.forEach((o,j)=>{o.visible=j<=i;});
        de(bolsa.position.x,y+.106,bolsa.position.z);iz(-.17,.063,0);
      });
    }else if(['capas','fruta','queso','ingredientes','rellenar','armar','arroz','cerrar','moldegalleta'].includes(t)){
      const capas=['armar','cerrar','capas'].includes(t),molde=t==='moldegalleta',list=t==='armar'?[...ing,'tapa']:ing;
      const n=capas?(list.length||1):molde?6:t==='rellenar'?e.ing.length:t==='queso'?16:12;
      let altura=.041;
      for(let i=0;i<n;i++){
        const k=list[i%list.length]||e.ing?.[i%e.ing.length]||'queso',b=2.4*i,r=t==='fruta'?.103:Math.sqrt((i+1)/n)*.119;
        const x=capas?0:molde?(i%3-1)*.12:t==='rellenar'?0:r*Math.cos(b),z=capas?0:molde?(i<3?-.062:.062):t==='rellenar'?i*.019-.04:r*Math.sin(b);
        const y=capas?altura:t==='fruta'?.137:.034;
        const o=grupo(g);o.visible=false;
        if(molde)C.galletaForma(o,ing[0],'#f7bc79',0,0,0,1);
        else if(capas){const pan=k==='tapa'||t==='cerrar',h=pan?.024:.011;B(o,pan?'#df9e58':C.ING[k]?.[2]||'#ebbd91',0,0,0,.14,h,.145);altura+=h;}
        else if(t==='rellenar')B(o,C.ING[k][2],0,0,0,.214,.017,.016);
        else if(t==='arroz')D(o,'#fff8dd',0,0,0,.062,.011);
        else C.tropiezo(o,t==='fruta'?'tomate':k,0,0,0,1);
        const f=(u)=>{const w=clip(u*1.8),h=y+(1-w)*.117;o.visible=true;o.position.set(x,h,z);
          de(x,h+.047+Math.max(0,u-.6)*.26,z);iz(-.173,.063,0);};
        if(i===0)actual=f;
        fase(capas?.49:molde?.36:.185,f,()=>{if(i%3===0)Sfx.pop();},.57);
      }
    }else if(t==='lavar'||t==='enjuagar'){
      const es=grupo(g);P(es,'suave','#ffcc45',0,0,0,.078,.029,.053,null,'tela');B(es,'#479677',0,-.016,0,.077,.006,.052);
      const bur=Array.from({length:9},(_,i)=>O(g,'#eafaff',Math.cos(i*4)*.07,.093,Math.sin(i*4)*.056,.044,.034,.044));
      const u=A.vuelo={id:e.id,p:p.clone(),g:a};
      temporal(()=>{A.vuelo=null;});
      sola(ritmo[t],f=>{
        const b=f*19,w=Math.sin(f*PI),x=.057*Math.cos(b),z=.045*Math.sin(b);
        u.rx=.27*w;u.p.copy(p);u.p.y+=w*.041;
        es.position.set(x,.073+.027*w,z);es.visible=t==='lavar';
        de(x,.12,z);iz(-.118,.058,0);bur.forEach(o=>o.scale.setScalar(t==='lavar'?clip(2*f):1-f));
      });
    }else if(t==='destapar'){
      const k=m.userData.tapa,b=e.vr==='botella',y=k.position.y;
      const gas=Array.from({length:8},(_,i)=>O(g,'#f8f4cb',.017*Math.cos(i),y,Math.sin(i)*.012,.008,.008,.008));
      sola(.85,u=>{
        const f=clip(u*2);k.rotation[b?'y':'x']=-2.75*f;
        if(b)k.position.set(.09*f,y+.072*Math.sin(PI*f),0);
        de(k.position.x,y+.055,0);iz(-.039,.08,0);
        gas.forEach((o,i)=>{o.visible=u>.28;o.position.y=y+u*.012*i;o.scale.setScalar(Math.sin(PI*u));});
      },()=>Sfx.noise(.39,.085,0,6100,'highpass'),.31);
    }else if(t==='huevos'||t==='cocer'){
      const s=grupo(g);D(s,'#364454',0,.02,0,.22,.032);B(s,'#7c432e',.17,.02,0,.15,.025,.031);
      const h=grupo(g,0,.042,0);Platos.huevo(h,e.vr,0);h.scale.setScalar(.01);
      const esp=grupo(g);B(esp,'#c6ced1',0,0,0,.049,.007,.07);B(esp,'#915638',0,.041,-.074,.017,.015,.149,[30,0,0]);
      const clara=h.children[0];
      if(e.vr!=='revuelto'){clara.material=clara.material.clone();temporal(()=>clara.material.dispose());}
      const mit=[-1,1].map(j=>P(g,'semi','#f4c994',j*.017,.167,0,.048,.048,.056,[0,0,j*90]));
      sola(2.4,u=>{
        const k=clip((u-.2)*2);mit.forEach((o,i)=>{o.position.x=(i?1:-1)*(.017+.09*k);o.visible=u<.55;});
        h.scale.set(clip(k*1.6),k,clip(k*1.6));
        if(e.vr!=='revuelto')clara.material.color.setRGB(.64+.36*u,.53+.46*u,.28+.69*u);else h.children.forEach((x,i)=>x.rotation.z=.25*Math.sin(23*u+i));
        esp.visible=u>.5;esp.position.set(.042*Math.sin(u*27),.061,-.024);
        de(u<.5?mit[1].position.x:esp.position.x,u<.5?.192:.144,u<.5?0:-.123);iz(-.117,.167,0);
      },golpe,.21);
    }else if(t==='nori'){
      const hoja=B(g,'#224237',0,.024,0,.247,.004,.159);
      sola(1.33,u=>{
        hoja.scale.z=Math.max(.01,u);hoja.position.z=-.08*(1-u);
        iz(-.082,.065,-.08+.16*u);de(.082,.065,-.08+.16*u);
      });
    }else if(t==='pollo'||t==='enrollar'||t==='rasgar'||t==='envoltorio'){
      const dos=[-1,1].map(j=>{
        const x=grupo(g);
        if(t==='pollo'){for(let k=-1;k<=1;k++)B(x,'#afb1bc',k*.009,.021,0,.006,.046,.007);B(x,'#703d24',0,.092,0,.016,.108,.013);}
        else B(x,t==='enrollar'?'#c69a54':'#ae3555',0,0,0,.106,.011,.076);
        return x;
      });
      const roll=grupo(g);if(t==='enrollar')D(roll,'#273932',0,0,0,.062,.24,.062,[0,0,90]);
      sola(t==='pollo'?2.3:1.35,u=>{
        const w=t==='pollo'?Math.sin(PI*4*u)**2:u;
        dos.forEach((o,i)=>{const x=(i?1:-1)*(.041+.084*w),y=t==='pollo'?.068:.125-.054*w,z=t==='enrollar'?-.082+.13*w:0;o.position.set(x,y,z);mano(i?'B':'A',x,y+(t==='pollo'?.106:.044),z);});
        roll.position.set(0,.059,-.082+.13*w);roll.scale.set(1,.3+.7*w,.3+.7*w);
      },golpe,.32);
    }else if(['molde','bloque','escurrir','banar','servir','sacar','palito','tostar'].includes(t)){
      const o=grupo(g),hilo=chorro(g,e.t==='paleta'||t==='banar'?'#723522':'#ecc77d');
      if(t==='bloque')for(let i=0;i<10;i++)B(o,'#ffdc89',0,0,(i-5)*.011,.108,.034,.01,[0,3*i,0]);
      else if(t==='palito')B(o,'#dca365',0,0,0,.017,.146,.009);
      else if(t==='banar'){D(g,'#602818',0,.061,0,.14,.12);Platos.polo(o,e,t,true);o.rotation.x=Math.PI;}
      else D(o,'#a9bec7',0,0,0,.118,.068);
      sola(1.7,u=>{
        const w=Math.sin(PI*u),vierte=['molde','escurrir','servir'].includes(t);
        o.position.set(vierte?.096:.003,vierte?.19:t==='banar'?.34-.128*w:.215-.142*u,0);
        o.rotation.z=vierte?w*1.52:0;de(o.position.x+.034,o.position.y+.047,0);iz(-.133,.063,0);
        hilo(v(.061,.163,0),v(0,.068,0),vierte&&w>.47);
      });
    }else{
      sola(ritmo[t]||1.4,u=>{iz(-.134,.077,.01);de(.047*Math.cos(u*PI*4),.18,.037*Math.sin(u*PI*4));if(t==='soplar')A.cabeza=.35;});
    }
    fase(.24,k=>entra(1-k));await correr();limpiar();fin();
  }
  async function verter(e,op){
    const it=A.it(e.d.o),p=C.lugar(e).p;
    await A.ir(it,{p,d:.42});await Cocina.acercar(e);
    let vaso=C.sobre(it.id).find(x=>x.t==='helado'&&x.vr===e.vr&&x.q<4&&C.lugar(x).p.distanceTo(p)<.46);
    if(!vaso)vaso=C.nuevo('helado',{vr:e.vr,prep:'lista',q:0,temp:0},Recetas.sitio(it,.06));
    const f=C.lugar(vaso).p;Cocina.plano(p.clone().lerp(f,.5));const g=grupo(Casa.raiz),agua=chorro(g,e.vr==='rayo'?'#d2f85b':'#4c201b',.009);
    const u=A.vuelo={id:e.id,p:p.clone(),g:G.player.yaw},h=A.mano.B={p:p.clone(),k:0};
    const alto=e.vr==='rayo'?.191:e.vr==='botella'?.267:.141;
    const borra=temporal(()=>{borrar(g);A.vuelo=null;C.pintar(e);C.pintar(vaso);Casa.guardar();});
    op.para='Parar';let stop=false;op.alParar=()=>{stop=true;};
    const punta=f.clone().add(v(0,.222,0));
    const sit=k=>{
      u.rx=1.93*k;
      const b=local(punta,u.g,0,-alto*Math.cos(u.rx),-alto*Math.sin(u.rx));
      u.p.lerpVectors(p,b,k);u.p.y+=Math.sin(k*PI)*.127;
      h.p.copy(local(u.p,u.g,0,.07*Math.cos(u.rx),.07*Math.sin(u.rx)));h.k=Math.min(1,k*4);
    };
    await A.espera(.59,k=>sit(curva(k)));
    while(!stop&&e.q>.00001&&vaso.q<3.99999){
      const vol=Math.min(.25,4-vaso.q,e.q),q=e.q,y=vaso.q;
      await A.espera(.156,k=>{
        if(stop){agua(p,p,false);return;}
        e.q=Math.max(0,q-vol*k);vaso.q=Math.min(4,y+vol*k);
        agua(punta,f.clone().add(v(0,.006+.026*vaso.q,0)));
        Platos.nivel(C.M.get(vaso.id),vaso.q);
      });
      if(!stop)sonido();
    }
    if(e.q<.00001)e.q=0;
    agua(p,p,false);await A.espera(.52,k=>sit(1-curva(k)));borra();
  }
  async function echar(e,p){
    const a=A.vuelo={id:e.id,p:C.lugar(e).p.clone(),g:G.player.yaw},de=a.p.clone(),top=p.clone().add(v(0,.296,0));
    const g=grupo(Casa.raiz);g.position.copy(p);g.rotation.y=G.player.yaw;
    const soltar=temporal(()=>{borrar(g);A.vuelo=null;});
    const trozos=Array.from({length:10},(_,i)=>B(g,C.ING[e.ing[i%e.ing.length]][2],0,0,0,.023,.021,.022));
    const {fase,correr}=secuencia();
    trozos.forEach(o=>o.visible=false);
    fase(.54,k=>a.p.lerpVectors(de,top,k));
    fase(.87,(s,k)=>{a.rx=1.05*Math.sin(k*PI);trozos.forEach((o,i)=>{const f=clip(k*2.8-i*.16);o.visible=f>0&&f<1;o.position.set(.074*Math.sin(i),.252-.128*f*f,.037*Math.cos(i));});},sonido,.35);
    await correr();soltar();
  }
  async function beber(e,op){
    const vaso=e.t==='helado'||e.t==='vaso',alto=vaso?.136:e.t==='taza'?.099:e.vr==='botella'?.267:e.vr==='rayo'?.191:.141;
    const L=C.lugar(e),u=A.vuelo={id:e.id,p:L.p.clone(),g:G.player.yaw},h=A.mano.B={p:L.p.clone(),k:0};
    const sit=(k,w)=>{
      u.rx=-1.15*w;A.cabeza=-w*.19;
      const rim=local(A.aCasa(A.boca()),u.g,0,0,.037);
      const b=local(rim,u.g,0,-alto*Math.cos(u.rx),-alto*Math.sin(u.rx));
      u.p.lerpVectors(L.p,b,k);
      h.p.copy(local(u.p,u.g,e.t==='taza'?.062:.036,alto*.45*Math.cos(u.rx),alto*.45*Math.sin(u.rx)));h.k=clip(k*4);
    };
    await A.espera(.6,k=>sit(curva(k),0));
    while(e.q>0&&!op.basta){
      const {fase,correr}=secuencia();
      fase(.82,(_,u)=>sit(1,Math.sin(u*PI)),()=>{e.q=Math.max(0,e.q-1);sonido();if(e.t==='helado')Platos.nivel(C.M.get(e.id),e.q);},.55);
      await correr();
    }
    await A.espera(.52,k=>sit(1-curva(k),0));
  }
  async function comer(e,op){
    if(!C.comible(e))return;
    if(!A.sentada&&e.d.k!=='mano')await A.irA(C.lugar(e).p,.65);
    op.para='Dejar de comer';op.alParar=()=>{op.basta=1;};
    Cocina.plano(A.aCasa([0,1.055,.35]),true);
    const g=grupo(Casa.raiz),a=G.player.yaw,t=e.t;
    const fin=temporal(()=>{
      A.vuelo=null;A.cabeza=null;A.inclina=0;e._alzada=0;borrar(g);
      if(!C.f[e.id])return;
      if(!e.q && !e.caldo && t!=='lata'){
        if(e.sobra&&t==='frances'){e.t='pasta';e.prep='lista';e.q=1;e.sobra=0;}
        else if(['paleta','banana','galleta','palomitas'].includes(t))C.quitar(e);
        else{e.sucio=1;delete e.prep;delete e.ing;delete e.sobra;}
      }
      if(C.f[e.id])C.pintar(e);Casa.guardar();
    });
    if(['lata','helado','taza','vaso'].includes(t)){
      op.para='Dejar de beber';await beber(e,op);fin();return;
    }
    const h=A.mano.B={p:v(),k:0},pin=t==='sushi',ramen=t==='fideos',helado=['paleta','banana'].includes(t);
    const entero=['frances','sandwich','galleta','porcion','paleta','banana'].includes(t);
    const pos=C.lugar(e),plato=()=>local(pos.p,pos.g,0,.06,0);
    const boca=()=>A.aCasa(A.boca());h.p.copy(plato());
    await A.espera(.32,k=>{h.k=k;A.cabeza=.19*k;});
    if(entero){e._alzada=1;C.pintar(e);}
    while((e.q>0||e.caldo>0)&&!op.basta){
      const q=e.q,caldo=ramen&&e.caldo>0&&(q===0||q===3),palillos=pin||ramen&&!caldo;
      const b=grupo(g),comida=grupo(b),fideos=[],origen=plato();
      let retirar;
      b.rotation.y=a;
      if(pin)origen.copy(local(pos.p,pos.g,-.13+(q-1)%3*.075,.027,q<4?-.045:.041));
      if(palillos)for(const j of [-1,1])B(b,'#985022',j*.031,.035,.112,.006,.006,.232,[-14,j*4,0]);
      if(pin)Platos.maki(comida,e);
      else if(t==='sopa'||caldo||t==='tajada'){
        B(b,'#b0bdc7',0,.017,.091,.011,.007,.176,[-12,0,0]);
        if(t==='tajada'){for(let i=-1;i<2;i++)B(b,'#aab9bf',i*.011,0,0,.006,.006,.054);B(comida,e.vr==='chocolate'?'#83432a':'#eebb74',0,.012,0,.045,.042,.042);B(comida,'#fff6db',0,.013,0,.046,.012,.043);}
        else{O(b,'#aaaeb1',0,0,0,.047,.014,.065);O(comida,'#e79135',0,.008,0,.038,.012,.052);}
      }else if(ramen){
        for(let i=-2;i<=2;i++)fideos.push(D(comida,'#ffb44c',i*.006,-.066,0,.005,.132));
      }else if(helado)Platos.polo(comida,e,null,true);
      else if(t==='porcion')Cocina.porcion(comida,e,4-q,e.pieza);
      else if(t==='frances'||t==='sandwich'){
        if(t==='frances'){const x=grupo(comida,0,-.071);Platos.medioPan(x,e,1,(e.q-1)%3+1);x.position.x=-.06;Cocina.unir(x);}
        else{const m=C.malla({...e,_alzada:0});m.children.slice(0,2).forEach(x=>x.visible=false);comida.add(m);}
      }else if(t==='galleta')C.galletaForma(comida,e.molde,e.col||'#cd884a',0,0,0,q/3);
      else O(comida,'#ffde93',0,0,0,.034,.034,.034);
      const agarre=()=>h.p.copy(local(b.position,a,0,helado?.043:palillos?.06:.035,helado?0:entero&&t!=='porcion'?.051:.143));
      const ini=entero&&q<(t==='frances'?6:C.TIPOS[t].max)&&!(t==='frances'&&q===3)?A.aCasa([.14,1.12,.36]):origen;
      b.position.copy(ini);agarre();
      if(pin){
        const m=C.M.get(e.id),menos=grupo(g);
        Platos.sushi(menos,{...e,q:q-1});menos.position.copy(pos.p);menos.rotation.y=pos.g;m.visible=false;
        m.userData.oculto=true;retirar=temporal(()=>{m.userData.oculto=false;borrar(menos);});
        await A.espera(.47,k=>{b.position.lerpVectors(origen,local(pos.p,pos.g,.122,.044,0),curva(k));b.position.y+=.092*Math.sin(k*PI);agarre();});
        origen.copy(b.position);
      }
      const destino=local(boca(),a,0,helado?-.075-.042*q:pin?-.026:0,t==='porcion'?-.032*(4-q):.023);
      const inicio=b.position.clone();const {fase,correr}=secuencia();
      fase(.59,(s,u)=>{
        b.position.lerpVectors(inicio,destino,s);b.position.y+=.066*Math.sin(PI*s);
        A.cabeza=.19-.14*s;agarre();
        if(helado)b.rotation.x=-.13*Math.sin(PI*s);
        if(t==='porcion')comida.rotation.x=-.19*Math.sin(PI*s);
        if(ramen&&!caldo)comida.rotation.x=Math.sin(u*7)*.17;
      });
      fase(.39,(s,u)=>{
        fideos.forEach(x=>{x.scale.y=1-s;x.position.y=-.066*(1-s);});
        if(t==='frances')comida.scale.y=1-.24*Math.sin(PI*s);
      },()=>{
        if(retirar)retirar();
        if(caldo)e.caldo--;else e.q--;
        if(t==='frances'&&e.q===3)e.mitad=1;
        if(!entero)comida.visible=false;
        if(helado){comida.clear();Platos.polo(comida,e,null,true);}
        if(t==='porcion'){comida.children.slice().forEach(borrar);if(e.q)Cocina.porcion(comida,e,4-e.q,e.pieza);}
        if(entero&&!helado&&t!=='porcion')comida.scale.z=Math.max(.01,e.q/q);
        if(ramen)sonido();else Sfx.nom();
        C.pintar(e);
      },.89);
      fase(.55,(s,u)=>{
        b.position.lerpVectors(destino,entero?A.aCasa([.14,1.12,.36]):plato(),s);
        A.cabeza=.069+.046*Math.sin(u*PI*4);agarre();
      });
      await correr();borrar(b);
      if(pin)g.children.slice().forEach(borrar);
      if(ramen&&e.pic===3&&!caldo)await A.espera(.58,k=>{h.p.copy(A.aCasa([.15,1.39,.34+.09*Math.sin(18*k)]));});
    }
    await A.espera(.23,k=>{h.k=1-k;});fin();
  }
  return {gesto,verter,echar,comer};
})();
