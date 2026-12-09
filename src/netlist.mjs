import {validate,types} from './engine.mjs';
const allowed=[4,5,6,7,10,11,12,13,14,15,16,17,18];
const codes={AND:'A',OR:'O',NOT:'N',NAND:'D',NOR:'R',XOR:'X',XNOR:'E'};
export function compileNetlist(c){
 validate(c);if(c.nodes.length>32)throw Error('Standalone mode allows at most 32 nodes');const nodes=c.nodes,ids=new Map(),used=new Set(),rows=[];
 const gpio=n=>{if(n.gpio==null)return null;if(!allowed.includes(n.gpio)||used.has(n.gpio))throw Error('Invalid or conflicting GPIO: '+n.gpio);used.add(n.gpio);return n.gpio};
 function visit(n,stack=new Set()){if(ids.has(n.id))return ids.get(n.id);if(stack.has(n.id))throw Error('Standalone mode does not support feedback');stack.add(n.id);let row;
 if(n.type==='INPUT'){const p=gpio(n);row=p==null?'C:'+(n.value===1?1:0):'I:'+p}
 else if(n.type==='OUTPUT'||codes[n.type]){const refs=[];for(let i=0;i<types[n.type].n;i++){const w=c.wires.find(w=>w.to===n.id&&w.in===i);if(!w||w.out!==0)throw Error('Standalone circuit requires connected single-output gates');refs.push(visit(nodes.find(x=>x.id===w.from),stack))}
 if(n.type==='OUTPUT'){const p=gpio(n);if(p==null)throw Error('Map all standalone probes to GPIO');row='P:'+p+':'+refs[0]}else row=codes[n.type]+':'+refs.join(':')}
 else throw Error(n.type+' is not supported in standalone mode');
 stack.delete(n.id);const i=rows.length;rows.push(row);ids.set(n.id,i);return i}
 for(const n of nodes)visit(n);if(!nodes.some(n=>n.type==='OUTPUT'))throw Error('At least one physical probe is required');const out=rows.join(',');if(out.length>480)throw Error('Netlist exceeds serial payload limit');return out
}
