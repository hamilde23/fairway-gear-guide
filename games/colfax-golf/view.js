import * as T from './vendor/three.module.min.js';
import {createSky,turfMaterial,foliageMaterial,crownGeometry,pineGeometry,shadowDecal} from './art.js';
import {height,surface,greenValue,lane,river,road,woods,cut,near,dist,PIN,TEE,bounds,clamp} from './sim-course.js';
const M=(c)=>new T.MeshStandardMaterial({color:c,roughness:.88});
const v=(x,y,z)=>new T.Vector3(x,y,-z);
let seed=72263;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const palettes={Rough:['#587344','#405b32'],Tee:['#6d9a50','#668948'],Fairway:['#67954c','#7da758'],Green:['#8baa58','#99b765'],Fringe:['#6d9850','#7ea558'],Sand:['#d9bc88','#b49462'],Water:['#456d78','#3b5d68'],OB:['#687b4a','#4f643e'],Road:['#868981','#74766b']};
const palette=Object.fromEntries(Object.entries(palettes).map(([k,p])=>[k,p.map(c=>new T.Color(c))]));
export function view(el){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const compact=matchMedia('(max-width:595px)').matches;
 const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 r.setPixelRatio(Math.min(devicePixelRatio,compact?1.2:1.25));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
 el.append(r.domElement);
 const s=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.07,1500); s.background=new T.Color('#b6d1d2');s.fog=new T.FogExp2('#c0d5cf',.00185);
 const sky=createSky();s.add(sky);
 s.add(new T.HemisphereLight('#e5f1ff','#7f896f',1.85));
 const sun=new T.DirectionalLight('#ffe2b6',2.30);sun.position.set(-185,113,-134);s.add(sun);
 const g=new T.PlaneGeometry(650,610,248,252);g.rotateX(-Math.PI/2);g.translate(120,0,-179);
 const verts=g.attributes.position,cols=[];
 for(let i=0;i<verts.count;i++){
   const originalX=verts.getX(i),z=-verts.getZ(i);
   const x=originalX<-155?-155+(originalX+155)*10:originalX>424?424+(originalX-424)*15:originalX,p={x,z};
   verts.setX(i,x);
   const texture=near(p,road)<2.4?'Road':surface(p);
   const stripes=.5+.43*Math.tanh(2.5*Math.cos(z*.32+x*.16));
   let h=height(x,z);
   if(texture==='Water')h=-.21+.024*Math.sin(z*1.4+x*.4);
   const [a,b]=palette[texture], c=a.clone().lerp(b,texture==='Fairway'||texture==='Green'?stripes:.15+rand()*.6).multiplyScalar(.96+rand()*.08);
   verts.setY(i,h);cols.push(c.r,c.g,c.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
 s.add(new T.Mesh(g,turfMaterial()));
 // Layered ridges give the valley a distant horizon without adding playing hazards.
 for(let layer=0;layer<4;layer++){
  const rg=new T.PlaneGeometry(1680,135,148,15);rg.rotateX(-Math.PI/2);
  const a=rg.attributes.position, colors=[], base=new T.Color(['#668064','#789176','#8ea698','#a8b9b1'][layer]);
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i),t=(z+67.5)/135, profile=Math.sin(Math.PI*t)**1.4;
   const roll=39+layer*9+21*Math.sin(x*.006+layer*.74)+9*Math.cos(x*.019+layer*1.7)+4*Math.sin(x*.057+z*.04);
   a.setY(i,-5+profile*roll);const c=base.clone().multiplyScalar(.87+.16*t+.08*Math.cos(x*.033+z*.18));colors.push(c.r,c.g,c.b);
  }
  rg.setAttribute('color',new T.Float32BufferAttribute(colors,3));rg.computeVertexNormals();
  const ridge=new T.Mesh(rg,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));ridge.position.z=-530-layer*125;s.add(ridge);
 }
 const instance=(geometry,material,rows)=>{
  const obj=new T.InstancedMesh(geometry,material,rows.length), dummy=new T.Object3D();
  rows.forEach(([x,y,z,sx,sy,sz,c,angle],i)=>{dummy.position.copy(v(x,y,z));dummy.scale.set(sx,sy,sz);dummy.rotation.y=angle||0;dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);if(c)obj.setColorAt(i,new T.Color(c));});
  s.add(obj);return obj;
 };
 const trunks=[],tops=[],ever=[],shadows=[],blades=[];
 const tn=['#365731','#466638','#568044','#3a6538','#6f884a','#536a35'];
 function addTree(x,z,kind){
   const p={x,z};if(lane(p)<5||greenValue(p)<3||near(p,river)<12||near(p,road)<4||dist(p,TEE)<7)return;
   const h=height(x,z), size=4+rand()*4.7, tone=tn[Math.floor(rand()*tn.length)];
   trunks.push([x,h+size*.28,z,size*.075,size*.66,size*.075,'#655345',rand()*6]);
   shadows.push([x+size*.42,h+.071,z-size*.35,size*1.43,1,size*.97,null,-.5]);
   if(kind){
    for(let j=0;j<6;j++)ever.push([x+(rand()-.5)*size*.07,h+size*(.38+j*.126),z+(rand()-.5)*size*.09,size*(.36-j*.045),size*.37,size*(.34-j*.041),tn[(tn.indexOf(tone)+j%2)%tn.length],rand()*6]);
   }else{
    for(let j=0;j<8;j++){
     const q=j*2.39996,wide=j<7?.30:.17,w=size*(.22+rand()*.11);
     tops.push([x+Math.cos(q)*size*wide,h+size*(.56+rand()*.31),z+Math.sin(q)*size*wide,w,size*(.22+rand()*.105),w*.92,tn[(tn.indexOf(tone)+j)%tn.length],q]);
    }
   }
 }
 woods.forEach((l,j)=>{for(let i=1;i<l.length;i++){
   const a=l[i-1],b=l[i],n=Math.ceil(dist(a,b)/9.2);
   for(let k=0;k<n;k++){const d=k/n;addTree(a.x+(b.x-a.x)*d+(rand()-.5)*8,a.z+(b.z-a.z)*d+(rand()-.5)*8,(k+j)%5===0)}
 }});
 // Instanced tree crowns, layered pines, and soft directional shadow decals.
 instance(new T.CylinderGeometry(.32,.62,1,9),M('#ffffff'),trunks);
 instance(crownGeometry(),foliageMaterial('#ffffff'),tops);
 instance(pineGeometry(),foliageMaterial('#ffffff'),ever);
 const decalPlane=new T.PlaneGeometry(6.3,6.3);decalPlane.rotateX(-Math.PI/2);
 instance(decalPlane,shadowDecal(),shadows);
 // Fine rough around the tee and green, kept out of the cut and sand.
 const blade=new T.BufferGeometry();
 blade.setAttribute('position',new T.Float32BufferAttribute([-.04,0,0,.036,0,0,.06,.85,0,0,0,-.038,0,0,.039,0,.69,.046],3));blade.computeVertexNormals();
 for(let i=0;i<4600;i++){
   const nearTee=i<2200,z=nearTee?rand()*49-13:323+rand()*63,x=nearTee?(rand()-.5)*42:(rand()-.5)*58;
   if(surface({x,z})!=='Rough'||near({x,z},road)<2.8)continue;
   const scale=.69+rand()*.72;
   blades.push([x,height(x,z)-.035,z,scale,.065+rand()*.135,scale,tn[Math.floor(rand()*tn.length)],rand()*6.28]);
 }
 instance(blade,new T.MeshStandardMaterial({color:'#ffffff',side:T.DoubleSide,roughness:1}),blades);
 function mesh(geom,mat,parent=s){const o=new T.Mesh(geom,mat);parent.add(o);return o}
 const white=M('#fff9e2'), flagM=new T.MeshStandardMaterial({color:'#f7a347',side:T.DoubleSide,roughness:.7});
 const pinY=height(PIN.x,PIN.z);
 let cup=mesh(new T.CircleGeometry(.2,22),new T.MeshBasicMaterial({color:'#242d1d'}));cup.rotation.x=-Math.PI/2;cup.position.copy(v(PIN.x,pinY+.023,PIN.z));
 const pole=mesh(new T.CylinderGeometry(.027,.033,2.65,10),white);pole.position.copy(v(PIN.x,pinY+1.32,PIN.z));
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,-.57,0,.94,-.22,-.06],3));fg.computeVertexNormals();const flag=mesh(fg,flagM);flag.position.copy(v(PIN.x,pinY+2.62,PIN.z));
 for(const x of [-2.25,2.25]){let m=mesh(new T.BoxGeometry(.42,.24,.33),white);m.position.copy(v(x,height(x,0)+.12,0))}
 const ball=mesh(new T.SphereGeometry(.092,22,14),new T.MeshStandardMaterial({color:'#fefcf0',roughness:.32}));
 const avatar=new T.Group();s.add(avatar);
 const shirt=M('#315c50'),pants=M('#b0aa90'),skin=M('#b88461'),cap=M('#f4efdb'),shoe=M('#353a3b'),sole=M('#e1e1cd'),belt=M('#453c32');
 const cyl=(rad,len,mat,parent)=>mesh(new T.CapsuleGeometry(rad,Math.max(.001,len-2*rad),4,8),mat,parent);
 function segment(a,b,r,m,p){
  const geom=new T.CylinderGeometry(r*.83,r,a.distanceTo(b),9),o=mesh(geom,m,p);
  o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());return o
 }
 const hips=mesh(new T.BoxGeometry(.39,.25,.24),pants,avatar);hips.position.set(0,.87,0); const band=mesh(new T.BoxGeometry(.394,.043,.244),belt,avatar);band.position.set(0,.955,0);
 for(let i of [-1,1]){
  segment(new T.Vector3(i*.15,.86,0),new T.Vector3(i*.25,.14,.062),.105,pants,avatar);
  const foot=mesh(new T.BoxGeometry(.19,.13,.31),shoe,avatar);foot.position.set(i*.25,.085,-.02);const base=mesh(new T.BoxGeometry(.197,.032,.313),sole,avatar);base.position.set(i*.25,.027,-.02)
 }
 const torso=new T.Group();torso.position.y=.87;avatar.add(torso);
 const body=cyl(.232,.59,shirt,torso);body.position.set(0,.29,-.04);body.scale.z=.72; const collar=mesh(new T.TorusGeometry(.091,.019,8,16),M('#1e443b'),torso);collar.rotation.x=Math.PI/2;collar.position.set(0,.531,-.076);
 const neck=cyl(.083,.19,skin,torso);neck.position.set(0,.60,-.07);
 const head=mesh(new T.SphereGeometry(.135,14,10),skin,torso);head.position.set(0,.726,-.077);
 const hat=mesh(new T.SphereGeometry(.148,14,10,0,Math.PI*2,0,Math.PI*.47),cap,torso);hat.position.set(0,.751,-.078);
 const brim=mesh(new T.BoxGeometry(.207,.027,.17),cap,torso);brim.position.set(0,.759,-.214);
 const arms=new T.Group();arms.position.set(.01,.47,-.03);torso.add(arms);
 for(let i of [-1,1]){
  segment(new T.Vector3(i*.216,.04,0),new T.Vector3(i*.145,-.14,-.13),.069,shirt,arms);
  segment(new T.Vector3(i*.145,-.14,-.13),new T.Vector3(i*.055,-.30,-.335),.049,skin,arms);
 }
 segment(new T.Vector3(0,-.29,-.33),new T.Vector3(.11,-1.29,-.55),.016,shoe,arms);
 const glove=mesh(new T.SphereGeometry(.057,12,8),cap,arms);glove.position.set(-.043,-.30,-.35);
 const clubhead=mesh(new T.BoxGeometry(.23,.069,.079),shoe,arms);clubhead.position.set(.1,-1.29,-.55);
 const trailGeometry=new T.BufferGeometry(), trailPositions=new Float32Array(66*3);trailGeometry.setAttribute('position',new T.BufferAttribute(trailPositions,3));trailGeometry.setDrawRange(0,0);
 const trail=new T.Line(trailGeometry,new T.LineBasicMaterial({color:'#fff1bb',transparent:true,opacity:.84}));trail.frustumCulled=false;s.add(trail);
 const pointer=mesh(new T.RingGeometry(.32,.40,24),new T.MeshBasicMaterial({color:'#fff2b1',side:T.DoubleSide,transparent:true,opacity:.72}));pointer.rotation.x=-Math.PI/2;
 const landingMarker=new T.Group();s.add(landingMarker);
 const rim=mesh(new T.RingGeometry(.76,1.03,40),new T.MeshBasicMaterial({color:'#fff3a2',fog:false,toneMapped:false,depthTest:false,side:T.DoubleSide}),landingMarker);rim.rotation.x=-Math.PI/2;rim.renderOrder=20;
 const border=mesh(new T.RingGeometry(1.03,1.18,40),new T.MeshBasicMaterial({color:'#253825',fog:false,toneMapped:false,depthTest:false,side:T.DoubleSide}),landingMarker);border.rotation.x=-Math.PI/2;border.renderOrder=19;
 const dash=instance(new T.SphereGeometry(.075,6,4),new T.MeshBasicMaterial({color:'#fff4c6',transparent:true,opacity:.75}),Array.from({length:17},()=>[0,-10,0,1,1,1]));
 let last=[], prevMoving=false, focus=new T.Vector3(), ready=false, wasOverview=false, lastRender=0, changed=0, lastKey='';
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastKey=''};new ResizeObserver(resize).observe(el);resize();
 function draw(current,aim,overview,moving,prev,phase,isPutt,preview){
  const now=performance.now();
  const key=[current.x,current.z,aim,overview,moving,isPutt,preview?.point.x,preview?.point.z].join('|');
  if(key!==lastKey){lastKey=key;changed=now}
  if(!moving&&now-changed>(reduced?35:860)&&lastRender>=changed)return;
  if(now-lastRender<31&&lastRender>0)return;
  lastRender=now;
  s.fog.density=overview?.00038:.00172;
  const bx=current.x,bz=current.z,by=current.y??height(bx,bz)+.09;
  if(moving&&!prevMoving)last=[];
  prevMoving=moving;
  ball.position.copy(v(bx,by,bz));ball.scale.setScalar(moving?1.8:isPutt?1.18:1.45);
  if(moving){const p=ball.position.clone();last.push(p);if(last.length>58)last.shift();last.forEach((q,i)=>q.toArray(trailPositions,i*3));trailGeometry.attributes.position.needsUpdate=true;trailGeometry.setDrawRange(0,last.length)}else trailGeometry.setDrawRange(0,0);
  const a=prev??current, dx=Math.sin(aim),dz=Math.cos(aim), rightX=dz,rightZ=-dx;
  const xx=a.x-rightX*.72,zz=a.z-rightZ*.72;
  avatar.position.copy(v(xx,height(xx,zz),zz));avatar.rotation.y=-aim-Math.PI*.33;
  avatar.visible=!overview&&(!moving||phase<.9);
  torso.rotation.y=phase<0?0:Math.sin(Math.min(1,phase)*Math.PI)*-1.48;
  arms.rotation.z=phase<0?-.08:Math.sin(Math.min(1,phase)*Math.PI)*-1.85;
  flag.rotation.y=.43+Math.sin(performance.now()*.002)*.27;
  pointer.visible=!moving&&!overview;pointer.position.copy(v(bx,height(bx,bz)+.035,bz));
  dash.visible=pointer.visible;const d=new T.Matrix4();
  if(dash.visible){for(let i=0;i<17;i++){const len=isPutt?(i+2)*.48:(i+2)*2.35;const x=bx+dx*len,z=bz+dz*len;d.makeTranslation(x,height(x,z)+.12,-z);dash.setMatrixAt(i,d)}dash.instanceMatrix.needsUpdate=true}
  let target, eye;
  landingMarker.visible=!!preview&&overview&&!moving;
  if(overview){
   const p=preview?.point??PIN, close=preview?.kind==='putt';
   const minX=Math.min(bx,p.x,close?PIN.x-5:-64),maxX=Math.max(bx,p.x,close?PIN.x+5:11);
   const minZ=Math.min(bz,p.z,close?PIN.z-8:0),maxZ=Math.max(bz,p.z,close?PIN.z+8:366);
   const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
   const span=Math.max(maxZ-minZ,(maxX-minX)/Math.max(.31,camera.aspect));
   const altitude=close?Math.max(25,span*1.43):Math.max(398,span*1.28);
   const base=height(cx,cz);
   eye=v(cx,base+altitude,cz-altitude*.16);target=v(cx,base,cz);
   if(preview){
    const size=altitude*.018;
    landingMarker.position.copy(v(p.x,height(p.x,p.z)+.20,p.z));landingMarker.scale.setScalar(size);
   }
  }
  else if(moving){
   const behind=isPutt?5.5:15;
   eye=v(bx-dx*behind+rightX*3,Math.max(height(bx,bz)+3.6,by*(isPutt?.7:.45)+2.5),bz-dz*behind+rightZ*3);
   target=v(bx+dx*(isPutt?1.2:12),Math.max(height(bx,bz)+.65,by*.78),bz+dz*(isPutt?1.2:12));
  }else{
   const d=isPutt?4.6:7.4, offset=isPutt?1:2.3, lift=isPutt?2.05:3.35;
   eye=v(bx-dx*d+rightX*offset,height(bx,bz)+lift,bz-dz*d+rightZ*offset);
   target=v(bx+dx*(isPutt?5:20),height(bx,bz)+(isPutt?.16:1.3),bz+dz*(isPutt?5:20));
  }
  if(!ready||reduced||overview||overview!==wasOverview){camera.position.copy(eye);focus.copy(target);ready=true}else{camera.position.lerp(eye,.18);focus.lerp(target,.22)}
  wasOverview=overview;
  camera.lookAt(focus);r.render(s,camera);
 }
 return {draw,canvas:r.domElement};
}
