'use strict';
// Miniaturas preparadas por etapa. Lo fijo comparte material y lo animado mantiene su pivote.
const Platos = (()=>{
  const {grupo,parte:P,disco:D,caja:B,bola:O,unir}=Cocina, C=Comida;
  const crema='#fff1cf',choco='#512521',rojo='#df4433',pan='#db8a39',metal='#9eabbc';
  const tiene=(e,k)=>(e.ing||[]).includes(k);
  const color=k=>C.ING[k]?.[2]||crema;
  const base=(g,w=.3,d=.21)=>P(g,'suave','#deb080',0,.009,0,w,.018,d,null,'madera');
  const tira=(g,c,x,y,z,l,a,w=.006)=>B(g,c,x,y,z,l,w,w,[0,a,0]);
  function huevo(g,vr,y,x=0){
    if(vr==='revuelto')for(let i=0;i<6;i++)O(g,i%2?'#ffbf2d':'#ffdb65',x-.052+i*.021,y,.007*Math.cos(i),.038,.022,.078,[0,12*i,0]);
    else{O(g,'#fff8e9',x,y,0,.139,.017,.096);O(g,'#ff9e15',x+.013,y+.011,0,.053,.034,.055);}
  }
  function ramen(g,e,t){
    if(t==='rasgar'){B(g,'#b6283a',0,.085,0,.139,.166,.052);D(g,'#201e31',0,.093,.028,.097,.006,.097,[90,0,0]);B(g,'#ffba58',0,.146,.028,.11,.014,.004);for(let i=0;i<5;i++)tira(g,crema,0,.07+i*.008,.033,.066,3*i);return;}
    const caldo=e.vr==='caldo',blanco=e.vr==='crema',sal=t==='servir'||e.prep==='lista';
    const c=sal?(blanco?'#edb17a':'#bb3921'):'#ffde83';
    C.pz(g,'torno','#284968',[.234,.097,.234],[0,.049,0],null,[[0,0],[.57,0],[.88,.55],[1,1],[.94,1],[.53,.12],[0,.1]],'ceramica');
    D(g,'#cc7952',0,.018,0,.151,.008);
    if(!e.q)return;
    const y=.026+.009*e.q+.003*(e.caldo||0);
    D(g,caldo||!sal?c:'#a14321',0,y,0,.135+y*.68,.008);
    if(t==='bloque')return;
    for(let j=-3;j<=3;j++){
      for(let i=-2;i<=2;i++)tira(g,sal?blanco?'#ffe6a3':'#ff9329':'#ffe191',i*.026,y+.007+.003*Math.cos(i+j),j*.017+Math.sin(i*2+j)*.006,.033,Math.sin(i+j)*34,.008);
    }
    if(e.prep==='lista'){
      if(tiene(e,'huevo'))huevo(grupo(g,.01,y+.016,.012),0,0);
      if(tiene(e,'queso'))B(g,'#ffcc43',-.029,y+.015,-.026,.07,.005,.06,[0,23,0]);
      if(tiene(e,'cebollin'))for(let i=0;i<10;i++)tira(g,'#388146',.056*Math.cos(i*7),y+.025,.057*Math.sin(i*7),.017,37*i);
    }
  }
  function maki(g,e){
    D(g,'#1d3533',0,.023,0,.062,.046);
    D(g,'#fffaf0',0,.0245,0,.054,.048);
    const f=e.ing||['salmon'];f.forEach((k,i)=>{const a=6.28*i/f.length;B(g,color(k),Math.sin(a)*.01,.027,Math.cos(a)*.01,.014,.046,.016,[0,70*i,0]);});
    for(let i=0;i<7;i++)O(g,i%2?'#e5d5ba':'#fffdfa',.022*Math.cos(i),.049,.022*Math.sin(i),.006,.004,.009,[0,90*i,0]);
  }
  function sushi(g,e,t){
    if(e.prep==='lista'){
      P(g,'suave','#315763',0,.009,0,.366,.018,.205);
      D(g,crema,.122,.027,0,.096,.025);D(g,'#46221a',.122,.04,0,.079,.004);
      for(let i=0;i<e.q;i++)maki(grupo(g,-.13+i%3*.075,.019,i<3?-.045:.041),e);
    }else{
      base(g);for(let i=-7;i<=7;i++)B(g,'#c08e52',0,.019,i*.013,.282,.005,.01);
      if(t==='nori')return;
      if(t==='maki')D(g,'#192e32',0,.055,0,.062,.24,.062,[0,0,90]);
      else{
        B(g,'#21403b',0,.024,0,.247,.004,.158);
        if(t!=='arroz')B(g,crema,0,.031,0,.237,.012,.138);
        if(t==='enrollar')e.ing.forEach((k,i)=>B(g,color(k),0,.047,-.04+.019*i,.236,.021,.018));
      }
    }
  }
  function relleno(g,e,y){
    if(e.vr==='pollo'){
      O(g,'#f7dbaa',0,y,0,.185,.034,.094);
      for(let j=0;j<16;j++)tira(g,j%3?'#bd8350':color(e.ing?.[j%(e.ing?.length||1)]),Math.cos(j*4)*.069,y+.008,.045*Math.sin(j*8),.031,j*25,.009);
    }else{
      if(e.vr==='frijol'||tiene(e,'frijol'))O(g,'#643124',0,y,0,.19,.026,.106);
      if(e.vr==='frijol'||tiene(e,'queso'))for(let i=0;i<12;i++)B(g,'#fff9dd',Math.cos(i*5)*.079,y+.014,.049*Math.sin(i*4),.018,.013,.016,[0,i*66,0]);
      if(tiene(e,'crema'))for(let i=-1;i<=1;i++)tira(g,'#fffaf3',0,y+.021,i*.026,.14,i*8,.01);
    }
    for(const k of ['tomate','aguacate','lechuga'])if(tiene(e,k))O(g,color(k),0,y+.024,0,.175,.015,.113);
    if(['estrellado','revuelto'].includes(e.vr))huevo(g,e.vr,y+.033);
  }
  // Pan partido en dos. La cara plana expone miga y relleno, el talón sigue redondo.
  let corteza;
  function medioPan(g,e,lado,bocados){
    const a=grupo(g,lado*.018,.012,0),c=e.tostado?'#aa5021':pan;
    a.rotation.y=lado>0?-.24:Math.PI+.24;
    a.scale.x=Math.max(.28,bocados/3);
    if(!corteza)corteza=new THREE.SphereGeometry(.5,16,9,Math.PI/2,Math.PI);
    const mitad=(col,y,h,w,z)=>{
      const x=new THREE.Mesh(corteza,CasaMat.dar(CasaMat.ranura([col,'liso'])));
      x.position.y=y;x.scale.set(w,h,z);a.add(x);
    };
    const cara=(col,y,h,d,x=-.001)=>D(a,col,x,y,0,h,.003,d,[0,0,90]);
    const huevo=e.vr==='estrellado'||e.vr==='revuelto',pollo=e.vr==='pollo';
    const alto=huevo?.071:pollo?.064:.057;
    mitad(c,.014,.031,.232,.103);mitad(crema,.025,.014,.227,.099);
    mitad(c,alto+.012,.046,.234,.106);mitad(crema,alto,.015,.223,.097);
    for(const [y,h] of [[.017,.029],[alto+.013,.042]]){
      cara(c,y,h,.104);cara(crema,y,h-.005,.096,-.003);
      for(let i=0;i<8;i++)cara('#dab477',y+.005*Math.sin(13*i),.003,.004,-.005).position.z=.036*Math.cos(i*7);
    }
    for(const x of [.029,.074])tira(a,'#f6c57b',x,alto+(x<.04?.034:.029),0,.051,64,.005);
    const f=grupo(a,.048,.038,0);f.scale.set(.54,.72,1);relleno(f,e,0);
    const capa=(col,y,h,w)=>B(a,col,.015,y,0,.039,h,w);
    if(pollo){
      capa('#efc997',.043,.024,.082);
      for(let j=0;j<8;j++)B(a,j%3?'#b67c4e':color(e.ing?.[0]),-.006,.041+.005*Math.sin(j),-.032+j*.009,.005,.004,.01,[0,0,22]);
    }else{
      if(tiene(e,'frijol')||e.vr==='frijol')capa('#5d3023',.034,.012,.081);
      if(tiene(e,'queso')||e.vr==='frijol')capa(crema,.044,.009,.076);
      if(huevo){
        capa(e.vr==='estrellado'?'#fffbed':'#ffd664',.057,.017,.094);
        if(e.vr==='estrellado')O(a,'#ff9e15',-.005,.058,0,.013,.022,.043);
        else for(let j=-2;j<=2;j++)O(a,'#ffbb29',-.005,.055+j%2*.004,.016*j,.013,.012,.021);
      }
    }
  }
  function bocata(g,e,t){
    const listo=e.prep==='lista',abierto=['cocer','batir','pollo','untar','cerrar'].includes(t);
    C.plato(g,.284);if(!e.q)return;
    if(e.mitad){
      if(e.q>3)medioPan(g,e,-1,3);
      if(!e._alzada)medioPan(g,e,1,(e.q-1)%3+1);
      return;
    }
    if(e._alzada)return;
    if(['mezcla','amasar','crecer','marcar','hornear'].includes(t)){O(g,t==='hornear'?'#eabc79':crema,0,.055,0,t==='mezcla'?.12:.213,.088,.114);if(t==='hornear')for(let i=-1;i<=1;i++)tira(g,'#c79353',.049*i,.094,0,.059,65);return;}
    const c=e.tostado?'#a85423':pan;
    const un=(x,w)=>{
      const a=grupo(g,x,.012,0);a.scale.x=w;
      O(a,c,0,.02,0,.211,.044,.108);
      O(a,crema,0,.037,0,.198,.019,.098);
      for(let j=0;j<13;j++)D(a,'#dbb67c',.081*Math.cos(j*4),.046,.037*Math.sin(j*3),.006,.002);
      const r=listo||['cerrar','partir','servir'].includes(t);
      if(r)relleno(a,e,.051);
      const top=grupo(a,0,r?.105:.055,abierto?-.104:0);
      if(abierto)top.rotation.x=-1.32;
      O(top,c,0,0,0,.216,.064,.107);O(top,crema,0,-.023,0,.201,.02,.098);
      for(let j=-1;j<=1;j++)tira(top,'#f8ca7a',.05*j,.029,0,.06,65,.008);
    };
    un(0,listo?e.q/4:1);
  }
  function polo(g,e,t,bocado=false){
    const ban=e.t==='banana',interna=ban?'#ffe196':e.vr==='vainilla'?crema:'#9f5234';
    if(!bocado&&(t==='batir'||t==='molde')){D(g,choco,0,.052,0,.098,.105);return;}
    if(!bocado&&t==='envoltorio'){B(g,'#91d7d3',0,.107,0,.083,.206,.045);for(let i=0;i<4;i++)B(g,'#f8f0ce',0,.047+i*.04,.024,.08,.015,.004);return;}
    if(!bocado&&(t==='pelar'||t==='palito'||t==='frio')){O(g,t==='pelar'?'#ffbf29':interna,0,.036,0,.059,.063,.176);if(t==='frio')tira(g,pan,0,.029,-.114,.11,90,.014);return;}
    P(g,'suave','#dfaa6b',0,.074,0,.017,.147,.009);
    if(!e.q)return;
    const h=.042*Math.min(3,e.q),w=ban?.06:.073;
    P(g,'suave',t==='banar'?interna:choco,0,.074+h/2,0,w,h,.05);
    if(e.q<3)O(g,interna,0,.074+h,0,w*.81,.016,.043);
    if(e.ing?.length && t!=='banar')for(let i=0;i<e.q*5;i++)B(g,e.ing[0]==='coco'?crema:e.ing[0]==='mania'?'#c8945a':['#ffd456','#ff7084','#57d6cd'][i%3],Math.sin(i*5)*.026,.084+i*.007,i%2?.026:-.026,.009,.01,.007,[0,0,55*i]);
    if(t==='sacar')B(g,'#7db9cf',0,.127,0,.081,.14,.057);
  }
  function pastel(g,e,t){
    const uno=e.t==='tajada',f=e.vr==='fresa',c=e.vr==='chocolate';
    C.plato(g,uno?.235:.35);if(!e.q||e._alzada)return;
    if(t==='huevos'||t==='batir'||t==='molde'){D(g,'#91c0c7',0,.054,0,.185,.08);D(g,c?'#80482e':crema,0,.096,0,.167,.004);return;}
    const molde=['hornear','enfriar','sacar'].includes(t);
    if(molde)D(g,metal,0,.053,0,.286,.085);
    const capas=uno||e.prep==='lista'||['glasear','velas','fruta'].includes(t);
    for(let i=0;i<(uno?1:e.q);i++){
      const a=grupo(g,0,.013,uno?-.073:0);a.rotation.y=i*Math.PI/4;
      const capa=(col,y,h)=>C.pz(a,'gajo',col,[uno?(4-e.q)*.03:0,.138,h,44.9],[0,y+h/2,0]);
      capa(c?'#73361e':'#e4a658',0,.04);capa(capas?f?'#e84e61':c?'#d39160':crema:c?'#73361e':'#e4a658',.04,.017);
      capa(c?'#63301f':'#efbc75',.057,.045);
      if(capas){capa(c?choco:'#fff8ee',.102,.014);O(a,crema,0,.122,.112,.041,.026,.034);O(a,f?'#ee3b4a':c?'#823722':pan,0,.137,.112,.027,.024,.026);}
    }
  }
  function vaso(g,e){
    const y=.003+e.q*.026;
    C.pz(g,'tubo','#b1efff',[.084,.133,.084],[0,.067,0],null,.9,'vidrio',.33);
    const u=g.userData;u.liquido=D(g,e.vr==='rayo'?'#bded4f':'#461d16',0,y/2,0,.076,1);
    u.espuma=D(g,'#fce4b9',0,y,0,.076,.005);
    u.hielo=grupo(g);for(let i=0;i<3;i++)B(u.hielo,'#cceff7',Math.cos(2*i)*.019,0,Math.sin(2*i)*.019,.027,.024,.026,[20,53*i,17]);
    nivel(g,e.q);
  }
  function nivel(g,q){
    const u=g.userData,y=.003+.026*q;if(!u.liquido)return;
    u.liquido.scale.y=y;u.liquido.position.y=y/2;u.espuma.position.y=y;
    u.espuma.visible=u.liquido.visible=q>.001;u.hielo.position.y=Math.max(.018,y);
  }
  // Dos bandas por envase para que se lea de ambos lados. El atlas nace al destapar la primera bebida.
  let etiquetas;
  function etiqueta(g,alta,h){
    if(!etiquetas){
      const lienzo=document.createElement('canvas');lienzo.width=lienzo.height=512;
      const ctx=lienzo.getContext('2d');
      let seed=1234;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let j=0;j<2;j++){
        ctx.save();ctx.translate(0,j*256);
        ctx.fillStyle=j?'#0c4245':'#c31e42';ctx.fillRect(0,0,512,256);
        ctx.strokeStyle=j?'#29826c':'#ef5050';ctx.lineWidth=24;
        for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(0,k*55+84);ctx.bezierCurveTo(150,k*55-42,325,k*55+91,512,k*55-3);ctx.stroke();}
        ctx.textAlign='center';ctx.fillStyle=j?'#d5ff63':'#ffedc7';
        for(let x=128;x<512;x+=256){
          ctx.font='italic 900 72px sans-serif';ctx.fillText(j?'VOLT':'Brisa',x,140,224);
          ctx.font='bold 22px sans-serif';ctx.fillText(j?'L I M A':'C O L A',x,176);
        }
        for(let i=0;i<104;i++){
          const x=rand()*512,y=rand()*256,r=1+rand()*4;
          for(let k=0;k<2;k++){ctx.fillStyle=k?'#ffffff87':'#14132466';ctx.beginPath();ctx.arc(x-k,y-2*k,r/(k+1),0,6.29);ctx.fill();}
        }
        ctx.restore();
      }
      const mat=new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(lienzo)});
      etiquetas=[0,1].map(j=>{
        const geo=new THREE.CylinderGeometry(.0397,.0397,.091,28,1,true,-Math.PI/2);
        const uv=geo.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)*.98+.01+1-j)*.5);
        return new THREE.Mesh(geo,mat);
      });
    }
    const l=etiquetas[+alta].clone();l.position.y=h*.5;l.userData.suelo=1;g.add(l);
  }
  function envase(g,e){
    const lata=e.vr!=='botella',alta=e.vr==='rayo',h=alta?.191:lata?.141:.212,c=alta?'#183239':lata?'#a3203a':'#471e26';
    const a=grupo(g);
    D(a,c,0,h*.5,0,.078,h);D(a,'#c4d2df',0,.005,0,.081,.006);
    if(!lata){D(a,c,0,h+.022,0,.035,.066);O(a,c,0,h,0,.077,.042,.077);}
    etiqueta(g,alta,h);
    D(a,metal,0,lata?h:h+.055,0,lata?.077:.036,.005);unir(a);
    const k=g.userData.tapa=grupo(g,0,lata?h+.005:h+.065);
    if(lata){D(g,'#403038',0,h+.003,.019,.019,.002);B(k,metal,0,0,.009,.016,.006,.034);if(e.prep==='lista')k.rotation.x=-2.75;}
    else {D(k,rojo,0,0,0,.039,.019);if(e.prep==='lista')k.visible=false;}
  }
  return {ramen,sushi,maki,medioPan,bocata,huevo,relleno,polo,pastel,vaso,nivel,envase,base};
})();
