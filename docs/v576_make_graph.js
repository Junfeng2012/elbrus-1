// 复刻应用 brainGrowOne / brainAddLink：从 1 个原始核心点开始，逐节点生长出 3D 网络
const fs=require('fs');
const N=180, SEED=20261222;
function brainRng(seed){ let a=(seed>>>0)||1; return function(){ a|=0; a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
const g={seed:SEED,prefs:{reach:1.2,cluster:0.45,swirl:0.3},nodes:[],links:[],linkSet:{},typePlan:[]};
g.nodes.push({id:0,x:0,y:0,z:0,type:'core',core:true,parent:-1});
function addLink(a,b,core){ if(a===b||a<0||b<0||a>=g.nodes.length||b>=g.nodes.length)return; const lo=Math.min(a,b),hi=Math.max(a,b),key=lo+':'+hi; if(g.linkSet[key])return; g.linkSet[key]=1; g.links.push({a:lo,b:hi,core:!!core||lo===0}); }
for(let i=1;i<N;i++){
  const rng=brainRng((g.seed ^ Math.imul(i,2654435761) ^ 0x9E3779B9)>>>0);
  let parent=0; if(i>1) parent=(rng()<0.09)?0:(1+Math.floor(rng()*(i-1)));
  const p=g.nodes[parent];
  const u=rng()*2-1, ph=rng()*Math.PI*2, rt=Math.sqrt(Math.max(0,1-u*u));
  let dx=rt*Math.cos(ph), dy=u, dz=rt*Math.sin(ph);
  const pd=p.dir;
  if(pd){ const bias=Math.min(0.72,g.prefs.cluster*(0.42+rng()*0.62)); dx=dx*(1-bias)+pd[0]*bias; dy=dy*(1-bias)+pd[1]*bias; dz=dz*(1-bias)+pd[2]*bias; }
  let len=Math.sqrt(dx*dx+dy*dy+dz*dz)||1; dx/=len; dy/=len; dz/=len;
  const step=(0.105+rng()*0.135)*g.prefs.reach;
  let x=p.x+dx*step, y=p.y+dy*step, z=p.z+dz*step;
  if(i>12 && rng()<0.075){ const ang=rng()*Math.PI*2, el=rng()*2-1, rr=0.42+rng()*(0.88*g.prefs.reach); const ce=Math.sqrt(Math.max(0,1-el*el)); x=rr*ce*Math.cos(ang); y=rr*el; z=rr*ce*Math.sin(ang); }
  const curl=g.prefs.swirl*(rng()-0.5)*0.72, ca=Math.cos(curl), sa=Math.sin(curl);
  const ox=x-p.x, oz=z-p.z; x=p.x+ox*ca-oz*sa; z=p.z+ox*sa+oz*ca;
  const rad=Math.sqrt(x*x+y*y+z*z); if(rad>1.62){ const k=1.62/rad; x*=k; y*=k; z*=k; }
  const isKnowledge=(i%3===0)||(rng()<0.24);
  const node={id:i,x,y,z,dir:[dx,dy,dz],parent,type:isKnowledge?'knowledge':'file',core:false};
  g.nodes.push(node); addLink(i,parent,parent===0);
  let near=-1,nearD=Infinity;
  for(let j=1;j<i;j++){ if(j===parent)continue; const m=g.nodes[j], ax=m.x-x, ay=m.y-y, az=m.z-z, d=ax*ax+ay*ay+az*az; if(d<nearD && d>0.012){nearD=d;near=j;} }
  if(near>0) addLink(i,near,false);
  let added=0;
  if(i>4){ for(let t=0;t<8&&added<2;t++){ const ex=1+Math.floor(rng()*(i-1)); if(ex===parent||ex===near)continue; const before=g.links.length; addLink(i,ex,false); if(g.links.length>before)added++; } }
}
fs.writeFileSync('/home/user/Doubao/chats/38460859722799618/tests/v576_growth_graph.json', JSON.stringify({seed:SEED,N,nodes:g.nodes,links:g.links}));
console.log('nodes',g.nodes.length,'links',g.links.length,'sample',g.nodes.slice(0,3).map(n=>[n.x.toFixed(2),n.y.toFixed(2),n.z.toFixed(2),n.type]));
