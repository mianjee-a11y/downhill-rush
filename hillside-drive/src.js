import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import './style.css';

const scene=new T.Scene(), camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.15,1100);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.domElement.id='view';
document.querySelector('#game').append(renderer.domElement);
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
scene.background=new T.Color(0x172744);scene.fog=new T.FogExp2(0x263653,.0025);
const sky=new T.Mesh(new T.SphereGeometry(850,40,24),new T.ShaderMaterial({
 side:T.BackSide,uniforms:{top:{value:new T.Color(0x071124)},horizon:{value:new T.Color(0x40506f)}},
 vertexShader:'varying float h; void main(){h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform vec3 top; uniform vec3 horizon; varying float h; void main(){gl_FragColor=vec4(mix(horizon,top,smoothstep(-0.08,0.65,h)),1.0); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'.replace('; #include',';\n#include')
}));scene.add(sky);
let seed=14897;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mats=new Map();
function mat(c,rough=.75,metal=0,em=0){let k=[c,rough,metal,em].join();if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,emissive:c,emissiveIntensity:em}));return mats.get(k)}
function mesh(g,m,p=scene){let o=new T.Mesh(g,m);p.add(o);o.castShadow=true;o.receiveShadow=true;return o}
function box(p,x,y,z,a,b,c,m){let o=mesh(new T.BoxGeometry(a,b,c),m,p);o.position.set(x,y,z);return o}
function ball(p,x,y,z,a,b,c,m){let o=mesh(new T.SphereGeometry(1,14,10),m,p);o.scale.set(a,b,c);o.position.set(x,y,z);return o}
function cyl(p,x,y,z,a,b,h,m,n=12){let o=mesh(new T.CylinderGeometry(a,b,h,n),m,p);o.position.set(x,y,z);return o}
const concrete=mat(0x9b9a94), dark=mat(0x242b34), glass=mat(0x243e56,.18,.5), warm=mat(0xffc37a,.4,0,1.5), wood=mat(0x795239), metal=mat(0x464e58,.35,.7);
const hemi=new T.HemisphereLight(0xb5d0ff,0x716075,1.45);scene.add(hemi);
let sun=new T.DirectionalLight(0xb8d4ff,2.0);sun.position.set(-45,90,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:210});sun.shadow.bias=-.00025;scene.add(sun,sun.target);
const stars=[];for(let i=0;i<1700;i++){let a=rand()*Math.PI*2,y=35+rand()*440,r=600;stars.push(Math.cos(a)*r,y,Math.sin(a)*r)}
let sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(stars,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xd3e1ff,size:1.05,fog:false})));
ball(scene,-180,112,-380,13,13,13,mat(0xd5e6fa,.8,0,1.4));
function height(x,z){return Math.max(-12,Math.min(19, 5+z*.043+3*Math.sin(x*.024)*Math.cos(z*.022)+2*Math.sin(z*.035)))}
let terrain=new T.PlaneGeometry(620,620,110,110);terrain.rotateX(-Math.PI/2);
let pos=terrain.attributes.position,colors=[];
for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i);pos.setY(i,height(x,z)-.15);let c=new T.Color().setHSL(.25+rand()*.035,.19+rand()*.1,.13+rand()*.045);colors.push(c.r,c.g,c.b)}
terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,roughness:1})).castShadow=false;
const roadCurve=new T.CatmullRomCurve3([V(0,0,30),V(0,0,9),V(15,0,-16),V(42,0,-35),V(55,0,-62),V(40,0,-94),V(-5,0,-119),V(-47,0,-146),V(-65,0,-185),V(-38,0,-222),V(12,0,-251),V(55,0,-280)]);
const samples=roadCurve.getPoints(500);
function roadAt(t){let p=roadCurve.getPoint(Math.min(1,Math.max(0,t))),d=roadCurve.getTangent(Math.min(1,Math.max(0,t)));return {p,n:V(-d.z,0,d.x)}}
function strip(offset,width,material,lift){let a=[],uv=[],idx=[];for(let i=0;i<=500;i++){let {p,n}=roadAt(i/500);for(let s of [-1,1]){let q=p.clone().addScaledVector(n,offset+s*width/2);a.push(q.x,height(q.x,q.z)+lift,q.z);uv.push((s+1)/2,i/6)}if(i<500){let j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3)}}let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();let m=mesh(g,material);m.material.side=T.DoubleSide;m.castShadow=false}
strip(0,11,concrete,.07);strip(0,8.5,mat(0x282d35,.92),.13);
strip(-3.9,.11,mat(0xbebbb0),.16);strip(3.9,.11,mat(0xbebbb0),.16);
for(let t=.035;t<.99;t+=.014){let {p,n}=roadAt(t);let d=roadCurve.getTangent(t);let line=box(scene,p.x,height(p.x,p.z)+.17,p.z,.12,.025,2.5,mat(0xd4ad56));line.rotation.y=Math.atan2(d.x,d.z)}
function roadDist(x,z){let v=1e9;for(let i=0;i<samples.length;i+=4){let p=samples[i];v=Math.min(v,(p.x-x)**2+(p.z-z)**2)}return Math.sqrt(v)}
for(let t=.07;t<.98;t+=.045){let {p,n}=roadAt(t);let x=p.x+n.x*5.6,z=p.z+n.z*5.6,y=height(x,z);
 cyl(scene,x,y+3.3,z,.065,.11,6.6,metal);box(scene,x-n.x*.65,y+6.55,z-n.z*.65,1.5,.12,.35,metal);box(scene,x-n.x*.8,y+6.47,z-n.z*.8,.85,.06,.27,warm);
 if(t<.34){let l=new T.PointLight(0xffc283,55,18,2);l.position.set(x-n.x*.8,y+6.3,z-n.z*.8);scene.add(l)}
}
const obstacles=[];
function block(x,z,rx,rz){obstacles.push({x,z,rx,rz})}
function house(x,z,main=false){
 let y=height(x,z)+.25,w=main?15:10,d=main?11:8;
 let g=new T.Group();scene.add(g);g.position.set(x,y,z);
 box(g,0,0,0,w+1,.5,d+1,concrete);
 let wall=mat(main?0x978e82:0x777b80);
 box(g,0,2.1,-d/2,w,4.2,.35,wall);
 box(g,-w/2,2.1,0,.35,4.2,d,wall);box(g,w/2,2.1,0,.35,4.2,d,wall);
 box(g,-w/4-.55,2.1,d/2,w/2-1.1,4.2,.32,wall);
 box(g,w/4+.55,2.1,d/2,w/2-1.1,4.2,.32,wall);
 box(g,0,3.65,d/2,2.2,1.1,.32,wall);
 box(g,0,4.35,0,w+1.1,.35,d+1.1,dark);
 box(g,0,.27,0,w-.4,.08,d-.4,wood);
 for(let side of [-1,1]){for(let j=0;j<2;j++){
 let xx=side*(2.4+j*(w/2-3.4));box(g,xx,2.25,d/2+.19,1.55,1.9,.11,metal);
 box(g,xx,2.25,d/2+.26,1.34,1.65,.05,mat(0xf1aa69,.4,0,.65));
 box(g,xx,2.25,d/2+.31,.045,1.7,.06,metal);
 }}
 if(main){
 box(g,-4,.7,-2,4,.7,1.8,mat(0x384857));box(g,-4,1.2,-2.7,4,.9,.45,mat(0x384857));
 box(g,1,.7,-2,2,.13,1,wood);box(g,1,.45,-2,.12,.5,.12,metal);
 box(g,-4,2,-d/2+.2,3,1.7,.06,glass);
 let l=new T.PointLight(0xffc387,90,15);l.position.set(x,y+3.5,z);scene.add(l);
 box(g,0,.1,d/2+2,5,.22,4,concrete);
 }else block(x,z,w/2+.5,d/2+.5);
 return {x,y,z,w,d}
}
// House faces the driveway to the east of the spawn road.
const home=house(-13,23,true);
block(-13,17.5,7.5,.4);block(-20.5,23,.4,5.5);block(-5.5,23,.4,5.5);
box(scene,-6,height(-6,31)+.05,31,20,.18,7,concrete);
for(let [x,z] of [[26,20],[33,-5],[-26,-29],[-35,-58],[77,-82],[-32,-99],[-76,-126],[18,-153],[-94,-181],[39,-209],[-29,-240]])house(x,z);
for(let i=0;i<620;i++){let x=(rand()-.5)*530,z=(rand()-.65)*510;if(roadDist(x,z)<9||Math.hypot(x+13,z-23)<21||obstacles.some(b=>Math.abs(x-b.x)<b.rx+3&&Math.abs(z-b.z)<b.rz+3))continue;
 let y=height(x,z),h=2.5+rand()*5.5;
 cyl(scene,x,y+h*.28,z,.12,.24,h*.56,mat(0x49382b),7);
 let o=mesh(new T.IcosahedronGeometry(1,1),mat(rand()<.5?0x263d31:0x344638));o.position.set(x,y+h*.76,z);o.scale.set(h*.38,h*.53,h*.38);
}
// Distant skyline and lit windows.
for(let i=0;i<95;i++){let x=(rand()-.5)*570,z=-330-rand()*115,y=-12,h=12+rand()*53,w=5+rand()*9;
 box(scene,x,y+h/2,z,w,h,w,mat(0x263146));
 for(let j=0;j<4;j++){let yy=y+3+(h-5)*(j+rand()*.5)/4;box(scene,x,yy,z+w/2+.02,w*.72,.32,.025,mat(0xe2ac76,.6,0,.7))}
}
// Batch static geometry by material to reduce draw calls.
scene.updateMatrixWorld(true);
const batches=new Map(),staticMeshes=[];
scene.traverse(o=>{
 if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.vertexColors)return;
 let key=o.material.uuid+':'+o.castShadow;
 if(!batches.has(key))batches.set(key,{material:o.material,cast:o.castShadow,geos:[]});
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
 g.applyMatrix4(o.matrixWorld);
 for(let a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);
 if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
 batches.get(key).geos.push(g);staticMeshes.push(o);
});
for(let o of staticMeshes)o.removeFromParent();
for(let b of batches.values()){
 let g=mergeGeometries(b.geos,false);
 if(g){let o=mesh(g,b.material);o.castShadow=b.cast}
 b.geos.forEach(g=>g.dispose());
}
function bodyShell(p,points,depth,y,m){let shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.08,bevelSize:.09,bevelSegments:3,steps:1});g.rotateX(Math.PI/2);let o=mesh(g,m,p);o.position.y=y+depth;return o}
const car=new T.Group();scene.add(car);
const paint=mat(0x111824,.23,.77), rubber=mat(0x12151a,.95), chrome=mat(0x9eafbc,.22,.88);
bodyShell(car,[[-.92,-2.05],[.92,-2.05],[1,-1.45],[.96,1.55],[.72,2.15],[-.72,2.15],[-.96,1.55],[-1,-1.45]],.38,.48,paint);
bodyShell(car,[[-.78,-1.5],[.78,-1.5],[.72,.75],[-.72,.75]],.34,.91,glass);
box(car,0,1.33,-.47,1.36,.09,1.45,paint);
for(let s of [-1,1]){
 box(car,s*.79,1.1,-.42,.05,.43,.1,paint);
 box(car,s*.99,1.02,.61,.29,.13,.23,paint);
 box(car,s*.99,.84,-.39,.045,.045,.26,chrome);
 box(car,s*.62,.78,2.09,.5,.16,.075,mat(0xd8edff,.2,0,2.5));
 box(car,s*.65,.78,-2.1,.49,.15,.07,mat(0xff3025,.3,0,2.8));
}
box(car,0,.61,2.14,.8,.19,.05,metal);box(car,0,1.02,-1.87,1.7,.08,.29,paint);
let wheels=[];
for(let x of [-1,1])for(let z of [-1.32,1.33]){
 let w=new T.Group();car.add(w);w.position.set(x,.47,z);wheels.push(w);
 let tire=cyl(w,0,0,0,.43,.43,.25,rubber,22);tire.rotation.z=Math.PI/2;
 let rim=cyl(w,x*.14,0,0,.27,.27,.035,chrome,16);rim.rotation.z=Math.PI/2;
 let hub=cyl(w,x*.165,0,0,.12,.12,.04,dark);hub.rotation.z=Math.PI/2;
 for(let k=0;k<5;k++){let a=k*Math.PI*2/5;let spoke=box(w,x*.17,Math.cos(a)*.19,Math.sin(a)*.19,.03,.15,.045,metal);spoke.rotation.x=a}
}
let beams=[];
for(let s of [-1,1]){
 let l=new T.SpotLight(0xd4e5ff,95,42,.38,.5,1.5);l.position.set(s*.65,.83,2.13);let target=new T.Object3D();target.position.set(s*.65,.1,18);car.add(l,target);l.target=target;beams.push(l)
}
let carPos=V(0,0,32),carYaw=Math.PI;
const player=new T.Group();scene.add(player);
let jacket=mat(0x253340), trim=mat(0xb2b9be), pants=mat(0x293547),skin=mat(0x9e6549);
box(player,0,1.15,0,.53,.65,.29,jacket);box(player,0,.86,0,.55,.07,.3,trim);
ball(player,0,1.66,0,.19,.23,.19,skin);ball(player,0,1.79,-.015,.2,.13,.2,mat(0x19222b));
box(player,0,1.78,.16,.26,.045,.17,mat(0x19222b));
let legs=[],arms=[];
for(let s of [-1,1]){
 let l=new T.Group();player.add(l);l.position.set(s*.145,.86,0);legs.push(l);
 box(l,0,-.36,0,.21,.72,.23,pants);box(l,0,-.79,.075,.22,.15,.4,rubber);
 let a=new T.Group();player.add(a);a.position.set(s*.36,1.43,0);arms.push(a);
 box(a,0,-.26,0,.18,.53,.23,jacket);ball(a,0,-.56,0,.09,.12,.09,skin);
}
let playerPos=V(-13,home.y+.33,23),yaw=0,pitch=.14,driving=false,speed=0,walkTime=0,paused=false;
const keys=new Set();
function safe(x,z,r=.35){
 if(Math.abs(x)>285||z>275||z< -285)return false;
 if(obstacles.some(b=>Math.abs(x-b.x)<b.rx+r&&Math.abs(z-b.z)<b.rz+r))return false;
 // Front wall of the home, leaving its doorway clear.
 if(Math.abs(z-28.5)<.2+r&&Math.abs(x+13)>1.1-r&&Math.abs(x+13)<7.5+r)return false;
 return true
}
function enter(){
 if(paused)return;
 if(driving){
 let x=carPos.x+Math.cos(carYaw)*2.0,z=carPos.z-Math.sin(carYaw)*2.0;
 if(!safe(x,z))return;
 playerPos.set(x,height(x,z)+.15,z);yaw=carYaw;driving=false;speed=0;player.visible=true;
 }else if(Math.hypot(playerPos.x-carPos.x,playerPos.z-carPos.z)<5.2){
 driving=true;player.visible=false;yaw=carYaw;pitch=.14;
 }
}
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)enter();if(e.code==='Escape'&&paused)toggleHelp(false)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
renderer.domElement.addEventListener('click',()=>{if(!paused&&matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.()});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!paused){yaw-=e.movementX*.0025;pitch=Math.max(-.42,Math.min(.75,pitch+e.movementY*.002))}});
let lastTouch=null;renderer.domElement.addEventListener('touchstart',e=>{lastTouch=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
renderer.domElement.addEventListener('touchmove',e=>{if(!lastTouch)return;let t=e.touches[0];yaw-=(t.clientX-lastTouch[0])*.006;pitch=Math.max(-.42,Math.min(.75,pitch+(t.clientY-lastTouch[1])*.004));lastTouch=[t.clientX,t.clientY]},{passive:true});
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(k==='KeyE')enter();else keys.add(k)});for(let ev of ['pointerup','pointercancel'])b.addEventListener(ev,()=>keys.delete(k))});
function toggleHelp(v){paused=v;document.querySelector('#overlay').classList.toggle('open',v);keys.clear();if(v)document.exitPointerLock?.()}
document.querySelector('#help').onclick=()=>toggleHelp(true);document.querySelector('#resume').onclick=()=>toggleHelp(false);
function reset(){playerPos.set(-13,home.y+.33,23);carPos.set(0,0,32);carYaw=Math.PI;yaw=0;pitch=.14;speed=0;driving=false;player.visible=true;keys.clear();toggleHelp(false)}
document.querySelector('#reset').onclick=reset;
// Optional locally synthesized engine tone.
let ac=null,osc=null,gain=null,soundOn=false;
document.querySelector('#sound').onclick=()=>{soundOn=!soundOn;if(soundOn&&!ac){ac=new AudioContext();osc=ac.createOscillator();osc.type='sawtooth';gain=ac.createGain();let filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=180;osc.connect(filter);filter.connect(gain);gain.connect(ac.destination);gain.gain.value=0;osc.start()}if(ac)ac.resume();document.querySelector('#sound').textContent='Sound '+(soundOn?'on':'off')};
const map=document.querySelector('#map'),ctx=map.getContext('2d');
function drawMap(x,z,angle){
 let scale=1.35;ctx.clearRect(0,0,180,180);ctx.fillStyle='#172838';ctx.fillRect(0,0,180,180);
 ctx.save();ctx.translate(90,90);ctx.scale(scale,scale);ctx.translate(-x,-z);
 ctx.strokeStyle='#586979';ctx.lineWidth=9;ctx.beginPath();samples.forEach((p,i)=>i?ctx.lineTo(p.x,p.z):ctx.moveTo(p.x,p.z));ctx.stroke();
 ctx.strokeStyle='#b1a57a';ctx.lineWidth=.7;ctx.stroke();
 ctx.fillStyle='#80909b';for(let b of obstacles)ctx.fillRect(b.x-b.rx,b.z-b.rz,b.rx*2,b.rz*2);
 ctx.restore();ctx.save();ctx.translate(90,90);ctx.rotate(-angle);ctx.fillStyle='#7af0e6';ctx.beginPath();ctx.moveTo(0,9);ctx.lineTo(-5,-5);ctx.lineTo(0,-2);ctx.lineTo(5,-5);ctx.closePath();ctx.fill();ctx.restore()
}
let clock=new T.Clock(),camPos=new T.Vector3(),initialized=false,frame=0;
function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.05);frame++;
 let down=(...ks)=>ks.some(k=>keys.has(k)), forward=+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'), side=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
 if(!paused){
 if(driving){
 let throttle=forward* (speed<-.5&&forward>0?14:17);
 speed+=throttle*dt;speed*=Math.exp(-(down('Space')?5:1.0)*dt);speed=Math.max(-9,Math.min(34,speed));
 carYaw+=side*Math.min(Math.abs(speed)/5,1)*Math.sign(speed)*1.45*dt;
 let nx=carPos.x+Math.sin(carYaw)*speed*dt,nz=carPos.z+Math.cos(carYaw)*speed*dt;
 if(safe(nx,nz,1.05)){carPos.x=nx;carPos.z=nz}else speed*=-.18;
 yaw=carYaw;
 }else{
 let dir=V(Math.sin(yaw)*forward+Math.cos(yaw)*side,0,Math.cos(yaw)*forward-Math.sin(yaw)*side);
 if(dir.lengthSq()>0){dir.normalize();let v=(down('ShiftLeft','ShiftRight')?5.6:3.1)*dt;
 let nx=playerPos.x+dir.x*v,nz=playerPos.z+dir.z*v;
 if(safe(nx,playerPos.z))playerPos.x=nx;if(safe(playerPos.x,nz))playerPos.z=nz;
 walkTime+=dt*(down('ShiftLeft','ShiftRight')?12:8);
 let target=Math.atan2(dir.x,dir.z);player.rotation.y+=Math.atan2(Math.sin(target-player.rotation.y),Math.cos(target-player.rotation.y))*Math.min(1,dt*12);
 }else walkTime=0;
 }
 }
 let indoors=playerPos.x> -20.3&&playerPos.x< -5.7&&playerPos.z>17.7&&playerPos.z<28.4;
 playerPos.y=indoors?home.y+.33:height(playerPos.x,playerPos.z)+.13;
 player.position.copy(playerPos);legs.forEach((l,i)=>l.rotation.x=Math.sin(walkTime+i*Math.PI)*.55);arms.forEach((a,i)=>a.rotation.x=-Math.sin(walkTime+i*Math.PI)*.42);
 car.position.set(carPos.x,height(carPos.x,carPos.z)+.12,carPos.z);car.rotation.y=carYaw;
 wheels.forEach(w=>w.rotation.x+=driving?speed*dt/.43:0);
 let focus=driving?car.position:player.position, dist=driving?7.8:4.1;
 let dir=V(Math.sin(yaw),0,Math.cos(yaw));
 let desired=focus.clone().addScaledVector(dir,-dist*Math.cos(pitch));desired.y+=driving?2.9+dist*Math.sin(pitch):1.8+dist*Math.sin(pitch);
 if(!driving&&indoors){desired.y=Math.min(desired.y,home.y+3.6);desired.x=Math.max(-20.1,Math.min(-5.9,desired.x));desired.z=Math.max(17.8,Math.min(28.4,desired.z))}
 desired.y=Math.max(desired.y,height(desired.x,desired.z)+.8);
 if(!initialized){camPos.copy(desired);initialized=true}else camPos.lerp(desired,1-Math.exp(-dt*9));
 camera.position.copy(camPos);camera.lookAt(focus.clone().addScaledVector(dir,driving?2.4:1.0).add(V(0,driving?1:1.35,0)));
 sky.position.copy(camera.position);
 sun.position.copy(focus).add(V(-45,90,35));sun.target.position.copy(focus);
 document.querySelector('#speed').textContent=driving?Math.round(Math.abs(speed)*3.6):0;
 document.querySelector('#mode').textContent=driving?'DRIVING':'ON FOOT';
 document.querySelector('#hint').textContent=driving?'W / S accelerate & reverse · Space brake · E exit':Math.hypot(playerPos.x-carPos.x,playerPos.z-carPos.z)<5.2?'E to enter car':'WASD move · Click to look · Shift run';
 if(frame%3===0)drawMap(focus.x,focus.z,yaw);
 if(gain&&ac){gain.gain.setTargetAtTime(soundOn&&driving?.014+Math.abs(speed)*.0008:0,ac.currentTime,.1);osc.frequency.setTargetAtTime(38+Math.abs(speed)*3.5,ac.currentTime,.1)}
 renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
animate();
