"use strict";
const labels={tw:"台股",us:"美股"}, marketKeys=["tw","us"];
const percent = n => typeof n==="number"&&Number.isFinite(n) ? (n>0?"+":"")+n.toFixed(2)+"%" : "待建立";
const delta = (a,b) => typeof a==="number"&&typeof b==="number"&&Number.isFinite(a-b) ? (a-b>0?"+":"")+(a-b).toFixed(2)+" 個百分點" : "待建立";
const validDate = x => typeof x==="string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
const read = async m => {const r=await fetch("./data/"+m+".json",{cache:"no-store"});if(!r.ok) throw Error("HTTP "+r.status);const d=await r.json();if(d.market!==m||!Number.isInteger(d.fills)||d.fills<0||!Array.isArray(d.events))throw Error("bad schema");return d;};
const paint = d => {
 const c=document.querySelector('[data-market="'+d.market+'"]');
 const write=(k,v)=>{c.querySelector('[data-field="'+k+'"]').textContent=v;};
 write("fund",percent(d.fundPct));write("benchmark",percent(d.benchmarkPct));write("excess",delta(d.fundPct,d.benchmarkPct));write("fills",String(d.fills));
 write("stamp",d.fills&&validDate(d.versionDate)?"第 "+d.fills+" 版 · "+d.versionDate+(validDate(d.valuationDate)?" · 淨值截至 "+d.valuationDate:" · 淨值日期未核實"):"初始版本 · 等待首筆模擬成交");
};
const update = async () => {
 const s=await Promise.allSettled(marketKeys.map(read));
 const data=s.filter(x=>x.status==="fulfilled").map(x=>x.value);
 data.forEach(paint);
 const events=data.flatMap(d=>d.events.filter(e=>validDate(e.date)&&Number.isInteger(e.seq)&&e.seq>0&&e.seq<=d.fills).map(e=>({...e,m:d.market}))).sort((a,b)=>b.date.localeCompare(a.date)||b.seq-a.seq).slice(0,12);
 const box=document.querySelector("#events");
 if(events.length){box.replaceChildren(...events.map(e=>{const li=document.createElement("div");li.className="tick";const b=document.createElement("strong");b.textContent=labels[e.m];const span=document.createElement("span");span.textContent=e.date+" · 第 "+e.seq+" 筆已核實模擬成交";li.append(b,span);return li;}));}
 document.querySelector("#check").textContent=s.every(x=>x.status==="fulfilled")?"已讀取公開版本；成交確認後才更新，不是即時行情。":"部分版本暫時無法讀取；畫面可能還在初始版本。";
};
update();setInterval(()=>{if(!document.hidden)update();},60000);
