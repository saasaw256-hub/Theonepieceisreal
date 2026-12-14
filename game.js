(() => {
"use strict";
const $ = id => document.getElementById(id);
const fmt = n => Math.floor(n).toLocaleString("en-GB");
const fmtMoney = n => Number(n).toLocaleString("en-GB",{maximumFractionDigits:2});
const dayKey = () => new Date().toLocaleDateString("en-CA");
const RARITIES = ["Common","Rare","Epic","Legendary","Secret","Mythical","Divine","Transcendent","Ultra Rare"];
const RARITY_CONFIG = [
  {name:"Common",min:1,max:25000,base:2,weight:65},
  {name:"Rare",min:25001,max:50000,base:6,weight:22},
  {name:"Epic",min:50001,max:70000,base:14,weight:9},
  {name:"Legendary",min:70001,max:85000,base:35,weight:3},
  {name:"Secret",min:85001,max:95000,base:80,weight:.8},
  {name:"Mythical",min:95001,max:99000,base:150,weight:.15},
  {name:"Divine",min:99001,max:99800,base:300,weight:.03},
  {name:"Transcendent",min:99801,max:99950,base:650,weight:.005},
  {name:"Ultra Rare",min:99951,max:100000,base:1200,weight:.0005}
];
let CHARACTERS = [
{name:"Monkey D. Luffy",powerRating:95000,icon:"🍖"},{name:"Roronoa Zoro",powerRating:85000,icon:"⚔️"},{name:"Nami",powerRating:9000,icon:"🍊"},{name:"Usopp",powerRating:8500,icon:"🎯"},{name:"Sanji",powerRating:82000,icon:"🍳"},{name:"Tony Tony Chopper",powerRating:13000,icon:"🦌"},
{name:"Nico Robin",powerRating:35000,icon:"📚"},{name:"Franky",powerRating:34000,icon:"🤖"},{name:"Brook",powerRating:37000,icon:"🎻"},{name:"Jinbe",powerRating:61000,icon:"🌊"},
{name:"Portgas D. Ace",powerRating:65000,icon:"🔥"},{name:"Trafalgar Law",powerRating:76000,icon:"🩺"},{name:"Boa Hancock",powerRating:72000,icon:"🐍"},
{name:"Shanks",powerRating:99000,icon:"🍶"},{name:"Dracule Mihawk",powerRating:98000,icon:"🦅"},{name:"Gol D. Roger",powerRating:98500,icon:"👑"},
{name:"Silvers Rayleigh",powerRating:92000,icon:"✨"},{name:"Rocks D. Xebec",powerRating:99000,icon:"🌑"},
{name:"Joy Boy",powerRating:100000,icon:"☀️"},{name:"Nika",powerRating:100000,icon:"🌟"}
].map(c=>({...c,...rarityForPower(c.powerRating)}));
const BUILTIN_CHARACTERS = CHARACTERS.slice();
let catalogueStatus = "Loading the full TV anime + movie character catalogue…";
const API_BASE = "https://www.onepieceapi.com/api/characters";
const normaliseName = v => String(v||"").trim().replace(/\s+/g," ").toLowerCase();
function displayName(v){if(typeof v==="string")return v.trim();if(v&&typeof v==="object")return String(v.en||v.romaji||v.jp||"").trim();return "";}
function rarityForPower(power){const p=Math.max(1,Math.min(100000,Math.round(Number(power)||1)));const tier=RARITY_CONFIG.find(t=>p>=t.min&&p<=t.max)||RARITY_CONFIG[0];return {powerRating:p,rarity:tier.name,base:Math.max(1,Math.round(tier.base*(.75+(p-tier.min+1)/(tier.max-tier.min+1)*.5)))};}
function estimatePower(record){
  const explicit=[record.power_rating,record.powerRating,record.power_level,record.power,record.strength].map(Number).find(n=>Number.isFinite(n)&&n>0);
  if(explicit)return Math.min(100000,Math.max(1,Math.round(explicit <= 10000 ? explicit*10 : explicit)));
  const amounts=(Array.isArray(record.bounties)?record.bounties:[]).map(b=>Number(typeof b==="object"?b.amount:b)).filter(n=>n>0);
  const single=Number(record.bounty);if(single>0)amounts.push(single);
  const bounty=Math.max(0,...amounts);
  if(bounty>0){const log=Math.log10(bounty);return Math.max(1,Math.min(100000,Math.round((log-3)/7*100000)));}
  // Deterministic estimate for characters with no published bounty or power stat.
  const name=displayName(record.name);let hash=0;for(let i=0;i<name.length;i++)hash=(hash*31+name.charCodeAt(i))>>>0;
  return 1000+hash%24000;
}
function mapApiCharacter(record){const name=displayName(record.name);if(!name)return null;const p=estimatePower(record);const tier=rarityForPower(p);const source=record.source==="movie"?"Movie":record.canon===true?"TV anime (canon)":"TV anime / movie";return {name,...tier,icon:"🏴‍☠️",source};}
async function fetchCharacterPages(params){const all=[];for(let page=1;page<=40;page++){const url=new URL(API_BASE);url.searchParams.set("page",String(page));url.searchParams.set("limit","100");Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,String(v)));const response=await fetch(url.toString(),{headers:{Accept:"application/json"}});if(!response.ok)throw new Error("Catalogue request failed: "+response.status);const payload=await response.json();const rows=Array.isArray(payload)?payload:Array.isArray(payload.data)?payload.data:[];all.push(...rows);if(rows.length<100)break;}return all;}
async function loadFullCatalogue(){
 try{
  const groups=await Promise.all([fetchCharacterPages({canon:"true"}),fetchCharacterPages({source:"anime"}),fetchCharacterPages({source:"movie"})]);
  const tvCanon=groups[0].filter(r=>r.first_episode!==null&&r.first_episode!==undefined);const merged=new Map();
  [...tvCanon,...groups[1],...groups[2]].forEach(r=>{const c=mapApiCharacter(r);if(c&&!merged.has(normaliseName(c.name)))merged.set(normaliseName(c.name),c);});
  BUILTIN_CHARACTERS.forEach(c=>{if(!merged.has(normaliseName(c.name)))merged.set(normaliseName(c.name),{...c,source:"TV anime"});});
  if(!merged.size)throw new Error("No named characters returned");CHARACTERS=[...merged.values()].sort((a,b)=>a.name.localeCompare(b.name));
  // Refresh metadata on characters already owned without changing their IDs.
  const lookup=new Map(CHARACTERS.map(c=>[normaliseName(c.name),c]));state.inventory=state.inventory.map(c=>{const fresh=lookup.get(normaliseName(c.name));return fresh?{...c,...fresh,id:c.id}: {...c,...rarityForPower(c.powerRating||500)};});
  catalogueStatus=`Loaded ${CHARACTERS.length.toLocaleString("en-GB")} named TV anime + movie characters. Power ratings are fan-game estimates.`;
 }catch(e){CHARACTERS=BUILTIN_CHARACTERS;catalogueStatus=`Online catalogue unavailable. Using ${CHARACTERS.length} built-in characters; connect to the internet and refresh to retry.`;console.warn(e);}
 render();renderIndex();$("catalogueStatus").textContent=catalogueStatus;
}
const BOSSES=[
{id:"buggy",name:"Buggy the Clown",icon:"🤡",power:25000,reward:800},{id:"arlong",name:"Arlong",icon:"🦈",power:50000,reward:1800},{id:"crocodile",name:"Crocodile",icon:"🐊",power:100000,reward:4500},{id:"lucci",name:"Rob Lucci",icon:"🐆",power:175000,reward:9000},{id:"moria",name:"Gecko Moria",icon:"🦇",power:250000,reward:16000},{id:"katakuri",name:"Charlotte Katakuri",icon:"🍩",power:350000,reward:30000},{id:"bigmom",name:"Big Mom",icon:"🍰",power:500000,reward:55000},{id:"kaido",name:"Kaido",icon:"🐉",power:650000,reward:85000},{id:"blackbeard",name:"Marshall D. Teach",icon:"🌑",power:800000,reward:120000},{id:"imu",name:"Imu",icon:"👁️",power:1000000,reward:200000}
];
const fresh=()=>({playerName:"",permanentLuck:0,money:1000,inventory:[],activeIds:[],luckLevel:0,slotLevel:0,businessLevel:0,storageLevel:0,nextId:1,lastSeen:Date.now(),rebirths:0,questDay:dayKey(),questProgress:{rolls:0,battles:0,earned:0},questClaimed:[],dailyClaimDay:"",dailyStreak:0,bossWins:[],bossCooldowns:{}});
let state;try{const saved=JSON.parse(localStorage.getItem("grandLineIdleSave"));state=saved&&Array.isArray(saved.inventory)?{...fresh(),...saved}:fresh();}catch{state=fresh();}
state.permanentLuck=Number(state.permanentLuck)||Number(state.rebirths||0)*.10;state.questProgress={rolls:0,battles:0,earned:0,...state.questProgress};state.questClaimed=state.questClaimed||[];state.bossWins=state.bossWins||[];state.bossCooldowns=state.bossCooldowns||{};
// Upgrade old saves safely; preserve enough storage for existing collections.
state.storageLevel=Math.max(0,Number(state.storageLevel)||0,Math.ceil(Math.max(0,state.inventory.length-50)/10));state.slotLevel=Math.min(10,Math.max(0,Number(state.slotLevel)||0));state.activeIds=[...new Set(state.activeIds||[])].slice(0,13);state.inventory=state.inventory.map(c=>{const p=c.powerRating||({Common:12500,Rare:37500,Epic:60000,Legendary:77500,Secret:90000,Mythical:97000,Divine:99500,Transcendent:99900,"Ultra Rare":99975}[c.rarity]||12500);return {...c,...rarityForPower(p<=10000?p*10:p)};});
const save=()=>{state.lastSeen=Date.now();localStorage.setItem("grandLineIdleSave",JSON.stringify(state));if(state.playerName)localStorage.setItem("grandLineIdlePlayerName",state.playerName);updateLocalLeaderboard();};
function updateLocalLeaderboard(){try{const rows=JSON.parse(localStorage.getItem("grandLineIdleLeaderboard")||"[]"),name=(state.playerName||"Unnamed pirate").trim();const entry={name,money:Math.floor(state.money||0),power:Math.floor(crewPower()),income:Math.floor(income()),updated:Date.now()};const old=rows.findIndex(x=>x.name.toLowerCase()===name.toLowerCase());if(old>=0)rows[old]=entry;else rows.push(entry);localStorage.setItem("grandLineIdleLeaderboard",JSON.stringify(rows.slice(-100)));}catch(e){console.warn("Leaderboard could not be updated",e);}}
function makeSaveCode(){const payload={game:"GrandLineIdle",version:2,exportedAt:new Date().toISOString(),state};return btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");}
function parseSaveCode(code){const raw=code.trim().replace(/-/g,"+").replace(/_/g,"/");const json=decodeURIComponent(escape(atob(raw+"=".repeat((4-raw.length%4)%4))));const data=JSON.parse(json);if(data.game!=="GrandLineIdle"||!data.state||!Array.isArray(data.state.inventory)||typeof data.state.money!=="number")throw new Error("That save code is not valid for Grand Line Idle.");const next={...fresh(),...data.state};next.inventory=next.inventory.slice(0,Math.max(50,50+(Number(next.storageLevel)||0)*10));next.activeIds=(next.activeIds||[]).filter(id=>next.inventory.some(c=>c.id===id)).slice(0,13);return next;}
function showGame(){document.body.classList.remove("game-locked");$("mainMenu").classList.add("hidden");}
function showMainMenu(){document.body.classList.add("game-locked");$("mainMenu").classList.remove("hidden");$("loadGameButton").disabled=!localStorage.getItem("grandLineIdleSave");}
function renderLeaderboard(){const rows=JSON.parse(localStorage.getItem("grandLineIdleLeaderboard")||"[]");const specs=[["Most money","money","฿"],["Highest crew power","power",""],["Highest income / sec","income","฿"]];$("leaderboardTables").innerHTML="";specs.forEach(([title,key,prefix])=>{const box=document.createElement("div");box.className="leaderboard-list";const h=document.createElement("h3");h.textContent=title;box.append(h);const sorted=rows.slice().sort((a,b)=>b[key]-a[key]).slice(0,10);if(!sorted.length){const p=document.createElement("p");p.className="muted compact";p.textContent="No scores recorded yet. Start playing to appear here.";box.append(p);}sorted.forEach((r,i)=>{const line=document.createElement("p");line.className="leaderboard-line";const who=document.createElement("strong");who.textContent=`${i+1}. ${r.name}`;const score=document.createElement("span");score.textContent=`${prefix}${Number(r[key]).toLocaleString("en-GB")}`;line.append(who,score);box.append(line);});$("leaderboardTables").append(box);});}
const slots=()=>Math.min(13,3+state.slotLevel);
const storageCapacity=()=>50+state.storageLevel*10;
const incomeMult=()=>1+state.businessLevel*.5;
const eventInfo=()=>{const period=2*60*60*1000,windowMs=5*60*1000,now=Date.now(),cycle=Math.floor(now/period),elapsed=now-cycle*period;return elapsed<windowMs?{active:true,multiplier:cycle%2===0?2:5,remaining:windowMs-elapsed}:{active:false,multiplier:1,remaining:period-elapsed};};
const luck=()=> (1+state.luckLevel*.15+(state.permanentLuck||0))*eventInfo().multiplier;
const bossMult=()=>1;
const saleRate=()=>.25;
const income=()=>state.inventory.filter(c=>state.activeIds.includes(c.id)).reduce((sum,c)=>sum+c.base*incomeMult(),0);
const crewPower=()=>state.inventory.filter(c=>state.activeIds.includes(c.id)).reduce((sum,c)=>sum+(c.powerRating||1),0)*bossMult();
const costs={roll:()=>1000,luck:()=>Math.floor(500*Math.pow(2.15,state.luckLevel)),slot:()=>Math.floor(1000*Math.pow(2.35,state.slotLevel)),business:()=>Math.floor(750*Math.pow(1.9,state.businessLevel)),storage:()=>Math.floor(1000000*Math.pow(2.5,state.storageLevel))};
const questDefs=[{id:"rolls",title:"Recruit 3 crewmates",desc:"Roll 3 times today.",goal:3,reward:1200},{id:"battles",title:"Win 1 boss battle",desc:"Defeat any boss once.",goal:1,reward:1800},{id:"earned",title:"Earn 5,000 Berries",desc:"Generate 5,000 Berries from your crew.",goal:5000,reward:2500}];
function setUpgrade(id,cost){$(id).textContent=`Upgrade · ${fmt(cost)} ฿`;$(id).disabled=state.money<cost;}
function render(){
 $("money").textContent=fmt(state.money);$("playerNameDisplay").textContent=state.playerName||"Unnamed pirate";const ev=eventInfo();$("luckEvent").textContent=ev.active?`${ev.multiplier}× LUCK EVENT · ${Math.ceil(ev.remaining/1000)}s left`:`Next luck event in ${Math.ceil(ev.remaining/60000)}m`;$("income").textContent=fmt(income());$("luck").textContent=luck().toFixed(2)+"×";$("crewCount").textContent=`${state.activeIds.length} / ${slots()}`;$("ownedCount").textContent=`${fmt(state.inventory.length)} / ${storageCapacity()}`;
 $("rollCost").textContent=`${fmt(costs.roll())} ฿`;
 $("rollButton").disabled=state.money<costs.roll()||state.inventory.length>=storageCapacity();
 $("storageStatus").textContent=`Storage: ${state.inventory.length} / ${storageCapacity()} characters · No storage limit`;
 if(state.inventory.length>=storageCapacity())$("rollMessage").textContent="Storage is full. Sell a character or upgrade storage to roll again.";
 $("luckLevel").textContent=`Level ${state.luckLevel} · ${luck().toFixed(2)}× total luck`;$("slotLevel").textContent=`Level ${state.slotLevel} · ${slots()} / 13 earning slots`;
 $("businessLevel").textContent=`Level ${state.businessLevel} · ${(1+state.businessLevel*.5).toFixed(1)}× business income`;
 $("storageLevel").textContent=`Level ${state.storageLevel} · ${storageCapacity()} spaces`;
 setUpgrade("luckUpgrade",costs.luck());setUpgrade("slotUpgrade",costs.slot());$("slotUpgrade").disabled=state.money<costs.slot()||slots()>=13;$("slotUpgrade").textContent=slots()>=13?"Maximum earning crew reached":`Upgrade · ${fmt(costs.slot())} ฿`;setUpgrade("businessUpgrade",costs.business());
 $("storageUpgrade").textContent=`Upgrade · ${fmt(costs.storage())} ฿`;
 $("storageUpgrade").disabled=state.money<costs.storage();
 $("rebirthPerks").textContent=`Each rebirth permanently adds +0.10× base luck. Current permanent luck bonus: +${(state.permanentLuck||0).toFixed(2)}×.`;
 renderCollection();renderQuests();renderBosses();renderDaily();renderRebirth();
}
function renderCollection(){
 const q=$("searchInput").value.trim().toLowerCase(),r=$("filterSelect").value,s=$("sortSelect").value;
 let list=state.inventory.filter(c=>c.name.toLowerCase().includes(q)&&(r==="all"||c.rarity===r));
 if(s==="income")list.sort((a,b)=>b.base-a.base);if(s==="power")list.sort((a,b)=>(b.powerRating||0)-(a.powerRating||0));if(s==="name")list.sort((a,b)=>a.name.localeCompare(b.name));if(s==="newest")list.sort((a,b)=>b.id-a.id);
 $("collection").innerHTML="";$("emptyMessage").classList.toggle("hidden",list.length!==0);
 list.forEach(c=>{const active=state.activeIds.includes(c.id),card=document.createElement("article");card.className=`character-card${active?" active":""}`;card.style.setProperty("--portrait-a",colorFor(c.rarity));
 const top=document.createElement("div");top.className="character-top";const av=document.createElement("div");av.className="avatar";av.textContent=c.icon||"🏴‍☠️";const tag=document.createElement("span");tag.className=`rarity ${rarityClass(c.rarity)}`;tag.textContent=c.rarity;top.append(av,tag);
 const name=document.createElement("h3");name.textContent=c.name;const origin=document.createElement("small");origin.className="character-origin";origin.textContent=c.source||"TV anime";
 const power=document.createElement("p");power.className="character-power";power.textContent=`Power rating: ${fmt(c.powerRating||1)} / 100,000`;
 const earn=document.createElement("p");earn.className="earn";earn.textContent=`฿${fmt(c.base*incomeMult())} / second`;
 const btn=document.createElement("button");btn.textContent=active?"✓ Earning money · Remove":state.activeIds.length>=slots()?"Crew full · Remove someone":"＋ Add to earning crew";btn.disabled=!active&&state.activeIds.length>=slots();btn.onclick=()=>toggle(c.id);
 const sell=document.createElement("button");sell.className="sell-button";sell.textContent=`Sell · ฿${fmtMoney(saleValue(c))}`;sell.title=`Sell for ${Math.round(saleRate()*100)}% of this character's current per-second income`;sell.onclick=()=>sellCharacter(c.id);
 const selectLabel=document.createElement("label");selectLabel.className="multi-sell-choice";const check=document.createElement("input");check.type="checkbox";check.className="multi-sell-check";check.value=c.id;check.disabled=active;selectLabel.append(check,document.createTextNode(active?" Unequip to select for sale":" Select for multi-sell"));
 card.append(top,name,origin,power,earn,btn,sell,selectLabel);$("collection").append(card);});
}
function equipBest(){state.activeIds=state.inventory.slice().sort((a,b)=>(b.powerRating||0)-(a.powerRating||0)).slice(0,slots()).map(c=>c.id);save();render();}
function multiSell(){const ids=[...document.querySelectorAll(".multi-sell-check:checked")].map(x=>Number(x.value));if(!ids.length){$("rollMessage").textContent="Select one or more unequipped characters first.";return;}let payout=0;state.inventory=state.inventory.filter(c=>{if(ids.includes(c.id)){payout+=saleValue(c);return false;}return true;});state.activeIds=state.activeIds.filter(id=>!ids.includes(id));state.money+=payout;$("rollMessage").textContent=`Sold ${ids.length} characters for ฿${fmtMoney(payout)}.`;save();render();renderIndex();}
function rarityClass(r){return r.replace(/\s+/g,"-");}
function colorFor(r){return {Common:"#47627d",Rare:"#145e8c",Epic:"#653c91",Legendary:"#9a6a24",Secret:"#853c68",Mythical:"#176c64",Divine:"#286caa",Transcendent:"#8b55c7","Ultra Rare":"#c34bdb"}[r]||"#25364c";}
function saleValue(c){return c.base*incomeMult()*saleRate();}
function sellCharacter(id){const c=state.inventory.find(x=>x.id===id);if(!c)return;const payout=saleValue(c);state.money+=payout;state.inventory=state.inventory.filter(x=>x.id!==id);state.activeIds=state.activeIds.filter(x=>x!==id);$("rollMessage").textContent=`Sold ${c.name} for ฿${fmtMoney(payout)} (25% of its current per-second income).`;save();render();renderIndex();}
let indexFilter="all";
function renderIndexButtons(){const wrap=$("indexRarityButtons");wrap.innerHTML="";["all",...RARITIES].forEach(r=>{const b=document.createElement("button");b.type="button";b.className="index-filter-button"+(indexFilter===r?" selected":"");b.textContent=r==="all"?"All":r;b.onclick=()=>{indexFilter=r;renderIndexButtons();renderIndex();};wrap.append(b);});}
function renderIndex(){
 const found=new Set(state.inventory.map(c=>normaliseName(c.name)));const filter=indexFilter;const list=CHARACTERS.filter(c=>filter==="all"||c.rarity===filter).sort((a,b)=>RARITIES.indexOf(a.rarity)-RARITIES.indexOf(b.rarity)||(b.powerRating||0)-(a.powerRating||0));
 $("indexGrid").innerHTML="";$("discoveryCount").textContent=`${found.size.toLocaleString("en-GB")} / ${CHARACTERS.length.toLocaleString("en-GB")} discovered`;
 list.forEach(c=>{const known=found.has(normaliseName(c.name)),item=document.createElement("div");item.className="index-item"+(known?"":" unknown");const icon=document.createElement("span");icon.className="mini-avatar";icon.textContent=known?(c.icon||"🏴‍☠️"):"❔";const text=document.createElement("div"),name=document.createElement("strong"),rar=document.createElement("small");name.textContent=known?c.name:"Undiscovered";rar.className=`rarity ${rarityClass(c.rarity)}`;rar.textContent=`${c.rarity} · ${fmt(c.powerRating)} power`;text.append(name,rar);item.append(icon,text);$("indexGrid").append(item);});
}
function renderDaily(){const claimed=state.dailyClaimDay===dayKey();$("dailyClaim").disabled=claimed;$("dailyClaim").textContent=claimed?"✓ Claimed today":`Claim ${fmt(500+state.dailyStreak*250)} ฿`;$("streakText").textContent=`Streak: ${state.dailyStreak} day${state.dailyStreak===1?"":"s"}`;}
function renderQuests(){$("questDate").textContent=dayKey();$("questList").innerHTML="";questDefs.forEach(q=>{const progress=Math.min(q.goal,state.questProgress[q.id]||0),done=progress>=q.goal,claimed=state.questClaimed.includes(q.id),card=document.createElement("article");card.className="quest";const title=document.createElement("strong");title.textContent=q.title;const desc=document.createElement("p");desc.textContent=`${q.desc} Reward: ฿${fmt(q.reward)}`;const bar=document.createElement("div");bar.className="progress";const fill=document.createElement("span");fill.style.width=progress/q.goal*100+"%";bar.append(fill);const line=document.createElement("small");line.textContent=`${fmt(progress)} / ${fmt(q.goal)}`;line.style.color="#f1c36d";const btn=document.createElement("button");btn.textContent=claimed?"Claimed":done?"Claim reward":"In progress";btn.disabled=!done||claimed;btn.onclick=()=>{state.money+=q.reward;state.questClaimed.push(q.id);save();render();};card.append(title,desc,bar,line,document.createElement("br"),btn);$("questList").append(card);});}
function cooldownRemaining(id){return Math.max(0,(state.bossCooldowns[id]||0)-Date.now());}
function renderBosses(){$("bossGrid").innerHTML="";const power=crewPower();BOSSES.forEach(b=>{const card=document.createElement("article");card.className="boss-card";const icon=document.createElement("div");icon.className="boss-icon";icon.textContent=b.icon;const h=document.createElement("h3");h.textContent=b.name;const p=document.createElement("p");p.textContent=`Required crew power: ${fmt(b.power)} · Your crew: ${fmt(power)} · Reward: ฿${fmt(b.reward)}`;const btn=document.createElement("button");const remaining=cooldownRemaining(b.id);btn.textContent=remaining>0?`Resting · ${Math.ceil(remaining/1000)}s`:"Challenge boss";btn.disabled=state.activeIds.length===0||remaining>0;btn.onclick=()=>battle(b);card.append(icon,h,p,btn);$("bossGrid").append(card);});}
function renderRebirth(){const requirement=1000000*Math.pow(3,state.rebirths);$("rebirthBonus").textContent=`Permanent luck bonus: +${(state.permanentLuck||0).toFixed(2)}× · Rebirths: ${state.rebirths}`;$("rebirthRequirement").textContent=`Requirement: ${fmt(requirement)} ฿`;$("rebirthButton").disabled=state.money<requirement;$("rebirthButton").textContent=`Rebirth · ${fmt(requirement)} ฿`;}
function toggle(id){if(state.activeIds.includes(id))state.activeIds=state.activeIds.filter(x=>x!==id);else if(state.activeIds.length<slots()&&state.activeIds.length<13)state.activeIds.push(id);save();render();}
function showReveal(c){const panel=$("rollReveal");panel.className="roll-reveal show reveal-"+c.rarity.toLowerCase().replace(/\s+/g,"-");$("revealRarity").textContent=c.rarity;$("revealName").textContent=c.name;$("revealPower").textContent=`Power rating ${fmt(c.powerRating)} / 100,000`;$("revealIcon").textContent=c.icon||"🏴‍☠️";panel.setAttribute("aria-hidden","false");}
function hideReveal(){const panel=$("rollReveal");panel.className="roll-reveal";panel.setAttribute("aria-hidden","true");}
function roll(){const price=costs.roll();if(state.money<price||state.inventory.length>=storageCapacity())return;state.money-=price;
 const weights=RARITY_CONFIG.map(t=>t.weight*Math.pow(Math.min(10,luck()),RARITY_CONFIG.indexOf(t)*.35));const total=weights.reduce((a,b)=>a+b,0);let pick=Math.random()*total;let tier=RARITY_CONFIG[0];for(let i=0;i<weights.length;i++){pick-=weights[i];if(pick<=0){tier=RARITY_CONFIG[i];break;}}
 let pool=CHARACTERS.filter(c=>c.rarity===tier.name);if(!pool.length){const nearest=CHARACTERS.slice().sort((a,b)=>Math.abs(a.powerRating-(tier.min+tier.max)/2)-Math.abs(b.powerRating-(tier.min+tier.max)/2));pool=nearest.slice(0,Math.min(10,nearest.length));}
 const chosen=pool[Math.floor(Math.random()*pool.length)];const owned={...chosen,id:state.nextId++};state.inventory.push(owned);state.questProgress.rolls++;
 $("rollMessage").textContent=`✨ Recruited ${owned.name} (${owned.rarity})!`;if(["Divine","Transcendent","Ultra Rare"].includes(owned.rarity))showReveal(owned);save();render();renderIndex();}
function upgrade(type){const price=costs[type]();if(state.money<price)return;state.money-=price;if(type==="luck")state.luckLevel++;if(type==="slot")state.slotLevel++;if(type==="business")state.businessLevel++;save();render();}
function upgradeStorage(){if(state.money<costs.storage())return;state.money-=costs.storage();state.storageLevel++;save();render();}
function battle(b){if(cooldownRemaining(b.id)>0||state.activeIds.length===0)return;const power=crewPower(),trial=power*(.75+Math.random()*.5);if(trial>=b.power){state.money+=b.reward;state.questProgress.battles++;state.bossCooldowns[b.id]=Date.now()+5*60*1000;$("battleMessage").textContent=`🏆 Victory! ${b.name} defeated. ฿${fmt(b.reward)} earned. You can challenge this boss again in 5 minutes.`;}else{$("battleMessage").textContent=`Your crew power was not enough to defeat ${b.name}. Train your crew and try again; no cooldown was used.`;}save();render();}
function claimDaily(){const today=dayKey();if(state.dailyClaimDay===today)return;const yesterday=new Date(Date.now()-86400000).toLocaleDateString("en-CA");state.dailyStreak=state.dailyClaimDay===yesterday?state.dailyStreak+1:1;const reward=500+(state.dailyStreak-1)*250;state.money+=reward;state.dailyClaimDay=today;$("battleMessage").textContent=`🎁 Daily treasure claimed: ฿${fmt(reward)}!`;save();render();}
function rebirth(){const requirement=1000000*Math.pow(3,state.rebirths);if(state.money<requirement)return;const name=state.playerName,rebirths=state.rebirths+1,permanentLuck=(state.permanentLuck||0)+.10;state=fresh();state.playerName=name;state.rebirths=rebirths;state.permanentLuck=permanentLuck;$("rollMessage").textContent=`🌠 Rebirth ${state.rebirths}! Everything reset, including your characters. Permanent luck increased by 0.10×.`;save();render();renderIndex();renderDaily();renderQuests();}
function newDayReset(){if(state.questDay!==dayKey()){state.questDay=dayKey();state.questProgress={rolls:0,battles:0,earned:0};state.questClaimed=[];}}
// Main menu, portable save codes and browser-local leaderboard.
$("newGameButton").onclick=()=>{if(localStorage.getItem("grandLineIdleSave")&&!confirm("Start a completely new game? Your current browser save will be replaced. Export a save code first if you want to keep it."))return;state=fresh();localStorage.removeItem("grandLineIdlePlayerName");save();$("playerNameInput").value="";$("menuStatus").textContent="New adventure created.";showGame();render();renderIndex();};
$("loadGameButton").onclick=()=>{try{const raw=localStorage.getItem("grandLineIdleSave");if(!raw)throw new Error("No browser save was found.");const loaded=JSON.parse(raw);if(!Array.isArray(loaded.inventory))throw new Error("The browser save is invalid.");state={...fresh(),...loaded};$("playerNameInput").value=state.playerName||"";showGame();render();renderIndex();$("menuStatus").textContent="Browser save loaded.";}catch(e){$("menuStatus").textContent=e.message;}};
$("showSaveCodeButton").onclick=()=>$("saveCodePanel").classList.toggle("hidden");
$("loadCodeButton").onclick=()=>{try{state=parseSaveCode($("saveCodeInput").value);save();$("playerNameInput").value=state.playerName||"";showGame();render();renderIndex();$("menuStatus").textContent="Save code loaded successfully.";}catch(e){$("menuStatus").textContent=e.message||"Could not read that save code.";}};
$("saveGameButton").onclick=()=>{$("generatedSaveCode").value=makeSaveCode();$("saveCodeModal").classList.remove("hidden");save();};
$("closeSaveCode").onclick=()=>$("saveCodeModal").classList.add("hidden");
$("copySaveCodeButton").onclick=async()=>{try{await navigator.clipboard.writeText($("generatedSaveCode").value);$("copyStatus").textContent="Save code copied.";}catch{$("generatedSaveCode").select();$("copyStatus").textContent="Select the code and copy it manually.";}};
$("menuButton").onclick=()=>{renderLeaderboard();showMainMenu();};
$("menuLeaderboardButton").onclick=()=>{$("menuLeaderboard").classList.toggle("hidden");renderLeaderboard();};
$("savePlayerName").onclick=()=>{const n=$("playerNameInput").value.trim().slice(0,20);if(!n){$("playerStatus").textContent="Enter a name first.";return;}state.playerName=n;save();$("playerStatus").textContent="Player name saved on this browser.";render();};
$("equipBestButton").onclick=equipBest;$("multiSellButton").onclick=multiSell;
$("rollButton").onclick=roll;$("luckUpgrade").onclick=()=>upgrade("luck");$("slotUpgrade").onclick=()=>upgrade("slot");$("businessUpgrade").onclick=()=>upgrade("business");$("storageUpgrade").onclick=upgradeStorage;$("dailyClaim").onclick=claimDaily;$("rebirthButton").onclick=rebirth;$("revealClose").onclick=hideReveal;
["searchInput","filterSelect","sortSelect"].forEach(id=>$(id).addEventListener("input",renderCollection));renderIndexButtons();
$("playerNameInput").value=state.playerName||localStorage.getItem("grandLineIdlePlayerName")||"";if(!state.playerName&&$("playerNameInput").value){state.playerName=$("playerNameInput").value;}newDayReset();const away=Math.min(8*3600,Math.max(0,(Date.now()-(state.lastSeen||Date.now()))/1000));state.money+=income()*away;save();render();renderIndex();loadFullCatalogue();showMainMenu();renderLeaderboard();
setInterval(()=>{newDayReset();const earned=income();state.money+=earned;state.questProgress.earned=(state.questProgress.earned||0)+earned;render();renderBosses();save();},1000);
})();
