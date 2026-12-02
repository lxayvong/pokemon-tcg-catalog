/* Verified daily market history; shared web and Android calculations. */
(function(){
"use strict";
const scriptURL=document.currentScript.src;
const rows=new Map();
let status="loading", error="";
const day=86400000;
function summarize(records){
 const unique=new Map();
 for(const r of records){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(r.amount)||r.amount<=0||!r.tcgplayerProductId)continue;
  unique.set(r.date,r);
 }
 const sorted=[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date));
 const latest=sorted.at(-1);
 if(!latest)return null;
 const asOf=Date.parse(latest.date);
 const comparable=sorted.filter(r=>String(r.tcgplayerProductId)===String(latest.tcgplayerProductId));
 function windowStats(n){
  const start=asOf-(n-1)*day;
  const values=comparable.filter(r=>Date.parse(r.date)>=start);
  const count=values.length;
  const base=comparable.find(r=>Date.parse(r.date)===asOf-n*day);
  const changePct=base?(latest.amount/base.amount-1)*100:null;
  return {average:count?values.reduce((s,r)=>s+r.amount,0)/count:null,count,days:n,complete:count===n,changePct,direction:changePct===null?"insufficient-history":Math.abs(changePct)<1?"stable":changePct>0?"up":"down"};
 }
 return {latest,trend7:windowStats(7),trend14:windowStats(14),trend30:windowStats(30),historicalObservations:comparable.length};
}
function apply(product,summary){
 if(!summary)return;
 const q=summary.latest, prior=product.pricing.market;
 if(product.identifiers?.tcgplayerProductId&&String(product.identifiers.tcgplayerProductId)!==String(q.tcgplayerProductId))return;
 if(prior?.verified&&prior.reportedAt>q.date)return;
 product.pricing.market={amount:q.amount,currency:"USD",reportedAt:q.date,checkedAt:q.date,observedAt:q.date,verified:true,source:"TCGplayer Market Price via TCGCSV daily mirror",sourceUrl:"https://www.tcgplayer.com/product/"+encodeURIComponent(q.tcgplayerProductId),matchMethod:q.matchMethod,upstreamBuild:q.upstreamBuild};
}
async function load(){
 status="loading";error="";
 const grouped=new Map();
 try{
  const response=await fetch(new URL("tcgplayer-market-history.jsonl",scriptURL),{cache:"no-store"});
  if(!response.ok)throw Error("History HTTP "+response.status);
  for(const line of (await response.text()).split("\n")){
   if(!line.trim())continue;
   const r=JSON.parse(line);if(!r.id)continue;
   if(!grouped.has(r.id))grouped.set(r.id,[]);
   grouped.get(r.id).push(r);
  }
  rows.clear();
  for(const [id,records] of grouped){const summary=summarize(records);if(summary)rows.set(id,summary);}
  if(!rows.size)throw Error("No historical observations");
  status="ready";
 }catch(e){status="error";error=e.message;}
 window.dispatchEvent(new CustomEvent("pokemon-market-history-loaded"));
 return {status,count:rows.size,error};
}
window.PokemonMarketHistory=Object.freeze({load,summarize,apply,get:id=>rows.get(id)||null,get status(){return status}});
})();
