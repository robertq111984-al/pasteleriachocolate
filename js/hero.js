/* Hero en WebGL: 1) la foto con paralaje por mapa de profundidad  2) el ganache que se derrama con el scroll */
(()=>{
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const hero=document.querySelector('.hero'),fijo=document.querySelector('.hero-fijo');
const VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

function capa(canvas,uniforms,frag){
  const r=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,1.75));r.outputColorSpace=THREE.LinearSRGBColorSpace;
  const esc=new THREE.Scene(),cam=new THREE.Camera();
  esc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms,vertexShader:VERT,fragmentShader:frag,transparent:true,depthTest:false})));
  const talla=()=>{const w=canvas.parentElement.clientWidth,h=canvas.parentElement.clientHeight;r.setSize(w,h,false);uniforms.uRes.value.set(w,h)};
  talla();new ResizeObserver(talla).observe(canvas.parentElement);
  // ¿La capa dibuja de verdad? Lee un píxel de la franja superior
  const dibuja=()=>{r.render(esc,cam);const g=r.getContext(),b=new Uint8Array(4);g.readPixels(g.drawingBufferWidth*.75|0,g.drawingBufferHeight-8,1,1,g.RGBA,g.UNSIGNED_BYTE,b);return b[3]>200};
  canvas.addEventListener('webglcontextlost',()=>hero.classList.remove('con-glase'));
  return{dibuja,pinta:()=>r.render(esc,cam)};
}
const raton={x:0,y:0,sx:0,sy:0,px:-999,spx:-999};
addEventListener('pointermove',e=>{raton.x=e.clientX/innerWidth*2-1;raton.y=e.clientY/innerHeight*2-1;raton.px=e.clientX},{passive:true});

const uGl={uRes:{value:new THREE.Vector2()},uT:{value:0},uP:{value:0},uM:{value:-999},uBarra:{value:68}};
const glase=capa(document.querySelector('#glaseCanvas'),uGl,`
precision highp float;varying vec2 vUv;uniform vec2 uRes;uniform float uT,uP,uM,uBarra;
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float base(){return uBarra-4.+uP*uP*(uRes.y+90.);}
// Distancia al borde del chocolate: una losa con gotas que cuelgan
float mapa(vec2 p){
  float w=uRes.x<820.?38.:56.,b=base(),d=p.y-b-5.*sin(p.x*.011+uT*.15);
  float id=floor(p.x/w);
  for(int j=-1;j<=1;j++){
    float i=id+float(j),a=h1(i),c=h1(i+57.);
    if(c<.16)continue;
    float cx=(i+.5+(a-.5)*.5)*w,r=w*(.13+.13*c);
    float q=(cx-uM)/130.,cerca=exp(-q*q);
    float l=b+14.+a*a*w*(uRes.x<820.?1.1:(cx<uRes.x*.42?1.1:2.1))+3.*sin(uT*.5+i)+cerca*26.*c+uP*(1.-uP*.4)*uRes.y*.42*a;
    float bulbo=r*(.74+.3*smoothstep(l-r*4.,l,p.y));
    d=smin(d,length(vec2(p.x-cx,max(p.y-l,0.)))-bulbo,13.);
  }
  return d;
}
float alto(vec2 p){float R=17.,t=clamp(-mapa(p)/R,0.,1.);
  float onda=sin(p.x*.012+p.y*.006+uT*.35)*sin(p.y*.014-p.x*.004-uT*.28);
  return sqrt(max(t*(2.-t),0.))*R+onda*7.*t;}
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y)*uRes;
  float d=mapa(p),cubre=1.-smoothstep(-.8,.8,d);
  float som=(1.-smoothstep(-8.,26.,mapa(p-vec2(5.,13.))))*.34*(1.-cubre);
  if(cubre<.002){gl_FragColor=vec4(.14,.06,.03,som);return;}
  float e=1.2,z=alto(p);
  vec3 n=normalize(vec3(z-alto(p+vec2(e,0.)),z-alto(p+vec2(0.,e)),e*1.15));
  vec3 c=vec3(.141,.071,.047);
  float borde=1.-n.z;
  c+=vec3(.20,.085,.04)*borde*borde*.55;
  float a1=pow(max(dot(n,normalize(vec3(-.55,-.42,.72))),0.),70.);
  float a2=pow(max(dot(n,normalize(vec3(.62,-.1,.6))),0.),26.);
  float v=smoothstep(.80,.93,dot(n,normalize(vec3(-.35,-.62,.72))));
  float apaga=1.-smoothstep(.82,1.,uP);
  float cabe=smoothstep(uBarra-14.,uBarra+4.,p.y);
  float ancho=smoothstep(.715,.80,dot(n,normalize(vec3(-.35,-.62,.72))))*(1.-smoothstep(-60.,-12.,d));
  c+=(vec3(.42,.24,.17)*ancho*.42+vec3(1.,.9,.82)*a1*.95+vec3(.75,.42,.28)*a2*.34+vec3(.5,.3,.22)*v*.2)*apaga*cabe;
  gl_FragColor=vec4(c,max(cubre,som));
}`);

if(glase.dibuja())hero.classList.add('con-glase');

/* Foto: se dibuja sobre el <img>, que queda de respaldo si WebGL falla */
let foto=null;const uF={uRes:{value:new THREE.Vector2()},uImg:{value:null},uProf:{value:null},uM:{value:new THREE.Vector2()},uP:{value:0},uFoco:{value:.47}};
const carga=u=>new THREE.TextureLoader().loadAsync(u).then(t=>{t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t});
Promise.all([carga('img/hero.jpg'),carga('img/hero-profundidad.jpg')]).then(([a,b])=>{
  uF.uImg.value=a;uF.uProf.value=b;
  const c=document.querySelector('#heroCanvas'),foco=()=>uF.uFoco.value=innerWidth<=820?.72:.47;foco();addEventListener('resize',foco);
  foto=capa(c,uF,`
precision highp float;varying vec2 vUv;uniform vec2 uRes,uM;uniform sampler2D uImg,uProf;uniform float uP,uFoco;
void main(){
  float A=2560./1350.,B=uRes.x/uRes.y;vec2 s=B>A?vec2(1.,A/B):vec2(B/A,1.);
  float zoom=.955-uP*.06;s*=zoom;
  float cx=clamp(uFoco,s.x*.5+.012,1.-s.x*.5-.012);
  vec2 uv=vec2(cx,.5)+(vUv-.5)*s;
  // Búsqueda corta sobre el mapa de profundidad para que el relieve no se desgarre
  vec2 k=uM*vec2(.016,-.010),q=uv;
  for(int i=0;i<5;i++)q=uv+k*(texture2D(uProf,q).r-.35);
  gl_FragColor=vec4(texture2D(uImg,q).rgb,1.);
}`);
  pinta(0,true);c.classList.add('listo');
}).catch(()=>{});

let p=0,visto=true,cuadro=0;
new IntersectionObserver(([e])=>{visto=e.isIntersecting;if(visto&&!cuadro)cuadro=requestAnimationFrame(bucle)}).observe(hero);
function pinta(t,una){
  const largo=hero.offsetHeight-fijo.offsetHeight,meta=largo>10?Math.min(1,Math.max(0,scrollY/(largo*.8))):0;
  p+=(meta-p)*(una?1:.14);
  raton.sx+=(raton.x-raton.sx)*.05;raton.sy+=(raton.y-raton.sy)*.05;raton.spx+=(raton.px-raton.spx)*.06;
  uGl.uT.value=t/1000;uGl.uP.value=p;uGl.uM.value=raton.spx;
  uF.uP.value=p;uF.uM.value.set(raton.sx,raton.sy);
  if(p<.98)foto?.pinta();glase.pinta();
}
function bucle(t){cuadro=0;if(!visto)return;pinta(t);if(!quieto)cuadro=requestAnimationFrame(bucle)}

})();
