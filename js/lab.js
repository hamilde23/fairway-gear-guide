const el=id=>document.getElementById(id)
const bag=el('bag'), clubs=el('clubs')
function addClub(name=''){
 const row=document.createElement('div')
 row.className='pair'
 row.innerHTML='<label>Club<input maxlength="24" placeholder="Club name"></label><label>Carry (yd)<input type="number" step="1" min="1" max="500" placeholder="Yards"></label>'
 row.querySelector('input').value=name
 clubs.append(row)
 el('add').disabled=clubs.children.length>=14
}
function reset(){clubs.replaceChildren();['6 iron','7 iron','8 iron','9 iron','PW'].forEach(addClub);el('chart').replaceChildren()}
reset()
el('add').onclick=()=>addClub()
bag.onreset=e=>{e.preventDefault();bag.elements.low.value=8;bag.elements.high.value=16;reset()}
bag.oninput=()=>el('chart').replaceChildren()
bag.onsubmit=e=>{
 e.preventDefault()
 const chart=el('chart'),low=+bag.elements.low.value,high=+bag.elements.high.value
 const rows=Array.from(clubs.children,(r,i)=>[r.querySelector('input').value.trim()||'Club '+(i+1),+r.querySelector('[type=number]').value]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1])
 chart.replaceChildren()
 if(low>high||rows.length<2){chart.textContent=low>high?'Minimum must be at or below maximum.':'Enter at least two carry distances.';return}
 rows.forEach(([name,y],i)=>{
 const gap=i?rows[i-1][1]-y:0,p=document.createElement('p')
 p.textContent=name+' · '+y+' yd'+(i?' · '+gap+' yd gap · '+(gap<low?'Close overlap':gap>high?'Wide gap':'In range'):'')
 p.style.backgroundSize=100*y/rows[0][1]+'% 4px'
 chart.append(p)
 })
}
const balls=['AVX','Pro V1','Pro V1x','Pro V1x Left Dash']
function ball(){const a=el('flight').selectedIndex,b=el('feel').selectedIndex;el('result').textContent='Start with '+balls[a]+'. Compare '+balls[a===b?[1,0,3,2][a]:b]+(a===b?' for a nearby alternative.':' for your preferred feel.')+' Check wedge stopping distance before deciding.'}
const money=v=>'$'+v.toFixed(2)
function price(){const a=el('regular').valueAsNumber,b=el('offer').valueAsNumber;el('saving').textContent=a>0&&b>=0?money(Math.abs(a-b))+' ('+(100*Math.abs(a-b)/a).toFixed(1)+'%) '+(a>=b?'off':'above')+' regular price.':'Enter both prices with a positive regular price.'}
function model(){const [a,b,url]=[[649.99,449.99,'https://www.callawaygolf.com/golf-clubs/drivers/drivers-2026-quantum-max.html'],[599,399,'https://www.cobragolf.com/products/optm-x-driver'],[599.99,449.99,'https://www.taylormadegolf.com/drivers/'],['','','']][el('model').selectedIndex];el('regular').value=a;el('offer').value=b;el('source').hidden=!url;el('source').href=url;price()}
for(const id of ['first','second'])['Indian Canyon','Downriver','Esmeralda','Qualchan','Latah Creek','MeadowWood','Liberty Lake'].forEach((n,i)=>el(id).add(new Option(n,i<4?57:52)))
el('second').selectedIndex=4
function cost(){const n=el('players').valueAsNumber,a=n*el('first').value,b=n*el('second').value;el('cost').textContent=Number.isInteger(n)&&n>=1&&n<=100?'A · '+money(a)+' / B · '+money(b)+' / Difference · '+money(Math.abs(a-b)):'Enter 1–100 golfers.'}
for(const [fn,ids] of [[ball,['flight','feel']],[model,['model']],[price,['regular','offer']],[cost,['first','second','players']]]){ids.forEach(id=>el(id).oninput=fn);fn()}
