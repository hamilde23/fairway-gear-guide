export const packages=[
 ['Gear Lab sponsor','$150 / 30 days','One tool, one sponsor. Your name, logo and one link appear beside the calculator for 30 days.'],
 ['Sponsored spotlight','$250 / feature','A clearly labeled, 400–600 word introduction to one product or destination with two supplied images and a link. Includes one factual review and 90 days online.'],
 ['Homepage sponsor','$350 / 30 days','A labeled placement below the Gear Lab shortcuts with a logo, a short message and one link for 30 days.']
]
const contact=(name)=>'mailto:Hamilde23@gmail.com?subject='+encodeURIComponent('Fairway Gear Guide — '+name)+'&body='+encodeURIComponent('Brand and website:\nPreferred dates:\nProduct or tool:\nCampaign goal:\n')
export const pitch=(name)=>`<aside class="pitch"><span>Partnerships</span><a href="/advertise/#packages">Sponsor ${name} →</a></aside>`
export const page=`<main class="wrap lab" id="main"><header class="page-intro"><p class="eyebrow">Fairway Gear Guide / Partnerships</p><h1>Advertise with us</h1><p class="dek">Reach golfers as they compare clubs, check carry distances and plan trips around the Pacific Northwest.</p><a class="button" href="/Fairway-Gear-Guide-Media-Kit.pdf" download>Download media kit (PDF) ↓</a></header>
<div id="packages"><h2>Introductory rates</h2><p>Prices in USD. Dates and creative are confirmed in writing before booking.</p>
${packages.map(([name,price,details])=>`<section><p class="eyebrow">${price}</p><h2>${name}</h2><p>${details}</p><a href="${contact(name)}">Ask about ${name.toLowerCase()} →</a></section>`).join('')}</div>
<h2>How we work</h2><p>Send your goals, dates and website to <a href="${contact('Campaign inquiry')}">Derek Hamilton at Hamilde23@gmail.com</a>. We’ll confirm availability, agree on placement and share a preview before launch. No minimum traffic or sales are guaranteed.</p><p>Paid placements carry a visible sponsorship label. Sponsors have no control over tool results, rankings or independent reviews. For loans and review samples, see our <a href="/about.html#partnerships">editorial policy</a>.</p></main>`
