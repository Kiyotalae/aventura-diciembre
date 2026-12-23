'use strict';
// Las recetas se guardan como datos, nunca se serializan mallas ni acciones pendientes.
const Recetas=(()=>{
  const C=Comida,A=Acc,{grupo,disco:D,bola:O,caja:B,unir,temporal,v}=Cocina;
  const tipos={
    fideos:['Fideos picantes','🍜',.13,5],sushi:['Sushi','🍣',.19,6],
    frances:['Pan francés','🥖',.15,4],pasta:['Pasta de pollo','🥣',.11,1],
    paleta:['Paleta','🍦',.06,3],banana:['Chocobanano','🍌',.09,3],
    pastel:['Pastel','🎂',.18,8],tajada:['Rebanada de pastel','🍰',.12,4],
    lata:['Refresco','🥤',.05,8],helado:['Vaso con hielo','🧊',.05,4]
  };
  for(const [t,[n,i,r,max]] of Object.entries(tipos))C.TIPOS[t]={n,i,r,max};
  Object.assign(A.UNA,{lata:1,helado:1,paleta:1,banana:1});
  Object.assign(C.ING,{
    huevo:['Huevo','🍳','#ffc443'],cebollin:['Cebollín','🌿','#4b9e47'],jalapeno:['Jalapeño','🌶️','#46842e'],
    salmon:['Salmón','🍣','#ff8267'],camaron:['Camarón cocido','🍤','#ffac8c'],crema:['Crema','🥛','#fff4ce'],
    quesoC:['Queso crema','🧀','#fffce2'],frijol:['Frijoles volteados','🫘','#613023'],apio:['Apio','🌱','#8bbe6b'],
    mania:['Manía','🥜','#ad7336'],coco:['Coco rallado','🥥','#fffadc'],chispas:['Chispitas','🌈','#ef4466']
  });
  const libro={
    pizza:['Masa, salsa y mozzarella','pepperoni Pepperoni|hawaiana Hawaiana|fuego Jalapeños'],
    fideos:['Paquete, agua caliente y salsa','caldo Buldak con caldo|seco Escurridos|crema Carbonara'],
    sushi:['Esterilla, nori, arroz y soya','maki Maki'],
    frances:['Panera o masa casera','estrellado Huevo estrellado|revuelto Huevo revuelto|pollo Pasta de pollo|frijol Frijoles y queso'],
    paleta:['Leche, cacao y molde','cacao Chocolate|vainilla Vainilla bañada|lista Del congelador'],
    banana:['Banano, palito y chocolate','fruta Chocobanano'],
    pastel:['Huevos, bizcocho y crema','chocolate Chocolate|fresa Fresa|leches Tres leches'],
    lata:['Bebida fría y vaso con hielo','rayo Volt · energía|roja Brisa · cola en lata|botella Brisa · cola en botella']
  };
  const titulo={
    nori:'Extender nori sobre la esterilla',rasgar:'Rasgar el paquete',bloque:'Poner el bloque en agua caliente',salsa:'Abrir la salsa y revolver',escurrir:'Escurrir los fideos',servir:'Servir',arroz:'Extender arroz sobre el nori',rellenar:'Distribuir el relleno',enrollar:'Enrollar y apretar',maki:'Cortar seis makis y servir con soya',
    mezcla:'Harina, agua, levadura y sal',amasar:'Amasar',crecer:'Dejar crecer',marcar:'Formar y marcar',hornear:'Hornear',abrir:'Abrir el pan',tostar:'Tostar',cocer:'Cascar y cocinar el huevo',pollo:'Desmenuzar pollo con dos tenedores',mezclar:'Mezclar con mayonesa',untar:'Untar el relleno',cerrar:'Poner la tapa de pan',partir:'Partir en mitades',batir:'Batir la mezcla',molde:'Verter en el molde',palito:'Insertar el palito',frio:'Enfriar en el congelador',sacar:'Desmoldar',banar:'Bañar en chocolate',envoltorio:'Quitar envoltura',pelar:'Pelar y partir el banano',huevos:'Cascar huevos',enfriar:'Dejar enfriar',capas:'Intercalar capas y ganache',fruta:'Colocar crema y fresas',leches:'Perforar y bañar en tres leches',glasear:'Decorar con manga',destapar:'Destapar'
  };
  function pasos(e){
    switch(e.t){
      case 'fideos':return ['rasgar','bloque',...(e.vr==='caldo'?[]:['escurrir']),'salsa','servir'];
      case 'sushi':return ['nori','arroz','rellenar','enrollar','maki'];
      case 'frances':return [...(e.casero?['mezcla','amasar','crecer','marcar','hornear']:[]),'abrir',...(e.tostado?['tostar']:[]),...(e.vr==='pollo'?e.reuso?['untar']:['pollo','mezclar','untar']:e.vr==='frijol'?['untar']:['cocer']),'cerrar','partir'];
      case 'paleta':return e.vr==='lista'?['envoltorio']:['batir','molde','palito','frio','sacar',...(e.vr==='vainilla'?['banar']:[])];
      case 'banana':return ['pelar','palito','frio','banar'];
      case 'pastel':return ['huevos','batir','molde','hornear','enfriar','sacar',e.vr==='leches'?'leches':e.vr==='fresa'?'fruta':'capas',...(e.decorar?['glasear']:[])];
      case 'lata':return ['destapar'];
      default:return [];
    }
  }
  const paso=e=>e.prep==='lista'?null:pasos(e)[e.paso||0];
  const variante=e=>libro[e.t]?.[1].split('|').find(a=>a.split(' ')[0]===e.vr)?.split(' ').slice(1).join(' ');
  const campos=['vr','masa','salsa','pieza','paso','casero','tostado','mitad','decorar','velas','dedica','pic','caja','reuso','sobra','caldo'];
  function leer(o,e){
    for(const k of campos){
      const x=e[k];
      if(k==='dedica' && typeof x==='string')o[k]=x.slice(0,12);
      else if(['vr','masa','salsa'].includes(k)){if(typeof x==='string' && /^[a-z]{1,18}$/.test(x))o[k]=x;}
      else if(Number.isFinite(x))o[k]=clamp(x|0,0,22);
    }
    if(['lata','helado'].includes(e.t))o.q=clamp(Number(e.q)||0,0,C.TIPOS[e.t].max);
  }
  const firma=e=>campos.map(k=>e[k]).join('.');
  function nombre(e){return (variante(e)||C.TIPOS[e.t].n)+(paso(e)?' · '+titulo[paso(e)]:'');}
  const listo=e=>e.prep==='lista'&&!['pastel','pasta'].includes(e.t);
  const crear=(t,vr,ing=[])=>({t,vr,ing,paso:0,prep:'base',q:t==='lata'&&vr!=='botella'?6:C.TIPOS[t].max,temp:t==='lata'||vr==='lista'?0:.3});
  const elige=(t,s)=>A.elegir(t,s.split('|').map(x=>({k:x.split(' ')[0],i:'✦',t:x.slice(x.indexOf(' ')+1)})));
  const extras=(s,min=0,max=5)=>A.elegir('Elige los ingredientes',s.split(' ').map(k=>({k,i:C.ING[k][1],t:C.ING[k][0]})),{varias:1,min,max,cols:1,listo:'Preparar'});
  async function configurar(t){
    const vr=libro[t][1].includes('|')?await elige(C.TIPOS[t].n,libro[t][1]):libro[t][1].split(' ')[0],e=crear(t,vr);
    if(t==='pizza'){
      e.masa=await elige('Masa','sarten Gruesa de sartén|relleno Borde relleno');
      e.salsa=await elige('Salsa','tomate Tomate|blanca Blanca');
      e.prep='masa';e.q=8;
    }
    if(t==='sushi')e.ing=await extras('pepino aguacate quesoC camaron salmon',1);
    if(t==='fideos'){
      e.pic=+(await elige('Picante','1 Suave|2 Medio|3 Muy picante'));
      e.ing=await extras('queso huevo cebollin');if(vr==='caldo')e.caldo=2;
    }
    if(t==='frances'){
      e.casero=+(await elige('Pan francés guatemalteco','0 De la panera|1 Hornear desde cero'));
      e.tostado=+(await elige('Acabado','0 Suave|1 Tostado'));
      e.ing=await extras(vr==='pollo'?'apio zanahoria elote lechuga tomate':vr==='frijol'?'crema':'frijol queso aguacate');
    }
    if(t==='banana'||t==='paleta'&&vr==='vainilla')e.ing=await extras(t==='banana'?'mania coco chispas':'mania',0,1);
    if(t==='pastel'){
      e.decorar=+(await elige('Decoración','1 Manga y nombre|0 Sin texto'));
      if(e.decorar)e.dedica=await A.escribir('Nombre corto (opcional)','',12);
      e.velas=+(await elige('Velitas','1 Poner tres velitas|0 Sin velitas'));
    }
    return e;
  }
  const buscar=t=>Object.values(Casa.est.items).filter(it=>it.t===t && A.g(it)).sort((a,b)=>A.lejos(a,A.yo())-A.lejos(b,A.yo()))[0];
  function sitio(it,r){
    const M=A.mesaDe(it),c=A.aCasa([0,.8,.48]);c.y=A.punto(it,[0,M.y,0]).y;
    const p=A.sitio(it,r,c);if(!p)throw A.no('Hace falta un espacio libre en la mesa.');
    return {k:'sobre',o:it.id,p,g:G.player.yaw+Math.PI-A.giroDe(it)};
  }
  async function empezar(it,t,despensa=false){
    const e=await configurar(t);
    if(C.mano())throw A.no('Deja lo que llevas en la mano primero.');
    if(despensa){
      await A.abrir(it,true);
      await A.ir(it,{frente:1});
      const de=A.punto(it,it.t==='refri'?[0,t==='paleta'?1.41:.21,.085]:[0,it.t==='alacena'?.117:.205,.16]);
      await A.alcanza(()=>de,.32,async h=>{
        const x=C.nuevo(t,e),fin=C.lugar(x).p;
        const u=A.vuelo={id:x.id,p:de.clone(),g:G.player.yaw};
        await A.espera(.4,k=>{u.p.lerpVectors(de,fin,Cocina.curva(k));h.p.copy(u.p);});A.vuelo=null;
      });
      UI.toast('Déjalo sobre una mesa para continuar.',2200);
    }else{
      await A.ir(it);
      const d=sitio(it,C.TIPOS[t].r),p=C.lugar(e,d).p;
      await A.alcanza(()=>p,.3,async()=>C.nuevo(t,e,d));
    }
    Casa.guardar();
  }
  const opcion=(i,t,fn,d,no)=>({i,t,d,no,f:()=>A.hacer(t,fn)});
  function libroOp(it,stock,anteriores=[]){
    return opcion(stock?'🧺':'📖',stock?'Despensa y panera':'Recetario',async()=>{
      const L=Object.keys(libro).filter(t=>!stock||!['lata','paleta'].includes(t)).map(t=>({
        k:t,i:mini(t),t:C.TIPOS[t].n,d:libro[t][0]
      }));
      for(const [i,t,d,k] of anteriores)if(!libro[k])L.push({k,i,t,d});
      const t=await A.elegir(stock?'Ingredientes disponibles':'Recetario · elige un plato',L,{cols:1});
      if(libro[t])await empezar(it,t,stock);
      else{
        const receta=anteriores.find(x=>x[3]===t);
        await A.ir(it);
        const d=sitio(it,C.TIPOS[t].r),p=C.lugar({t},d).p;
        await A.alcanza(()=>p,.3,async()=>C.nuevo(t,JSON.parse(JSON.stringify(receta[4])),d));Casa.guardar();
      }
    },stock?'Sacar ingredientes':'Ingredientes, variantes y pasos');
  }
  function mini(t){
    const formas={
      pizza:'<circle cx="30" cy="26" r="21" fill="#c77538"/><circle cx="30" cy="26" r="17" fill="#ffd576"/><path stroke="#bd3935" stroke-width="8" stroke-linecap="round" d="M24 18h.1M38 25h.1M25 33h.1"/>',
      sushi:'<g stroke="#1a4443" stroke-width="5" fill="#fff"><circle cx="19" cy="29" r="11"/><circle cx="41" cy="20" r="11"/></g><path stroke="#ed7756" stroke-width="9" stroke-linecap="round" d="M19 29h.1M41 20h.1"/>',
      fideos:'<ellipse cx="30" cy="24" rx="24" ry="10" fill="#ee7336"/><path d="M6 24q24 11 48 0Q46 46 30 45T6 24" fill="#2d6174"/><path stroke="#ffcf70" stroke-width="3" fill="none" d="M13 23q7-9 13 0t12 0t10 0M16 18q5-8 11 0t13 0"/>',
      frances:'<rect x="4" y="18" width="52" height="23" rx="11" fill="#ae5d2c"/><path d="M6 28h48" stroke="#68ae50" stroke-width="7"/><ellipse cx="30" cy="21" rx="26" ry="10" fill="#efac55"/>',
      pastel:'<rect x="8" y="18" width="44" height="26" rx="6" fill="#7a3931"/><path stroke="#fabe90" stroke-width="6" d="M8 31h44"/><ellipse cx="30" cy="17" rx="22" ry="9" fill="#fff0e4"/><circle cx="30" cy="12" r="6" fill="#d64254"/>',
      lata:'<rect x="18" y="5" width="24" height="42" rx="5" fill="#18515b"/><path fill="#c4f45c" d="M30 12l-7 16h7l-1 12 10-17h-7l4-11z"/>'
    };
    return '<svg width="48" height="42" viewBox="0 0 60 52" aria-hidden="true">'+(formas[t]||'<g transform="rotate(22 30 26)"><rect x="27" y="23" width="6" height="27" rx="3" fill="#c89154"/><rect x="17" y="3" width="26" height="35" rx="10" fill="#753d31"/><path stroke="'+(t==='banana'?'#ffdc68':'#ffa4ac')+'" stroke-width="4" d="M21 11l7 5m4 6 7 5M22 29l5-4"/></g>')+'</svg>';
  }
  // Las existencias de la casa son renovables. Los platos guardados conservan sus ranuras.
  const estantes=new Map();
  function mostrar(it,si){
    const previo=estantes.get(it.id);
    if(previo){Cocina.borrar(previo);estantes.delete(it.id);}
    if(!si||!Casa.raiz)return;
    const ref=it.t==='refri',pared=it.t==='alacena';
    if(!ref&&!pared&&A.T(it).acc!=='trastes')return;
    const g=grupo(Casa.raiz);estantes.set(it.id,g);g.position.copy(A.punto(it,[0,0,0]));
    g.rotation.y=A.giroDe(it);g.scale.copy(A.g(it).scale);
    const lote=grupo(g);
    if(ref){
      for(let i=0;i<3;i++){
        const x=.136*(i-1);B(lote,['#e493be','#a7e1df','#884129'][i],x,1.416,.061,.078,.128,.049);
        B(lote,'#ce995b',x,1.325,.061,.019,.075,.012);
      }
      for(let j=0;j<4;j++){D(lote,j%2?'#146655':'#bf3340',.107*(j-1.5),.21,.085,.077,.168);D(lote,'#f4c773',.107*(j-1.5),.21,.085,.078,.052);}
    }else{
      for(let i=0;i<3;i++){
        const x=.122*(i-1),y=pared?.081:.17,z=pared?.18:.119;
        B(lote,['#b23735','#e9ac61','#487957'][i],x,y+.036,z,.104,.165,.052);
        D(lote,'#fce7b9',x,y+.038,z+.029,.073,.004,.073,[90,0,0]);
        O(lote,'#d59347',x,y+.312,z,.115,.078,.149);
      }
    }
    unir(lote);g.userData.casa=it.id;
  }
  function limpiarEstantes(){estantes.forEach(Cocina.borrar);estantes.clear();}
  function instantanea(E,items){
    const tr=A.op?.traslado;
    if(!tr || !E.com?.f[tr.id])return E.com;
    const f={...E.com.f,[tr.id]:{...E.com.f[tr.id],d:tr.d}};
    if(items[tr.aparato])items[tr.aparato]={...items[tr.aparato],on:tr.on,ab:+tr.ab};
    return {...E.com,f};
  }
  function detalle(g,e){
    const listo=e.prep==='lista',t=paso(e),p=Platos;
    if(e.t==='lata'){p.envase(g,e);return;}
    if(e.t==='helado'){p.vaso(g,e);return;}
    const a=grupo(g);g.userData.plato=a;
    if(e.t==='sushi')p.sushi(a,e,t);
    if(e.t==='frances')p.bocata(a,e,t);
    if(e.t==='fideos')p.ramen(a,e,t);
    if(e.t==='pasta'){D(a,'#a9d8dc',0,.028,0,.164,.052);D(a,'#eaaf8a',0,.059,0,.18,.014);}
    if(e.t==='paleta'||e.t==='banana'){
      if(!e._alzada)p.polo(a,e,t);
      if(listo&&!e._alzada)g.userData.gota=O(g,'#683429',.022,.12,.023,.009,.021,.009);
    }
    if(['pastel','tajada'].includes(e.t)){
      p.pastel(a,e,t);
      if(e.t==='pastel'&&listo&&e.q===8){
        if(e.dedica){
          const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
          const ctx=canvas.getContext('2d');ctx.font='bold 39px cursive';ctx.textAlign='center';ctx.fillStyle=e.vr==='chocolate'?'#fff2e4':'#aa2845';ctx.fillText(e.dedica,128,46,248);
          const tex=new THREE.CanvasTexture(canvas);
          const label=new THREE.Mesh(new THREE.PlaneGeometry(.178,.045),new THREE.MeshBasicMaterial({map:tex,alphaTest:.4}));
          label.position.y=.131;label.rotation.x=-Math.PI/2;label.userData.rotulo=label.userData.lote=1;g.add(label);
        }
        if(e.velas)for(let j=-1;j<=1;j++){
          D(a,j?'#f45080':'#3fb8a8',.045*j,.165,-.059,.01,.077);
          if(e.velas===2)O(a,'#ffaf22',.045*j,.214,-.059,.014,.027,.014);
        }
      }
    }
    unir(a);
  }
  function caja(g,e){
    const b=grupo(g);B(b,'#ddab78',0,.004,0,.396,.008,.396);
    for(const j of [-1,1]){B(b,'#c78852',j*.196,.039,0,.005,.077,.396);B(b,'#ca965d',0,.039,j*.196,.39,.077,.006);}
    const l=g.userData.tapa=grupo(g,0,.077,-.198);
    B(l,'#f2c68b',0,0,.198,.397,.009,.396);D(l,'#b74132',0,.005,.198,.182,.003);
    for(let i=-1;i<=1;i++)B(l,'#fff6d2',i*.041,.007,.198,.022,.003,.105,[0,-23,0]);
    l.rotation.x=e.caja===1?0:-1.76;
  }
  function tick(e,g,dt){
    const u=g.userData;
    if(u.gota){
      u.gota.visible=e.d.k!=='en'&&e.temp>.05&&!e._alzada;
      if(u.gota.visible)u.gota.position.y=.105-(G.time*.035)%.085;
    }
    if(e.d.k==='en'&&e.t==='pizza'&&e.prep==='lista'){
      const a=C.ap[e.d.o]?.horno;
      if(a){const k=1-a.r/a.T;g.scale.y*=1+.28*k;
        if(!u.dorado){u.dorado=grupo(g);D(u.dorado,'#f6b94e',0,.029,0,.28,.003);C.pz(u.dorado,'toro','#bc682b',[.346,.346,.03],[0,.022,0],[90,0,0]);}
        u.dorado.scale.set(.95+.05*k,k,.95+.05*k);
      }
    }
  }
  function falta(e,t){
    const maquina=aparato(t);
    if(!maquina)return '';
    const it=buscar(maquina);
    if(!it)return 'Falta '+(maquina==='estufa'?'la estufa':'la refri con congelador')+'. Está en Editar casa → Cocina.';
    if(maquina==='estufa'&&C.en(it.id,t==='hornear'?1:0).length)return 'Saca primero lo que hay en '+(t==='hornear'?'el horno.':'la hornilla.');
    return '';
  }
  const aparato=t=>t==='frio'?'refri':['hornear','cocer','tostar','bloque'].includes(t)?'estufa':null;
  async function estacion(e,t){
    const m=buscar(aparato(t)),d=e.d,hor=t==='hornear',frio=t==='frio',r=hor?1:frio?6:0;
    if(falta(e,t))throw A.no(falta(e,t));
    const orig=m.on||0,ab=!!m.ab;
    // Mientras se traslada una preparación, el guardado conserva la última mesa válida.
    const movimiento=A.op.traslado={id:e.id,d,aparato:m.id,on:orig,ab};
    const soltar=temporal(()=>{
      if(A.op?.traslado===movimiento)delete A.op.traslado;
      if(e.d!==d)e.d=d;
      if(!frio)Casa.activar(m,orig);
      Casa.abrir(m,ab,true);
      A.vuelo=null;
      C.pintar(e);Casa.pronto();
    });
    await A.tomar(e);
    if(hor||frio)await A.abrir(m,true);
    await A.ir(m,{frente:1});
    await A.pasar(e,{k:'en',o:m.id,r});
    if(hor||frio)await A.abrir(m,false);
    if(!frio)Casa.activar(m,orig|(hor?2:1));
    if(hor||frio){
      const obj=C.M.get(e.id).userData.plato;
      await A.espera(hor?6:4,k=>{if(obj&&hor)obj.scale.y=.62+.38*k;});
      A.pitido(m);await A.abrir(m,true);
    }else await Preparar.gesto(e,t);
    if(!frio)Casa.activar(m,orig);
    await A.tomar(e);
    if(hor||frio)await A.abrir(m,ab);
    await A.ir(A.it(d.o),{p:C.lugar(e,d).p,d:.41});await A.pasar(e,d);
    soltar();e.temp=frio?0:.94;
  }
  async function avanzar(e){
    const t=paso(e);if(!t||e.d.k!=='sobre'||C.mano())throw 'CANCELA';
    if(aparato(t))await estacion(e,t);
    else {
      const p=C.lugar(e).p; await A.ir(A.it(e.d.o),{p,d:.42});await Cocina.acercar(e);
      await Preparar.gesto(e,t);
    }
    e.paso=(e.paso||0)+1;
    if(!paso(e)){
      e.prep='lista';if(e.t==='frances'){e.mitad=1;e.q=6;if(e.vr==='pollo'&&!e.reuso)e.sobra=1;}
      if(e.t==='fideos')e.temp=.92;
    }
    if(t==='enfriar')e.temp=.3;
    C.pintar(e);Casa.guardar();
    UI.toast(paso(e)?'Sigue · '+titulo[paso(e)]:'¡Listo! '+C.TIPOS[e.t].n,1900);
  }
  async function servir(e){
    const pizza=e.t==='pizza',t=pizza?'porcion':'tajada',p=C.lugar(e).p;
    if(!A.sentada){await A.ir(A.it(e.d.o),{p,d:.4});await Cocina.acercar(e);}
    Cocina.plano(p);
    if(!pizza)await Preparar.gesto(e,'rebanar');
    if(!e.q || C.mano())throw 'CANCELA';
    const destino=C.lugar({t},{k:'mano'}),i=e.q-1,ang=i*Math.PI/4+C.lugar(e).g;
    const d={...e,t,q:4,pieza:i,prep:'lista',velas:0,caja:0};delete d.sobra;delete d.id;delete d.d;delete d.dedica;
    const g=grupo(Casa.raiz),pieza=grupo(g);
    if(pizza)Cocina.porcion(pieza,d,0,i);
    else{Platos.pastel(pieza,d);pieza.children.slice(0,2).forEach(x=>x.visible=false);pieza.position.z=.073;}
    const m=C.M.get(e.id),prev=m.userData.gajos?.[i];
    const sub=Cocina.temporal(()=>{Cocina.borrar(g);if(prev)prev.visible=true;if(!pizza){m.userData.f='';C.pintar(e);}});
    const hilo=pizza&&C.caliente(e)?D(g,'#ffde88',0,0,.1,.004,1):null;
    const ini=Cocina.local(p,ang,0,.016,.014);
    const h=A.mano.B={k:0,p:ini.clone()};
    g.visible=false;
    await A.espera(.32,k=>{h.p.copy(Cocina.local(ini,ang,0,.04,.14));h.k=k;});
    if(prev)prev.visible=false;
    if(!pizza){
      m.userData.plato.visible=false;const menos=grupo(g.parent);Platos.pastel(menos,{...e,q:i});menos.position.copy(m.position);menos.rotation.copy(m.rotation);
      temporal(()=>Cocina.borrar(menos));B(pieza,'#9ea9ba',0,.003,.03,.076,.004,.215);
    }
    g.visible=true;
    await A.espera(.68,k=>{
      g.position.lerpVectors(ini,destino.p,Cocina.curva(k));g.position.y+=.13*Math.sin(k*Math.PI);g.rotation.y=ang+(destino.g-ang)*Cocina.curva(k);
      pieza.rotation.x=pizza?-.12*Math.sin(k*Math.PI):0;h.p.copy(Cocina.local(g.position,g.rotation.y,0,.042,.129));
      if(hilo){hilo.visible=k<.53;hilo.scale.y=Math.max(.002,g.position.y-p.y);hilo.position.y=-hilo.scale.y/2;}
    });
    sub();e.q--;if(!e.q){e.sucio=1;delete e.prep;delete e.caja;}
    C.nuevo(t,d);C.pintar(e);Sfx.pop();Casa.guardar();
  }
  function opciones(e,L){
    const mesa=e.d.k==='sobre',it=A.it(e.d.o),t=paso(e);
    if(C.mano()||e.sucio||!mesa)return L;
    const add=(...args)=>L.unshift(opcion(...args));
    if(e.t==='pizza'&&e.prep==='cortada'){
      if(e.caja===1)L=L.filter(x=>!x.t.startsWith('Servir'));
      L.splice(e.caja===1?0:1,0,opcion('📦',e.caja===1?'Abrir caja':'Guardar en caja',async()=>{
        await A.ir(it,{p:C.lugar(e).p});const cerrar=e.caja!==1;
        if(!e.caja){e.caja=2;C.pintar(e);}
        const l=C.M.get(e.id).userData.tapa;
        temporal(()=>l.rotation.x=e.caja===1?0:-1.76);
        await A.espera(.65,k=>{l.rotation.x=-1.76*(cerrar?1-k:k);A.mano.B={p:l.localToWorld(v(0,0,.32)).sub(v(Jardin.X0,0,0)),k:Math.min(1,k*7)};});
        e.caja=cerrar?1:2;C.pintar(e);Casa.guardar();
      }));
    }
    if(!tipos[e.t]){
      if((e.t==='pizza'&&e.prep==='lista')||(e.t==='galletas'&&e.prep==='cortada'))L[0].d=buscar('estufa')?'Llévala al horno de la estufa':'Agrega una estufa en Editar casa → Cocina';
      return L;
    }
    if(t){add(C.TIPOS[e.t].i,titulo[t],()=>avanzar(e),nombre(e)+' · '+(e.paso+1)+' de '+pasos(e).length,falta(e,t));return L;}
    if(e.t==='pastel'&&e.q){
      add('🍰','Servir una rebanada',()=>servir(e),'Quedan '+e.q,e.velas===2?'Sopla las velitas primero.':'');
      if(e.velas&&e.q===8)add('🕯️',e.velas===2?'Soplar':'Encender velitas',async()=>{
        await A.ir(it,{p:C.lugar(e).p});await Preparar.gesto(e,e.velas===2?'soplar':'velas');e.velas=e.velas===2?1:2;C.pintar(e);Casa.guardar();
      });
    }
    if(e.sobra)add('🥣','Guardar pasta sobrante',async()=>{
      const ref=buscar('refri');if(!ref)throw A.no('Coloca una refri desde Editar casa → Cocina.');
      const r=[0,1,2,3,4,5].find(i=>!C.en(ref.id,i).length);if(r==null)throw A.no('Haz espacio en la refri.');
      await A.ir(it,{p:C.lugar(e).p});await Preparar.gesto(e,'untar');
      e.sobra=0;const x=C.nuevo('pasta',{prep:'lista',q:1,ing:e.ing});await A.abrir(ref,true);await A.pasar(x,{k:'en',o:ref.id,r});Casa.guardar();
    });
    if(e.t==='pasta')add('🥖','Preparar otro pan',async()=>{await A.ir(it);await Preparar.gesto(e,'untar');Object.assign(e,crear('frances','pollo',e.ing),{reuso:1,paso:2});C.pintar(e);Casa.guardar();});
    if(e.t==='lata'&&e.q)add('🧊','Servir con hielo',o=>Preparar.verter(e,o),Math.ceil(e.q*50)+' ml disponibles');
    if(e.t==='lata'&&!e.q)add('♻️','Desechar envase vacío',async()=>{await A.tomar(e);C.quitar(e);Casa.guardar();});
    if(C.comible(e))add(C.TIPOS[e.t].i,e.t==='lata'||e.t==='helado'?'Beber':'Probar',o=>Preparar.comer(e,o),nombre(e));
    return L;
  }
  return {mostrar,limpiarEstantes,instantanea,tipos,paso,libro,leer,nombre,firma,listo,crear,libroOp,opcion,empezar,sitio,detalle,caja,tick,opciones,avanzar,servir};
})();
