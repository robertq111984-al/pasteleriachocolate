/* Contenido, pedido y animaciones de scroll (GSAP + ScrollTrigger + Flip) */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dinero=n=>'$'+n.toFixed(2);
const leer=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

/* ---------- Vitrina ---------- */
const PRODUCTOS=[
  {id:'cacao',n:'Torta de cacao y ganache',d:'Bizcocho húmedo, crema de cacao y chorreado de ganache. 10 porciones.',p:28,c:'Tortas',img:'torta-chocolate',alt:'Torta de chocolate con rosetones de crema y chorreado',g:1},
  {id:'campo',n:'Torta desnuda de frutilla',d:'Vainilla, crema ligera y flores comestibles.',p:32,c:'Tortas',img:'naked',alt:'Torta de vainilla semidesnuda con frutillas y manzanilla'},
  {id:'mora',n:'Torta de mora',d:'Crema de queso y moras enteras.',p:30,c:'Tortas',img:'moras',alt:'Torta blanca con moras y flores lila sobre una base verde'},
  {id:'cheese',n:'Cheesecake de frutos rojos',d:'Frío, sin horno, con base de galleta.',p:26,c:'Tortas',img:'cheesecake',alt:'Cheesecake cubierto de frutillas, arándanos y grosellas'},
  {id:'crois',n:'Croissant de mantequilla',d:'Hojaldrado y crujiente, del día.',p:2.2,c:'Hojaldres',img:'croissant',alt:'Croissants dorados junto a un vaso de leche'},
  {id:'napo',n:'Napolitana de chocolate',d:'Dos barras de chocolate oscuro dentro.',p:2.6,c:'Hojaldres',img:'napolitanas',alt:'Bandeja de napolitanas de chocolate recién horneadas'},
  {id:'hogaza',n:'Hogaza rústica',d:'Masa madre, 800 g.',p:5.5,c:'Panes',img:'hogaza',alt:'Hogaza rústica en canasta con lino'},
  {id:'gall',n:'Galletas de avena y chocolate',d:'Caja de seis, bordes tostados.',p:7,c:'Bocados',img:'galletas',alt:'Pila de galletas de avena con chispas de chocolate'},
  {id:'cup',n:'Cupcakes de rosa',d:'Caja de cuatro con flores de crema.',p:12,c:'Bocados',img:'cupcakes',alt:'Cupcakes con crema rosada en forma de flor'}];
$('#rejilla').innerHTML=PRODUCTOS.map(p=>`<article class="prod${p.g?' grande':''}" data-c="${p.c}" data-flip-id="${p.id}">
<figure><img src="img/${p.img}.jpg" alt="${p.alt}" loading="lazy"></figure><h3>${p.n}</h3><p>${p.d}</p>
<div><strong>${dinero(p.p)}</strong><button type="button" data-id="${p.id}" aria-label="Agregar ${p.n}">Agregar</button></div></article>`).join('');
const cats=['Todo',...new Set(PRODUCTOS.map(p=>p.c))];
$('#filtros').innerHTML=cats.map((c,i)=>`<button type="button" aria-pressed="${!i}" data-f="${c}">${c}</button>`).join('');
$('#filtros').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  $$('#filtros button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const items=$$('.prod'),anima=window.Flip&&!quieto,est=anima&&Flip.getState(items);
  items.forEach(i=>i.style.display=b.dataset.f==='Todo'||i.dataset.c===b.dataset.f?'':'none');
  if(anima)Flip.from(est,{duration:.55,ease:'power3.inOut',absolute:true,
    onEnter:el=>gsap.fromTo(el,{opacity:0,scale:.9},{opacity:1,scale:1,duration:.4}),
    onLeave:el=>gsap.to(el,{opacity:0,scale:.9,duration:.25}),
    onComplete(){gsap.set(items,{clearProps:'opacity,transform'});ScrollTrigger.refresh()}});
  else window.ScrollTrigger?.refresh();
});

/* ---------- Pedido ---------- */
let pedido=leer('mc-pedido',[]);
const cajon=$('#cajon');
function pintar(){
  $('#cuenta').textContent=pedido.reduce((s,l)=>s+l.q,0);
  $('#totalPedido').textContent=dinero(pedido.reduce((s,l)=>s+l.q*l.p,0));
  const ul=$('#lineas');ul.textContent='';
  if(!pedido.length){const li=document.createElement('li');li.className='vacio';li.textContent='Todavía no eliges nada. Agrega algo de la vitrina o arma tu torta.';ul.append(li)}
  pedido.forEach((l,i)=>{
    const li=document.createElement('li');li.className='linea';
    li.innerHTML='<img alt=""><div><b></b><small></small><div class="cant"><button type="button" data-d="-1">−</button><span></span><button type="button" data-d="1">+</button></div></div><span></span>';
    li.querySelector('img').src=l.img;li.querySelector('b').textContent=l.n;li.querySelector('small').textContent=l.d||'';
    li.querySelector('.cant span').textContent=l.q;li.lastChild.textContent=dinero(l.q*l.p);
    li.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-label',(b.dataset.d>0?'Sumar ':'Quitar ')+l.n);
      b.onclick=()=>{l.q+=+b.dataset.d;if(l.q<1)pedido.splice(i,1);pintar()}});
    ul.append(li)});
  $('#copiar').disabled=!pedido.length;guardar('mc-pedido',pedido);
}
function agregar(l){
  const ya=pedido.find(x=>x.id===l.id);ya?ya.q++:pedido.push({...l,q:1});pintar();$('#copiarMsg').textContent='';
}
function volar(img){
  if(!window.gsap||quieto)return;
  const a=img.getBoundingClientRect(),b=$('#abrirPedido').getBoundingClientRect(),v=img.cloneNode();
  v.className='vuela';v.removeAttribute('loading');document.body.append(v);const t=Math.min(a.width,200);
  gsap.fromTo(v,{left:a.left+a.width/2-t/2,top:a.top+a.height/2-t/2,width:t,height:t},
    {left:b.left+b.width/2-14,top:b.top+8,width:28,height:28,duration:.75,ease:'power2.in',onComplete(){v.remove();gsap.fromTo('#abrirPedido',{scale:1.16},{scale:1,duration:.5,ease:'elastic.out(1,.4)'})}});
}
$('#rejilla').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const p=PRODUCTOS.find(x=>x.id===b.dataset.id);
  agregar({id:p.id,n:p.n,d:'',p:p.p,img:`img/${p.img}.jpg`});volar(b.closest('.prod').querySelector('img'));
});
$('#abrirPedido').onclick=()=>cajon.showModal();$('#cerrarPedido').onclick=()=>cajon.close();
cajon.addEventListener('click',e=>{if(e.target===cajon)cajon.close()});
$('#copiar').onclick=async()=>{
  const t='Pedido para Miga y Cacao\n'+pedido.map(l=>`${l.q} x ${l.n}${l.d?' ('+l.d+')':''}: ${dinero(l.q*l.p)}`).join('\n')+'\nTotal: '+$('#totalPedido').textContent;
  try{await navigator.clipboard.writeText(t);$('#copiarMsg').textContent='Pedido copiado. Pégalo en el chat de la pastelería.'}
  catch{$('#copiarMsg').textContent=t}
};
window.MigaCacao={agregar,leer,guardar,abrir:()=>cajon.showModal(),quieto};
pintar();

/* ---------- Menú y boletín ---------- */
const menu=$('#menu'),bm=$('#btnMenu');
const abrirMenu=v=>{menu.classList.toggle('abierto',v);bm.setAttribute('aria-expanded',v);bm.textContent=v?'Cerrar':'Menú'};
bm.onclick=()=>abrirMenu(!menu.classList.contains('abierto'));
menu.addEventListener('click',e=>e.target.tagName==='A'&&abrirMenu(false));
const correo=$('#correo');correo.value=leer('mc-correo','');correo.oninput=()=>guardar('mc-correo',correo.value);
$('#boletin').onsubmit=e=>{e.preventDefault();$('#boletinMsg').textContent='Formulario de muestra: conéctalo a tu servicio de correo para guardar esta dirección.'};

/* ---------- Reloj y chorreados SVG ---------- */
$('#marcas').innerHTML=Array.from({length:12},(_,i)=>`<line x1="60" y1="9" x2="60" y2="${i%3?13:18}" transform="rotate(${i*30} 60 60)"/>`).join('');
const poner=h=>{$('#hHora').setAttribute('transform',`rotate(${h*30} 60 60)`);$('#hMin').setAttribute('transform',`rotate(${h*360%360} 60 60)`)};
poner(3.5);
function dibujaChorreo(el,sem){
  let s=sem;const r=()=>(s=(s*16807)%2147483647)/2147483647,W=el.clientWidth||1200;
  let x=-10,d=`M-10 -2H${W+10}V14`;const lob=[];
  while(x<W+20){const w=14+r()*16,h=14+r()*r()*88,g=12+r()*34;lob.push([x,w,h]);x+=w+g}
  d=`M-20 -2V16`;for(const[a,w,h]of lob)d+=`Q${a-7} 16 ${a} 24V${16+h}a${w/2} ${w/2} 0 0 0 ${w} 0V24Q${a+w+7} 16 ${a+w+7} 16`;
  d+=`H${W+40}V-2Z`;
  const br=lob.filter(l=>l[2]>34).map(([a,w,h])=>`M${a+w*.3} 30V${10+h}`).join('');
  el.innerHTML=`<svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 ${W} 130"><path fill="#24120c" d="${d}"/><path d="${br}" stroke="#8a5a44" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".75"/></svg>`;
}
const chs=$$('[data-chorreo]'),dib=()=>chs.forEach((c,i)=>dibujaChorreo(c,811+i*4231));dib();
let ancho=innerWidth;addEventListener('resize',()=>{if(innerWidth!==ancho){ancho=innerWidth;dib()}});

/* ---------- Scroll ---------- */
const horn=$('#hornadas');
if(!window.gsap||quieto){horn.classList.add('sin-pin')}
else{
  gsap.registerPlugin(ScrollTrigger,Flip);
  const mm=gsap.matchMedia();

  // Entrada única del hero
  gsap.from('.hero h1,.hero-texto p,.acciones',{y:26,opacity:0,duration:.9,ease:'power3.out',stagger:.1,delay:.15});
  gsap.timeline({scrollTrigger:{trigger:'.hero-fijo',pin:true,start:'top top',end:()=>'+='+innerHeight*1.3,scrub:.4,invalidateOnRefresh:true}})
    .to({},{duration:.72}).to('.hero-paso',{opacity:1,duration:.18}).to({},{duration:.1});

  mm.add('(min-width:900px) and (min-height:560px)',()=>{
    const pista=$('#pista'),arts=$$('#pista article'),hs=arts.map(a=>+a.dataset.h);
    const largo=()=>pista.scrollWidth-innerWidth;
    const mov=gsap.to(pista,{x:()=>-largo(),ease:'none',scrollTrigger:{trigger:'.horn-fijo',pin:true,start:'top top',end:()=>'+='+largo(),scrub:.6,invalidateOnRefresh:true,
      onUpdate(s){const f=s.progress*(hs.length-1),i=Math.min(f|0,hs.length-2);poner(hs[i]+(hs[i+1]-hs[i])*(f-i))}}});
    arts.forEach(a=>gsap.fromTo(a.querySelector('img'),{xPercent:-10},{xPercent:0,ease:'none',scrollTrigger:{trigger:a,containerAnimation:mov,start:'left right',end:'right left',scrub:true}}));
    // El foco por teclado mueve el scroll hasta la hornada
    return()=>{gsap.set(pista,{clearProps:'all'})};
  });
  mm.add('(max-width:899.98px),(max-height:559.98px)',()=>{
    horn.classList.add('sin-pin');const p=$('#pista'),arts=$$('#pista article');
    const f=()=>{const n=arts.length-1,t=p.scrollLeft/(p.scrollWidth-p.clientWidth||1)*n,i=Math.min(t|0,n-1),h=arts.map(a=>+a.dataset.h);poner(h[i]+(h[i+1]-h[i])*(t-i))};
    p.addEventListener('scroll',f,{passive:true});
    return()=>{horn.classList.remove('sin-pin');p.removeEventListener('scroll',f)};
  });

  chs.forEach(c=>gsap.fromTo(c.querySelectorAll('svg').length?c:[],{scaleY:.25,transformOrigin:'top'},{scaleY:1,ease:'none',scrollTrigger:{trigger:c,start:'top 95%',end:'top 35%',scrub:.8}}));
  gsap.fromTo('.oficio img',{yPercent:-7},{yPercent:7,ease:'none',scrollTrigger:{trigger:'.oficio',scrub:true}});
  $$('.col').forEach(c=>gsap.fromTo(c,{y:-c.dataset.v},{y:+c.dataset.v,ease:'none',scrollTrigger:{trigger:'.galeria',scrub:.5}}));
  document.fonts?.ready.then(()=>ScrollTrigger.refresh());
  addEventListener('load',()=>ScrollTrigger.refresh());
}
}
