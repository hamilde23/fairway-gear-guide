import {view} from './view.js';
import {TEE,PIN,PAR,cut,clubs,bunker,river,bounds,dist,height,surface,aimAt,clamp,shot,recommend,perfectShotPreview} from './sim-course.js';
const $=id=>document.getElementById(id);
$('legacyNotice').hidden=new URLSearchParams(location.search).get('mode')!=='daily3';
const read=$('readout'), power=$('power'), club=$('club'), type=$('type'), swing=$('swing'), meter=$('meter'), dialog=$('dialog');
const c=$('map'), mini=c.getContext('2d');
const mark=(tag,main,sub='')=>{$('bannerTag').textContent=tag;$('bannerMain').textContent=main;$('bannerSub').textContent=sub;$('bannerSub').hidden=!sub};
let engine;
try{engine=view($('view'))}catch(err){console.error(err);$('ready').hidden=false}
for(const [i,x] of clubs.entries()){const opt=new Option(x.name,i);club.append(opt)}
let pos, aim, strokes, overview=false, last, mode, startTime, elapsedFrame, meterPos, drag, playing=false, best, stats=[], preview=null;
try{best=Number(localStorage.getItem('colfax-hole1-best'))||null}catch{}
const label={Tee:'Tee',Fairway:'Fairway',Rough:'Rough',Green:'Green',Fringe:'Fringe',Sand:'Bunker',Water:'Water',OB:'Out of bounds'};
const introSub='Follow the fairway’s left bend for a clearer approach.';
const userText='Drag to aim, or tap − and +.';
const deltaAim=()=>Math.atan2(Math.sin(aim-aimAt(pos)),Math.cos(aim-aimAt(pos)))*180/Math.PI;
function selectedShot(strike=0){
 return {club:Number(club.value),power:+power.value,type:type.value,aim,strike};
}
function updatePreview(){
 preview=overview&&mode==='ready'?perfectShotPreview(pos,selectedShot()):null;
 $('landingInfo').hidden=!preview;
 $('banner').classList.toggle('map-active',!!preview);
 if(preview){
  $('landingTitle').textContent=preview.kind==='carry'?'Perfect shot · First landing':'Perfect putt · Finish';
  const meters=preview.kind==='carry'?Math.round(preview.distance)+' yd carry':(preview.distance*3).toFixed(1)+' ft roll';
  const detail=meters+' · '+label[preview.lie];
  if($('landingDistance').textContent!==detail)$('landingDistance').textContent=detail;
 }
 paintMap()
}
function update(){
 const yard=dist(pos,PIN),putt=Number(club.value)===7;
 $('distance').textContent=putt?(yard*3).toFixed(yard<4?1:0):Math.round(yard);
 $('unit').textContent=putt?'ft to pin':'yd to pin';
 $('score').textContent=mode==='done'?strokes+' strokes':`Stroke ${strokes+((mode==='fly')?0:1)} · ${label[surface(pos)]}`;
 $('percent').textContent=power.value+'%';
 $('mapBtn').setAttribute('aria-pressed',String(overview));
 $('view').parentElement.classList.toggle('overview-on',overview);
 type.disabled=putt||mode!=='ready';
 for(const b of [club,power,$('left'),$('right'),$('target')])b.disabled=mode!=='ready';
 swing.disabled=!engine||mode==='fly';
 swing.textContent=mode==='meter'?'Tap to strike':mode==='fly'?'Ball in play':mode==='done'?'Play again':putt?'Start putt':'Start swing';
 $('swingHint').textContent=mode==='meter'?'Tap at the center':mode==='fly'?'':mode==='done'?'Reset to the tee':'Tap twice for timing';
 meter.classList.toggle('active',mode==='meter');
 updatePreview();
}
function reset(){
 pos={...TEE};aim=Math.atan2(-42,245);strokes=0;mode='ready';last=null;overview=false;stats=[];
 club.value='0';power.value=100;type.value='Normal';read.textContent=userText;
 mark('ON THE TEE','Find the fairway.',introSub);update()
}
function recommended(){
 const o=recommend(pos);club.value=String(o.club);power.value=Math.round(o.power);type.value=o.type;
 aim=aimAt(pos);
}
function safeShort(){
 const h=dist(pos,PIN);
 if(!Number.isFinite(h)||h>500)reset();
}
function play(strike,at){
 const options=selectedShot(strike);
 last={...shot(pos,options),from:{...pos},options};strokes++;startTime=at;elapsedFrame=0;mode='fly';overview=false;
 const contact=Math.abs(strike)<.15?'Centered':strike<0?'Early':'Late';
 mark(contact.toUpperCase(),options.club===7?'Putt rolling':'Ball in flight',`${clubs[options.club].name} · ${options.power}% power`);
 read.textContent=`${contact} contact · Stroke ${strokes}`;update();
}
function scoreName(){return ({'-3':'Albatross','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Double bogey','3':'Triple bogey'})[strokes-PAR]||`+${strokes-PAR}`}
function finish(){
 const l=last, result=l.result;
 stats.push(l);
 if(result==='Holed'){
  pos={...PIN};mode='done';
  if(!best||strokes<best){best=strokes;try{localStorage.setItem('colfax-hole1-best',String(best))}catch{}}
  mark('HOLED OUT',scoreName(),`${strokes} strokes · Best ${best} on this device`);
  read.textContent=`Hole complete in ${strokes} strokes.`;update();
  open('SCORECARD',scoreName(),`<p>Hole 1 · Par 4 · <strong>${strokes} strokes</strong></p><p>Best on this device: ${best}.</p>`,true);
  return
 }
 mode='ready';
 if(result==='Water'||result==='OB'){
  strokes++;pos={...l.from};
  mark('ONE-STROKE PENALTY',label[result], 'Replay from your previous lie.');read.textContent='One penalty stroke added.';
 }else{
  pos={...l.end};
  const lie=label[l.lie],yard=dist(pos,PIN),delta=l.options.club===7?Math.round(l.total*3)+' ft rolled':Math.round(l.carry)+' yd carry · '+Math.round(l.total)+' yd total';
  mark(lie.toUpperCase(),yard<=12?(yard*3).toFixed(1)+' ft left':Math.round(yard)+' yd left',delta);
  read.textContent=delta;
 }
 safeShort();recommended();update()
}
function trigger(){
 if(!engine||mode==='fly')return;
 if(mode==='done'){reset();return}
 const at=performance.now();
 if(mode==='ready'){mode='meter';startTime=at;meterPos=0;meter.style.setProperty('--pos',0);update()}
 else if(mode==='meter'){const now=clamp((at-startTime)/1320,0,1);play((now-.5)*2,at)}
}
function draw(at){
 if(playing&&!document.hidden){
  if(mode==='meter'){
    const f=clamp((at-startTime)/1320,0,1);
    meter.style.setProperty('--pos',Math.round(f*100));
    if(f>=1)play(1,at)
  }
  let cursor=pos, phase=-1,prev=null;
  if(mode==='fly'){
   const t=Math.max(0,(at-startTime)/1000-.26)*1.34;
   phase=Math.min(1,(at-startTime)/660);prev=last.from;
   const frames=last.frames;
   while(elapsedFrame<frames.length-1&&frames[elapsedFrame+1].t<=t)elapsedFrame++;
   const a=frames[elapsedFrame],b=frames[Math.min(elapsedFrame+1,frames.length-1)],w=clamp((t-a.t)/(b.t-a.t||1),0,1);
   cursor={x:a.x+(b.x-a.x)*w,z:a.z+(b.z-a.z)*w,y:a.y+(b.y-a.y)*w};
   if(t>=frames.at(-1).t+.43)finish();
  }
  engine?.draw(cursor,aim,overview,mode==='fly',prev,phase,Number(club.value)===7,preview);
 }
 requestAnimationFrame(draw)
}
function paintMap(){
 const p=preview?.point, xs=p?[0,-57,pos.x,p.x]:[0,-57,pos.x], zs=p?[0,366,pos.z,p.z]:[0,366,pos.z];
 const [xmin,xmax,zmin,zmax]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
 const kx=Math.min(.53,88/Math.max(1,xmax-xmin)),kz=Math.min(.29,117/Math.max(1,zmax-zmin));
 const xy=(x,z)=>[56+(x-(xmin+xmax)/2)*kx,72-(z-(zmin+zmax)/2)*kz];
 mini.clearRect(0,0,112,144);mini.fillStyle='#17372a';mini.fillRect(0,0,112,144);
 mini.lineJoin='round';mini.lineCap='round';
 const drawLine=(points,color,w)=>{mini.beginPath();for(const [i,p] of points.entries()){const [x,y]=xy(p.x,p.z);i?mini.lineTo(x,y):mini.moveTo(x,y)}mini.strokeStyle=color;mini.lineWidth=w;mini.stroke()};
 drawLine(cut,'#6a9655',24);drawLine(cut,'#a8bd78',12);
 drawLine(river,'#4b8a8f',7);
 const [sx,sy]=xy(bunker.x,bunker.z);mini.fillStyle='#e7c88a';mini.fillRect(sx-3,sy-1,6,3);
 const [px,py]=xy(PIN.x,PIN.z),[x,y]=xy(pos.x,pos.z);
 mini.fillStyle='#f7b767';mini.beginPath();mini.arc(px,py,4.5,0,7);mini.fill();
 mini.fillStyle='#fff4d4';mini.beginPath();mini.arc(x,y,3.2,0,7);mini.fill();
 if(p){const [tx,ty]=xy(p.x,p.z);
  mini.strokeStyle='#fff8bfbb';mini.lineWidth=1.7;mini.setLineDash([3,3]);
  mini.beginPath();mini.moveTo(x,y);mini.lineTo(tx,ty);mini.stroke();mini.setLineDash([]);
  mini.fillStyle='#17241b';mini.strokeStyle='#fcf4a8';mini.lineWidth=2.6;
  mini.beginPath();mini.moveTo(tx,ty-6);mini.lineTo(tx+6,ty);mini.lineTo(tx,ty+6);mini.lineTo(tx-6,ty);mini.closePath();mini.fill();mini.stroke();
 }
}
function steer(delta){if(mode!=='ready')return;aim+=delta;const d=deltaAim();read.textContent=Math.abs(d)<.7?'Aimed at the pin.':`Aiming ${Math.abs(Math.round(d))}° ${d<0?'left':'right'} of the pin.`;if(overview)updatePreview()}
$('left').onclick=()=>steer(-Math.PI/90);$('right').onclick=()=>steer(Math.PI/90);$('target').onclick=()=>{if(mode==='ready'){aim=aimAt(pos);read.textContent='Aimed at the pin.';updatePreview()}};
power.oninput=()=>{$('percent').textContent=power.value+'%';if(overview)updatePreview()};
type.onchange=()=>{if(overview)updatePreview()};
club.onchange=()=>{if(Number(club.value)===7)type.value='Normal';update()};
swing.onclick=trigger;
$('restart').onclick=()=>{if(dialog.open)dialog.close();reset()};
$('mapBtn').onclick=()=>{if(mode==='ready'||mode==='done'){overview=!overview;update()}};
function open(k,title,html,end=false){
 $('dialogKicker').textContent=k;$('dialogTitle').textContent=title;$('dialogBody').innerHTML=html;
 $('dialogClose').textContent=end?'Play again':'Back to the hole';
 $('dialogClose').onclick=()=>{dialog.close();if(end)reset()};
 if(!dialog.open)dialog.showModal()
}
$('help').onclick=()=>open('PLAY GUIDE','Tee to cup','<p><strong>Aim.</strong> Drag left or right on the course, use − and + for finer adjustments, or tap Overview to see the perfect-shot landing. The marker updates as you adjust your shot.</p><p><strong>Choose your shot.</strong> The game suggests a club and power from each new lie. Punch flies lower; Chip is for short shots. Wind, sand, rough and green slope change the result.</p><p><strong>Swing.</strong> Tap Start swing, then tap again as the marker crosses the pale center. The same timing works for putting.</p><p>Keyboard: Left/Right aims. Space starts or strikes if you’re not using another control.</p>');
$('credits').onclick=()=>open('COURSE NOTES','The opening par 4','<p>Colfax, Washington · White tees · 366 yards. The course follows the tee, fairway bend, green and mapped greenside sand from Fairway Gear Guide’s existing Colfax layout. Elevation, green contours and vegetation are approximations, not a survey. Wind is fixed in the game, not live weather.</p><p>Original 3D artwork, one unbranded player, no ads or sponsorships. Unofficial recreation. <a href="https://colfaxgolfclub.com/the-golf-course" target="_blank" rel="noopener">Course reference</a>.</p>');
const canvas=engine?.canvas;
if(canvas){
 canvas.addEventListener('pointerdown',e=>{if(mode==='ready'&&!overview){drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)}});
 canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){steer((e.clientX-drag.x)*.0036);drag.x=e.clientX}});
 for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,()=>drag=null);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();playing=false;$('ready').textContent='The 3D view stopped responding. Reload the page to continue.';$('ready').hidden=false;engine=null;update()});
}
addEventListener('keydown',e=>{if(dialog.open||e.repeat||/BUTTON|INPUT|SELECT|A/.test(e.target.tagName))return;if(e.code==='Space'||e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();if(e.code==='Space')trigger();else steer(e.code==='ArrowLeft'?-.026:.026)}});
reset();
playing=!!engine;requestAnimationFrame(draw);
