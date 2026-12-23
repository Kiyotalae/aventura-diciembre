'use strict';
// Unidades de la casa en metros. El espacio de trabajo no hereda la escala de los muebles.
const Cocina = (() => {
  document.addEventListener('visibilitychange',()=>{Acc.reiniciaReloj=true;});
  const C = Comida, A = Acc, PI = Math.PI, v = (x=0,y=0,z=0) => new V3(x,y,z);
  const Y = v(0,1,0), sat = t => clamp(t,0,1), curva = t => t*t*(3-2*t);
  const grupo = (padre,x=0,y=0,z=0) => { const g=new THREE.Group(); g.position.set(x,y,z); if(padre) padre.add(g); return g; };
  const parte = (g,k,c,x,y,z,w,h,d,r,mat) => C.pz(g,k,c,[w,h,d],[x,y,z],r,null,mat);
  const caja = (g,c,...p) => parte(g,'caja',c,...p);
  const disco = (g,c,x,y,z,w,h,d=w,r) => parte(g,'cil',c,x,y,z,w,h,d,r);
  const bola = (g,c,...p) => parte(g,'esf',c,...p);
  const local = (p,a,x,y,z) => v(x,y,z).applyAxisAngle(Y,a).add(p);
  const quita = g => { if(g && g.parent) g.parent.remove(g); };
  // Un solo lote por pieza móvil. La geometría generada se elimina con la pieza.
  let mate;
  function unir(g) {
    if(!mate) mate=new THREE.MeshLambertMaterial({vertexColors:true});
    const pos=[],nor=[],col=[],p=v(),n=v(),nm=new THREE.Matrix3();
    const add=(o,mat)=>{
      o.updateMatrix(); const m=new THREE.Matrix4().multiplyMatrices(mat,o.matrix);
      if(o.isMesh) {
        const geo=o.geometry, a=geo.attributes.position,b=geo.attributes.normal,idx=geo.index;
        const c=o.material.color; nm.getNormalMatrix(m);
        for(let i=0;i<(idx?idx.count:a.count);i++){
          const j=idx?idx.getX(i):i; p.fromBufferAttribute(a,j).applyMatrix4(m); n.fromBufferAttribute(b,j).applyNormalMatrix(nm);
          pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);
        }
        if(o.userData.lote) geo.dispose();
      }
      o.children.forEach(x=>add(x,m));
    };
    g.children.forEach(x=>add(x,new THREE.Matrix4()));
    if(!pos.length)return g;
    g.clear(); const geo=new THREE.BufferGeometry();
    for(const [k,data] of [['position',pos],['normal',nor],['color',col]])geo.setAttribute(k,new THREE.Float32BufferAttribute(data,3));
    const m=new THREE.Mesh(geo,mate);m.userData.lote=1;m.userData.suelo=1;g.add(m);return g;
  }
  function borrar(g){quita(g);g.traverse(o=>{if(o.userData.lote)o.geometry.dispose();if(o.userData.rotulo){o.material.map.dispose();o.material.dispose();}});}
  // Un recorrido con reloj único. No hay timers ni eventos perdidos al saltar una fase.
  function secuencia() {
    const f=[]; let total=0,indice=0;
    function fase(s,pose,contacto,instante=1) {
      f.push({inicio:total,s,pose,contacto,instante});total+=s;
    }
    function correr() {
      return A.espera(total,k=>{
        const t=k*total;
        while(indice<f.length){
          const b=f[indice],u=sat((t-b.inicio)/b.s + 1e-9);
          if(b.pose)b.pose(curva(u),u,u*b.s);
          if(u>=b.instante && b.contacto){const fn=b.contacto;b.contacto=null;fn();}
          if(u<1)break;
          indice++;
        }
      });
    }
    return {fase,correr};
  }
  function temporal(limpiar){
    const op=A.op; if(!op)throw 'CANCELA';op.cocina=true;
    const prev=op.fin;let vivo=true;
    const soltar=()=>{if(vivo){vivo=false;limpiar();}};
    op.fin=ok=>{soltar();if(prev)prev(ok);};return soltar;
  }
  // Acercamiento temporal. Los gestos de arrastre y pinza siguen siendo los del juego.
  function plano(p,comiendo=false){
    if(G.cam.override || G.cam.fp || Casa.editando)return;
    const z0=G.cam.zoom||1,origen=G.camera.position.clone(),obj=p.clone(),dest=v();
    obj.x+=Jardin.X0;obj.y+=comiendo?.19:.11;
    let giro=G.player.yaw-.68,elev=comiendo?.22:.44,t=0;
    const fn=(cam,dt)=>{
      const lk=G.cam.lk;
      giro-=lk.x*.009;elev=clamp(elev+lk.y*.007,.11,1.52);
      const r=clamp((comiendo?1.22:.94)*(G.cam.zoom||1)/z0,.53,2.75);
      t=Math.min(1,t+dt*2.65);
      dest.set(Math.sin(giro)*Math.cos(elev),Math.sin(elev),Math.cos(giro)*Math.cos(elev)).multiplyScalar(r).add(obj);
      cam.position.lerpVectors(origen,dest,curva(t));cam.lookAt(obj);
    };
    G.cam.override=fn;
    temporal(()=>{if(G.cam.override===fn){G.cam.override=null;G.cam.zoom=z0;}});
  }
  function puesto(p,a=G.player.yaw){
    plano(p);
    const g=grupo(Casa.raiz);g.position.copy(p);g.rotation.y=a;
    const fin=temporal(()=>{borrar(g);A.inclina=0;A.cabeza=null;A.mano.A=A.mano.B=null;});
    function mano(k,x,y,z,peso=1){
      const h=A.mano[k]||(A.mano[k]={p:v()});
      h.p.set(x,y,z).applyQuaternion(g.quaternion).add(g.position);h.k=peso;
    }
    function mirada(w){
      A.inclina=w*clamp((A.aLocal(p)[2]-.34)*1.82+.008,.045,.72);
      A.cabeza=w*.105;
    }
    return {g,mano,mirada,fin};
  }
  const golpe=()=>{Sfx.noise(.085,.048,0,2800,'bandpass');Sfx.tone(193,.052,'triangle',.055,Sfx.now());};
  function cuchillo(g){
    const k=grupo(g);k.name='Cuchillo';
    // Origen del mango en la palma. Filo a -55 mm, dirigido al +Z.
    parte(k,'suave','#532327',0,0,0,.031,.033,.148);
    for(const z of [-.046,.041])disco(k,'#ffd598',0,0,z,.009,.033,.009,[0,0,90]);
    caja(k,'#d4aa6a',0,0,.069,.036,.041,.014);
    caja(k,'#748896',0,-.019,.168,.009,.061,.188,null,'metal');
    caja(k,'#e1f4ff',0,-.048,.168,.007,.014,.188,null,'metal');
    return k;
  }
  function porcion(g,e,mordida=0,i=0){
    const h=e.masa==='sarten'?.024:.015, r=mordida*.033;
    const gajo=(c,ri,ro,y,b)=>C.pz(g,'gajo',c,[ri,ro,b,45],[0,y+b/2,0]);
    gajo('#bb5b26',r,.17,0,.004);
    gajo('#efb870',r,.17,.004,h-.004);
    gajo(e.salsa==='blanca'?'#ffe9b9':'#bb321b',r,.154,h,.004);
    gajo('#ffd668',r,.153,h+.004,.007);
    gajo('#c16129',.147,.17,h,.015);
    if(e.masa==='relleno')gajo('#fff2bd',.151,.165,h+.002,.009);
    gajo('#e89947',.15,.168,h+.015,.004);
    const ing=e.ing?.length?e.ing:['pepperoni'];
    for(let j=0;j<5;j++){
      const z=[.12,.11,.083,.063,.039][j],x=[-.021,.019,-.009,.011,-.003][j];
      if(z<r+.012)continue;
      const k=ing[(i+j)%ing.length],y=h+.014;
      if(k==='jalapeno')C.pz(g,'toro','#457531',[.027,.026,.008],[x,y,z],[90,0,0]);
      else C.tropiezo(g,k,x,y,z,j<2?1:.62);
      if(k==='pepperoni')disco(g,'#ed7654',x+.003,y+.003,z+.002,.006,.001);
      if(j<3)disco(g,'#d88e33',-x*.4,y-.002,z+.012,.008,.002);
    }
    return unir(g);
  }
  function pizza(g,e){
    if(e.t==='porcion'){C.plato(g,.26);if(e.q&&!e._alzada)porcion(grupo(g,0,.012,-.08),e,4-e.q,e.pieza);return;}
    disco(g,'#98643e',0,.006,0,.388,.012);
    disco(g,'#e1aa71',0,.013,0,.382,.004);
    const S=g.userData.gajos=[],L=g.userData.lineas=[];
    for(let i=0;i<8;i++){
      if(e.prep==='cortada' && i>=e.q)break;
      const b=i*PI/4,s=porcion(grupo(g),e,0,i);
      s.rotation.y=b;s.position.y=.015;S.push(s);
      if(e.prep==='cortada')s.translateZ(.021);
      else {
        const l=grupo(g,0,.015,0);l.rotation.y=b-PI/8;
        caja(l,'#873b1d',0,e.masa==='sarten'?.036:.027,.077,.003,.002,.154);
        l.visible=false;L.push(l);
      }
    }
  }
  async function acercar(e){
    const p=C.lugar(e).p,it=A.it(e.d.o),d=()=>A.aLocal(p)[2];
    await A.voltea(A.hacia(p));
    if(d()>.55 && it && !A.sentada){
      const M=A.lugares(it,{p,max:1.9,radio:.235}).filter(m=>Math.hypot(m.x-p.x,m.z-p.z)<.63);
      const r=M.length && A.camino(M);if(r && r.L.length)await A.andar(r.L);
      await A.voltea(A.hacia(p));
    }
    if(d()>.65 && it){
      const q=A.sitio(it,A.radioDe(e),A.aCasa([0,A.aLocal(p)[1],.46]),e.id);
      const d2=q&&{...e.d,p:q},c=d2&&C.lugar(e,d2).p;
      if(!c||A.aLocal(c)[2]>.65)throw A.no('Acerca el plato a una orilla libre de la mesa.');
      await A.pasar(e,d2);p.copy(c);await A.voltea(A.hacia(p));
    }
    return p;
  }
  async function cortar(e){
    const p=await acercar(e),m=C.pintar(e),u=m.userData,world=C.lugar(e),yaw=G.player.yaw;
    const {g,mano,mirada,fin}=puesto(p,yaw),{fase,correr}=secuencia();
    const it=Object.values(Casa.est.items).find(t=>t.t==='tabla-picar' && t.v===e.d.o);
    const vieja=it && A.g(it);
    const arranque=vieja ? A.punto(it,[0,0,0]).sub(p).applyAxisAngle(Y,-yaw) : null;
    if(vieja){const vis=vieja.visible;vieja.visible=false;temporal(()=>vieja.visible=vis);}
    const tabla=grupo(g,.248,0,-.015);tabla.name='Tabla de corte';
    parte(tabla,'suave','#d6a16b',0,.009,0,.105,.018,.375,null,'madera');
    const k=cuchillo(g),base=v(.246,.035,-.11),reposo=new THREE.Quaternion().setFromAxisAngle(v(0,0,1),1.57);
    k.position.copy(base);k.quaternion.copy(reposo);
    const pal=(w=1)=>{mano('B',k.position.x,k.position.y,k.position.z,w);mano('A',-.272,.066,-.13,w);mirada(w);};
    const mover=(s,dest,q,alto=0,fin)=>{
      let p0,q0;
      fase(s,t=>{
        if(!p0){p0=k.position.clone();q0=k.quaternion.clone();}
        k.position.lerpVectors(p0,dest,t);k.position.y+=alto*Math.sin(t*PI);
        k.quaternion.slerpQuaternions(q0,q,t);pal();
      },fin);
    };
    const limpia=temporal(()=>{for(const s of u.gajos)s.position.set(0,.015,0);for(const l of u.lineas)l.visible=false;});
    const destino=tabla.position.clone(),desfase=base.clone().sub(destino);
    const angInicial=it?A.giroDe(it)+PI/2-yaw:0;
    const rotInicial=Math.atan2(Math.sin(angInicial),Math.cos(angInicial));
    const arrima=t=>{
      if(!arranque)return;
      tabla.position.lerpVectors(arranque,destino,t);
      tabla.position.y+=.09*Math.sin(PI*t);
      tabla.rotation.y=rotInicial*(1-t);
      k.position.copy(desfase).applyQuaternion(tabla.quaternion).add(tabla.position);
      k.quaternion.copy(tabla.quaternion).multiply(reposo);
    };
    fase(arranque ? .54 : .22,t=>{mirada(t*.65);arrima(t);});fase(.46,t=>{pal(t);mirada(.65+.35*t);},()=>Sfx.click());
    mover(.31,v(.225,.18,-.11),new THREE.Quaternion(),.012);
    for(let i=0;i<8;i++){
      const ang=world.g-yaw+i*PI/4-PI/8;
      const dir=v(Math.sin(ang),0,Math.cos(ang)),fuera=(dir.x*.156 - dir.z*clamp(A.aLocal(p)[2]-.2,.18,.46))>.09;
      const a=ang+(fuera?PI:0),rot=x=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,a,0,'YXZ'));
      const punto=(h,d)=>dir.clone().multiplyScalar((fuera?.248:-.081)+d).setY(h);
      mover(.235,punto(.168,0),rot(.095),.014);
      mover(.155,punto(.070,0),rot(0),0,()=>{golpe();u.lineas[i].visible=true;});
      fase(.12,t=>{
        k.position.copy(punto(.070,.012*t));pal();
        const l=u.lineas[i];l.scale.z=.02+.98*t;
        if(fuera)l.position.set(0,.015,0).addScaledVector(v(Math.sin(l.rotation.y),0,Math.cos(l.rotation.y)),.15*(1-t));
      });
      fase(.18,t=>{
        k.position.copy(punto(.070+.095*t,.012));pal();
        if(i===2){u.gajos[0].position.set(0,.015,0);u.gajos[0].translateZ(.034-.013*t);}
        for(const j of (i===7?[6,7]:i?[i-1]:[])){
          const s=u.gajos[j];s.position.set(0,.015,0);s.translateZ((j===0&&i===1?.034:.021)*t);
        }
      });
    }
    mover(.29,v(.246,.14,-.11),new THREE.Quaternion(),.045);
    mover(.33,base,reposo,0,()=>Sfx.click());
    fase(.4,t=>pal(1-t));
    if(arranque)fase(.48,t=>arrima(1-t));
    await correr();limpia();fin();e.prep='cortada';e.q=8;
  }
  return {plano,grupo,parte,caja,disco,bola,quita,borrar,unir,secuencia,temporal,puesto,acercar,cuchillo,pizza,porcion,cortar,local,curva,golpe,v};
})();
