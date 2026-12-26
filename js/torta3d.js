/* Configurador 3D: todas las piezas son geometría generada, sin modelos externos */
(()=>{
const API=window.MigaCacao,gsap=window.gsap,quieto=API.quieto;

const OPC={
  pisos:{t:'Pisos',o:[['1','Uno',28],['2','Dos',62],['3','Tres',115]]},
  bizcocho:{t:'Bizcocho',o:[['chocolate','Chocolate',0,'#3a1d12'],['vainilla','Vainilla',0,'#ecc583'],['zanahoria','Zanahoria',2,'#c07a38'],['velvet','Red velvet',3,'#8f1d27']]},
  cobertura:{t:'Cobertura',o:[['vainilla','Vainilla',0,'#f7ead6'],['cacao','Cacao',0,'#7b4a31'],['frutilla','Frutilla',0,'#eba9a6'],['pistacho','Pistacho',4,'#bfc98f']]},
  glase:{t:'Chorreado',o:[['ganache','Ganache',4,'#2a130b'],['caramelo','Caramelo',4,'#b5651d'],['frambuesa','Frambuesa',4,'#a3142f'],['no','Sin chorreado',0]]},
  encima:{t:'Encima',o:[['fruta','Frutillas y arándanos',6],['rosetones','Rosetones',3],['macarons','Macarons',8],['virutas','Virutas de chocolate',2]]}};
const PORC={1:'10 porciones, lista en 48 horas',2:'30 porciones, lista en 48 horas',3:'60 porciones, lista en una semana'};
const est={pisos:'2',bizcocho:'velvet',cobertura:'vainilla',glase:'ganache',encima:'fruta',mensaje:'Feliz cumple',abierta:true,...API.leer('mc-torta',{})};
const op=(g,id=est[g])=>OPC[g].o.find(o=>o[0]===id)||(est[g]=OPC[g].o[0][0],OPC[g].o[0]);

/* ---------- Formulario ---------- */
const $=s=>document.querySelector(s),form=$('#opciones'),msj=$('#mensaje'),bCorte=$('#corte');
$('#grupos').innerHTML=Object.entries(OPC).map(([g,{t,o}])=>`<fieldset><legend>${t}</legend><div class="elige">${o.map(([id,n,,c])=>`<label><input type="radio" name="${g}" id="${g}-${id}" value="${id}"${op(g)[0]===id?' checked':''}>${c?`<i style="--c:${c}"></i>`:''}${n}</label>`).join('')}</div></fieldset>`).join('');
msj.value=est.mensaje;
const precio=()=>op('pisos')[2]+(op('bizcocho')[2]+op('cobertura')[2]+op('glase')[2]+op('encima')[2])*+est.pisos;
let mostrado={v:precio()};
function resumen(){
  $('#porciones').textContent=PORC[est.pisos];bCorte.textContent=est.abierta?'Cerrar la torta':'Ver por dentro';bCorte.setAttribute('aria-pressed',est.abierta);
  const pon=()=>$('#precioTorta').textContent='$'+Math.round(mostrado.v);
  if(gsap&&!quieto)gsap.to(mostrado,{v:precio(),duration:.5,overwrite:true,onUpdate:pon});else{mostrado.v=precio();pon()}
  pon();API.guardar('mc-torta',est);
}
let torta=null;
form.addEventListener('change',e=>{if(!OPC[e.target.name])return;est[e.target.name]=e.target.value;if(e.target.name==='bizcocho')est.abierta=true;resumen();torta?.arma(e.target.name)});
msj.addEventListener('input',()=>{est.mensaje=msj.value;resumen();torta?.arma('mensaje')});
bCorte.onclick=()=>{est.abierta=!est.abierta;resumen();torta?.arma('corte')};
form.addEventListener('submit',e=>{e.preventDefault();
  const d=[est.pisos==='1'?'1 piso':est.pisos+' pisos','bizcocho de '+op('bizcocho')[1].toLowerCase(),'cobertura de '+op('cobertura')[1].toLowerCase(),est.glase==='no'?'sin chorreado':'chorreado de '+op('glase')[1].toLowerCase(),op('encima')[1].toLowerCase()];
  if(est.mensaje.trim())d.push('placa: “'+est.mensaje.trim()+'”');
  API.agregar({id:'torta-'+d.join('|'),n:'Torta a tu medida',d:d.join(', '),p:precio(),img:torta?.retrato()||'img/goteo.jpg'});API.abrir()});
resumen();

/* ---------- Escena ---------- */
try{torta=crear($('#tortaCanvas'))}catch(e){console.warn('Sin WebGL',e);$('#tortaCanvas').style.background='url(img/goteo.jpg) center/cover'}
document.fonts?.load('80px "Reenie Beanie"').then(()=>torta?.arma('mensaje'));

function crear(canvas){
  const r=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  r.setPixelRatio(Math.min(devicePixelRatio,2));r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1.02;
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const esc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,60);
  const pm=new THREE.PMREMGenerator(r);esc.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;esc.environmentIntensity=.62;
  const sol=new THREE.DirectionalLight(0xfff0e0,2.3);sol.position.set(-4,7,5);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);
  Object.assign(sol.shadow.camera,{left:-3.5,right:3.5,top:4.5,bottom:-3});sol.shadow.radius=5;sol.shadow.bias=-.0004;sol.shadow.normalBias=.02;esc.add(sol);
  const giro=new THREE.Group();esc.add(giro);
  const cs=document.createElement('canvas');cs.width=cs.height=256;{const c=cs.getContext('2d'),g=c.createRadialGradient(128,128,20,128,128,126);g.addColorStop(0,'rgba(110,40,28,.55)');g.addColorStop(.45,'rgba(110,40,28,.2)');g.addColorStop(1,'rgba(110,40,28,0)');c.fillStyle=g;c.fillRect(0,0,256,256)}
  const suelo=new THREE.Mesh(new THREE.PlaneGeometry(5.6,5.6),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cs),transparent:true,depthWrite:false,toneMapped:false}));suelo.rotation.x=-Math.PI/2;suelo.position.y=-.87;esc.add(suelo);

  const M=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.55,...o});
  const sombra=m=>{m.castShadow=m.receiveShadow=true;return m};
  const malla=(g,m)=>sombra(new THREE.Mesh(g,m));
  const az=(()=>{let s=77;return{sem:v=>s=v,r:()=>(s=(s*16807)%2147483647)/2147483647}})();

  // Base de porcelana
  const perfil=[[0,-.86],[.95,-.86],[.98,-.82],[.6,-.72],[.24,-.5],[.2,-.3],[.34,-.14],[1.9,-.1],[1.98,-.06],[1.98,0],[1.93,.025],[1.85,0],[0,0]].map(([x,y])=>new THREE.Vector2(x,y));
  giro.add(malla(new THREE.LatheGeometry(perfil,96),M(0xfffaf5,{roughness:.22,clearcoat:.8})));

  // Textura de espátula para la crema
  const rel=document.createElement('canvas');rel.width=512;rel.height=256;{const c=rel.getContext('2d');c.fillStyle='#808080';c.fillRect(0,0,512,256);
    for(let i=0;i<520;i++){const y=az.r()*256,v=90+az.r()*90|0;c.strokeStyle=`rgba(${v},${v},${v},.35)`;c.lineWidth=.6+az.r()*2.4;c.beginPath();const x=az.r()*512,l=60+az.r()*260;c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y+az.r()*6-3,x+l,y+az.r()*4-2);c.stroke()}}
  const tRel=new THREE.CanvasTexture(rel);tRel.wrapS=tRel.wrapT=THREE.RepeatWrapping;tRel.repeat.set(3,1);

  const TAJO=.82,CENTRO=.55; // ángulo de la porción retirada
  const PISOS=[[1.5,1.02],[1.08,.86],[.7,.74]];
  let grupo=null;

  function corteTex(){
    const c=document.createElement('canvas');c.width=512;c.height=360;const x=c.getContext('2d'),biz=op('bizcocho')[3],cob=op('cobertura')[3];
    x.fillStyle=biz;x.fillRect(0,0,512,360);
    for(let i=0;i<3600;i++){const v=az.r();x.fillStyle=v>.5?`rgba(255,235,210,${.05+az.r()*.13})`:`rgba(20,4,0,${.07+az.r()*.2})`;x.beginPath();x.ellipse(az.r()*512,az.r()*360,.7+az.r()*2.6,.6+az.r()*1.7,0,0,7);x.fill()}
    if(est.bizcocho==='zanahoria')for(let i=0;i<120;i++){x.fillStyle='#e0762a';x.fillRect(az.r()*512,az.r()*360,6,2.5)}
    x.fillStyle=est.cobertura==='cacao'?'#8a573b':cob;
    for(const y of[110,226]){x.beginPath();x.moveTo(0,y);for(let i=0;i<=512;i+=32)x.lineTo(i,y-9+Math.sin(i*.05+y)*2.5);for(let i=512;i>=0;i-=32)x.lineTo(i,y+10+Math.sin(i*.07+y)*2.5);x.fill()}
    x.fillStyle=cob;x.fillRect(0,0,512,16);x.fillRect(490,0,22,360);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
  }
  function cilindro(R,H,mat,ini,lar){
    const b=.07,p=[[0,0],[R,0]];for(let i=0;i<=8;i++)p.push([R,.02+(H-b-.02)*i/8]);
    for(let i=1;i<=6;i++){const a=i/6*Math.PI/2;p.push([R-b+b*Math.cos(a),H-b+b*Math.sin(a)])}p.push([0,H]);
    return malla(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),128,ini,lar),mat);
  }
  function cara(R,H,a,mat){
    const g=new THREE.BufferGeometry(),s=Math.sin(a),c=Math.cos(a);
    g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,R*s,0,R*c,R*s,H,R*c,0,H,0],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    return malla(g,mat);
  }
  // Chorreado: superficie que cubre la tapa, dobla el borde y baja en gotas de largo distinto
  function chorreo(R,H,mat,ini,lar,sem){
    az.sem(sem);const n=Math.round(R*13),gotas=Array.from({length:n},(_,i)=>({a:(i+.5+(az.r()-.5)*.5)/n*Math.PI*2,w:(.07+az.r()*.045)/R,l:H*(.16+az.r()*az.r()*.62)}));
    const N=560,b=.085,th=.034,pos=[],idx=[],T=7,E=6,D=16,P=T+E+D;
    for(let i=0;i<=N;i++){
      const th0=ini+lar*i/N;let L=.05,g=0;
      for(const q of gotas){let d=Math.abs(((th0-q.a)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);
        const k=Math.max(0,1-(d/q.w)**2);if(k>0){L=Math.max(L,.05+q.l*Math.pow(k,.42));g=Math.max(g,Math.sqrt(k))}
        const falda=Math.exp(-((d/q.w)**2)*.55)*.05;L=Math.max(L,.05+falda)}
      for(let j=0;j<P;j++){let rr,y;
        if(j<T){rr=(R-b)*j/T;y=H+th*.7}
        else if(j<T+E){const a=(j-T)/E*Math.PI/2;rr=R-b+(b+th*.8)*Math.sin(a);y=H-b+(b+th*.7)*Math.cos(a)}
        else{const f=(j-T-E)/(D-1),gr=th*(.45+.75*g)*(1+.7*g*f*f)*Math.sqrt(Math.max(0,1-Math.pow(f,7)));rr=R-.004+gr*(f<.08?1:1);y=H-b-f*L}
        pos.push(rr*Math.sin(th0),y,rr*Math.cos(th0))}
      if(i<N)for(let j=0;j<P-1;j++){const a=i*P+j,c=a+P;idx.push(a,a+1,c,c,a+1,c+1)}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    return malla(g,mat);
  }

  // Piezas de decoración (geometría compartida)
  const G={},MT={};
  {const p=[];for(let i=0;i<=22;i++){const t=i/22;p.push(new THREE.Vector2(.145*Math.pow(Math.sin(Math.PI*Math.pow(t,.62)),.8)+.0001,.3*(1-t)))}G.fresa=new THREE.LatheGeometry(p.reverse(),28);
   const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#c4142a';x.fillRect(0,0,256,256);const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(.0,'#a90c20');gr.addColorStop(1,'#de3a3c');x.fillStyle=gr;x.fillRect(0,0,256,256);
   for(let j=0;j<11;j++)for(let i=0;i<13;i++){const X=(i+(j%2)/2)*19.7,Y=j*24+8;x.fillStyle='#7c0a17';x.beginPath();x.ellipse(X,Y,3.4,5,0,0,7);x.fill();x.fillStyle='#f0c465';x.beginPath();x.ellipse(X,Y,1.8,3.2,0,0,7);x.fill()}
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;MT.fresa=M(0xffffff,{map:t,roughness:.32,clearcoat:.7,clearcoatRoughness:.25});}
  {const s=new THREE.Shape();for(let i=0;i<=80;i++){const a=i/80*Math.PI*2,q=.05+.085*Math.pow(Math.abs(Math.cos(a*3)),1.6);s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}
   G.hoja=new THREE.ShapeGeometry(s);G.hoja.rotateX(-Math.PI/2);const q=G.hoja.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,.02-Math.hypot(q.getX(i),q.getZ(i))**2*3.2);G.hoja.computeVertexNormals();MT.hoja=M(0x4f7a2c,{side:THREE.DoubleSide,roughness:.6});}
  G.aran=new THREE.SphereGeometry(.088,24,18);MT.aran=M(0x27305e,{roughness:.5,sheen:1,sheenColor:new THREE.Color(0x9fb0ea),sheenRoughness:.5});
  G.corona=new THREE.TorusGeometry(.026,.01,6,7);G.corona.rotateX(Math.PI/2);MT.corona=M(0x151a38);
  {// Rosetón: sección de estrella que gira y se afina al subir
   const N=96,K=46,pos=[],idx=[];for(let k=0;k<=K;k++){const t=k/K,y=.3*Math.pow(t,.92),bas=.2*Math.pow(1-t,.72)*(1+.1*Math.sin(t*Math.PI*5.2))+.002,gi=t*4.6;
     for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,q=bas*(1-.2*Math.pow(.5+.5*Math.cos(a*8),1.4));pos.push(Math.cos(a+gi)*q,y,Math.sin(a+gi)*q);if(k<K&&i<N){const u=k*(N+1)+i,v=u+N+1;idx.push(u,v,u+1,v,v+1,u+1)}}}
   G.ros=new THREE.BufferGeometry();G.ros.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.ros.setIndex(idx);G.ros.computeVertexNormals();}
  {const p=[[0,0],[.15,0],[.165,.012],[.168,.03],[.158,.04],[.16,.05],[.15,.085],[.11,.115],[.05,.128],[0,.13]].map(q=>new THREE.Vector2(...q));G.tapa=new THREE.LatheGeometry(p,36);G.relleno=new THREE.CylinderGeometry(.145,.145,.05,32);}
  G.viruta=new THREE.CapsuleGeometry(.013,.09,3,7);
  const MAC=[0xeaa0a6,0xc8d19a,0xf1d7a2,0x8b5a40].map(c=>M(c,{roughness:.7}));MT.crema=M(0xfff3e2);

  function fresa(){const g=new THREE.Group();const f=malla(G.fresa,MT.fresa);f.rotation.x=Math.PI;f.position.y=.3;const h=malla(G.hoja,MT.hoja);h.position.y=.29;g.add(f,h);return g}
  function aran(){const g=new THREE.Group();const s=malla(G.aran,MT.aran);s.position.y=.08;const c=malla(G.corona,MT.corona);c.position.y=.163;g.add(s,c);return g}
  function macaron(i){const g=new THREE.Group(),m=MAC[i%4],a=malla(G.tapa,m),b=malla(G.tapa,m),c=malla(G.relleno,MT.crema);a.position.y=.025;b.rotation.x=Math.PI;b.position.y=-.025;g.add(a,b,c);const o=new THREE.Group();g.rotation.z=1.2;g.position.y=.155;o.add(g);return o}

  const libre=a=>{if(!est.abierta)return true;let d=Math.abs(((a-CENTRO)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);return d>TAJO/2+.13};
  function decora(raiz,R,Ri,y,sem,mCob){
    az.sem(sem);const tapa=!Ri,anillo=tapa?R-.23:(R+Ri)/2+.01,k=tapa?1:.78,out=[];
    const pon=(o,a,rad,esc=1)=>{o.position.set(Math.sin(a)*rad,y,Math.cos(a)*rad);o.scale.setScalar(esc);o.rotation.y=a+(az.r()-.5)*.8;raiz.add(o);out.push(o)};
    if(est.encima==='virutas'){
      const n=Math.round((R*R-Ri*Ri)*190),m=sombra(new THREE.InstancedMesh(G.viruta,M(0x2c150c,{roughness:.35,clearcoat:.4}),n)),o=new THREE.Object3D();let u=0;
      for(let i=0;i<n;i++){const a=az.r()*Math.PI*2,q=Math.sqrt(Ri*Ri+(R*R-Ri*Ri)*az.r())*.95;if(!libre(a)&&q>.05)continue;o.position.set(Math.sin(a)*Math.max(q,Ri+.05),y+.02+az.r()*.05,Math.cos(a)*Math.max(q,Ri+.05));o.rotation.set(Math.PI/2+(az.r()-.5)*.7,0,az.r()*6.3);o.scale.setScalar(.8+az.r()*.7);o.updateMatrix();m.setMatrixAt(u++,o.matrix)}
      m.count=u;raiz.add(m);return[m];
    }
    const paso={fruta:.24,rosetones:.4,macarons:.37}[est.encima]*k,n=Math.floor(Math.PI*2*anillo/paso);
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+.2;if(!libre(a))continue;
      if(est.encima==='fruta')i%2?pon(aran(),a,anillo+(az.r()-.5)*.1,k*(1+az.r()*.25)):pon(fresa(),a,anillo,k*(.95+az.r()*.25));
      else if(est.encima==='rosetones')pon(malla(G.ros,mCob),a,anillo,k*1.02);
      else{const m=macaron(i);pon(m,a,anillo,k);m.rotation.y=a}}
    if(tapa&&est.encima==='fruta'&&R>.6)for(let i=0;i<Math.round(R*9);i++){const a=az.r()*6.28,q=az.r()*(R-.5);if(libre(a))pon(i%3?aran():fresa(),a,q,.9)}
    return out;
  }
  function placa(y){
    const t=est.mensaje.trim();if(!t)return null;
    const c=document.createElement('canvas'),x=c.getContext('2d'),f='108px "Reenie Beanie",cursive';x.font=f;const w=Math.max(260,Math.ceil(x.measureText(t).width)+90);c.width=w;c.height=170;
    x.fillStyle='#fffaf5';x.fillRect(0,0,w,170);x.font=f;x.fillStyle='#4a1f14';x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,88);
    const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
    const H=.42,W=Math.min(H*w/170,2.3),h=W*170/w,s=new THREE.Shape(),q=.07,a=W/2,b=h/2;
    s.moveTo(-a+q,-b);s.lineTo(a-q,-b);s.quadraticCurveTo(a,-b,a,-b+q);s.lineTo(a,b-q);s.quadraticCurveTo(a,b,a-q,b);s.lineTo(-a+q,b);s.quadraticCurveTo(-a,b,-a,b-q);s.lineTo(-a,-b+q);s.quadraticCurveTo(-a,-b,-a+q,-b);
    const g=new THREE.ExtrudeGeometry(s,{depth:.025,bevelEnabled:false});const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/W+.5,p.getY(i)/h+.5);
    const o=new THREE.Group(),m=malla(g,M(0xffffff,{map:tx,roughness:.6}));m.position.y=y+.62+h/2;o.add(m);
    for(const k of[-1,1]){const v=malla(new THREE.CylinderGeometry(.014,.014,.75,8),M(0xd9b48a));v.position.set(k*W*.27,y+.3,.0);o.add(v)}
    return o;
  }

  function limpia(g){g.traverse(o=>{if(!o.geometry)return;if(!Object.values(G).includes(o.geometry))o.geometry.dispose();const m=o.material;if(!Object.values(MT).includes(m)&&!MAC.includes(m)){if(m.map)m.map.dispose();m.dispose()}});giro.remove(g)}
  let alto=2,altoS=2;
  function arma(que){
    if(grupo){gsap?.killTweensOf(grupo.userData.t||[]);limpia(grupo)}
    grupo=new THREE.Group();giro.add(grupo);const anim=[];
    const n=+est.pisos,W=est.abierta?TAJO:0,ini=CENTRO+W/2,lar=Math.PI*2-W;
    const mCob=M(op('cobertura')[3],{roughness:.62,bumpMap:tRel,bumpScale:1.6,sheen:.3});
    const mRos=M(op('cobertura')[3],{roughness:.5});
    const mGl=est.glase==='no'?null:M(op('glase')[3],{roughness:.16,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.6,side:THREE.DoubleSide});
    const mCar=W?new THREE.MeshStandardMaterial({map:(az.sem(9),corteTex()),roughness:.9,side:THREE.DoubleSide}):null;
    let y=0;const deco=[],pisos=[];
    for(let i=0;i<n;i++){
      const[R,H]=PISOS[i+(n===1?0:0)],g=new THREE.Group();g.position.y=y;grupo.add(g);pisos.push(g);
      g.add(cilindro(R,H,mCob,ini,lar));
      if(W)g.add(cara(R-.004,H-.01,ini,mCar),cara(R-.004,H-.01,ini+lar,mCar));
      if(mGl)g.add(chorreo(R,H,mGl,ini,lar,301+i*97));
      const Ri=i<n-1?PISOS[i+1][0]:0;
      deco.push(...decora(g,R,Ri,H+(mGl?.02:0),51+i*13,mRos));y+=H;
    }
    const pl=placa(y);if(pl)grupo.add(pl);
    alto=y+(pl?1.1:.35);
    if(gsap&&!quieto){
      if(que==='pisos'||que==='corte'||que==='bizcocho')pisos.forEach((g,i)=>{if(que==='pisos'){anim.push(g.scale);gsap.from(g.scale,{x:.7,y:.2,z:.7,duration:.8,delay:i*.09,ease:'elastic.out(1,.6)'})}});
      if(que==='encima'||que==='pisos')deco.forEach((o,i)=>{anim.push(o.position);gsap.from(o.position,{y:'+=1.6',duration:.55,delay:Math.min(i*.014,.6)+(que==='pisos'?.35:0),ease:'bounce.out'})});
      if((que==='glase'||que==='cobertura')){anim.push(grupo.scale);gsap.fromTo(grupo.scale,{y:.95,x:1.025,z:1.025},{x:1,y:1,z:1,duration:.7,ease:'elastic.out(1,.45)'})}
    }
    grupo.userData.t=anim;pide();
  }

  /* Giro con arrastre o flechas, y bucle solo cuando está a la vista */
  let ang=-.05,vel=0,tocado=false,x0=null,visto=false,cuadro=0;
  const toco=()=>{if(!tocado){tocado=true;$('#notaGira').style.opacity=0}};
  canvas.addEventListener('pointerdown',e=>{x0=e.clientX;canvas.setPointerCapture(e.pointerId);toco();pide()});
  canvas.addEventListener('pointermove',e=>{if(x0===null)return;vel=(e.clientX-x0)*.009;ang+=vel;x0=e.clientX;pide()});
  for(const t of['pointerup','pointercancel'])canvas.addEventListener(t,()=>x0=null);
  canvas.addEventListener('keydown',e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(d){e.preventDefault();toco();vel=d;pide()}});
  const talla=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;pide()};
  new ResizeObserver(talla).observe(canvas);
  new IntersectionObserver(([e])=>{visto=e.isIntersecting;pide()},{rootMargin:'80px'}).observe(canvas);
  function pide(){if(!cuadro)cuadro=requestAnimationFrame(bucle)}
  function encuadra(k=.07){
    altoS+=(alto-altoS)*k;const total=altoS+.9,mit=Math.tan(cam.fov*Math.PI/360);
    const d=Math.max(total*.62/mit,2.35/(mit*cam.aspect))+1.3;cam.position.set(0,altoS*.5+d*.27,d);cam.lookAt(0,(altoS-.86)*.5,0);cam.updateProjectionMatrix();
  }
  function bucle(t){
    cuadro=0;if(!visto)return;
    if(x0===null){ang+=vel;vel*=.94}
    giro.rotation.y=ang+(tocado||quieto?0:Math.sin(t*.00045)*.34);
    encuadra();r.render(esc,cam);
    if(!quieto||Math.abs(vel)>.0005||Math.abs(alto-altoS)>.002)cuadro=requestAnimationFrame(bucle);
  }
  function retrato(){
    r.render(esc,cam);const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');x.fillStyle='#f4c9c0';x.fillRect(0,0,180,180);
    const s=Math.min(canvas.width,canvas.height);try{x.drawImage(canvas,(canvas.width-s)/2,(canvas.height-s)/2,s,s,0,0,180,180);return c.toDataURL('image/jpeg',.8)}catch{return null}
  }
  talla();arma('inicio');altoS=alto;encuadra(1);
  return{arma,retrato};
}

})();
