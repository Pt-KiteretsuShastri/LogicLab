import {minimize} from './minimize.mjs';
import {compileNetlist} from './netlist.mjs';
import {types,simulate,truth,example,validate} from './engine.mjs';import {Bridge,outputPayload} from './serial.mjs';
const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},text)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e};
const clone=v=>JSON.parse(JSON.stringify(v));let c=example('half'),s,selected=null,wireStart=null,undo=[],redo=[],history=[],state={},tab='truth',timer=null,zoom=1,drag=null,pan={x:0,y:0},logs=[],ready=false;
try{const saved=localStorage.getItem('logiclab-v1');if(saved)c=validate(JSON.parse(saved))}catch{}
const log=m=>{logs.push(String(m));logs=logs.slice(-100);$('status').textContent=String(m);if(tab==='console')panel()};
const bridge=new Bridge(log);
function snapshot(){undo.push(clone(c));if(undo.length>100)undo.shift();redo=[]}
function change(f){snapshot();f();update()}
function update(record=true){try{s=simulate(c,state);state=s.state;if(record){history.push(Object.fromEntries(c.nodes.map(n=>[n.id,s.values[n.id][0]])));history=history.slice(-40)}localStorage.setItem('logiclab-v1',JSON.stringify(c));$('circuitName').value=c.name;draw();properties();panel();$('status').textContent=s.errors[0]||c.nodes.length+' components · '+c.wires.length+' wires';}catch(e){log(e.message)}}
const color=v=>v===1?'#237a40':v===0?'#667480':'#b16b13';
const port=(n,i,out)=>({x:n.x+(out?112:0),y:n.y+32+i*22});
function gateSymbol(type){
 const g=svg('g',{class:'gate-symbol'});
 const path=d=>g.append(svg('path',{d}));
 const circle=(cx,cy,r)=>g.append(svg('circle',{cx,cy,r}));
 if(['AND','NAND','OR','NOR','XOR','XNOR','NOT'].includes(type)){
   const neg=['NAND','NOR','XNOR','NOT'].includes(type),end=neg?33:37;
   if(type==='NOT'){path('M11 5 L31 16 L11 27 Z M3 16 H11');circle(34,16,3);path('M37 16 H42')}
   else if(type==='AND'||type==='NAND'){path('M11 5 H21 A11 11 0 0 1 21 27 H11 Z M3 10 H11 M3 22 H11');if(neg){circle(35,16,3);path('M38 16 H42')}else path('M32 16 H42')}
   else{path('M11 5 Q26 3 34 16 Q26 29 11 27 Q19 16 11 5 Z M3 10 H14 M3 22 H14');if(type==='XOR'||type==='XNOR')path('M7 5 Q15 16 7 27');if(neg){circle(37,16,3);path('M40 16 H44')}else path('M34 16 H44')}
 }else if(type==='INPUT'){path('M4 16 H12 V8 H28 V24 H12 V16 M28 16 H42')}
 else if(type==='OUTPUT'){circle(23,16,9);path('M4 16 H14 M32 16 H42')}
 else if(type==='CLOCK'){path('M4 24 H12 V8 H23 V24 H34 V8 H42')}
 else {g.append(svg('rect',{x:11,y:5,width:24,height:22,rx:3}));path('M3 10 H11 M3 22 H11 M35 16 H43');g.append(svg('text',{x:23,y:20,'text-anchor':'middle'},type==='DFF'?'D':type==='MUX'?'M':'+'))}
 return g
}
function draw(){
 const scene=$('scene');scene.replaceChildren();scene.setAttribute('transform','translate('+pan.x+' '+pan.y+') scale('+zoom+')');$('zoomFit').textContent=Math.round(zoom*100)+'%';
 const nets=new Map();
 for(const [i,w] of c.wires.entries()){
   const a=port(c.nodes.find(n=>n.id===w.from),w.out,true),b=port(c.nodes.find(n=>n.id===w.to),w.in,false),mid=(a.x+b.x)/2,v=s.values[w.from][w.out];
   scene.append(svg('path',{d:'M '+a.x+' '+a.y+' H '+mid+' V '+b.y+' H '+b.x,stroke:color(v),class:'wire'+(v===1?' high-wire':v==='X'?' unknown-wire':'')+(selected==='w'+i?' selected':''),'data-wire':i}));
   const key=w.from+':'+w.out,net=nets.get(key)||{value:v,segments:[]};const elbow1={x:mid,y:a.y},elbow2={x:mid,y:b.y};net.segments.push([a,elbow1],[elbow1,elbow2],[elbow2,b]);nets.set(key,net)
 }
 // Junctions are rendered only for branches belonging to the same output net.
 for(const net of nets.values()){
   const candidates=new Map();for(const pair of net.segments)for(const p of pair)candidates.set(p.x+','+p.y,p);
   for(const p of candidates.values()){
     const dirs=new Set();
     for(const [a,b] of net.segments){
       if(a.y===b.y&&p.y===a.y&&p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)){if(p.x>Math.min(a.x,b.x))dirs.add('w');if(p.x<Math.max(a.x,b.x))dirs.add('e')}
       if(a.x===b.x&&p.x===a.x&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)){if(p.y>Math.min(a.y,b.y))dirs.add('n');if(p.y<Math.max(a.y,b.y))dirs.add('s')}
     }
     if(dirs.size>=3)scene.append(svg('circle',{cx:p.x,cy:p.y,r:3.5,fill:color(net.value),class:'junction','pointer-events':'none'}))
   }
 }
 for(const n of c.nodes){
   const t=types[n.type],h=Math.max(72,40+22*Math.max(t.n,t.out)),g=svg('g',{transform:'translate('+n.x+' '+n.y+')',class:'node'+(selected===n.id?' selected':''),'data-node':n.id});
   const val=s.values[n.id][0],title=n.label||t.label||n.type;
   g.append(svg('rect',{width:112,height:h,rx:0,class:'node-bg'}));
   g.append(svg('text',{x:56,y:12,'text-anchor':'middle',class:'node-title'},title.length>17?title.slice(0,15)+'…':title));
   const line=(d,stroke='#45535f',width=2)=>g.append(svg('path',{d,stroke,'stroke-width':width,fill:'none','stroke-linecap':'square','stroke-linejoin':'round','pointer-events':'none'}));
   const shape=d=>g.append(svg('path',{d,stroke:'#33424d','stroke-width':2,fill:'#fcfcfa','stroke-linejoin':'round','pointer-events':'none'}));
   const text=(x,y,str,attrs={})=>g.append(svg('text',{x,y,...attrs},str));
   if(n.type==='INPUT'||n.type==='CLOCK'){
      line('M77 32 H112',color(val));g.append(svg('rect',{x:22,y:22,width:55,height:22,rx:2,fill:val===1?'#dcebdc':'#e7ebee',stroke:'#596b77','stroke-width':1.5,class:'toggle','data-toggle':n.id}));
      g.append(svg('rect',{x:val===1?54:23,y:23,width:22,height:20,rx:1,fill:val===1?'#237a40':'#75828c','pointer-events':'none'}));
      text(val===1?38:65,37,String(val),{'text-anchor':'middle',class:'node-value',style:'fill:'+color(val)});
      if(n.type==='CLOCK')line('M31 60 h10 v-9 h10 v9 h10 v-9 h10', '#536879',1.5);
   }else if(n.type==='OUTPUT'){
      line('M0 32 H40',color(val));
      g.append(svg('circle',{cx:56,cy:32,r:16,stroke:color(val),'stroke-width':2,fill:val===1?'#d5ead8':val==='X'?'#f9e6c8':'#edf0f1','pointer-events':'none'}));
      text(56,36,String(val),{'text-anchor':'middle',class:'node-value',style:'fill:'+color(val)});
   }else if(['AND','NAND','OR','NOR','XOR','XNOR','NOT'].includes(n.type)){
      const neg=['NAND','NOR','XNOR','NOT'].includes(n.type),single=n.type==='NOT';
      if(single){line('M0 32 H29',color(s.inputs[n.id][0]));shape('M29 16 L78 32 L29 48 Z')}
      else if(n.type==='AND'||n.type==='NAND'){
        line('M0 32 H31',color(s.inputs[n.id][0]));line('M0 54 H31',color(s.inputs[n.id][1]));
        shape('M31 20 H56 A23 23 0 0 1 56 66 H31 Z')
      }else{
        line('M0 32 H38',color(s.inputs[n.id][0]));line('M0 54 H38',color(s.inputs[n.id][1]));
        shape('M31 20 Q64 18 79 43 Q64 68 31 66 Q48 43 31 20 Z');
        if(n.type==='XOR'||n.type==='XNOR')line('M24 20 Q41 43 24 66','#33424d',2)
      }
      const cy=single?32:43,innerEnd=single?78:79,end=neg?innerEnd+10:innerEnd;
      if(neg)g.append(svg('circle',{cx:innerEnd+5,cy,r:5,fill:'#fcfcfa',stroke:'#33424d','stroke-width':2,'pointer-events':'none'}));
      line('M'+end+' '+cy+' H97 V32 H112',color(val));text(102,24,String(val),{'text-anchor':'middle',class:'node-value',style:'fill:'+color(val)});
   }else{
      g.append(svg('rect',{x:30,y:20,width:52,height:h-32,fill:'#fcfcfa',stroke:'#33424d','stroke-width':2,'pointer-events':'none'}));
      const inLabels=n.type==='DFF'?['D','CLK']:n.type==='MUX'?['A','B','S']:['A','B','Cin'];
      const outLabels=n.type==='DFF'?['Q']:n.type==='MUX'?['Y']:['S','C'];
      for(let i=0;i<t.n;i++){const y=32+i*22;line('M0 '+y+' H30',color(s.inputs[n.id][i]));text(34,y+4,inLabels[i]||String(i),{style:'font-size:10px'})}
      for(let i=0;i<t.out;i++){const y=32+i*22;line('M82 '+y+' H112',color(s.values[n.id][i]));text(78,y+4,outLabels[i]||String(i),{'text-anchor':'end',style:'font-size:10px'});text(102,y-8,String(s.values[n.id][i]),{'text-anchor':'middle',class:'node-value',style:'fill:'+color(s.values[n.id][i])})}
   }
   for(let i=0;i<t.n;i++)g.append(svg('circle',{cx:0,cy:32+i*22,r:5.5,fill:color(s.inputs[n.id][i]),class:'port','data-in':i,'data-id':n.id}));
   for(let i=0;i<t.out;i++)g.append(svg('circle',{cx:112,cy:32+i*22,r:5.5,fill:color(s.values[n.id][i]),class:'port','data-out':i,'data-id':n.id}));
   scene.append(g)
 }
 if(wireStart){const n=c.nodes.find(n=>n.id===wireStart.id);if(n){const p=port(n,wireStart.out,true);scene.append(svg('circle',{cx:p.x,cy:p.y,r:10,fill:'none',stroke:'#275e9a','stroke-width':2,'pointer-events':'none'}))}}
}
function properties(){const el=$('properties');el.replaceChildren();const n=c.nodes.find(n=>n.id===selected);if(!n){el.textContent=selected?.startsWith('w')?'Wire selected. Delete to disconnect.':'Select a component to inspect its signals and properties.';return}const add=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;el.append(e);return e};add('h3',types[n.type].label||n.type);add('p','Inputs: '+(s.inputs[n.id].join(', ')||'—')+' · Outputs: '+(s.values[n.id].join(', ')||'—'));const label=add('label','Name');const inp=document.createElement('input');inp.value=n.label||'';label.append(inp);inp.onchange=()=>change(()=>n.label=inp.value);if(n.type==='OUTPUT'||n.type==='INPUT'){const l=add('label','ESP32 GPIO (optional)'),sel=document.createElement('select');for(const i of ['',4,5,6,7,10,11,12,13,14,15,16,17,18]){const o=document.createElement('option');o.value=i;o.textContent=i===''?'Unmapped':'GPIO '+i;sel.append(o)}sel.value=n.gpio??'';l.append(sel);sel.onchange=()=>change(()=>n.gpio=sel.value===''?null:Number(sel.value))}const theory={AND:'Y = A · B. HIGH only when both inputs are HIGH.',OR:'Y = A + B. HIGH when at least one input is HIGH.',NOT:'Y = ¬A. Inverts the signal.',NAND:'Y = ¬(A · B). Universal gate.',NOR:'Y = ¬(A + B). Universal gate.',XOR:'Y = A ⊕ B. HIGH when inputs differ.',XNOR:'Y = ¬(A ⊕ B). HIGH when inputs match.',HALF:'Sum = A ⊕ B; carry = A · B.',FULL:'Sum = A ⊕ B ⊕ Cin; Carry = AB + Cin(A ⊕ B).',DFF:'Samples D on a rising clock edge; retains Q.',MUX:'Select S chooses A (0) or B (1).'};add('p',theory[n.type]||'Digital signal terminal.');const dup=add('button','Duplicate');dup.onclick=()=>change(()=>{const d={...n,id:crypto.randomUUID(),x:n.x+20,y:n.y+20,gpio:null};c.nodes.push(d);selected=d.id})}
function panel(){const e=$('panelContent');e.replaceChildren();if(tab==='console'){const p=document.createElement('pre');p.textContent=logs.join('\n')||'Simulation console ready.';e.append(p);return}if(tab==='kmap'){kmap(e);return}if(tab==='timing'){const nodes=c.nodes.filter(n=>types[n.type].out||n.type==='OUTPUT').slice(0,12),v=svg('svg',{viewBox:'0 0 850 '+Math.max(48,nodes.length*34),class:'wave'});nodes.forEach((n,i)=>{let y=20+i*34;v.append(svg('text',{x:0,y,fill:'#445462','font-size':12},(n.label||n.type).slice(0,15)));let d='',prev;history.forEach((r,j)=>{const a=r[n.id],x=130+j*17,yy=y+(a===1?-10:a===0?10:0);d+=j?' V '+yy+' H '+(x+17):'M '+x+' '+yy+' H '+(x+17);prev=a});v.append(svg('path',{d,fill:'none',stroke:'#275e9a','stroke-width':2}));});e.append(v);return}try{const t=truth(c),table=document.createElement('table'),head=table.createTHead().insertRow();for(const h of t.headers){const th=document.createElement('th');th.textContent=h;head.append(th)}for(const row of t.rows){const tr=table.insertRow();for(const v of row){const td=tr.insertCell();td.textContent=v;td.className=v===1?'high':v==='X'?'unknown':''}}e.append(table)}catch(err){e.textContent=err.message}}
function remove(){if(selected===null)return;change(()=>{if(selected.startsWith('w')&&/^w\d+$/.test(selected))c.wires.splice(Number(selected.slice(1)),1);else {c.nodes=c.nodes.filter(n=>n.id!==selected);c.wires=c.wires.filter(w=>w.from!==selected&&w.to!==selected)}selected=null;wireStart=null})}
function point(ev){const p=$('canvas').createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const a=p.matrixTransform($('canvas').getScreenCTM().inverse());return {x:(a.x-pan.x)/zoom,y:(a.y-pan.y)/zoom}}
$('canvas').addEventListener('pointerdown',ev=>{const el=ev.target;if(el.dataset.toggle){change(()=>{const n=c.nodes.find(n=>n.id===el.dataset.toggle);n.value=1-(n.value||0)});return}if(el.dataset.out!==undefined){wireStart={id:el.dataset.id,out:Number(el.dataset.out)};draw();return}if(el.dataset.in!==undefined&&wireStart){change(()=>{c.wires=c.wires.filter(w=>!(w.to===el.dataset.id&&w.in===Number(el.dataset.in)));c.wires.push({from:wireStart.id,out:wireStart.out,to:el.dataset.id,in:Number(el.dataset.in)});wireStart=null});return}if(el.dataset.wire!==undefined){selected='w'+el.dataset.wire;draw();properties();return}const g=el.closest('[data-node]');if(g){selected=g.dataset.node;const n=c.nodes.find(n=>n.id===selected);drag={id:n.id,p:point(ev),x:n.x,y:n.y,before:clone(c)};$('canvas').setPointerCapture(ev.pointerId);draw();properties()}else{selected=null;wireStart=null;draw();properties();drag={pan:true,x:ev.clientX,y:ev.clientY,px:pan.x,py:pan.y};$('canvas').setPointerCapture(ev.pointerId)}});
$('canvas').addEventListener('pointermove',ev=>{if(!drag)return;if(drag.pan){const scale=$('canvas').getScreenCTM().a;pan.x=drag.px+(ev.clientX-drag.x)/scale;pan.y=drag.py+(ev.clientY-drag.y)/scale;draw();return}const p=point(ev),n=c.nodes.find(n=>n.id===drag.id);n.x=Math.round((drag.x+p.x-drag.p.x)/20)*20;n.y=Math.round((drag.y+p.y-drag.p.y)/20)*20;draw()});
$('canvas').addEventListener('pointerup',()=>{if(drag&&!drag.pan){undo.push(drag.before);redo=[];update(false)}drag=null});
function components(){
 const el=$('components');el.replaceChildren();const q=$('search').value.toLowerCase();let count=0;
 for(const [name,keys] of Object.entries({'Input / Output':['INPUT','OUTPUT','CLOCK'],'Logic gates':['AND','OR','NOT','NAND','NOR','XOR','XNOR'],'Arithmetic & MUX':['HALF','FULL','MUX'],'Sequential':['DFF']})){
   const items=keys.filter(k=>(k+' '+(types[k].label||'')).toLowerCase().includes(q));if(!items.length)continue;count+=items.length;
   const l=document.createElement('div');l.className='group';l.textContent=name;el.append(l);
   for(const k of items){
     const b=document.createElement('button');b.className='component';b.dataset.kind=name==='Input / Output'?'io':name==='Arithmetic & MUX'?'arithmetic':name==='Sequential'?'sequential':'logic';
     const icon=document.createElement('span');icon.className='component-icon';const v=svg('svg',{viewBox:'0 0 45 32','aria-hidden':'true'});v.append(gateSymbol(k));icon.append(v);
     const label=document.createElement('span');label.className='component-name';label.textContent=types[k].label||k;
     const plus=document.createElement('span');plus.className='plus';plus.textContent='+';plus.setAttribute('aria-hidden','true');
     b.append(icon,label,plus);
     b.onclick=()=>change(()=>{const n={id:crypto.randomUUID(),type:k,x:160+Math.random()*200,y:120+Math.random()*250,value:0};c.nodes.push(n);selected=n.id});el.append(b)
   }
 }
 document.querySelector('.library .count-chip').textContent=String(count).padStart(2,'0');
 if(!count){const p=document.createElement('p');p.className='hint';p.textContent='No components match your search.';el.append(p)}
}
$('search').oninput=components;components();document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>change(()=>{c=example(b.dataset.example);state={};history=[];selected=null}));$('new').onclick=()=>change(()=>{c={version:1,name:'Untitled circuit',nodes:[],wires:[]};selected=null;state={};history=[]});$('circuitName').onchange=()=>change(()=>c.name=$('circuitName').value);$('delete').onclick=remove;
$('undo').onclick=()=>{if(undo.length){redo.push(clone(c));c=undo.pop();selected=null;update()}};$('redo').onclick=()=>{if(redo.length){undo.push(clone(c));c=redo.pop();selected=null;update()}};$('zoomIn').onclick=()=>{zoom=Math.min(2.5,zoom+.2);draw()};$('zoomOut').onclick=()=>{zoom=Math.max(.4,zoom-.2);draw()};$('zoomFit').onclick=()=>{zoom=1;pan={x:0,y:0};draw()};$('import').onclick=()=>$('file').click();$('file').onchange=async()=>{try{const data=validate(JSON.parse(await $('file').files[0].text()));change(()=>{c=data;state={};selected=null;history=[]})}catch(e){log(e.message)}$('file').value=''};$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='logiclab-circuit.json';a.click();URL.revokeObjectURL(url)};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));panel()});function tick(){for(const n of c.nodes.filter(n=>n.type==='CLOCK'))n.value=1-(n.value||0);update()}$('step').onclick=tick;$('run').onclick=()=>{if(timer){clearInterval(timer);timer=null;$('run').textContent='Run'}else{timer=setInterval(tick,500);$('run').textContent='Pause'}};$('reset').onclick=()=>{state={};history=[];for(const n of c.nodes.filter(n=>n.type==='CLOCK'))n.value=0;update()};$('connect').onclick=async()=>{try{if(ready){await bridge.disconnect();ready=false;$('connect').textContent='◉ Connect ESP32';$('hardware').textContent='Disconnected'}else{const info=await bridge.connect();ready=true;$('hardware').textContent=info;$('connect').textContent='Disconnect'}}catch(e){log(e.message);try{await bridge.disconnect()}catch{}ready=false}};$('send').onclick=async()=>{try{const payload=outputPayload(c,s);if(!payload)throw Error('Map at least one output GPIO');await bridge.send('OUT',payload);log('Output states sent')}catch(e){log(e.message)}};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='Delete')remove();if(e.key==='Escape'){wireStart=null;selected=null;draw();properties()}if(e.ctrlKey&&e.key==='z'){e.preventDefault();$('undo').click()}if(e.ctrlKey&&e.key==='y'){e.preventDefault();$('redo').click()}});update();

$('upload').onclick=async()=>{try{const payload=compileNetlist(c);await bridge.send('LOAD',payload);log('Standalone netlist running on ESP32');$('hardware').textContent='Standalone mode · running'}catch(e){log(e.message)}};
$('clearHardware').onclick=async()=>{try{await bridge.send('CLEAR');$('hardware').textContent='Outputs cleared';log('Hardware cleared')}catch(e){log(e.message)}};

let kVars=3,kOnes='1,3,5,7',kDont='';
function kmap(el){
 const form=document.createElement('div');form.className='kform';const field=(label,initial,cb)=>{const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.value=initial;i.onchange=()=>{cb(i.value);panel()};l.append(i);form.append(l)};field('Variables (2–5)',kVars,v=>kVars=Number(v));field('Minterms',kOnes,v=>kOnes=v);field('Don’t-cares',kDont,v=>kDont=v);el.append(form);
 const parse=t=>t.trim()?t.split(',').map(v=>Number(v.trim())):[];try{const ones=parse(kOnes),dc=parse(kDont),result=minimize(kVars,ones,dc),p=document.createElement('p');p.textContent='Minimal SOP: '+result.expression;p.className='sop';el.append(p);const r=Math.floor(kVars/2),col=kVars-r,table=document.createElement('table'),gray=x=>x^(x>>1),bits=(v,n)=>v.toString(2).padStart(n,'0'),h=table.insertRow();h.insertCell().textContent='AB / remainder';for(let x=0;x<2**col;x++)h.insertCell().textContent=bits(gray(x),col);for(let y=0;y<2**r;y++){const row=table.insertRow();row.insertCell().textContent=bits(gray(y),r);for(let x=0;x<2**col;x++){const v=(gray(y)<<col)|gray(x),td=row.insertCell(),groups=result.groups.map((g,i)=>g.cells.includes(v)?i+1:null).filter(Boolean);td.textContent=(ones.includes(v)?'1':dc.includes(v)?'×':'0')+' · m'+v+(groups.length?' [G'+groups.join(',G')+']':'');if(groups.length){td.style.background=['#dcebdc','#dce8f4','#f4e7d1','#e7dff1'][((groups[0]-1)%4)];td.style.color='#29343d'}}}el.append(table);const note=document.createElement('p');note.className='hint';note.textContent='G labels identify implicant groups; five-variable map is shown as a Gray-ordered table, not paired four-variable planes.';el.append(note)}catch(e){const p=document.createElement('p');p.textContent=e.message;el.append(p)}
}





