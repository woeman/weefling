// Node play-test: stubs the browser just enough to run the whole game loop.
const els = {};
function mkEl(id){
  const style = {}; const cls = new Set(); const kids = [];
  const el = { id, style, dataset:{}, textContent:'', disabled:false, children:kids, firstElementChild:null,
    classList:{ add:c=>cls.add(c), remove:c=>cls.delete(c), toggle:(c,f)=>{ (f??!cls.has(c))?cls.add(c):cls.delete(c); }, contains:c=>cls.has(c) },
    addEventListener(t,f){ (this._l ||= {})[t] = f; }, setPointerCapture(){}, focus(){}, closest(){ return null; },
    getContext(){ return new Proxy({}, { get:(t,k)=> k==='createRadialGradient'||k==='createLinearGradient' ? ()=>({addColorStop(){}}) : ()=>{} }); },
    width:0, height:0, offsetWidth:1 };
  let html=''; Object.defineProperty(el,'innerHTML',{get:()=>html,set:v=>{html=v;}});
  el.firstElementChild = { style:{} };
  return el;
}
globalThis.window = globalThis;
globalThis.innerWidth = Number(process.env.W||390); globalThis.innerHeight = Number(process.env.H||844); globalThis.devicePixelRatio = 3;
globalThis.document = { getElementById:id=> els[id] ||= mkEl(id), createElement:()=>mkEl('x'), querySelectorAll:()=>[], body:mkEl('body') };
globalThis.matchMedia = q => ({ matches: q.includes('coarse') ? process.env.TOUCH==='1' : false });
const store = {}; globalThis.localStorage = { getItem:k=>store[k]??null, setItem:(k,v)=>{store[k]=String(v);} };
const lis = {}; globalThis.addEventListener = (t,f)=>{ (lis[t] ||= []).push(f); };
globalThis.requestAnimationFrame = ()=>0;
globalThis.__WEEFLING_TEST = true;
globalThis.__store = store; globalThis.__lis = lis; globalThis.__els = els;
