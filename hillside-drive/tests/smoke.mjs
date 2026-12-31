import {readFile,writeFile,unlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const temp=new URL('.smoke-runtime.mjs',root);
const elements=new Map(), handlers=new Map();
const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},clearRect(){},save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},closePath(){}};
function element(){return {style:{},classList:{toggle(){}},append(){},addEventListener(){},getContext:()=>context,textContent:''}}
globalThis.document={querySelector(s){if(!elements.has(s))elements.set(s,element());return elements.get(s)},querySelectorAll:()=>[],createElement:element,exitPointerLock(){}};
globalThis.innerWidth=1280;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;
globalThis.addEventListener=(name,fn)=>handlers.set(name,fn);
globalThis.requestAnimationFrame=()=>{};globalThis.matchMedia=()=>({matches:false});
class MockRenderer{
 constructor(){this.domElement=element();this.shadowMap={};this.renderCount=0}
 setSize(){} setPixelRatio(){} render(){this.renderCount++}
}
globalThis.MockRenderer=MockRenderer;
let source=await readFile(new URL('src.js',root),'utf8');
source=source.replace("import './style.css';",'').replace('new T.WebGLRenderer(','new globalThis.MockRenderer(');
try{
 await writeFile(temp,source);
 await import(temp.href);
 if(document.querySelector('#mode').textContent!=='ON FOOT')throw Error('Initial frame failed');
 handlers.get('keydown')({code:'KeyW',preventDefault(){}});
 handlers.get('keyup')({code:'KeyW'});
 console.log('Scene initialization and first frame passed');
}finally{await unlink(temp).catch(()=>{})}
