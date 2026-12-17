'use strict'
const $=id=>document.getElementById(id),canvas=$('course'),c=canvas.getContext('2d'),panel=$('panel')
const bag=[['Driver',270],['3 wood',230],['Hybrid',205],['5 iron',180],['7 iron',155],['9 iron',130],['Wedge',95],['Lob',55],['Putter',30]]
bag.forEach(([n,d],i)=>$('club').add(new Option(n+' · '+d,i)))
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),fmt=v=>v>0?'+'+v:v||'E',day=()=>Math.floor(Date.now()/86400000)
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const key='colfax-v2',modes=['Solo nine','Daily 3','Two player','Practice']
function fresh(m=0,start=0){return {m,seed:m===1?day():Math.floor(Math.random()*9999),order:m===3?[start]:Array.from({length:m===1?3:9},(_,i)=>m===1?(day()+i*4)%9:i),i:0,p:0,scores:[[],[]],x:0,y:0,n:0,done:false}}
let s=read(key)||fresh(),h,D,basis,wind,angle,lie,club,power,full=false,view,meter=null,flight=null,audio,on=false,last=''
const dist=()=>Math.hypot(D-s.x,s.y)
const distance=([a,b],[x,y])=>Math.hypot(x-a,y-b)
function frame(hole){
 const [a,b]=hole.tee,dx=hole.green[0]-a,dy=hole.green[1]-b
 const length=Math.hypot(dx,dy),u=dx/length,v=dy/length,k=hole.yards/length
 return {k,rotation:Math.atan2(v,u),
  local:([x,y])=>[k*((x-a)*u+(y-b)*v),k*((y-b)*u-(x-a)*v)],
  world:(x,y)=>[a+(u*x-v*y)/k,b+(u*y+v*x)/k]}
}
const course=HOLES.map((hole,i)=>{
 const {tee,green,front,back}=hole
 const trap=bunkers[i]
 return {tee,green,cut:[...routes[i],[...green,9]],
  radius:distance(front,back)/2,width:[11,11,11,10,12,12,12,11,9][i],
  rot:Math.atan2(back[1]-front[1],back[0]-front[0]),
  trap:trap&&[[green[0]+trap[0],green[1]+trap[1]],...trap.slice(2)]}
})
function inside([x,y],[a,b],rx,ry,r){
 const u=Math.cos(r),v=Math.sin(r)
 return Math.hypot(((x-a)*u+(y-b)*v)/rx,((y-b)*u-(x-a)*v)/ry)<=1
}
function corridor([x,y],points,radius){
 return points.some(([a,b,w],i)=>{
  if(!i)return false
  const [p,q,m]=points[i-1],dx=a-p,dy=b-q
  const t=clamp(((x-p)*dx+(y-q)*dy)/(dx*dx+dy*dy),0,1)
  return Math.hypot(x-p-t*dx,y-q-t*dy)<=(radius??(m+t*(w-m)))
 })
}
function terrain(x,y){
 const point=basis.world(x,y),g=course[h.number-1]
 if(inside(point,g.green,g.radius,g.width,g.rot))return 'Green'
 if(distance(point,g.tee)<=6)return 'Tee'
 if(course.some(o=>o.trap&&inside(point,...o.trap)))return 'Sand'
 if(corridor(point,river,8))return 'River'
 return course.some(o=>corridor(point,o.cut))?'Fairway':'Rough'
}
function setup(){
 h=HOLES[s.order[s.i]];D=h.yards;basis=frame(h)
 wind=((s.seed*7+h.number*17)%21)-10
 full=false;last='';ready('Tap to aim · Swing, then stop on green')
}
function reach(i){return bag[i][1]*(i===8?1:lie==='Sand'?.58:lie==='Rough'?.82:1)}
function aim(x,y){
 angle=Math.atan2(y-s.y,x-s.x)
 let d=Math.hypot(x-s.x,y-s.y)
 club=lie==='Green'?8:bag.findLastIndex((_,i)=>i<8&&reach(i)>=d)
 if(club<0)club=0
 $('club').value=club;$('power').value=clamp(Math.round(100*d/reach(club)),1,100);update()
}
function ready(msg){
 lie=terrain(s.x,s.y);$('shape').value='0';$('needle').style.left='50%';$('swing').textContent='Swing'
 last=msg;$('note').textContent=msg;aim(D,0);save(key,s)
}
function total(p){return s.scores[p].reduce((v,n,i)=>v+n-HOLES[s.order[i]].par,0)}
function update(){
 club=+$('club').value;power=+$('power').value
 $('mode').textContent=modes[s.m];$('hole').textContent='#'+h.number+' · Par '+h.par
 $('player').textContent=(s.m===2?'P'+(s.p+1)+' · ':'')+(s.done?'Final':'Shot '+(s.n+1))
 $('score').textContent=fmt(total(s.p));$('wind').textContent=club===8||!wind?'Calm':(wind>0?'→ ':'← ')+Math.abs(wind)+' mph'
 $('lie').textContent=lie;$('distance').textContent=dist().toFixed(dist()<30?1:0)+' yd'
 $('shape').disabled=club===8||!!flight||meter!==null
 $('carry').textContent=power+'% · '+(power*reach(club)/100).toFixed(1)+' yd'
 const target=terrain(...path(1))
 $('note').textContent=['River','Sand'].includes(target)?target+' ahead · change aim or power':last
 $('zoom').textContent=full?'Ball view':'Full hole'
 draw()
}
function path(t,error=0){
 let d=power*reach(club)/100,putt=club===8
 let a=angle+error*(putt ? .18 : .16)
 let drift=putt?0:wind*d*.006+Number($('shape').value)*d*.09
 return [s.x+d*t*Math.cos(a),s.y+d*t*Math.sin(a)+drift*t*t]
}
function sound(f){if(!on||!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.22);o.start();o.stop(audio.currentTime+.23)}
function lock(v){for(let id of ['club','power','shape','menu','map','card','help','pin','zoom'])$(id).disabled=v||id==='shape'&&club===8}
function swing(){
 if(flight||panel.open)return
 if(s.done)return scores()
 if(meter===null){
  meter=performance.now();lock(true);$('swing').textContent='Stop';$('note').textContent='Stop in the green zone'
  function tick(){if(meter===null)return;$('needle').style.left=(50+49*accuracy())+'%';requestAnimationFrame(tick)}
  tick();return
 }
 const a=accuracy();meter=null
 const err=Math.abs(a)<.14?0:a
 $('note').textContent=err===0?'Pure strike':err<0?'Pulled left':'Pushed right'
 flight={time:performance.now(),err};$('swing').disabled=true;sound(260)
 requestAnimationFrame(fly)
}
function accuracy(){return -Math.cos((performance.now()-meter)*.0038)}
function fly(now){
 const t=clamp((now-flight.time)/(club===8?660:1150),0,1)
 draw(t)
 if(t<1)return requestAnimationFrame(fly)
 let [x,y]=path(1,flight.err),l=terrain(x,y),len=Math.hypot(x-s.x,y-s.y)
 flight=null;lock(false);$('swing').disabled=false;s.n++
 if(l==='River'){s.n++;last=l+' · one penalty stroke · replay';sound(95)}
 else{s.x=x;s.y=y;last=len.toFixed(1)+' yd · '+l}
 full=false
 if(dist()<1.25||s.n>=10){
  s.n=Math.min(s.n,10);s.scores[s.p].push(s.n);s.done=true;sound(740)
  ready(dist()<1.25?'Holed!':'Stroke limit');scores()
 }else ready(last)
}
function openBox(html){$('body').innerHTML=html;$('close').hidden=s.done;if(!panel.open)panel.showModal()}
function scores(){
 const duo=s.m===2,finish=s.done&&s.i===s.order.length-1&&(!duo||s.p===1)
 let delta=s.n-h.par,title=s.done?(dist()>=1.25?'Stroke limit':s.n===1?'Hole in one!':delta< -1?'Eagle or better':delta===-1?'Birdie!':delta===0?'Par':delta===1?'Bogey':fmt(delta)+' on hole '+h.number):'Scorecard'
 let bestKey=s.m===1?'daily-'+s.seed:'nine-v2',best=read(bestKey)
 if(finish&&s.m<2){best=best===null?total(0):Math.min(best,total(0));save(bestKey,best)}
 if(finish)title=duo?(total(0)===total(1)?'All square':'Player '+(total(0)<total(1)?1:2)+' wins!'):'Round complete · '+fmt(total(0))
 openBox('<h2>'+title+'</h2><table><tr><th>Hole</th><th>Yards</th><th>Par</th><th>P1</th>'+(duo?'<th>P2</th>':'')+'</tr>'+s.order.map((k,i)=>'<tr><td>'+ (k+1)+'</td><td>'+HOLES[k].yards+'</td><td>'+HOLES[k].par+'</td><td>'+(s.scores[0][i]||'–')+'</td>'+(duo?'<td>'+(s.scores[1][i]||'–')+'</td>':'')+'</tr>').join('')+'</table><p>To par · '+fmt(total(0))+(duo?' / '+fmt(total(1)):'')+(best!==null&&s.m<2?' · Personal best '+fmt(best):'')+'</p>'+(s.done?'<button id="next">'+(finish?'Play again':duo&&!s.p?'Pass to P2':'Next hole')+'</button><button id="choose">Modes</button>':''))
 if(s.done){
 $('choose').onclick=menu
 $('next').onclick=()=>{if(finish)s=fresh(s.m,s.order[0]);else{if(duo&&!s.p)s.p=1;else{s.i++;s.p=0}s.n=s.x=s.y=0;s.done=false}panel.close();setup()}
 }
}
function menu(){
 openBox('<h2>Colfax Golf Arcade</h2><p>Nine holes · Par 35 · 3,010 yd<br>Choose a new round to replace this one.</p><button id="solo">Solo nine</button><button id="daily">Daily 3</button><button id="two">Two players</button><p>Daily 3 gives everyone the same holes and wind each UTC day. Two players take turns on the same device.</p><select aria-label="Practice hole" id="pick">'+HOLES.map(h=>'<option>Hole '+h.number+' · '+h.yards+' yd</option>').join('')+'</select><button id="practice">Practice hole</button>'+(s.done?'<button id="return">Scorecard</button>':''))
 if(s.done)$('return').onclick=scores
 ;['solo','daily','two','practice'].forEach((id,m)=>$(id).onclick=()=>{s=fresh(m,$('pick').selectedIndex);panel.close();setup()})
}
function draw(t=0){
 const W=canvas.clientWidth,H=canvas.clientHeight,wide=W>H*1.25
 if(!W||!H)return
 let scale=Math.min(devicePixelRatio,2)
 if(canvas.width!==Math.round(W*scale)||canvas.height!==Math.round(H*scale)){canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)}
 c.setTransform(scale,0,0,scale,0,0)
 const far=full||dist()>145,left=far?Math.min(0,s.x):Math.min(s.x,D),right=far?Math.max(D,s.x):Math.max(s.x,D)
 const span=right-left+(far?84:50),across=Math.max(Math.abs(s.y)+40,far?150:Math.min(150,span))
 const z=Math.min((wide?W-42:H-96)/span,(wide?H-90:W-22)/across)
 const cx=(left+right)/2,cy=s.y/2
 view={wide,z,cx,cy,W,H}
 $('wind').textContent=club===8||!wind?'Calm':(wide?(wind>0?'↓ ':'↑ '):(wind>0?'→ ':'← '))+Math.abs(wind)+' mph'
 const xy=(x,y)=>wide?[W/2+(x-cx)*z,H/2+(y-cy)*z]:[W/2+(y-cy)*z,H/2-(x-cx)*z]
 function oval(x,y,a,b,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fill()}
 function patch(x,y,a,b,color){oval(...xy(x,y),(wide?a:b)*z,(wide?b:a)*z,color)}
 function line(points,color,width,dash=[]){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
 const grass=c.createLinearGradient(0,0,W,H);grass.addColorStop(0,'#346444');grass.addColorStop(.55,'#699b47');grass.addColorStop(1,'#164e3d');c.fillStyle=grass;c.fillRect(0,0,W,H)
 const project=p=>xy(...basis.local(p)),unit=z*basis.k
 function ellipse(p,a,b,r,color){
  c.fillStyle=color;c.beginPath()
  c.ellipse(...project(p),a*unit,b*unit,r-basis.rotation-(wide?0:Math.PI/2),0,2*Math.PI);c.fill()
 }
 c.lineCap='round';c.lineJoin='round'
 line(cedar.map(project),'#aea786',12*unit)
 line(cedar.map(project),'#73766a',8*unit)
 line(cedar.map(project),'#eddca1',.55*unit,[5*unit,5*unit])
 line(river.map(project),'#b6b383',25*unit)
 line(river.map(project),'#327f93',16*unit)
 line(river.map(project),'#519da3',9*unit)
 for(const o of course){
  const active=o===course[h.number-1]
  for(let j=1;j<o.cut.length;j++){
   const [a,b,m]=o.cut[j-1],[x,y,n]=o.cut[j],steps=Math.ceil(Math.hypot(a-x,b-y)/2)
   for(let k=0;k<=steps;k++){
    const t=k/steps,r=(m+t*(n-m))*unit
    oval(...project([a+t*(x-a),b+t*(y-b)]),r,r,active?'#a8d36a':'#85b356')
   }
  }
  if(active)line(o.cut.map(project),'#dbfa8326',16*unit,[9*unit,10*unit])
  ellipse(o.tee,6,6,0,active?'#e1f98c':'#98c970')
  ellipse(o.green,o.radius+2,o.width+2,o.rot,'#54954c')
  ellipse(o.green,o.radius,o.width,o.rot,active?'#c1ee84':'#97cb73')
  if(o.trap)ellipse(...o.trap,'#ffe1a6')
 }
 for(const row of groves)row.forEach(([a,b],j)=>{
  if(!j)return
  const [x,y]=row[j-1],n=Math.ceil(Math.hypot(a-x,b-y)/13)
  for(let i=0;i<n;i++){
   const t=i/n,p=[x+t*(a-x)+2*Math.sin(i*7),y+t*(b-y)+2*Math.cos(i*9)]
   if(course.some(o=>distance(p,o.green)<19||distance(p,o.tee)<10||o.trap&&distance(p,o.trap[0])<12))continue
   const [u,v]=project(p),r=(4.8+1.4*Math.sin(i*3.7+j))*unit
   oval(u+r*.45,v+r*.6,r*1.1,r,'#123d3066');oval(u,v,r,r,'#174631');oval(u-r*.12,v-r*.25,r*.88,r*.8,i%3?'#286345':'#397541');oval(u-r*.3,v-r*.46,r*.5,r*.43,'#609441')
  }
 })
 let [px,py]=xy(D,0)
 oval(px,py,5,3,'#132b22');line([[px,py],[px,py-32]],'#fff',2)
 c.fillStyle='#ef462c';c.beginPath();c.moveTo(px,py-33);c.lineTo(px+20,py-27);c.lineTo(px,py-20);c.fill()
 if(!s.done){
 let pts=Array.from({length:41},(_,i)=>xy(...path(i/40)))
 line(pts,'#18372388',4,[3,5]);line(pts,'white',2,[3,5])
 const [u,v]=pts.at(-1);oval(u,v,9,9,'#17392b');oval(u,v,7,7,'#e4ff65');oval(u,v,4,4,'#18392b')
 }
 const [x,y]=xy(...(flight?path(t,flight.err):[s.x,s.y])),lift=flight&&club!==8?Math.sin(t*Math.PI)*32:0
 oval(x+2,y+3,7,4,'#12382a88');oval(x,y-lift,6+lift/10,6+lift/10,'#214635');oval(x,y-lift,5+lift/10,5+lift/10,'white')
}
canvas.onpointerdown=e=>{
 if(!view||meter!==null||flight||s.done)return
 let {W,H,cx,cy,z,wide}=view,u=(e.offsetX-W/2)/z,v=(e.offsetY-H/2)/z
 aim(cx+(wide?u:-v),cy+(wide?v:u))
}
$('map').onclick=()=>{
 const path=(points,color,w)=>'<polyline points="'+points.map(([x,y])=>x+','+y).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'
 const dot=([x,y],r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>'
 const map=course.map((o,i)=>{
  const color=i===h.number-1?'#dafa70':'#bcd7ac'
  return path([o.tee,...o.cut],color,9)+dot(o.tee,10,color)
 }).join('')+course.map((o,i)=>dot(o.green,25,i===h.number-1?'#dafa70':'white')+'<text x="'+o.green[0]+'" y="'+(o.green[1]+12)+'" text-anchor="middle" font-size="35" font-weight="bold" fill="#103c32">'+(i+1)+'</text>').join('')
 openBox('<h2>Colfax · The nine</h2><svg viewBox="-35 0 975 755" role="img" aria-label="North-up routing with numbered greens. Hole '+h.number+' highlighted." style="background:#20523e;border-radius:14px;width:100%">'+path(cedar,'#a39d80',12)+path(river,'#65bece',21)+map+'<g fill="white" font-size="29"><text x="12" y="55">↑ N</text><text x="525" y="630" transform="rotate(-20 525 630)">Palouse River</text><text x="260" y="298" transform="rotate(-45 260 298)">Cedar St</text></g></svg><p>Hole '+h.number+' · Par '+h.par+' · '+D+' yards<br>Dots mark tees. Numbers mark greens.</p><p>Approximate routing. <a target="_blank" rel="noopener" href="https://www.google.com/maps/@46.9038,-117.3445,17z/data=!3m1!1e3">Compare with Google Maps satellite imagery ↗</a></p>')
}
$('pin').onclick=()=>aim(D,0)
$('zoom').onclick=()=>{full=!full;update()}
for(const id of ['club','power','shape'])$(id).oninput=update
$('menu').onclick=menu;$('card').onclick=scores;$('swing').onclick=swing
$('close').onclick=()=>panel.close()
panel.oncancel=e=>{if(s.done)e.preventDefault()}
$('sound').onclick=()=>{audio??=new AudioContext();audio.resume();on=!on;$('sound').textContent=on?'Sound on':'Sound off';sound(530)}
$('help').onclick=()=>openBox('<h2>Play Colfax</h2><p>Tap the grass to set your aim and power. The dotted line predicts a centered strike including wind and curve. Aim at pin resets your line. Adjust power or change club for a layup.</p><p>Tap Swing and then Stop when the marker reaches green. A miss pushes the shot off line. On the putting surface choose a short roll. Finish within 1.25 yards to hole out.</p><p>Sand and rough reduce reach. Landing in the Palouse River costs a penalty stroke and a replay. Trees are decorative. Each hole caps at ten strokes.</p><p>Arrow keys adjust direction and power. Space swings. Scores and the current round save on this device when storage is available.</p><p>Inspired by <a href="https://colfaxgolfclub.com/">Colfax Golf Club</a>. Pars and yardages follow the <a href="https://www.golflink.com/golf-courses/wa/colfax/colfax-golf-club">scorecard</a>. Map shows the nine together. Fairways, greens, tree lines, riverbanks and visible bunkers are approximations based on Google Maps satellite imagery. Unconfirmed hazards and boundary penalties are omitted.</p>')
document.addEventListener('keydown',e=>{
 if(e.repeat&&e.code==='Space'){e.preventDefault();return}
 if(panel.open||flight||s.done||e.target.tagName==='SELECT')return
 if(e.code==='Space'&&(e.target.tagName!=='BUTTON'||e.target===$('swing'))){e.preventDefault();swing();return}
 if(meter!==null||!e.key.startsWith('Arrow')||e.target.tagName==='INPUT')return
 e.preventDefault()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle+=e.key==='ArrowLeft'?-.022:.022
 else $('power').value=power+(e.key==='ArrowUp'?1:-1)
 update()
})
new ResizeObserver(()=>draw()).observe(canvas)
setup()
if(new URLSearchParams(location.search).get('mode')==='daily3'){
 menu()
 $('daily').focus()
}else if(s.done)scores()
