export const types={
 INPUT:{n:0,out:1,label:'Input'},OUTPUT:{n:1,out:0,label:'Probe'},
 AND:{n:2,out:1},OR:{n:2,out:1},NOT:{n:1,out:1},NAND:{n:2,out:1},NOR:{n:2,out:1},XOR:{n:2,out:1},XNOR:{n:2,out:1},
 HALF:{n:2,out:2,label:'Half adder'},FULL:{n:3,out:2,label:'Full adder'},MUX:{n:3,out:1,label:'2:1 MUX'}, DFF:{n:2,out:1,label:'D flip-flop'},CLOCK:{n:0,out:1,label:'Clock'}
};
export const X='X';
export function gate(t,a){
 const [p,q,r]=a, inv=v=>v===X?X:1-v, and=(x,y)=>x===0||y===0?0:x===1&&y===1?1:X, or=(x,y)=>x===1||y===1?1:x===0&&y===0?0:X, xor=(x,y)=>x===X||y===X?X:x^y;
 switch(t){case 'AND':return [and(p,q)];case 'OR':return [or(p,q)];case 'NOT':return [inv(p)];case 'NAND':return [inv(and(p,q))];case 'NOR':return [inv(or(p,q))];case 'XOR':return [xor(p,q)];case 'XNOR':return [inv(xor(p,q))];case 'HALF':return [xor(p,q),and(p,q)];case 'FULL':return [xor(xor(p,q),r),or(and(p,q),and(xor(p,q),r))];case 'MUX':return [r===0?p:r===1?q:p===q?p:X];default:return [X]}
}
export function validate(c){
 if(!c||!Array.isArray(c.nodes)||!Array.isArray(c.wires)||c.nodes.length>256||c.wires.length>1024) throw Error('Invalid circuit or size limit');
 const by=new Map(), occupied=new Set();
 for(const n of c.nodes){if(typeof n.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(n.id)||['__proto__','constructor','prototype'].includes(n.id)||!Object.hasOwn(types,n.type)||by.has(n.id)||!Number.isFinite(n.x)||!Number.isFinite(n.y))throw Error('Invalid node');by.set(n.id,n)}
 for(const w of c.wires){const s=by.get(w.from),t=by.get(w.to),k=w.to+':'+w.in;if(!s||!t||!Number.isInteger(w.out)||!Number.isInteger(w.in)||w.out<0||w.out>=types[s.type].out||w.in<0||w.in>=types[t.type].n||occupied.has(k))throw Error('Invalid wire or multiple drivers');occupied.add(k)}
 return c
}
export function simulate(c,previous={}){
 validate(c);const values={},inputs={},state={...previous},errors=[];const incoming=new Map(c.wires.map(w=>[w.to+':'+w.in,w]));
 const get=n=>Array.from({length:types[n.type].n},(_,i)=>{const w=incoming.get(n.id+':'+i);return w?values[w.from]?.[w.out]??X:X});
 for(const n of c.nodes) values[n.id]=n.type==='INPUT'||n.type==='CLOCK'?[n.value===1?1:0]:n.type==='DFF'?[state[n.id]?.q??0]:Array(types[n.type].out).fill(X);
 const settle=()=>{let changed=false;for(let k=0;k<=c.nodes.length;k++){changed=false;for(const n of c.nodes){if(['INPUT','CLOCK','DFF','OUTPUT'].includes(n.type))continue;const v=gate(n.type,get(n));if(v.join()!==values[n.id].join()){values[n.id]=v;changed=true}}if(!changed)return}if(changed)errors.push('Unstable combinational loop')};
 settle();const pending=[];for(const n of c.nodes.filter(n=>n.type==='DFF')){const [d,clk]=get(n),old=state[n.id]??{q:0,clk:0};pending.push([n.id,{q:old.clk===0&&clk===1?d:old.q,clk}])}for(const [id,s] of pending){state[id]=s;values[id]=[s.q]}settle();
 for(const n of c.nodes){inputs[n.id]=get(n);if(n.type==='OUTPUT')values[n.id]=inputs[n.id]}
 const active=new Set(),done=new Set();function visit(id){if(active.has(id))return true;if(done.has(id))return false;active.add(id);for(const w of c.wires.filter(w=>w.from===id)){if(c.nodes.find(n=>n.id===w.to).type!=='DFF'&&visit(w.to))return true}active.delete(id);done.add(id);return false}
 if(c.nodes.some(n=>visit(n.id)))errors.push('Combinational feedback detected; unresolved signals remain X');
 return {values,inputs,state,errors}
}
export function truth(c){const ins=c.nodes.filter(n=>n.type==='INPUT'),outs=c.nodes.filter(n=>n.type==='OUTPUT');if(ins.length>8||c.nodes.some(n=>['DFF','CLOCK'].includes(n.type)))throw Error('Truth tables support up to 8 inputs and combinational circuits only');return {headers:[...ins,...outs].map(n=>n.label||n.id),rows:Array.from({length:2**ins.length},(_,i)=>{const bits=ins.map((_,j)=>(i>>(ins.length-j-1))&1);const copy={...c,nodes:c.nodes.map(n=>n.type==='INPUT'?{...n,value:bits[ins.indexOf(n)]}:n)};const s=simulate(copy);return [...bits,...outs.map(n=>s.values[n.id][0])]})}}
export function example(name){
 const nodes=[],wires=[];const add=(id,type,x,y,label)=>nodes.push({id,type,x,y,label,value:0}),w=(from,to,input=0,out=0)=>wires.push({from,to,in:input,out});
 add('a','INPUT',50,110,'A');add('b','INPUT',50,260,'B');
 if(name==='nand'){add('n1','NAND',260,180);add('n2','NAND',450,90);add('n3','NAND',450,280);add('n4','NAND',640,180);add('o','OUTPUT',830,180,'Y');w('a','n1');w('b','n1',1);w('a','n2');w('n1','n2',1);w('b','n3');w('n1','n3',1);w('n2','n4');w('n3','n4',1);w('n4','o')}
 else if(name==='full'){add('c','INPUT',50,410,'Cin');add('f','FULL',340,240);add('s','OUTPUT',650,150,'Sum');add('carry','OUTPUT',650,330,'Carry');w('a','f');w('b','f',1);w('c','f',2);w('f','s');w('f','carry',0,1)}
 else {add('x','XOR',340,90);add('y','AND',340,300);add('s','OUTPUT',650,90,'Sum');add('carry','OUTPUT',650,300,'Carry');for(const g of ['x','y']){w('a',g);w('b',g,1)}w('x','s');w('y','carry')}
 return {version:1,name:name==='nand'?'NAND-only XOR':name==='full'?'Full adder':'Half adder',nodes,wires}
}

