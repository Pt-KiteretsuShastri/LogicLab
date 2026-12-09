export function minimize(n,minterms,dont=[]){
 if(!Number.isInteger(n)||n<2||n>5)throw Error('Choose 2–5 variables');const lim=2**n,ones=[...new Set(minterms)],dc=[...new Set(dont)];
 if([...ones,...dc].some(x=>!Number.isInteger(x)||x<0||x>=lim)||ones.some(x=>dc.includes(x)))throw Error('Invalid or overlapping minterms/don’t-cares');
 if(!ones.length)return {expression:'0',groups:[]};
 let level=[...ones,...dc].map(x=>({pattern:x.toString(2).padStart(n,'0'),cells:[x]})),primes=new Map();
 while(level.length){let used=new Set(),next=new Map();for(let i=0;i<level.length;i++)for(let j=i+1;j<level.length;j++){const a=level[i].pattern,b=level[j].pattern;let diff=-1,valid=true;for(let k=0;k<n;k++)if(a[k]!==b[k]){if(a[k]==='-'||b[k]==='-'||diff!==-1){valid=false;break}diff=k}if(valid&&diff>=0){used.add(i);used.add(j);const p=a.slice(0,diff)+'-'+a.slice(diff+1);next.set(p,{pattern:p,cells:[...new Set([...level[i].cells,...level[j].cells])]})}}for(let i=0;i<level.length;i++)if(!used.has(i))primes.set(level[i].pattern,level[i]);level=[...next.values()]}
 const cover=p=>ones.filter(x=>[...p.pattern].every((b,i)=>b==='-'||b===x.toString(2).padStart(n,'0')[i]));const ps=[...primes.values()].filter(p=>cover(p).length).map(p=>({...p,cover:cover(p)}));let best=null,bestCost=Infinity,visits=0;
 function dfs(picked,remaining,cost){if(++visits>300000)throw Error('Minimization search limit; simplify fewer terms');if(cost>=bestCost)return;if(!remaining.length){best=picked;bestCost=cost;return}const x=remaining.reduce((a,b)=>ps.filter(p=>p.cover.includes(a)).length<=ps.filter(p=>p.cover.includes(b)).length?a:b);for(const p of ps.filter(p=>p.cover.includes(x)))dfs([...picked,p],remaining.filter(v=>!p.cover.includes(v)),cost+100+p.pattern.replaceAll('-','').length)}
 dfs([],ones,0);const expr=best.map(p=>[...p.pattern].map((b,i)=>b==='-'?'':String.fromCharCode(65+i)+(b==='0'?"'":'')).join('')||'1').join(' + ');return {expression:expr,groups:best};
}
