export const TEE={x:0,z:0}, PIN={x:0,z:366}, PAR=4;
const origin=[368.74,386.72], raw=[207.59,-295.95], norm=Math.hypot(...raw), [e,n]=raw.map(v=>v/norm), scale=366/norm;
// Course geometry comes from the original Fairway Gear Guide Colfax layout.
// Positions and tree lines approximate the mapped course. Terrain is art-directed, not surveyed.
export function fromMap([a,b]){a=(a-origin[0])*scale;b=(b-origin[1])*scale;return {x:-n*a+e*b,z:e*a+n*b}}
export const cut=[[368.74,386.72,4],[370,317,11],[399,245,18],[460,183,20],[529,117,17],[576.33,90.77,10]].map(([e,n,w])=>({...fromMap([e,n]),w}));
export const river=[[-45,795],[42,702],[83,673],[153,644],[225,627],[375,620],[437,605],[524,556],[596,518],[710,483],[789,451],[837,414],[858,373],[875,275],[899,170],[918,55]].map(fromMap);
export const road=[[-60,675],[36,613],[132,529],[181,464],[242,376],[274,324],[310,285],[369,237],[453,151],[555,44],[615,-12]].map(fromMap);
export const woods=[
 [[380,352],[408,292],[467,234],[547,150],[567,130]],[[365,363],[361,400]],
 [[593,195],[531,282],[436,395],[370,489]],[[616,243],[558,335],[485,434],[422,512]],
 [[369,237],[453,151],[555,44]],[[710,483],[789,451],[837,414]]
].map(g=>g.map(fromMap));
export const bunker={...fromMap([570.33,106.77]),rx:4.2,rz:3.2,angle:.60};
export const bounds={left:-115,right:205,front:-70,back:440};
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function near(p,line){
 let best=Infinity;for(let i=1;i<line.length;i++){
 const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);best=Math.min(best,Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t));}return best
}
export function lane(p) {
 for(let i=1;i<cut.length;i++){const a=cut[i-1],b=cut[i];if(p.z>=a.z&&p.z<b.z){const t=(p.z-a.z)/(b.z-a.z);return Math.abs(p.x-a.x-(b.x-a.x)*t)-(a.w+(b.w-a.w)*t)}}
 return 999;
}
export function greenValue(p){return (p.x/11.5)**2+((p.z-366)/10.4)**2}
export function sandValue(p){const x=p.x-bunker.x,z=p.z-bunker.z,c=Math.cos(bunker.angle),s=Math.sin(bunker.angle);return ((x*c+z*s)/bunker.rx)**2+((-x*s+z*c)/bunker.rz)**2}
export function surface(p){
 if(near(p,river)<8)return 'Water';
 if(p.x<bounds.left||p.x>bounds.right||p.z<bounds.front||p.z>bounds.back)return 'OB';
 if(sandValue(p)<1)return 'Sand';
 if(greenValue(p)<1)return 'Green';
 if(greenValue(p)<1.32)return 'Fringe';
 if(Math.abs(p.x)<4.2&&p.z>-5&&p.z<5)return 'Tee';
 if(lane(p)<0&&p.z<354)return 'Fairway';
 return 'Rough';
}
export function height(x,z){
 const ground=.48*Math.sin(z*.026+x*.022)+.30*Math.sin(x*.049-z*.010)+.004*z;
 const mound=.42*Math.exp(-((x/18)**2+((z-366)/17)**2));
 const sag=.52*Math.max(0,1-sandValue({x,z}));
 return ground+mound-sag;
}
export const clubs=[
 {name:'Driver',short:'DR',carry:249,roll:21,apex:26,time:5.45},
 {name:'3 Wood',short:'3W',carry:222,roll:15,apex:25,time:5.2},
 {name:'5 Iron',short:'5I',carry:184,roll:9,apex:24,time:4.9},
 {name:'7 Iron',short:'7I',carry:158,roll:5.8,apex:25,time:4.75},
 {name:'9 Iron',short:'9I',carry:133,roll:3.3,apex:26,time:4.65},
 {name:'Pitching Wedge',short:'PW',carry:110,roll:2.2,apex:28,time:4.5},
 {name:'Sand Wedge',short:'SW',carry:79,roll:1.2,apex:29,time:4.2},
 {name:'Putter',short:'PT',carry:21,roll:0,apex:0,time:0},
];
export const shotTypes=['Normal','Punch','Chip'];
export const wind={x:2.9,z:-.55,mph:7};
export const aimAt=(p)=>Math.atan2(PIN.x-p.x,PIN.z-p.z);
export function recommend(p){
 const d=dist(p,PIN),s=surface(p);
 if(s==='Green'||s==='Fringe')return {club:7,power:clamp(100*Math.sqrt(d/(s==='Green'?21:16)),5,100),type:'Normal'};
 if(d<31||s==='Sand')return {club:6,power:d<31?clamp(100*Math.sqrt(d/34),14,100):100,type:d<31?'Chip':'Normal'};
 let club=clubs.findLastIndex((c,i)=>i<7&&c.carry+c.roll>d*1.035);
 if(club<0)club=0;
 const c=clubs[club],lie=s==='Rough'?.83:1;
 return {club,power:clamp(100*d/((c.carry+c.roll)*lie),10,100),type:'Normal'};
}
const traction={Green:1.65,Fringe:2.6,Fairway:3.75,Tee:3.75,Rough:7.8,Sand:13,Water:30,OB:30};
export function shot(start,opts){
 const {club=0,power=100,aim=0,type='Normal',strike=0}=opts,c=clubs[club],s=surface(start);
 const putt=club===7, p=clamp(power,3,100)/100;
 const dir=aim+strike*(putt?.037:.105),dx=Math.sin(dir),dz=Math.cos(dir);
 const k=s==='Sand'?(club===6?.78:.54):s==='Rough'?.83:1;
 const tf=type==='Punch'?.75:type==='Chip'?.43:1;
 const strength=putt?p*p:type==='Chip'?p*p:p;
 const carry=c.carry*strength*tf*k*(1-.12*Math.abs(strike));
 const t=putt?0:c.time*(type==='Punch'?.6:type==='Chip'?.48:1)*Math.pow(p,.38);
 const apex=c.apex*(type==='Punch'?.27:type==='Chip'?.16:1)*Math.pow(p,.93);
 const wx=wind.x*t*.63,wz=wind.z*t*.63;
 const curl=strike*(putt?0:11)*p*tf, end={x:start.x+dx*carry+wx+dz*curl,z:start.z+dz*carry+wz-dx*curl};
 const finishTexture=surface(end);
 const rollDistance=putt?0:c.roll*p*(type==='Punch'?1.65:type==='Chip'?1.9:1);
 let speed=putt?Math.sqrt(2*traction[s]*c.carry)*p:Math.sqrt(2*traction.Fairway*rollDistance);
 let vx=dx*speed,vz=dz*speed,pos=putt?{...start}:end;
 const frames=[{...start,y:height(start.x,start.z)+.09,t:0}], dt=1/75;
 for(let i=1;i<=Math.ceil(t/dt);i++){
  const q=i/Math.ceil(t/dt), x=start.x+dx*carry*q+(wx+dz*curl)*q*q,z=start.z+dz*carry*q+(wz-dx*curl)*q*q;
  const y=(1-q)*height(start.x,start.z)+q*height(end.x,end.z)+4*apex*q*(1-q)+.1;
  frames.push({x,z,y:Math.max(y,height(x,z)+.09),t:q*t});
 }
 let result='In play', elapsed=t;
 for(let i=0;i<1000;i++){
  const lie=surface(pos);
  if(lie==='Water'||lie==='OB'){result=lie;break}
  const v=Math.hypot(vx,vz);
  if(dist(pos,PIN)<.18&&v<3.65){pos={...PIN};result='Holed';frames.push({...pos,y:height(pos.x,pos.z)-.13,t:elapsed+.16});break}
  if(v<.055)break;
  const h=height(pos.x,pos.z), sx=(height(pos.x+.15,pos.z)-h)/.15, sz=(height(pos.x,pos.z+.15)-h)/.15;
  const f=Math.max(0,1-traction[lie]*dt/v);
  vx=vx*f-7.8*sx*dt;vz=vz*f-7.8*sz*dt;
  pos={x:pos.x+vx*dt,z:pos.z+vz*dt}; elapsed+=dt;
  const bounce=putt?0:Math.max(0, 1-(elapsed-t)*1.7)*Math.abs(Math.sin((elapsed-t)*8))*Math.min(.67,rollDistance*.065);
  frames.push({...pos,y:height(pos.x,pos.z)+.09+bounce,t:elapsed});
 }
 return {end:pos,landing:putt?null:end,frames,result,carry:putt?0:dist(start,end),total:dist(start,pos),lie:result==='In play'?surface(pos):result,finishTexture};
}

// Use the same centered strike and surface model as live play. Carry is before rollout.
export function perfectShotPreview(start, options){
 const {landing,end,carry,total}=shot(start,{...options,strike:0});
 const point=landing??end;
 return {point,kind:landing?'carry':'putt',distance:landing?carry:total,lie:surface(point)};
}
