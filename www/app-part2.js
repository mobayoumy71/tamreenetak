// تمرينتك — views & features
let view="home", foodDate=todayStr(), trendPeriod="month", activeWorkout=null, restInt=null;
const $=id=>document.getElementById(id);
const Cap=()=>window.Capacitor&&window.Capacitor.Plugins?window.Capacitor.Plugins:{};
function modal(html){$("modal").innerHTML=`<div class="sheet">${html}</div>`;$("modal").classList.remove("hidden");$("modal").onclick=e=>{if(e.target.id==="modal")closeModal()}}
function closeModal(){$("modal").classList.add("hidden");$("modal").innerHTML=""}
function confirmBox(msg,fn){modal(`<h2>${esc(msg)}</h2><div class="row"><button class="btn danger" id="cfYes">${t("del")}</button><button class="btn ghost" onclick="closeModal()">${t("cancel")}</button></div>`);$("cfYes").onclick=()=>{closeModal();fn()}}

function render(){
  applyLang();document.body.classList.toggle("large",!!DB.settings.largeFont);document.body.classList.toggle("dark",DB.settings.theme==="dark");document.querySelector('meta[name="theme-color"]').content=DB.settings.theme==="dark"?"#05080d":"#f4f6f8";
  const app=$("app");app.classList.remove("hidden");
  if(!session)return renderAuth();
  loadDB();
  if(!DB.profile)return renderOnboarding();
  const nav=$("bottomnav");nav.classList.remove("hidden");
  nav.innerHTML=[["home","🏠"],["food","🍽️"],["workout","🏋️"],["trends","📈"],["more","⚙️"]].map(([v,ic])=>`<button class="${view===v?"active":""}" onclick="go('${v}')"><span class="ic" aria-hidden="true">${ic}</span><span class="nav-label">${t(v)}</span></button>`).join("");
  const tb=$("topbar");
  if(view==="home"){tb.classList.remove("hidden");$("view").classList.remove("noheader");
    tb.innerHTML=`<div class="logo">${LOGO_IMG}</div><div class="topbar-text"><h1>${t("app")}</h1><p>${esc(t("welcomeName").replace("{n}",session.name||""))}</p></div>`}
  else{tb.classList.add("hidden");$("view").classList.add("noheader")}
  ({home:renderHome,food:renderFood,workout:renderWorkout,trends:renderTrends,more:renderMore,assistant:renderAssistant,tdee:renderTdee}[view]||renderHome)();
}
function go(v){view=v;render();$("view").scrollTop=0}

// ---------- auth ----------
let authMode="login";
function renderAuth(){
  $("bottomnav").classList.add("hidden");$("topbar").classList.add("hidden");$("view").classList.add("noheader");
  $("view").innerHTML=`<div class="card" style="text-align:center"><div style="width:110px;height:110px;margin:auto">${LOGO_SVG}</div>
  <h2>${t("welcome")}</h2><p class="muted">${t("tagline")}</p>
  <div class="chips" style="justify-content:center">
    <button class="chip ${authMode==="login"?"on":""}" onclick="authMode='login';render()">${t("login")}</button>
    <button class="chip ${authMode==="signup"?"on":""}" onclick="authMode='signup';render()">${t("signup")}</button></div>
  ${authMode==="signup"?`<label>${t("name")}</label><input id="aName">`:""}
  <label>${t("email")}</label><input id="aEmail" type="email" dir="ltr">
  <label>${t("password")}</label><input id="aPass" type="password">
  <button class="btn" onclick="doAuth()">${authMode==="signup"?t("signup"):t("login")}</button>
  <p></p><button class="btn secondary" onclick="guestLogin()">${t("guest")}</button>
  <p class="muted small">${t("accountNote")}</p></div>`;
}
async function doAuth(){
  const email=($("aEmail").value||"").trim().toLowerCase(),pass=$("aPass").value||"";
  if(!email||!pass)return toast(t("fillAll"));
  const accs=loadAccounts();
  if(authMode==="signup"){
    const name=($("aName").value||"").trim();if(!name)return toast(t("fillAll"));
    if(accs.some(a=>a.email===email))return toast(t("emailUsed"));
    const salt=uid();const acc={id:uid(),name,email,salt,hash:await hashPass(pass,salt)};
    accs.push(acc);saveAccounts(accs);session={id:acc.id,name,email};
  }else{
    const acc=accs.find(a=>a.email===email);
    if(!acc||acc.hash!==await hashPass(pass,acc.salt))return toast(t("wrongPass"));
    session={id:acc.id,name:acc.name,email};
  }
  localStorage.setItem(SES_KEY,JSON.stringify(session));loadDB();scheduleNotifications();render();
}
function guestLogin(){session={id:"guest",name:t("guest"),email:""};localStorage.setItem(SES_KEY,JSON.stringify(session));loadDB();render()}
function logout(){cancelNotifications();session=null;localStorage.removeItem(SES_KEY);view="home";render()}

// ---------- onboarding ----------
let ob={step:0,goal:"lose",gender:"male",age:28,height:175,weight:80,activity:2,experience:"beginner",place:"gym",days:3,goalWeight:75};
function chipGroup(key,opts){return `<div class="chips">${opts.map(([v,l])=>`<button class="chip ${ob[key]===v?"on":""}" onclick="ob.${key}=${typeof v==="number"?v:`'${v}'`};render()">${l}</button>`).join("")}</div>`}
function renderOnboarding(){
  $("bottomnav").classList.add("hidden");$("topbar").classList.add("hidden");$("view").classList.add("noheader");
  const steps=[
   `<h2>${t("onboardTitle")}</h2><label>${t("goal")}</label>${chipGroup("goal",[["lose","🔥 "+t("lose")],["gain","💪 "+t("gain")],["maintain","⚖️ "+t("maintain")]])}
    <label>${t("gender")}</label>${chipGroup("gender",[["male",t("male")],["female",t("female")]])}
    <div class="grid2"><div><label>${t("age")}</label><input id="obAge" type="number" value="${ob.age}"></div>
    <div><label>${t("height")}</label><input id="obHeight" type="number" value="${ob.height}"></div>
    <div><label>${t("weight")}</label><input id="obWeight" type="number" value="${ob.weight}"></div>
    <div><label>${t("goalWeight")}</label><input id="obGoalW" type="number" value="${ob.goalWeight}"></div></div>`,
   `<h2>${t("activity")}</h2>${chipGroup("activity",[[0,t("act1")],[1,t("act2")],[2,t("act3")],[3,t("act4")],[4,t("act5")]])}
    <label>${t("experience")}</label>${chipGroup("experience",[["beginner",t("beginner")],["intermediate",t("intermediate")],["advanced",t("advanced")]])}
    <label>${t("place")}</label>${chipGroup("place",[["gym","🏋️ "+t("gym")],["home","🏠 "+t("homePlace")]])}
    <label>${t("daysWeek")}</label>${chipGroup("days",[[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"]])}`,
   (()=>{const c=calcTargets(ob);return `<h2>${t("yourPlan")}</h2>
    <div class="grid2"><div class="stat"><b>${c.target}</b>${t("kcal")} / ${t("day")}</div>
    <div class="stat"><b>${c.protein}g</b>${t("protein")}</div>
    <div class="stat"><b>${c.carbs}g</b>${t("carbs")}</div>
    <div class="stat"><b>${c.fat}g</b>${t("fat")}</div></div>
    <p class="muted">TDEE ≈ ${c.tdee} ${t("kcal")} · ${t("water")}: ${c.waterGlasses} ${t("glasses")}</p>
    <div class="warn small">${t("disclaimerText")}</div>`})()
  ];
  $("view").innerHTML=`<div class="card">${steps[ob.step]}
   <div class="row">${ob.step>0?`<button class="btn ghost" onclick="ob.step--;render()">${t("back")}</button>`:""}
   <button class="btn" onclick="obNext()">${ob.step===2?t("finish"):t("next")}</button></div></div>`;
}
function obNext(){
  if(ob.step===0){ob.age=num($("obAge").value)||28;ob.height=num($("obHeight").value)||175;ob.weight=num($("obWeight").value)||80;ob.goalWeight=num($("obGoalW").value)||ob.weight}
  if(ob.step<2){ob.step++;return render()}
  DB.profile={...ob};DB.weights=[{id:uid(),date:todayStr(),weight:ob.weight}];
  const plans=window.PLANS||[];
  DB.planId=ob.place==="home"?(plans.find(p=>p.id.includes("home"))||{}).id:ob.days>=5?(plans.find(p=>p.id.includes("push"))||{}).id:ob.days===4?(plans.find(p=>p.id.includes("upper"))||{}).id:(plans.find(p=>p.id.includes("full"))||{}).id;
  saveDB();scheduleNotifications();view="home";render();toast(t("saved"));
}

// ---------- home ----------
function targets(){return calcTargets(DB.profile)}
function renderHome(){
  const c=targets(),tot=dayTotals(todayStr()),left=c.target-Math.round(tot.kcal);
  const pct=Math.min(100,tot.kcal/c.target*100),circ=2*Math.PI*56;
  const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
  const dow=new Date().getDay();const planDay=plan?plan.days[DB.workouts.filter(w=>w.planId===DB.planId).length%plan.days.length]:null;
  const wSorted=[...DB.weights].sort((a,b)=>a.date.localeCompare(b.date));
  const water=DB.water[todayStr()]||0;
  $("view").innerHTML=`
  <div class="card"><div class="ringwrap">
    <div class="ring"><svg width="132" height="132"><circle cx="66" cy="66" r="56" fill="none" stroke="rgba(0,87,217,.14)" stroke-width="13"/>
    <circle cx="66" cy="66" r="56" fill="none" stroke="#0057d9" stroke-width="13" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ*(1-pct/100)}"/></svg>
    <div class="center"><b class="big">${left}</b><span class="muted small">${t("remaining")} ${t("kcal")}</span></div></div>
    <div style="flex:1"><b>${Math.round(tot.kcal)}</b> ${t("of")} ${c.target} ${t("kcal")}
      ${[["protein",tot.protein,c.protein],["carbs",tot.carbs,c.carbs],["fat",tot.fat,c.fat]].map(([k,v,g])=>`
      <div class="small" style="margin-top:8px">${t(k)}: ${Math.round(v)} / ${g}g</div><div class="bar ${k}"><i style="width:${Math.min(100,v/g*100)}%"></i></div>`).join("")}
    </div></div>
    <div class="row"><button class="btn" onclick="go('food')">🍽️ ${t("addFood")}</button>
    <button class="btn secondary" onclick="photoFlow()">📸 ${t("photoFood")}</button></div>
  </div>
  <div class="card"><h3>🏋️ ${t("todayWorkout")}</h3>
    ${planDay?`<p><b>${esc(planDay.titleAr)}</b> · ${planDay.exercises.length} ${t("exercises")}</p>
    <button class="btn" onclick="startPlanDay()">${t("startWorkout")}</button>`:`<p class="muted">${t("noWorkoutToday")}</p>
    <button class="btn secondary" onclick="go('workout')">${t("choosePlan")}</button>`}
  </div>
  <div class="grid2">
    <div class="card"><h3>💧 ${t("water")}</h3><div class="big">${water}<span class="muted" style="font-size:16px"> / ${c.waterGlasses}</span></div>
      <div class="bar water"><i style="width:${Math.min(100,water/c.waterGlasses*100)}%"></i></div>
      <div class="row"><button class="btn ghost small" onclick="addWater(-1)">−</button><button class="btn small" onclick="addWater(1)">+ 🥛</button></div></div>
    <div class="card"><h3>⚖️ ${t("weightTrend")}</h3>
      ${wSorted.length?`<div class="big">${fmtW(wSorted[wSorted.length-1].weight)}</div><p class="muted small">${t("goalWeight")}: ${DB.profile.goalWeight} kg</p>`:`<p class="muted">${t("emptyWeight")}</p>`}
      <button class="btn ghost small" onclick="weightModal()">${t("logWeight")}</button></div>
  </div>
  <div class="card"><div class="row"><div class="stat"><b>🔥 ${streakDays()}</b>${t("streak")}</div>
  <div class="stat"><b>${DB.workouts.length}</b>${t("workout")}</div>
  <div class="stat"><b>${Math.round(tot.protein)}g</b>${t("protein")}</div></div>
  ${DB.settings.ramadan?`<div class="ok small">🌙 ${t("ramadanNote")}</div>`:""}</div>
  <div class="card"><div class="row"><div style="width:58px;height:58px" class="shrink">${HUDHUD_SVG}</div>
  <div class="grow"><b>${assistantName()} 🪶</b><div class="muted small">${lang==="ar"?"إيه آكل دلوقتي؟ أتمرن إيه النهاردة؟":"What to eat? Today's workout?"}</div></div>
  <button class="btn small shrink" onclick="view='assistant';render()">${lang==="ar"?"اسأله":"Ask"}</button></div></div>`;
}
function addWater(d){DB.water[todayStr()]=Math.max(0,(DB.water[todayStr()]||0)+d);saveDB();render()}

// ---------- food ----------
function foodName(f){return lang==="ar"||lang==="ur"?f[0]:f[1]}
function renderFood(){
  const tot=dayTotals(foodDate),c=targets();
  const recent=[...new Set(DB.foods.slice(-30).reverse().map(f=>f.nameEn))].slice(0,8);
  $("view").innerHTML=`<h2>🍽️ ${t("food")} — ${foodDate===todayStr()?t("today"):foodDate}</h2>
  <div class="row"><button class="btn ghost small" onclick="foodDate=shiftDate(foodDate,-1);render()">‹</button>
  <input type="date" value="${foodDate}" onchange="foodDate=this.value;render()" style="margin:0">
  <button class="btn ghost small" onclick="foodDate=shiftDate(foodDate,1);render()">›</button></div>
  <div class="card"><b>${Math.round(tot.kcal)}</b> / ${c.target} ${t("kcal")} · ${t("protein")} ${Math.round(tot.protein)}/${c.protein}g
  <div class="bar"><i style="width:${Math.min(100,tot.kcal/c.target*100)}%"></i></div>
  <div class="row"><button class="btn" onclick="photoFlow()">📸 ${t("photoFood")}</button>
  <button class="btn secondary" onclick="quickParseModal()">🎙️ ${lang==="ar"?"اكتب أكلك":"Quick add"}</button></div>
  <p></p><div class="row"><button class="btn ghost small" onclick="copyYesterday()">📋 ${t("copyYesterday")}</button>
  <button class="btn ghost small" onclick="barcodeModal()">🔢 ${t("barcode")}</button>
  <button class="btn ghost small" onclick="customFoodModal()">➕ ${t("customFood")}</button></div></div>
  ${recent.length?`<div class="card"><h3>⚡ ${t("recent")}</h3><div class="chips">${recent.map(n=>{const f=foodByName(n);return f?`<button class="chip" onclick="addFoodModal('${esc(f[1])}','lunch')">${esc(foodName(f))}</button>`:""}).join("")}</div></div>`:""}
  ${DB.favorites.length?`<div class="card"><h3>⭐ ${t("favorites")}</h3><div class="chips">${DB.favorites.map(n=>{const f=foodByName(n);return f?`<button class="chip" onclick="addFoodModal('${esc(f[1])}','lunch')">${esc(foodName(f))}</button>`:""}).join("")}</div></div>`:""}
  <div class="card"><input id="foodSearch" placeholder="🔍 ${t("searchFood")}" oninput="foodSearchResults(this.value)">
  <div id="foodResults"></div>
  <button class="btn ghost small" onclick="globalSearch()">🌍 ${t("searchGlobal")}</button><div id="globalResults"></div></div>
  ${mealNames().map(m=>{const items=dayFoods(foodDate).filter(f=>f.meal===m);const mt=items.reduce((a,f)=>a+f.kcal,0);
    return `<div class="card"><div class="row"><h3 style="flex:1">${t(m)} · ${Math.round(mt)} ${t("kcal")}</h3>
    <button class="iconbtn shrink" onclick="addFoodModal(null,'${m}')">＋</button></div>
    ${items.length?items.map(f=>`<div class="listitem">${f.photo?`<img src="${f.photo}" style="width:46px;height:46px;border-radius:10px;object-fit:cover">`:""}
      <div class="grow"><b>${esc(f.name)}</b><div class="muted small">${f.grams}g · ${Math.round(f.kcal)} ${t("kcal")} · P${Math.round(f.protein)} C${Math.round(f.carbs)} F${Math.round(f.fat)}</div></div>
      <button class="iconbtn" onclick="editFoodEntry('${f.id}')">✏️</button>
      <button class="iconbtn" onclick="delFoodEntry('${f.id}')">🗑️</button></div>`).join("")
    :`<div class="empty"><span class="ic">🍽️</span>${t("emptyFood")}</div>`}
    ${items.length?`<button class="btn ghost small" onclick="saveMealAsRepeat('${m}')">💾 ${t("saveMeal")}</button>`:""}</div>`}).join("")}
  ${DB.savedMeals.length?`<div class="card"><h3>🍱 ${t("savedMeal")}</h3>${DB.savedMeals.map((m,i)=>`<div class="listitem"><div class="grow"><b>${esc(m.name)}</b><div class="muted small">${m.items.length} · ${Math.round(m.items.reduce((a,f)=>a+f.kcal,0))} ${t("kcal")}</div></div>
  <button class="btn small shrink" onclick="applySavedMeal(${i})">${t("add")}</button>
  <button class="iconbtn" onclick="DB.savedMeals.splice(${i},1);saveDB();render()">🗑️</button></div>`).join("")}</div>`:""}`;
}
function shiftDate(ds,d){const x=new Date(ds);x.setDate(x.getDate()+d);return todayStr(x)}
function foodSearchResults(q){
  const res=searchFoods(q);
  $("foodResults").innerHTML=res.map(f=>`<div class="listitem"><div class="grow"><b>${esc(foodName(f))}</b>
   <div class="muted small">${f[2]} ${t("kcal")} ${t("per100")} · ${esc(f[7])} (${f[6]}g)</div></div>
   <button class="iconbtn" onclick="toggleFav('${esc(f[1])}')">${DB.favorites.includes(f[1])?"⭐":"☆"}</button>
   <button class="btn small shrink" onclick="addFoodModal('${esc(f[1])}','lunch')">${t("add")}</button></div>`).join("")||(q?`<p class="muted">${t("notFound")}</p>`:"");
}
function toggleFav(n){DB.favorites=DB.favorites.includes(n)?DB.favorites.filter(x=>x!==n):[...DB.favorites,n];saveDB();render()}
function addFoodModal(nameEn,meal,preset){
  const f=preset||foodByName(nameEn);
  if(!f){modal(`<h2>${t("addFood")}</h2><input placeholder="🔍 ${t("searchFood")}" oninput="foodSearchResults2(this.value,'${meal}')"><div id="fs2"></div>`);return}
  const remembered=(DB.portionMemory||{})[f[1]];
  const grams=remembered||f[6]||100;
  modal(`<h2>${esc(foodName(f))}</h2>
  <p class="muted">${f[2]} ${t("kcal")} ${t("per100")} · P${f[3]} C${f[4]} F${f[5]} · ${esc(f[7]||"")}</p>
  <label>${t("grams")} <span class="muted small">(✋ ${lang==="ar"?"كف إيدك ≈ 100-150g لحم، قبضة ≈ كوب نشويات، إبهام ≈ ملعقة دهون":"palm≈100-150g meat, fist≈1 cup carbs, thumb≈1 tbsp fat"})</span></label>
  <input id="afGrams" type="range" min="10" max="800" step="5" value="${grams}" oninput="afCalc(${f[2]},${f[3]},${f[4]},${f[5]})">
  <div class="row"><input id="afGramsNum" type="number" value="${grams}" oninput="$('afGrams').value=this.value;afCalc(${f[2]},${f[3]},${f[4]},${f[5]})">
  <select id="afMeal">${mealNames().map(m=>`<option value="${m}" ${m===meal?"selected":""}>${t(m)}</option>`).join("")}</select></div>
  <div id="afOut" class="ok"></div>
  <button class="btn" onclick="confirmAddFood('${esc(f[1])}')">${t("save")}</button>`);
  afCalc(f[2],f[3],f[4],f[5]);
}
function foodSearchResults2(q,meal){$("fs2").innerHTML=searchFoods(q).map(f=>`<div class="listitem"><div class="grow"><b>${esc(foodName(f))}</b><div class="muted small">${f[2]} ${t("kcal")} ${t("per100")}</div></div><button class="btn small shrink" onclick="addFoodModal('${esc(f[1])}','${meal}')">${t("add")}</button></div>`).join("")}
function afCalc(k,p,c,fa){const g=num($("afGrams").value);$("afGramsNum").value=g;
  $("afOut").innerHTML=`<b>${Math.round(k*g/100)} ${t("kcal")}</b> · ${t("protein")} ${(p*g/100).toFixed(1)}g · ${t("carbs")} ${(c*g/100).toFixed(1)}g · ${t("fat")} ${(fa*g/100).toFixed(1)}g`}
function confirmAddFood(nameEn){
  const f=foodByName(nameEn)||DB.customFoods.find(x=>x[1]===nameEn);const g=num($("afGramsNum").value)||100;
  DB.portionMemory=DB.portionMemory||{};DB.portionMemory[nameEn]=g;
  DB.foods.push({id:uid(),date:foodDate,meal:$("afMeal").value,name:foodName(f),nameEn:f[1],grams:g,
    kcal:f[2]*g/100,protein:f[3]*g/100,carbs:f[4]*g/100,fat:f[5]*g/100});
  saveDB();closeModal();view="food";render();toast(t("saved"));
}
function editFoodEntry(id){
  const f=DB.foods.find(x=>x.id===id);if(!f)return;
  modal(`<h2>${t("edit")} — ${esc(f.name)}</h2><label>${t("grams")}</label>
  <input id="efGrams" type="number" value="${f.grams}">
  <label>${t("calories")}</label><input id="efKcal" type="number" value="${Math.round(f.kcal)}">
  <select id="efMeal">${mealNames().map(m=>`<option value="${m}" ${m===f.meal?"selected":""}>${t(m)}</option>`).join("")}</select>
  <button class="btn" onclick="saveFoodEntry('${id}')">${t("save")}</button>`);
}
function saveFoodEntry(id){const f=DB.foods.find(x=>x.id===id);const g=num($("efGrams").value)||f.grams;
  const ratio=g/f.grams;f.grams=g;f.kcal=num($("efKcal").value)||f.kcal*ratio;f.protein*=ratio;f.carbs*=ratio;f.fat*=ratio;f.meal=$("efMeal").value;
  saveDB();closeModal();render();toast(t("saved"))}
function delFoodEntry(id){confirmBox(t("del")+"?",()=>{DB.foods=DB.foods.filter(f=>f.id!==id);saveDB();render()})}
function copyYesterday(){const y=shiftDate(foodDate,-1);const items=dayFoods(y);
  if(!items.length)return toast(t("emptyFood"));
  items.forEach(f=>DB.foods.push({...f,id:uid(),date:foodDate}));saveDB();render();toast(t("saved"))}
function saveMealAsRepeat(m){const items=dayFoods(foodDate).filter(f=>f.meal===m);
  DB.savedMeals.push({name:t(m)+" "+foodDate,items:items.map(f=>({...f}))});saveDB();render();toast(t("saved"))}
function applySavedMeal(i){DB.savedMeals[i].items.forEach(f=>DB.foods.push({...f,id:uid(),date:foodDate}));saveDB();render();toast(t("saved"))}
function customFoodModal(editIdx){
  const f=editIdx!=null?DB.customFoods[editIdx]:null;
  modal(`<h2>${t("customFood")}</h2>
  <label>${t("name")} (عربي)</label><input id="cfAr" value="${f?esc(f[0]):""}">
  <label>Name (EN)</label><input id="cfEn" value="${f?esc(f[1]):""}">
  <div class="grid2"><div><label>${t("kcal")} ${t("per100")}</label><input id="cfK" type="number" value="${f?f[2]:""}"></div>
  <div><label>${t("protein")} g</label><input id="cfP" type="number" value="${f?f[3]:""}"></div>
  <div><label>${t("carbs")} g</label><input id="cfC" type="number" value="${f?f[4]:""}"></div>
  <div><label>${t("fat")} g</label><input id="cfF" type="number" value="${f?f[5]:""}"></div></div>
  <button class="btn" onclick="saveCustomFood(${editIdx==null?"null":editIdx})">${t("save")}</button>
  ${DB.customFoods.length?`<h3>${t("customFood")}</h3>`+DB.customFoods.map((x,i)=>`<div class="listitem"><div class="grow"><b>${esc(foodName(x))}</b> <span class="muted small">${x[2]} ${t("kcal")}</span></div>
  <button class="iconbtn" onclick="customFoodModal(${i})">✏️</button><button class="iconbtn" onclick="DB.customFoods.splice(${i},1);saveDB();customFoodModal()">🗑️</button></div>`).join(""):""}`);
}
function saveCustomFood(idx){
  const item=[$("cfAr").value||$("cfEn").value,$("cfEn").value||$("cfAr").value,num($("cfK").value),num($("cfP").value),num($("cfC").value),num($("cfF").value),100,"100g","خاص",""];
  if(idx==null)DB.customFoods.push(item);else DB.customFoods[idx]=item;
  saveDB();closeModal();render();toast(t("saved"));
}
function barcodeModal(){
  modal(`<h2>🔢 ${t("barcode")}</h2><p class="muted small">Open Food Facts — ${lang==="ar"?"مجاني، بيحتاج نت للبحث بس":"free, needs internet for lookup only"}</p>
  <input id="bcCode" inputmode="numeric" placeholder="${t("barcodePh")}">
  <button class="btn" onclick="barcodeLookup()">${t("lookup")}</button><div id="bcOut"></div>`);
}
async function barcodeLookup(){
  const code=$("bcCode").value.trim();if(!code)return;
  $("bcOut").innerHTML=`<p class="muted">⏳…</p>`;
  try{
    const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
    const d=await r.json();
    if(d.status!==1)throw 0;
    const p=d.product,n=p.nutriments||{};
    const item=[p.product_name_ar||p.product_name||code,p.product_name||code,Math.round(n["energy-kcal_100g"]||0),n.proteins_100g||0,n.carbohydrates_100g||0,n.fat_100g||0,100,"100g","باركود",code];
    DB.customFoods.push(item);saveDB();
    $("bcOut").innerHTML=`<div class="ok"><b>${esc(item[0])}</b> — ${item[2]} ${t("kcal")} ${t("per100")}</div>
    <button class="btn" onclick="closeModal();addFoodModal('${esc(item[1])}','lunch')">${t("add")}</button>`;
  }catch(e){$("bcOut").innerHTML=`<div class="warn">${t("notFound")}</div>`}
}
async function globalSearch(){
  const q=($("foodSearch").value||"").trim();if(!q)return toast(t("searchFood"));
  $("globalResults").innerHTML=`<p class="muted">⏳…</p>`;
  let html="";
  try{const r=await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&json=1&page_size=8&fields=product_name,product_name_ar,nutriments`);
    const d=await r.json();
    html+=(d.products||[]).filter(p=>p.nutriments&&p.nutriments["energy-kcal_100g"]).map(p=>{
      const item=[p.product_name_ar||p.product_name,p.product_name,Math.round(p.nutriments["energy-kcal_100g"]),p.nutriments.proteins_100g||0,p.nutriments.carbohydrates_100g||0,p.nutriments.fat_100g||0,100,"100g","عالمي",""];
      return `<div class="listitem"><div class="grow"><b>${esc(item[0])}</b><div class="muted small">${item[2]} ${t("kcal")} ${t("per100")}</div></div>
      <button class="btn small shrink" onclick='addGlobalFood(${JSON.stringify(item).replace(/'/g,"&#39;")})'>${t("add")}</button></div>`}).join("");
  }catch(e){}
  try{const key=DB.settings.usdaKey||"DEMO_KEY";
    const r=await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${key}&pageSize=5&query=${encodeURIComponent(q)}`);
    const d=await r.json();
    html+=(d.foods||[]).map(f=>{const get=n=>{const x=(f.foodNutrients||[]).find(y=>y.nutrientName&&y.nutrientName.includes(n));return x?x.value:0};
      const item=[f.description,f.description,Math.round(get("Energy")),get("Protein"),get("Carbohydrate"),get("Total lipid"),100,"100g","USDA",""];
      return `<div class="listitem"><div class="grow"><b>${esc(item[0])}</b><div class="muted small">USDA · ${item[2]} ${t("kcal")} ${t("per100")}</div></div>
      <button class="btn small shrink" onclick='addGlobalFood(${JSON.stringify(item).replace(/'/g,"&#39;")})'>${t("add")}</button></div>`}).join("");
  }catch(e){}
  $("globalResults").innerHTML=html||`<p class="muted">${t("notFound")}</p>`;
}
function addGlobalFood(item){if(!DB.customFoods.some(f=>f[1]===item[1]))DB.customFoods.push(item);saveDB();addFoodModal(item[1],"lunch")}
// quick text parse: «اكلت رغيف وبيضتين» / "2 eggs and rice"
function quickParseModal(){
  modal(`<h2>🎙️ ${lang==="ar"?"اكتب أكلك بسرعة":"Quick add"}</h2>
  <p class="muted small">${lang==="ar"?"مثال: اكلت رغيف بلدي وبيضتين وكوباية شاي":"Example: 2 eggs and rice and yogurt"}</p>
  <textarea id="qpText" rows="3"></textarea>
  <button class="btn" onclick="quickParse()">${t("add")}</button><div id="qpOut"></div>`);
}
const NUMWORDS={"واحد":1,"واحدة":1,"اتنين":2,"اثنين":2,"بيضتين":2,"تلاتة":3,"ثلاثة":3,"اربعة":4,"أربعة":4,"خمسة":5,"نص":0.5,"نصف":0.5,"ربع":0.25,"one":1,"two":2,"three":3,"four":4,"five":5,"half":0.5};
function quickParse(){
  const text=norm($("qpText").value);const found=[];
  const sorted=[...allFoods()].sort((a,b)=>b[0].length-a[0].length);
  let rest=" "+text+" ";
  for(const f of sorted){
    const names=[norm(f[0]),norm(f[1]),...(f[9]||"").split(" ").map(norm)].filter(x=>x.length>2);
    for(const n of names){
      const idx=rest.indexOf(n);
      if(idx>=0){
        const before=rest.slice(Math.max(0,idx-14),idx);
        let qty=1;const m=before.match(/(\d+(?:\.\d+)?)\s*$/);if(m)qty=parseFloat(m[1]);
        else for(const w in NUMWORDS)if(before.includes(norm(w)))qty=NUMWORDS[w];
        if(text.includes("بيضتين")&&norm(f[0]).includes("بيض"))qty=2;
        found.push({f,qty});rest=rest.replace(n," ".repeat(n.length));break;
      }
    }
    if(found.length>=8)break;
  }
  if(!found.length){$("qpOut").innerHTML=`<div class="warn">${t("notFound")}</div>`;return}
  window._qp=found;
  $("qpOut").innerHTML=found.map((x,i)=>`<div class="listitem"><div class="grow"><b>${esc(foodName(x.f))}</b>
    <div class="muted small">${x.qty} × ${esc(x.f[7])} (${x.f[6]}g) = ${Math.round(x.f[2]*x.f[6]*x.qty/100)} ${t("kcal")}</div></div>
    <input type="number" step="0.5" value="${x.qty}" style="width:76px;margin:0" onchange="window._qp[${i}].qty=num(this.value)"></div>`).join("")
    +`<select id="qpMeal">${mealNames().map(m=>`<option value="${m}">${t(m)}</option>`).join("")}</select>
    <button class="btn" onclick="confirmQuickParse()">${t("save")}</button>`;
}
function confirmQuickParse(){
  window._qp.forEach(x=>{const g=x.f[6]*x.qty;DB.foods.push({id:uid(),date:foodDate,meal:$("qpMeal").value,name:foodName(x.f),nameEn:x.f[1],grams:g,kcal:x.f[2]*g/100,protein:x.f[3]*g/100,carbs:x.f[4]*g/100,fat:x.f[5]*g/100})});
  saveDB();closeModal();view="food";render();toast(t("saved"));
}

// ---------- on-device food photo recognition ----------
let ortSession=null, exImages=null;
async function loadExImages(){if(exImages)return exImages;try{exImages=await(await fetch("exercise-images.json")).json()}catch(e){exImages={}}return exImages}
async function photoFlow(){
  modal(`<h2>📸 ${t("photoFood")}</h2><p class="muted small">${t("photoNote")}</p>
  <div class="warn small">${lang==="ar"?"النموذج جوه التطبيق وبيشتغل أوفلاين من غير أي حساب أو مفتاح. بيتعرف على 101 طبق عالمي، والأكلات المصرية/المحلية هتلاقي أقرب اقتراح + بحث سريع في قاعدة الأكل الكاملة.":"The model runs inside the app, offline, no account or key. It recognizes 101 global dishes; local dishes get nearest suggestions + quick search of the full database."}</div>
  <button class="btn" onclick="takePhoto('camera')">📷 ${lang==="ar"?"صوّر دلوقتي":"Take photo"}</button><p></p>
  <button class="btn secondary" onclick="takePhoto('gallery')">🖼️ ${lang==="ar"?"من المعرض":"From gallery"}</button>
  <input type="file" id="photoFile" accept="image/*" class="hidden" onchange="photoFileChosen(this)">
  <div id="photoOut"></div>`);
}
/* Food-photo pipeline notes (Android WebView):
   - All runtime/model URLs MUST be absolute (built from location.href).
     A relative wasmPaths like "./vendor/" makes onnxruntime-web dynamically
     import "./vendor/ort-wasm-simd-threaded.mjs" relative to its own bundle
     in /vendor/, i.e. /vendor/vendor/... -> 404, so the model never loaded.
   - numThreads=1 + proxy=false: the threaded wasm build then runs
     single-threaded on the main thread, with no SharedArrayBuffer /
     cross-origin-isolation (COOP/COEP) requirement and no proxy worker. */
let ortSessionPromise=null;
const photoMsg=(ar,en)=>lang==="ar"?ar:en;
function photoStageError(stage,e){const err=e instanceof Error?e:new Error(String(e&&e.message||e));err.photoStage=stage;return err}
function withPhotoTimeout(p,ms,stage){
  return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(photoStageError("timeout",
    new Error(stage+" timed out after "+Math.round(ms/1000)+"s"))),ms))]);
}
function photoErrorHtml(msg,detail,showRetry){
  return `<div class="warn">${esc(msg)}${detail?`<div class="small" dir="ltr" style="opacity:.75;word-break:break-word">${esc(detail)}</div>`:""}</div>
  ${showRetry?`<button class="btn" onclick="analyzePhoto(window._lastPhoto)">🔁 ${photoMsg("حاول تاني","Retry analysis")}</button>`:""}
  <button class="btn secondary" style="margin-top:10px" onclick="takePhoto('gallery')">🖼️ ${photoMsg("اختار صورة من المعرض","Pick from gallery")}</button>
  <p class="muted small">${photoMsg("أو اختار الأصناف يدويًا:","Or tag the items manually:")}</p>
  <input placeholder="🔍 ${t("searchFood")}" oninput="foodSearchResults2(this.value,'lunch')"><div id="fs2"></div>`;
}
async function ensureFoodModel(onStage){
  if(ortSession)return ortSession;
  if(!ortSessionPromise){
    ortSessionPromise=(async()=>{
      const base=new URL(".",location.href).href; // https://localhost/ in Capacitor
      if(!window.ort){
        if(onStage)onStage("runtime");
        let m;
        try{m=await import(new URL("vendor/ort.wasm.bundle.min.mjs",base).href)}
        catch(e){throw photoStageError("runtime",e)}
        m.env.wasm.wasmPaths=new URL("vendor/",base).href;
        m.env.wasm.numThreads=1;
        m.env.wasm.proxy=false;
        window.ort=m;
      }
      if(onStage)onStage("model");
      let sess;
      try{sess=await window.ort.InferenceSession.create(new URL("model/food101.onnx",base).href,
        {executionProviders:["wasm"],graphOptimizationLevel:"all"})}
      catch(e){throw photoStageError("model",e)}
      ortSession=sess;
      return sess;
    })();
    // A real load failure must not brick later retries; a timeout race below
    // does not clear this, so retrying awaits the same in-flight load.
    ortSessionPromise.catch(()=>{ortSessionPromise=null});
  }
  return withPhotoTimeout(ortSessionPromise,90000,"model load");
}
async function takePhoto(src){
  // Warm the model up while the camera/gallery is open (errors surface later,
  // in analyzePhoto, with a proper message + retry).
  ensureFoodModel().catch(e=>console.warn("[food-photo] model warm-up failed",e));
  const Cam=Cap().Camera;
  if(!Cam){const f=$("photoFile");if(f)f.click();return}
  try{
    // Enum values of @capacitor/camera v7: resultType "dataUrl",
    // source "CAMERA" | "PHOTOS". width/height cap the returned JPEG so a
    // full-size gallery photo never lands in memory/localStorage as-is.
    const img=await Cam.getPhoto({quality:80,width:900,height:900,correctOrientation:true,
      allowEditing:false,saveToGallery:false,resultType:"dataUrl",
      source:src==="camera"?"CAMERA":"PHOTOS"});
    if(!img||!img.dataUrl)throw new Error("camera returned no image data");
    return analyzePhoto(img.dataUrl);
  }catch(e){
    console.error("[food-photo] getPhoto failed",e);
    const out=$("photoOut");if(!out)return;
    const m=String(e&&e.message||e);
    if(/cancel/i.test(m)){out.innerHTML=`<p class="muted small" style="text-align:center">${photoMsg("اتلغت الصورة، جرّب تاني لما تكون جاهز 📸","Photo cancelled — try again when ready 📸")}</p>`;return}
    const denied=/denied|permission/i.test(m);
    out.innerHTML=photoErrorHtml(denied
      ?photoMsg("إذن الكاميرا/الصور اترفض. فعّله من إعدادات التطبيق في الموبايل (الأذونات ← الكاميرا والصور) وبعدين حاول تاني، أو اختار صورة من المعرض:",
                "Camera/photos permission was denied. Enable it in the phone's app settings (Permissions → Camera & Photos), then retry — or pick from the gallery:")
      :photoMsg("معرفناش نفتح الكاميرا/المعرض. حاول تاني أو اختار صورة من المعرض:",
                "Could not open the camera/gallery. Retry, or pick a photo from the gallery:"),
      m,false);
  }
}
function photoFileChosen(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  const r=new FileReader();
  r.onerror=()=>{console.error("[food-photo] file read failed",r.error);
    const out=$("photoOut");if(out)out.innerHTML=photoErrorHtml(
      photoMsg("معرفناش نقرا الصورة دي، جرّب صورة تانية:","Could not read that image, try another one:"),"",false)};
  r.onload=async()=>{
    // Downscale big gallery files to <=900px before analysis/storage.
    try{analyzePhoto(await downscalePhoto(r.result,900))}
    catch(e){console.error("[food-photo] downscale failed",e);analyzePhoto(r.result)}
  };
  r.readAsDataURL(f);
}
function downscalePhoto(dataUrl,max){
  return new Promise((res,rej)=>{
    const i=new Image();
    i.onerror=()=>rej(new Error("image decode failed"));
    i.onload=()=>{
      const s=Math.min(1,max/Math.max(i.width,i.height));
      if(s>=1)return res(dataUrl);
      const cv=document.createElement("canvas");
      cv.width=Math.round(i.width*s);cv.height=Math.round(i.height*s);
      cv.getContext("2d").drawImage(i,0,0,cv.width,cv.height);
      res(cv.toDataURL("image/jpeg",0.82));
    };
    i.src=dataUrl;
  });
}
async function analyzePhoto(dataUrl){
  if(!dataUrl)return;
  window._lastPhoto=dataUrl;
  const stageText={
    runtime:photoMsg("بنجهّز محرك التعرف على الأكل…","Loading the food-recognition engine…"),
    model:photoMsg("بنحمّل نموذج الأكل (أول مرة ممكن تاخد ثواني)…","Loading the food model (first time can take a few seconds)…"),
    analyze:photoMsg("بنحلل الصورة…","Analyzing the photo…")};
  const showStage=st=>{const el=$("photoStage");if(el)el.textContent="⏳ "+(stageText[st]||stageText.analyze)};
  $("photoOut").innerHTML=`<img class="photo" src="${dataUrl}"><p id="photoStage" style="text-align:center" class="muted">⏳ ${stageText[ortSession?"analyze":"model"]}</p>`;
  try{
    const top=await runFoodModel(dataUrl,showStage);
    window._photo=dataUrl;window._detected=top.map(x=>({...x,grams:window.FOOD101[x.idx][6],on:x.conf>=0.15}));
    renderDetected();
  }catch(e){
    console.error("[food-photo] analysis failed",e);
    const stage=e&&e.photoStage;
    const msg=(stage==="runtime"||stage==="model")
      ?photoMsg("نموذج التعرف على الأكل معرفش يتحمّل على الجهاز ده. حاول تاني، ولو فضلت المشكلة اختار الأصناف يدويًا:",
                "The food-recognition model could not load on this device. Retry, or tag the items manually:")
      :stage==="timeout"
      ?photoMsg("التحليل خد وقت طويل ووقفناه. حاول تاني بصورة أوضح:",
                "Analysis took too long and was stopped. Retry with a clearer photo:")
      :photoMsg("تحليل الصورة فشل. حاول تاني بصورة أوضح وإضاءة أحسن، أو اختار الأصناف يدويًا:",
                "Photo analysis failed. Retry with a clearer, well-lit photo, or tag the items manually:");
    $("photoOut").innerHTML=`<img class="photo" src="${dataUrl}">`+photoErrorHtml(msg,String(e&&e.message||e),true);
  }
}
async function runFoodModel(dataUrl,onStage){
  const sess=await ensureFoodModel(onStage);
  if(onStage)onStage("analyze");
  const img=await new Promise((res,rej)=>{const i=new Image();
    i.onload=()=>res(i);i.onerror=()=>rej(photoStageError("image",new Error("image decode failed")));i.src=dataUrl});
  const cv=document.createElement("canvas");cv.width=cv.height=224;const ctx=cv.getContext("2d");
  // Equivalent to torchvision Resize(256)+CenterCrop(224): crop the central
  // square of side min*224/256, then scale to 224x224.
  const s=Math.min(img.width,img.height)*224/256;
  ctx.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,224,224);
  const px=ctx.getImageData(0,0,224,224).data;
  // ImageNet normalization (verified against the bundled model in Node:
  // pizza/fries/caesar/pancakes classify correctly with these values).
  const mean=[0.485,0.456,0.406],std=[0.229,0.224,0.225],input=new Float32Array(3*224*224);
  for(let i=0;i<224*224;i++)for(let c=0;c<3;c++)input[c*224*224+i]=(px[i*4+c]/255-mean[c])/std[c];
  let out;
  try{out=await withPhotoTimeout(
    sess.run({[sess.inputNames[0]]:new window.ort.Tensor("float32",input,[1,3,224,224])}),60000,"inference")}
  catch(e){throw e&&e.photoStage?e:photoStageError("inference",e)}
  const logits=[...out[sess.outputNames[0]].data];
  if(logits.length!==101||!window.FOOD101||window.FOOD101.length!==101)
    throw photoStageError("inference",new Error("unexpected model output: "+logits.length+" classes"));
  const mx=Math.max(...logits),ex=logits.map(v=>Math.exp(v-mx)),sum=ex.reduce((a,b)=>a+b,0);
  return ex.map((v,i)=>({idx:i,conf:v/sum})).sort((a,b)=>b.conf-a.conf).slice(0,5);
}
function renderDetected(){
  const items=window._detected;
  $("photoOut").innerHTML=`<img class="photo" src="${window._photo}">
  <h3>🤖 ${t("detected")}</h3><p class="muted small">${t("correctBeforeSave")}</p>
  ${items.map((x,i)=>{const f=window.FOOD101[x.idx];const kcal=f[2]*x.grams/100;
    return `<div class="listitem"><input type="checkbox" ${x.on?"checked":""} style="width:24px;height:24px;margin:0" onchange="window._detected[${i}].on=this.checked">
    <div class="grow"><b>${lang==="ar"||lang==="ur"?esc(f[1]):esc(f[0].replace(/_/g," "))}</b>
    <div class="muted small">${t("confidence")} ${Math.round(x.conf*100)}%${x.conf<0.3?" ⚠️":""} · ${t("range")}: ${Math.round(kcal*0.75)}–${Math.round(kcal*1.3)} ${t("kcal")}</div></div>
    <input type="number" value="${x.grams}" style="width:82px;margin:0" onchange="window._detected[${i}].grams=num(this.value);renderDetected()"><span class="muted small">g</span></div>`}).join("")}
  <input placeholder="🔍 ${lang==="ar"?"ضيف صنف تاني من القاعدة (مصري/عالمي)":"Add another item from database"}" oninput="foodSearchResults2(this.value,'lunch')"><div id="fs2"></div>
  <select id="phMeal">${mealNames().map(m=>`<option value="${m}">${t(m)}</option>`).join("")}</select>
  <button class="btn" onclick="confirmDetected()">${t("save")}</button>`;
}
function confirmDetected(){
  const meal=$("phMeal").value;let added=0;
  window._detected.filter(x=>x.on).forEach(x=>{const f=window.FOOD101[x.idx];const g=x.grams||f[6];
    DB.foods.push({id:uid(),date:foodDate,meal,name:lang==="ar"||lang==="ur"?f[1]:f[0].replace(/_/g," "),nameEn:f[0],grams:g,
      kcal:f[2]*g/100,protein:f[3]*g/100,carbs:f[4]*g/100,fat:f[5]*g/100,photo:added===0?window._photo:undefined});added++});
  if(!added)return toast(t("addItem"));
  saveDB();closeModal();view="food";render();toast(t("saved"));
}

// ---------- workout ----------
let exFilter={muscle:"",equip:"",q:""};
function exName(e){return lang==="ar"||lang==="ur"?e[0]:e[1]}
function renderWorkout(){
  if(activeWorkout)return renderSession();
  const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
  const muscles=[...new Set(window.EXERCISES.map(e=>e[2]))],equips=[...new Set(window.EXERCISES.map(e=>e[3]))];
  const list=window.EXERCISES.filter(e=>(!exFilter.muscle||e[2]===exFilter.muscle)&&(!exFilter.equip||e[3]===exFilter.equip)&&(!exFilter.q||norm(e[0]).includes(norm(exFilter.q))||norm(e[1]).includes(norm(exFilter.q)))).slice(0,60);
  $("view").innerHTML=`<h2>🏋️ ${t("workout")}</h2>
  <div class="card"><h3>📋 ${t("choosePlan")}</h3>
    ${(window.PLANS||[]).map(p=>`<div class="listitem"><div class="grow"><b>${lang==="ar"?esc(p.nameAr):esc(p.nameEn)}</b>
    <div class="muted small">${p.days.length} ${t("day")} · ${p.days.map(d=>esc(d.titleAr)).join(" / ")}</div></div>
    ${DB.planId===p.id?`<span class="chip on shrink">✓</span>`:`<button class="btn small shrink" onclick="DB.planId='${p.id}';saveDB();render()">${t("add")}</button>`}</div>`).join("")}
    ${plan?`<button class="btn" onclick="startPlanDay()">▶️ ${t("startWorkout")} — ${esc(plan.days[DB.workouts.filter(w=>w.planId===DB.planId).length%plan.days.length].titleAr)}</button>`:""}
    <p></p><button class="btn secondary" onclick="startFreeWorkout()">🆓 ${t("freeWorkout")}</button>
    <p></p><button class="btn ghost" onclick="cardioModal()">🏃 ${t("cardio")}</button></div>
  ${DB.workouts.length?`<div class="card"><h3>🕘 ${t("history")}</h3>
    ${[...DB.workouts].reverse().slice(0,10).map(w=>`<div class="listitem"><div class="grow"><b>${esc(w.title)}</b>
    <div class="muted small">${w.date} · ${w.exercises?w.exercises.length:0} ${t("exercises")}${w.kcal?" · ~"+Math.round(w.kcal)+" "+t("kcal"):""}</div></div>
    <button class="iconbtn" onclick="editWorkout('${w.id}')">✏️</button>
    <button class="iconbtn" onclick="confirmBox('${t("del")}?',()=>{DB.workouts=DB.workouts.filter(x=>x.id!=='${w.id}');saveDB();render()})">🗑️</button></div>`).join("")}</div>`
  :`<div class="card"><div class="empty"><span class="ic">🏋️</span>${t("emptyWorkout")}</div></div>`}
  <div class="card"><h3>📚 ${t("exercises")} (${window.EXERCISES.length})</h3>
    <input placeholder="🔍" value="${esc(exFilter.q)}" oninput="exFilter.q=this.value;renderWorkoutList()">
    <div class="chips"><button class="chip ${!exFilter.muscle?"on":""}" onclick="exFilter.muscle='';render()">${t("allFilter")}</button>
    ${muscles.map(m=>`<button class="chip ${exFilter.muscle===m?"on":""}" onclick="exFilter.muscle='${m}';render()">${m}</button>`).join("")}</div>
    <div class="chips"><button class="chip ${!exFilter.equip?"on":""}" onclick="exFilter.equip='';render()">${t("allFilter")}</button>
    ${equips.map(m=>`<button class="chip ${exFilter.equip===m?"on":""}" onclick="exFilter.equip='${m}';render()">${m}</button>`).join("")}</div>
    <div id="exList">${exListHtml(list)}</div></div>`;
  loadExImages();
}
function exListHtml(list){return list.map(e=>`<div class="listitem"><div class="grow"><b>${esc(exName(e))}</b>
  <div class="muted small">${e[2]} · ${e[3]} · ${e[4]}</div></div>
  <button class="iconbtn" onclick="exerciseDetail('${esc(e[1])}')">▶️</button></div>`).join("")}
function renderWorkoutList(){const list=window.EXERCISES.filter(e=>(!exFilter.muscle||e[2]===exFilter.muscle)&&(!exFilter.equip||e[3]===exFilter.equip)&&(!exFilter.q||norm(e[0]).includes(norm(exFilter.q))||norm(e[1]).includes(norm(exFilter.q)))).slice(0,60);
  $("exList").innerHTML=exListHtml(list)}
async function exerciseDetail(nameEn){
  const e=window.EXERCISES.find(x=>x[1]===nameEn);if(!e)return;
  const imgs=(await loadExImages())[nameEn];
  const alt=window.EXERCISES.filter(x=>x[2]===e[2]&&x[1]!==nameEn).slice(0,5);
  const last=lastPerformance(nameEn);
  modal(`<h2>${esc(exName(e))}</h2><p class="muted">${e[2]} · ${e[3]} · ${e[4]}</p>
  ${imgs&&imgs.length?`<div style="position:relative;border-radius:16px;overflow:hidden;background:#fff">
    <img id="demoImg" src="${imgs[0]}" loading="lazy" style="width:100%;display:block">
    </div>
    <div class="row" style="margin-top:8px"><button class="btn ghost small" id="demoBtn" onclick="toggleDemo(${JSON.stringify(imgs).replace(/"/g,"&quot;")})">⏸️</button>
    <select id="demoSpeed" onchange="demoSpeed=num(this.value);restartDemo()" style="margin:0"><option value="1200">0.5x</option><option value="800" selected>1x</option><option value="450">1.75x</option></select></div>`
  :`<div class="card" style="text-align:center">${stickDemo(e[2])}<p class="muted small">${lang==="ar"?"عرض توضيحي متحرك":"Animated demo"}</p></div>`}
  <div class="ok">💡 ${esc(e[5])}</div>
  ${last?`<p class="muted">${t("lastTime")}: ${last.sets.map(s=>s.weight+"kg×"+s.reps).join(" · ")} · ${t("oneRm")} ≈ ${Math.round(Math.max(...last.sets.map(s=>s.weight*(1+s.reps/30))))}kg</p>`:""}
  <p class="muted small">${lang==="ar"?"بدائل لنفس العضلة:":"Alternatives:"} ${alt.map(a=>`<button class="chip" onclick="exerciseDetail('${esc(a[1])}')">${esc(exName(a))}</button>`).join(" ")}</p>
  <a class="btn secondary" style="text-decoration:none" target="_blank" href="https://www.youtube.com/results?search_query=${encodeURIComponent(nameEn+" exercise form")}">${lang==="ar"?"🎬 شاهد فيديو (أونلاين)":"🎬 Watch video (online)"}</a>`);
  if(imgs&&imgs.length>1)startDemo(imgs);
}
let demoInt=null,demoSpeed=800,demoImgs=null,demoIdx=0,demoPlaying=true;
function startDemo(imgs){demoImgs=imgs;demoIdx=0;demoPlaying=true;restartDemo()}
function restartDemo(){clearInterval(demoInt);if(!demoPlaying||!demoImgs||demoImgs.length<2)return;
  demoInt=setInterval(()=>{const el=$("demoImg");if(!el){clearInterval(demoInt);return}demoIdx=(demoIdx+1)%demoImgs.length;el.src=demoImgs[demoIdx]},demoSpeed)}
function toggleDemo(imgs){demoPlaying=!demoPlaying;$("demoBtn").textContent=demoPlaying?"⏸️":"▶️";if(demoPlaying)startDemo(imgs);else clearInterval(demoInt)}
function stickDemo(muscle){
  return `<svg viewBox="0 0 200 160" width="220" height="176">
  <style>@keyframes lift{0%,100%{transform:translateY(0)}50%{transform:translateY(-26px)}}.bar{animation:lift 1.6s ease-in-out infinite}</style>
  <circle cx="100" cy="34" r="15" fill="#0057d9"/>
  <line x1="100" y1="49" x2="100" y2="96" stroke="#0b2f66" stroke-width="9" stroke-linecap="round"/>
  <line x1="100" y1="96" x2="76" y2="140" stroke="#0b2f66" stroke-width="9" stroke-linecap="round"/>
  <line x1="100" y1="96" x2="124" y2="140" stroke="#0b2f66" stroke-width="9" stroke-linecap="round"/>
  <g class="bar"><line x1="100" y1="62" x2="62" y2="86" stroke="#0b2f66" stroke-width="8" stroke-linecap="round"/>
  <line x1="100" y1="62" x2="138" y2="86" stroke="#0b2f66" stroke-width="8" stroke-linecap="round"/>
  <rect x="34" y="72" width="56" height="16" rx="8" fill="#0057d9"/><rect x="110" y="72" width="56" height="16" rx="8" fill="#0057d9"/></g>
  <text x="100" y="156" text-anchor="middle" font-size="13" fill="#496581">${esc(muscle)}</text></svg>`;
}
function lastPerformance(nameEn){
  for(let i=DB.workouts.length-1;i>=0;i--){const ex=(DB.workouts[i].exercises||[]).find(e=>e.nameEn===nameEn&&e.sets&&e.sets.length);if(ex)return ex}
  return null;
}
function startPlanDay(){
  const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);if(!plan)return go("workout");
  const day=plan.days[DB.workouts.filter(w=>w.planId===DB.planId).length%plan.days.length];
  activeWorkout={id:uid(),date:todayStr(),title:day.titleAr,planId:DB.planId,
    exercises:day.exercises.map(n=>{const last=lastPerformance(n);
      return{nameEn:n,sets:last?last.sets.map(s=>({weight:s.weight,reps:s.reps,done:false})):[{weight:20,reps:10,done:false},{weight:20,reps:10,done:false},{weight:20,reps:10,done:false}]}})};
  view="workout";render();
}
function startFreeWorkout(){activeWorkout={id:uid(),date:todayStr(),title:t("freeWorkout"),planId:null,exercises:[]};render()}
function renderSession(){
  $("view").innerHTML=`<h2>🏋️ ${esc(activeWorkout.title)}</h2>
  <div class="card"><div class="timer" id="restClock">--:--</div>
  <div class="chips" style="justify-content:center">${[60,90,120,180].map(s=>`<button class="chip" onclick="startRest(${s})">${t("rest")} ${s}s</button>`).join("")}</div></div>
  ${activeWorkout.exercises.map((ex,ei)=>{const e=window.EXERCISES.find(x=>x[1]===ex.nameEn);const last=lastPerformance(ex.nameEn);
    const sug=last?Math.max(...last.sets.map(s=>s.weight))+2.5:null;
    return `<div class="card"><div class="row"><h3 style="flex:1">${e?esc(exName(e)):esc(ex.nameEn)}</h3>
    <button class="iconbtn shrink" onclick="exerciseDetail('${esc(ex.nameEn)}')">▶️</button>
    <button class="iconbtn shrink" onclick="activeWorkout.exercises.splice(${ei},1);render()">🗑️</button></div>
    ${last?`<p class="muted small">${t("lastTime")}: ${last.sets.map(s=>s.weight+"×"+s.reps).join(" · ")} · 💡 ${t("suggested")}: ${sug}kg</p>`:""}
    ${ex.sets.map((s,si)=>`<div class="setrow"><b>${si+1}</b>
      <input type="number" value="${s.weight}" onchange="activeWorkout.exercises[${ei}].sets[${si}].weight=num(this.value)" aria-label="kg">
      <input type="number" value="${s.reps}" onchange="activeWorkout.exercises[${ei}].sets[${si}].reps=num(this.value)" aria-label="reps">
      <button class="iconbtn" style="${s.done?"background:#05080d;color:#fff":""}" onclick="activeWorkout.exercises[${ei}].sets[${si}].done=!activeWorkout.exercises[${ei}].sets[${si}].done;if(activeWorkout.exercises[${ei}].sets[${si}].done)startRest(90);render()">✓</button></div>`).join("")}
    <div class="muted small">kg × ${t("reps")}</div>
    <button class="btn ghost small" onclick="activeWorkout.exercises[${ei}].sets.push({weight:20,reps:10,done:false});render()">＋ ${t("sets")}</button></div>`}).join("")}
  <div class="card"><input placeholder="🔍 ${t("addExercise")}" oninput="sessionExSearch(this.value)"><div id="sesEx"></div></div>
  <button class="btn" onclick="finishWorkout()">✅ ${t("finishWorkout")}</button><p></p>
  <button class="btn danger" onclick="activeWorkout=null;clearInterval(restInt);render()">${t("cancel")}</button>`;
}
function sessionExSearch(q){$("sesEx").innerHTML=window.EXERCISES.filter(e=>norm(e[0]).includes(norm(q))||norm(e[1]).includes(norm(q))).slice(0,10)
  .map(e=>`<div class="listitem"><div class="grow"><b>${esc(exName(e))}</b><div class="muted small">${e[2]} · ${e[3]}</div></div>
  <button class="btn small shrink" onclick="activeWorkout.exercises.push({nameEn:'${esc(e[1])}',sets:[{weight:20,reps:10,done:false},{weight:20,reps:10,done:false},{weight:20,reps:10,done:false}]});render()">${t("add")}</button></div>`).join("")}
function startRest(sec){
  clearInterval(restInt);let left=sec;
  const tick=()=>{const el=$("restClock");if(!el){clearInterval(restInt);return}
    el.textContent=String(Math.floor(left/60)).padStart(2,"0")+":"+String(left%60).padStart(2,"0");
    if(left--<=0){clearInterval(restInt);el.textContent="🔔";if(navigator.vibrate)navigator.vibrate([300,100,300]);
      notifyNow(lang==="ar"?"خلصت الراحة يا بطل 💪 — هدهد":"Rest over 💪 — Koki")}};
  tick();restInt=setInterval(tick,1000);
}
function finishWorkout(){
  activeWorkout.exercises.forEach(ex=>ex.sets=ex.sets.filter(s=>s.reps>0));
  DB.workouts.push(activeWorkout);activeWorkout=null;clearInterval(restInt);saveDB();render();toast("💪 "+t("saved"));
}
function editWorkout(id){
  const w=DB.workouts.find(x=>x.id===id);if(!w)return;
  modal(`<h2>${t("edit")}</h2><label>${t("name")}</label><input id="ewTitle" value="${esc(w.title)}">
  <label>${t("day")}</label><input id="ewDate" type="date" value="${w.date}">
  <button class="btn" onclick="const w=DB.workouts.find(x=>x.id==='${id}');w.title=document.getElementById('ewTitle').value;w.date=document.getElementById('ewDate').value;saveDB();closeModal();render()">${t("save")}</button>`);
}
function cardioModal(){
  const acts=[["مشي سريع / Brisk walk",4.5],["جري / Running",9.8],["دراجة / Cycling",7],["سباحة / Swimming",8],["نط حبل / Jump rope",11],["إليبتيكال / Elliptical",5.5]];
  modal(`<h2>🏃 ${t("cardio")}</h2><select id="cdAct">${acts.map((a,i)=>`<option value="${i}">${a[0]}</option>`).join("")}</select>
  <label>${t("minutes")}</label><input id="cdMin" type="number" value="30">
  <button class="btn" onclick="saveCardio(${JSON.stringify(acts).replace(/"/g,"&quot;")})">${t("save")}</button>`);
}
function saveCardio(acts){
  const a=acts[num($("cdAct").value)],mins=num($("cdMin").value)||30;
  const kcal=a[1]*(DB.profile.weight||70)*mins/60;
  DB.workouts.push({id:uid(),date:todayStr(),title:"🏃 "+a[0]+" "+mins+"m",planId:null,exercises:[],kcal});
  saveDB();closeModal();render();toast("~"+Math.round(kcal)+" "+t("kcal"));
}

// ---------- trends ----------
function periodDays(p){return{day:1,week:7,month:30,sixMonths:182,year:365,all:36500}[p]}
function inPeriod(date,p){return (Date.now()-new Date(date))/864e5<periodDays(p)}
function renderTrends(){
  const foods=DB.foods.filter(f=>inPeriod(f.date,trendPeriod));
  const byDay={};foods.forEach(f=>{byDay[f.date]=(byDay[f.date]||0)+f.kcal});
  const days=Object.keys(byDay).sort();
  const avgKcal=days.length?days.reduce((a,d)=>a+byDay[d],0)/days.length:0;
  const weights=smoothWeights([...DB.weights].sort((a,b)=>a.date.localeCompare(b.date)).filter(w=>inPeriod(w.date,trendPeriod)));
  const workouts=DB.workouts.filter(w=>inPeriod(w.date,trendPeriod));
  const vol={};workouts.forEach(w=>(w.exercises||[]).forEach(ex=>{const e=window.EXERCISES.find(x=>x[1]===ex.nameEn);if(e)vol[e[2]]=(vol[e[2]]||0)+ex.sets.length}));
  const prs={};DB.workouts.forEach(w=>(w.exercises||[]).forEach(ex=>ex.sets.forEach(s=>{const rm=s.weight*(1+s.reps/30);if(!prs[ex.nameEn]||rm>prs[ex.nameEn])prs[ex.nameEn]=rm})));
  $("view").innerHTML=`<h2>📈 ${t("trends")}</h2>
  <div class="chips">${["day","week","month","sixMonths","year","all"].map(p=>`<button class="chip ${trendPeriod===p?"on":""}" onclick="trendPeriod='${p}';render()">${t(p)}</button>`).join("")}</div>
  <div class="card"><h3>⚖️ ${t("weightTrend")}</h3>
    ${weights.length?`<canvas class="chart" id="wChart"></canvas>
    <p class="muted small">${t("avg")}: ${fmtW(weights.reduce((a,w)=>a+w.weight,0)/weights.length)} · ${weights.length} ${lang==="ar"?"تسجيل":"entries"} · ${t("goalWeight")}: ${DB.profile.goalWeight}kg</p>`
    :`<div class="empty"><span class="ic">⚖️</span>${t("emptyWeight")}</div>`}
    <button class="btn ghost small" onclick="weightModal()">＋ ${t("logWeight")}</button>
    ${[...DB.weights].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(w=>`<div class="listitem"><div class="grow"><b>${fmtW(w.weight)}</b> <span class="muted small">${w.date}</span></div>
    <button class="iconbtn" onclick="weightModal('${w.id}')">✏️</button>
    <button class="iconbtn" onclick="confirmBox('${t("del")}?',()=>{DB.weights=DB.weights.filter(x=>x.id!=='${w.id}');saveDB();render()})">🗑️</button></div>`).join("")}
    ${tdeeSuggestion()}</div>
  <div class="card"><h3>🍽️ ${t("calories")}</h3>
    ${days.length?`<canvas class="chart" id="kChart"></canvas><p class="muted small">${t("avg")}: ${Math.round(avgKcal)} ${t("kcal")}/${t("day")} · ${days.length} ${t("day")}</p>`
    :`<div class="empty"><span class="ic">🍽️</span>${t("emptyFood")}</div>`}</div>
  <div class="card"><h3>🏋️ ${t("volumeWeek")}</h3>
    ${Object.keys(vol).length?Object.entries(vol).sort((a,b)=>b[1]-a[1]).map(([m,v])=>`<div class="small">${m}: ${v} ${t("sets")}</div><div class="bar"><i style="width:${Math.min(100,v/20*100)}%"></i></div>`).join("")
    :`<div class="empty"><span class="ic">🏋️</span>${t("emptyWorkout")}</div>`}
    <p class="muted small">${workouts.length} ${t("workout")}</p></div>
  <div class="card"><h3>🏆 ${t("records")}</h3>
    ${Object.entries(prs).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([n,v])=>{const e=window.EXERCISES.find(x=>x[1]===n);
      return `<div class="listitem"><div class="grow"><b>${e?esc(exName(e)):esc(n)}</b></div><b>${Math.round(v)}kg</b><span class="muted small"> ${t("oneRm")}</span></div>`}).join("")||`<p class="muted">${t("emptyWorkout")}</p>`}</div>`;
  if(weights.length)drawChart("wChart",weights.map(w=>({x:w.date,y:w.smooth})),"#0057d9",DB.profile.goalWeight);
  if(days.length)drawChart("kChart",days.map(d=>({x:d,y:byDay[d]})),"#0057d9",targets().target);
}
function drawChart(id,pts,color,goal){
  const cv=$(id);if(!cv)return;const dpr=window.devicePixelRatio||1;
  cv.width=cv.clientWidth*dpr;cv.height=190*dpr;const ctx=cv.getContext("2d");ctx.scale(dpr,dpr);
  const W=cv.clientWidth,H=190,pad=28;
  const ys=pts.map(p=>p.y).concat(goal?[goal]:[]);let mn=Math.min(...ys),mx=Math.max(...ys);if(mx-mn<1){mx+=1;mn-=1}
  const X=i=>pad+(W-pad*2)*(pts.length===1?0.5:i/(pts.length-1)),Y=v=>H-pad-(H-pad*2)*(v-mn)/(mx-mn);
  ctx.strokeStyle="rgba(0,87,217,.16)";ctx.beginPath();ctx.moveTo(pad,Y(mn));ctx.lineTo(W-pad,Y(mn));ctx.stroke();
  if(goal){ctx.setLineDash([5,5]);ctx.strokeStyle="#05080d";ctx.beginPath();ctx.moveTo(pad,Y(goal));ctx.lineTo(W-pad,Y(goal));ctx.stroke();ctx.setLineDash([])}
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(X(i),Y(p.y)):ctx.moveTo(X(i),Y(p.y)));ctx.stroke();
  ctx.fillStyle=color;pts.forEach((p,i)=>{ctx.beginPath();ctx.arc(X(i),Y(p.y),3.5,0,7);ctx.fill()});
  ctx.fillStyle="#496581";ctx.font="11px sans-serif";ctx.fillText(Math.round(mx),2,Y(mx)+4);ctx.fillText(Math.round(mn),2,Y(mn)+4);
  if(pts.length)ctx.fillText(pts[pts.length-1].x,W-78,H-6);
}
function weightModal(id){
  const w=id?DB.weights.find(x=>x.id===id):null;
  modal(`<h2>⚖️ ${t("logWeight")}</h2>
  <label>${t("weight")}</label><input id="wmW" type="number" step="0.1" value="${w?w.weight:DB.profile.weight}">
  <label>${t("day")}</label><input id="wmDate" type="date" value="${w?w.date:todayStr()}">
  <h3>${t("measurements")}</h3>
  <div class="grid2"><div><label>${t("waist")}</label><input id="wmWaist" type="number"></div>
  <div><label>${t("chest")}</label><input id="wmChest" type="number"></div>
  <div><label>${t("arm")}</label><input id="wmArm" type="number"></div>
  <div><label>${t("thigh")}</label><input id="wmThigh" type="number"></div></div>
  <button class="btn" onclick="saveWeight('${id||""}')">${t("save")}</button>`);
}
function saveWeight(id){
  const w=num($("wmW").value),date=$("wmDate").value||todayStr();if(!w)return;
  if(id){const x=DB.weights.find(y=>y.id===id);x.weight=w;x.date=date}
  else DB.weights.push({id:uid(),date,weight:w});
  DB.profile.weight=w;
  const meas={date,waist:num($("wmWaist").value),chest:num($("wmChest").value),arm:num($("wmArm").value),thigh:num($("wmThigh").value)};
  if(meas.waist||meas.chest||meas.arm||meas.thigh)DB.measurements.push(meas);
  saveDB();closeModal();render();toast(t("saved"));
}
function tdeeSuggestion(){
  const w=[...DB.weights].sort((a,b)=>a.date.localeCompare(b.date));
  if(w.length<4)return"";
  const span=(new Date(w[w.length-1].date)-new Date(w[0].date))/864e5;
  if(span<14)return"";
  const change=(w[w.length-1].weight-w[0].weight)/span*7;
  const byDay={};DB.foods.forEach(f=>byDay[f.date]=(byDay[f.date]||0)+f.kcal);
  const days=Object.values(byDay);if(days.length<7)return"";
  const avgIntake=days.reduce((a,b)=>a+b,0)/days.length;
  const estTdee=Math.round(avgIntake-change*7700/7);
  return `<div class="ok small">🎯 ${t("tdeeSuggest")}: ${lang==="ar"?"من اتجاه وزنك وأكلك، احتياجك الحقيقي تقريبًا":"From your weight trend and intake, your real TDEE ≈"} <b>${estTdee} ${t("kcal")}</b>
  (${change>=0?"+":""}${change.toFixed(2)}kg/${t("week")})</div>`;
}

// ---------- هدهد / Koki assistant ----------
const HUDHUD_SVG=`<svg viewBox="0 0 200 200" width="100%" height="100%">
<g stroke="#b45309" stroke-width="5" stroke-linecap="round">
<line x1="100" y1="58" x2="62" y2="16"/><line x1="104" y1="56" x2="86" y2="8"/>
<line x1="108" y1="56" x2="112" y2="6"/><line x1="112" y1="58" x2="138" y2="14"/></g>
<circle cx="62" cy="16" r="8" fill="#0b2f66"/><circle cx="86" cy="8" r="8" fill="#0b2f66"/>
<circle cx="112" cy="6" r="8" fill="#0b2f66"/><circle cx="138" cy="14" r="8" fill="#0b2f66"/>
<ellipse cx="100" cy="112" rx="56" ry="62" fill="#f59e0b"/>
<ellipse cx="100" cy="132" rx="36" ry="40" fill="#fff7ed"/>
<path d="M48 96 q-26 30 -8 62 q22 -8 26 -40Z" fill="#0b2f66"/>
<path d="M152 96 q26 30 8 62 q-22 -8 -26 -40Z" fill="#0b2f66"/>
<circle cx="82" cy="96" r="8" fill="#0b2f66"/><circle cx="118" cy="96" r="8" fill="#0b2f66"/>
<circle cx="85" cy="93" r="2.6" fill="#fff"/><circle cx="121" cy="93" r="2.6" fill="#fff"/>
<path d="M100 104 q26 10 44 26 q-24 4 -44 -8Z" fill="#78350f"/>
<circle cx="66" cy="114" r="9" fill="#fda4af" opacity=".85"/><circle cx="134" cy="114" r="9" fill="#fda4af" opacity=".85"/>
<path d="M84 176 l-4 14 M116 176 l4 14" stroke="#b45309" stroke-width="5" stroke-linecap="round"/></svg>`;
const assistantName=()=>lang==="ar"?"هدهد":"Koki";
let chatLog=[];
function renderAssistant(){
  const chips=lang==="ar"?["إيه آكل دلوقتي؟","اعملي خطة أكل اليوم","أتمرن إيه النهاردة؟","فاضلي كام سعرة؟","عايز بروتين أكتر","وزني ثابت ليه؟","الكرياتين مفيد؟","تمرين قبل ولا بعد الأكل؟"]
    :["What should I eat now?","Make me a meal plan","What workout today?","Calories left?","More protein ideas","Why is my weight stuck?","Is creatine useful?","Eat before or after workout?"];
  $("view").innerHTML=`<div class="card"><div class="row">
    <div style="width:74px;height:74px" class="shrink">${HUDHUD_SVG}</div>
    <div><h2 style="margin:0">${assistantName()} 🪶</h2>
    <p class="muted small">${lang==="ar"?"مساعدك جوه التطبيق، بيشتغل أوفلاين وبيعرف هدفك وسجلاتك. اسألني عن الأكل والتمرين":"Your in-app assistant, works offline and knows your goal and logs. Ask about food and training"}</p></div></div>
    <div class="chips">${chips.map(c=>`<button class="chip" onclick="askAssistant('${c}')">${c}</button>`).join("")}</div>
    <div id="chatBox">${chatLog.map(m=>`<div style="display:flex;${m.me?"justify-content:flex-end":""};margin:8px 0">
      ${m.me?"":`<div style="width:38px;height:38px;flex:0 0 auto">${HUDHUD_SVG}</div>`}
      <div style="max-width:82%;padding:12px 15px;border-radius:17px;${m.me?"background:#05080d;color:#fff":"background:#ffffff;border:1px solid #dde3ea;color:#174ea6"}">${m.html}</div></div>`).join("")}</div>
    <div class="row"><input id="chatIn" placeholder="${lang==="ar"?"اسأل هدهد…":"Ask Koki…"}" style="margin:0" onkeydown="if(event.key==='Enter')askAssistant(this.value)">
    <button class="btn shrink" style="width:auto" onclick="askAssistant(document.getElementById('chatIn').value)">➤</button></div>
    <p class="muted small">${t("disclaimerText")}</p></div>`;
  const cb=$("chatBox");if(cb)cb.lastElementChild?.scrollIntoView({behavior:"smooth"});
}
function askAssistant(q){
  q=(q||"").trim();if(!q)return;
  chatLog.push({me:true,html:esc(q)});
  chatLog.push({me:false,html:assistantReply(q)});
  if(view!=="assistant"){view="assistant"}
  render();
}
function remainingToday(){const c=targets(),tot=dayTotals(todayStr());
  return{kcal:Math.round(c.target-tot.kcal),protein:Math.round(c.protein-tot.protein),carbs:Math.round(c.carbs-tot.carbs),fat:Math.round(c.fat-tot.fat),c,tot}}
function pickFoods(maxKcal,minProtein,exclude){
  const prefs=DB.settings.prefs||{};
  return allFoods().filter(f=>!exclude.includes(f[1]))
    .filter(f=>!(prefs.vegetarian&&/لحم|دجاج|فراخ|سمك|تونة|كبدة|سجق|شاورما|كفتة|برجر|جمبري/.test(f[0])))
    .filter(f=>!/خنزير|pork|بيرة|نبيذ|كحول/i.test(f[0]+f[1]))
    .map(f=>({f,kcal:f[2]*f[6]/100,protein:f[3]*f[6]/100}))
    .filter(x=>x.kcal<=maxKcal*1.15&&x.kcal>40)
    .sort((a,b)=>(b.protein/Math.max(1,b.kcal))-(a.protein/Math.max(1,a.kcal)));
}
function mealPlanHtml(){
  const c=targets();const meals=DB.settings.ramadan?[["suhoor",.3],["iftar",.45],["snacks",.25]]:[["breakfast",.25],["lunch",.4],["dinner",.25],["snacks",.1]];
  const used=[];let totalK=0,totalP=0;
  const html=meals.map(([m,share])=>{
    const budget=c.target*share;const opts=pickFoods(budget,0,used);
    const picks=[];let k=0;
    for(const o of opts){if(picks.length>=3||k+o.kcal>budget*1.1)continue;picks.push(o);used.push(o.f[1]);k+=o.kcal;totalP+=o.protein;if(k>budget*0.8)break}
    totalK+=k;
    return `<b>${t(m)}</b> (~${Math.round(k)} ${t("kcal")}):<br>`+picks.map(o=>`• ${esc(foodName(o.f))} — ${esc(o.f[7])} (${Math.round(o.kcal)} ${t("kcal")}, P${Math.round(o.protein)}g)`).join("<br>");
  }).join("<br><br>");
  return `🍽️ ${lang==="ar"?"خطة يوم على هدفك":"A day plan for your target"} (${c.target} ${t("kcal")}, ${t("protein")} ${c.protein}g):<br><br>${html}
  <br><br><b>${t("total")}: ~${Math.round(totalK)} ${t("kcal")} · ${t("protein")} ~${Math.round(totalP)}g</b>
  <br><button class="chip" onclick="askAssistant('${lang==="ar"?"اعملي خطة أكل اليوم":"Make me a meal plan"}')">🔀 ${lang==="ar"?"بدّل الخطة":"Shuffle"}</button>`;
}
function assistantReply(qRaw){
  const q=norm(qRaw),ar=lang==="ar",rem=remainingToday();
  const has=(...ws)=>ws.some(w=>q.includes(norm(w)));
  if(has("فاضل","باقي","كام سعرة","calories left","remaining"))
    return ar?`فاضلك النهاردة <b>${rem.kcal} سعرة</b>، وبروتين <b>${rem.protein}g</b>، وكربوهيدرات ${rem.carbs}g، ودهون ${rem.fat}g. ${rem.kcal<0?"عدّيت هدفك شوية، عادي — كمّل يومك ومتعاقبش نفسك 💪":""}`:
      `You have <b>${rem.kcal} kcal</b> left today, protein <b>${rem.protein}g</b>, carbs ${rem.carbs}g, fat ${rem.fat}g.`;
  if(has("خطة أكل","meal plan","اكل اليوم","نظام غذائي","diet plan"))return mealPlanHtml();
  if(has("اكل دلوقتي","آكل إيه","اكل ايه","what should i eat","eat now","جوعان","hungry")){
    const opts=pickFoods(Math.max(200,rem.kcal),0,[]).slice(0,4);
    return (ar?`على فاضل سعراتك (${rem.kcal}) وبروتينك (${rem.protein}g)، جرّب:<br>`:`With ${rem.kcal} kcal and ${rem.protein}g protein left, try:<br>`)
      +opts.map(o=>`• <b>${esc(foodName(o.f))}</b> — ${esc(o.f[7])} (${Math.round(o.kcal)} ${t("kcal")}, P${Math.round(o.protein)}g)`).join("<br>");
  }
  if(has("بروتين أكتر","بروتين اكتر","more protein","protein ideas","ازود بروتين")){
    const opts=pickFoods(600,0,[]).slice(0,6);
    return (ar?`فاضلك ${rem.protein}g بروتين. أعلى مصادر بروتين بسعرات قليلة:<br>`:`${rem.protein}g protein to go. Best protein-per-calorie:<br>`)
      +opts.map(o=>`• ${esc(foodName(o.f))} — P${Math.round(o.protein)}g / ${Math.round(o.kcal)} ${t("kcal")}`).join("<br>");
  }
  if(has("اتمرن ايه","أتمرن إيه","تمرين النهاردة","workout today","what workout")){
    const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
    if(!plan)return ar?"اختار خطة من شاشة التمرين الأول وأنا أقولك كل يوم تتمرن إيه 💪":"Pick a plan in the Workout tab first 💪";
    const day=plan.days[DB.workouts.filter(w=>w.planId===DB.planId).length%plan.days.length];
    return `🏋️ <b>${esc(day.titleAr)}</b><br>`+day.exercises.map(n=>{const e=window.EXERCISES.find(x=>x[1]===n);return "• "+(e?esc(exName(e)):esc(n))}).join("<br>")
      +`<br><button class="chip" onclick="closeModal();go('workout');startPlanDay()">▶️ ${t("startWorkout")}</button>`;
  }
  if(has("خطة تمرين","workout plan","برنامج تمرين")){
    const p=DB.profile;
    const rec=p.place==="home"?"home":p.days>=5?"push-pull-legs":p.days===4?"upper-lower":"full-body";
    const plan=(window.PLANS||[]).find(x=>x.id.includes(rec));
    return ar?`على هدفك ومستواك و${p.days} أيام، أنسب خطة: <b>${plan?esc(plan.nameAr):""}</b>. ابدأ بأوزان تقدر تعمل بيها 8-12 تكرار بفورم نضيف، وزوّد تكرار أو وزن صغير كل أسبوع.`:
      `For your goal, level and ${p.days} days, best plan: <b>${plan?esc(plan.nameEn):""}</b>. Start with weights you can lift 8-12 clean reps, add a rep or small weight weekly.`;
  }
  if(has("وزني ثابت","ثبات الوزن","weight stuck","plateau","مش بنزل")){
    const w=[...DB.weights].sort((a,b)=>a.date.localeCompare(b.date));
    const trend=w.length>1?((w[w.length-1].weight-w[0].weight)).toFixed(1):"0";
    return ar?`الوزن بيتحرك بالماء والملح والكربوهيدرات 0.5-2 كغ يوميًا، فبص على متوسط 7 أيام مش رقم يوم. تغيّرك المسجل: ${trend} كغ. لو ثابت 3 أسابيع وانت ملتزم فعلًا، قلّل 150-200 سعرة أو زوّد 2000 خطوة، وراجع التسجيل (الزيت والصوصات بتتنسي).`:
      `Daily weight swings 0.5-2kg with water/salt/carbs — watch the 7-day average. Your logged change: ${trend}kg. If stuck 3 weeks while truly consistent, cut 150-200 kcal or add 2000 steps, and audit logging (oils/sauces get forgotten).`;
  }
  if(has("قبل التمرين","بعد التمرين","pre workout","post workout","اكل قبل","اكل بعد"))
    return ar?"قبل التمرين بساعة-ساعتين: كربوهيدرات + بروتين خفيف (موز + زبادي، أو رغيف + بيض). بعد التمرين: وجبة فيها 25-40g بروتين وكربوهيدرات (فراخ وأرز، أو جبنة قريش وعيش). التوقيت أقل أهمية من مجموع بروتين وسعرات اليوم.":
      "1-2h before: carbs + light protein (banana + yogurt, eggs + bread). After: 25-40g protein + carbs (chicken & rice, cottage cheese & bread). Daily totals matter more than exact timing.";
  if(has("سلام","اهلا","أهلا","hello","hi ","ازيك"))
    return ar?`أهلًا بيك يا بطل 🪶 أنا هدهد، مساعدك في تمرينتك. اسألني: إيه آكل دلوقتي؟ أتمرن إيه النهاردة؟ أو أي سؤال عن التغذية والتمرين.`:
      `Hey champ 🪶 I'm Koki, your Tamreenetak assistant. Ask me what to eat, today's workout, or any fitness question.`;
  // FAQ knowledge base
  const faq=window.FAQ||[];let best=null,bestScore=0;
  for(const item of faq){
    const keys=item[0].split(" ").map(norm).filter(Boolean);
    const score=keys.filter(k=>q.includes(k)).length;
    if(score>bestScore){bestScore=score;best=item}
  }
  if(best&&bestScore>=1)return ar?best[2]:best[4];
  return ar?"سؤال حلو! أنا مساعد مدمج بيشتغل أوفلاين، فمعرفتي مركزة في الأكل والتمرين والوزن. جرّب تسألني: «إيه آكل دلوقتي؟» «أتمرن إيه النهاردة؟» «الكرياتين مفيد؟» «وزني ثابت ليه؟»":
    "Good question! I'm a built-in offline assistant focused on food, training and weight. Try: “What should I eat now?” “What workout today?” “Is creatine useful?”";
}

// ---------- more / settings ----------
function renderMore(){
  const s=DB.settings,n=s.notif,p=DB.profile,c=targets();
  $("view").innerHTML=`<h2>⚙️ ${t("more")}</h2>
  <div class="card"><div class="row"><div style="width:64px;height:64px" class="shrink">${HUDHUD_SVG}</div>
    <div class="grow"><b>${assistantName()} 🪶</b><div class="muted small">${lang==="ar"?"اسأله عن أكلك وتمرينك":"Ask about food & training"}</div></div>
    <button class="btn small shrink" onclick="view='assistant';render()">${lang==="ar"?"كلّمه":"Chat"}</button></div></div>
  <div class="card"><h3>👤 ${esc(session.name||"")} ${session.email?"· "+esc(session.email):""}</h3>
    <p class="muted small">${t("accountNote")}</p>
    <div class="row"><button class="btn ghost small" onclick="logout()">${t("switchAccount")}</button>
    <button class="btn danger small" onclick="logout()">${t("logout")}</button></div></div>
  <div class="card"><h3>🎯 ${t("profile")}</h3>
    <p class="muted small">${t(p.goal)} · ${p.weight}kg · ${p.height}cm · ${p.age} · ${t("goalWeight")}: ${p.goalWeight}kg<br>
    ${t("yourPlan")}: <b>${c.target} ${t("kcal")}</b> · P${c.protein} C${c.carbs} F${c.fat}</p>
    <button class="btn ghost small" onclick="editProfile()">${t("edit")}</button> <button class="btn small" onclick="openTdee()">🧮 ${lang==="ar"?"قياس سعرات جسمي":"Body calories"}</button></div>
  <div class="card"><h3>🔔 ${t("notifications")}</h3><p class="muted small">${t("notifNote")}</p>
    ${[["workout",t("workoutReminder")],["meal",t("mealReminder")],["water",t("waterReminder")]].map(([k,l])=>`
    <div class="switch"><span>${l}</span><input type="checkbox" ${n[k]?"checked":""} onchange="DB.settings.notif.${k}=this.checked;saveDB();scheduleNotifications()"></div>
    <input type="time" value="${n[k+"Time"]}" onchange="DB.settings.notif.${k}Time=this.value;saveDB();scheduleNotifications()">`).join("")}
    <label>${t("quietHours")}</label><div class="row">
    <input type="time" value="${n.quietStart}" onchange="DB.settings.notif.quietStart=this.value;saveDB();scheduleNotifications()">
    <input type="time" value="${n.quietEnd}" onchange="DB.settings.notif.quietEnd=this.value;saveDB();scheduleNotifications()"></div>
    <div class="row"><button class="btn ghost small" onclick="notifyNow('${lang==="ar"?"إشعار تجريبي من هدهد 🪶":"Test notification from Koki 🪶"}',true)">${t("testNotif")}</button>
    <button class="btn ghost small" onclick="exactAlarmSettings()">⏰ ${t("exactAlarm")}</button></div></div>
  <div class="card"><h3>🌍 ${t("settings")}</h3>
    <label>${t("language")}</label>
    <select onchange="lang=this.value;applyLang();render()">${Object.entries(LANGS).map(([k,v])=>`<option value="${k}" ${lang===k?"selected":""}>${v.name}</option>`).join("")}</select>
    <label>${t("units")}</label>
    <select onchange="DB.settings.units=this.value;saveDB();render()">
      <option value="metric" ${s.units==="metric"?"selected":""}>${t("metric")}</option>
      <option value="imperial" ${s.units==="imperial"?"selected":""}>${t("imperial")}</option></select>
    <div class="switch"><span>🌗 ${lang==="ar"?"الوضع الداكن (أسود/أزرق)":"Dark mode (black/blue)"}</span><input type="checkbox" ${s.theme==="dark"?"checked":""} onchange="DB.settings.theme=this.checked?'dark':'light';saveDB();render()"></div>
    <div class="switch"><span>🔤 ${t("largeFont")}</span><input type="checkbox" ${s.largeFont?"checked":""} onchange="DB.settings.largeFont=this.checked;saveDB();render()"></div>
    <div class="switch"><span>🌙 ${t("ramadan")}</span><input type="checkbox" ${s.ramadan?"checked":""} onchange="DB.settings.ramadan=this.checked;saveDB();scheduleNotifications();render()"></div>
    <div class="switch"><span>🥗 ${lang==="ar"?"نباتي":"Vegetarian"}</span><input type="checkbox" ${(s.prefs||{}).vegetarian?"checked":""} onchange="DB.settings.prefs=DB.settings.prefs||{};DB.settings.prefs.vegetarian=this.checked;saveDB()"></div>
    <p class="muted small">${t("ramadanNote")}</p></div>
  <div class="card"><h3>📄 ${t("report")} / ${t("backup")}</h3>
    <div class="row"><button class="btn small" onclick="makePdf()">📄 ${t("report")}</button>
    <button class="btn ghost small" onclick="exportCsv()">⬇️ ${t("exportCsv")}</button></div><p></p>
    <div class="row"><button class="btn ghost small" onclick="exportBackup()">💾 ${t("backup")}</button>
    <button class="btn ghost small" onclick="document.getElementById('impFile').click()">📂 ${t("importBackup")}</button></div>
    <input type="file" id="impFile" accept=".json" class="hidden" onchange="importBackup(this)"></div>
  <div class="card"><h3>🔒 ${t("privacy")}</h3><p class="muted small">${t("privacyNote")}</p>
    <h3>⚕️ ${t("disclaimer")}</h3><p class="muted small">${t("disclaimerText")}</p>
    <button class="btn danger" onclick="confirmBox('${t("deleteWarn")}',()=>{localStorage.removeItem(dbKey());DB=defaultData();ob={step:0,goal:'lose',gender:'male',age:28,height:175,weight:80,activity:2,experience:'beginner',place:'gym',days:3,goalWeight:75};render()})">🗑️ ${t("deleteAll")}</button></div>`;
}
function editProfile(){
  const p=DB.profile;
  modal(`<h2>🎯 ${t("profile")}</h2>
  <label>${t("goal")}</label><select id="epGoal">${["lose","gain","maintain"].map(g=>`<option value="${g}" ${p.goal===g?"selected":""}>${t(g)}</option>`).join("")}</select>
  <div class="grid2"><div><label>${t("age")}</label><input id="epAge" type="number" value="${p.age}"></div>
  <div><label>${t("height")}</label><input id="epHeight" type="number" value="${p.height}"></div>
  <div><label>${t("weight")}</label><input id="epWeight" type="number" value="${p.weight}"></div>
  <div><label>${t("goalWeight")}</label><input id="epGoalW" type="number" value="${p.goalWeight}"></div></div>
  <label>${t("activity")}</label><select id="epAct">${[0,1,2,3,4].map(i=>`<option value="${i}" ${p.activity===i?"selected":""}>${t("act"+(i+1))}</option>`).join("")}</select>
  <label>${t("daysWeek")}</label><select id="epDays">${[2,3,4,5,6].map(d=>`<option ${p.days===d?"selected":""}>${d}</option>`).join("")}</select>
  <button class="btn" onclick="saveProfile()">${t("save")}</button>`);
}
function saveProfile(){const p=DB.profile;
  p.goal=$("epGoal").value;p.age=num($("epAge").value);p.height=num($("epHeight").value);
  p.weight=num($("epWeight").value);p.goalWeight=num($("epGoalW").value);p.activity=num($("epAct").value);p.days=num($("epDays").value);
  saveDB();closeModal();render();toast(t("saved"))}

// ---------- notifications (on-device, offline, exact) ----------
async function notifyNow(body,ask){
  const LN=Cap().LocalNotifications;
  if(LN){try{if(ask)await LN.requestPermissions();
    await LN.schedule({notifications:[{id:Date.now()%100000,title:t("app")+" — "+assistantName(),body,schedule:{at:new Date(Date.now()+800),allowWhileIdle:true}}]});
    toast(t("saved"));return}catch(e){}}
  if(window.Notification){if(Notification.permission!=="granted")await Notification.requestPermission();
    if(Notification.permission==="granted")new Notification(t("app"),{body})}
  toast(body);
}
async function exactAlarmSettings(){
  const LN=Cap().LocalNotifications;
  if(LN&&LN.changeExactNotificationSetting){try{await LN.changeExactNotificationSetting();return}catch(e){}}
  toast(t("notifNote"));
}
function inQuiet(hm,n){const q1=n.quietStart,q2=n.quietEnd;return q1<=q2?(hm>=q1&&hm<q2):(hm>=q1||hm<q2)}
async function scheduleNotifications(){
  const LN=Cap().LocalNotifications;if(!LN||!DB.profile)return;
  try{
    const pending=await LN.getPending();
    if(pending.notifications.length)await LN.cancel({notifications:pending.notifications.map(x=>({id:x.id}))});
    const n=DB.settings.notif,notes=[];let id=1000;
    const add=(time,days,title,body)=>{if(inQuiet(time,n))return;
      const[h,m]=time.split(":").map(Number);
      for(let d=0;d<14;d++){const dt=new Date();dt.setDate(dt.getDate()+d);dt.setHours(h,m,0,0);
        if(dt<new Date())continue;if(days&&!days.includes(dt.getDay()))continue;
        notes.push({id:id++,title,body,schedule:{at:dt,allowWhileIdle:true}})}};
    if(n.workout)add(n.workoutTime,n.workoutDays,t("app")+" — "+assistantName(),lang==="ar"?"وقت تمرينتك يا بطل 💪":"Workout time, champ 💪");
    if(n.meal)add(n.mealTime,null,t("app")+" — "+assistantName(),lang==="ar"?"سجّلت أكلك النهاردة؟ 🍽️":"Logged your food today? 🍽️");
    if(n.water)add(n.waterTime,null,t("app")+" — "+assistantName(),lang==="ar"?"اشرب ماء 💧":"Drink water 💧");
    if(notes.length)await LN.schedule({notifications:notes.slice(0,60)});
  }catch(e){}
}
async function cancelNotifications(){const LN=Cap().LocalNotifications;if(!LN)return;
  try{const p=await LN.getPending();if(p.notifications.length)await LN.cancel({notifications:p.notifications.map(x=>({id:x.id}))})}catch(e){}}

// ---------- export / PDF ----------
function downloadBlob(blob,name){
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
async function saveFile(name,blob){
  const FS=Cap().Filesystem,Share=Cap().Share;
  if(FS){try{const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result.split(",")[1]);fr.readAsDataURL(blob)});
    const res=await FS.writeFile({path:name,data:b64,directory:"DOCUMENTS"});
    if(Share)await Share.share({title:name,url:res.uri});toast(t("saved"));return}catch(e){}}
  downloadBlob(blob,name);
}
function exportCsv(){
  const rows=[["date","meal","food","grams","kcal","protein","carbs","fat"],
    ...DB.foods.map(f=>[f.date,f.meal,f.name,f.grams,Math.round(f.kcal),f.protein.toFixed(1),f.carbs.toFixed(1),f.fat.toFixed(1)])];
  saveFile("tamreenetak-food.csv",new Blob(["\ufeff"+rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"}));
}
function exportBackup(){saveFile("tamreenetak-backup.json",new Blob([JSON.stringify(DB)],{type:"application/json"}))}
function importBackup(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{DB=Object.assign(defaultData(),JSON.parse(r.result));saveDB();render();toast(t("saved"))}catch(e){toast(t("notFound"))}};
  r.readAsText(f)}
async function makePdf(){
  toast("⏳ PDF…");
  const c=targets(),p=DB.profile;
  const w=[...DB.weights].sort((a,b)=>a.date.localeCompare(b.date));
  const byDay={};DB.foods.forEach(f=>byDay[f.date]=(byDay[f.date]||0)+f.kcal);
  const days=Object.keys(byDay).sort();
  const avgK=days.length?Math.round(days.reduce((a,d)=>a+byDay[d],0)/days.length):0;
  const lines=[
    [t("app")+" — "+(lang==="ar"?"تقرير التقدم":"Progress report"),30,"#0057d9"],
    [(session.name||"")+" · "+todayStr(),18,"#496581"],
    ["",14,"#000"],
    [`${t("goal")}: ${t(p.goal)} · ${t("weight")}: ${p.weight}kg · ${t("goalWeight")}: ${p.goalWeight}kg · ${t("height")}: ${p.height}cm · ${t("age")}: ${p.age}`,19,"#0b2f66"],
    [`${t("yourPlan")}: ${c.target} ${t("kcal")} · ${t("protein")} ${c.protein}g · ${t("carbs")} ${c.carbs}g · ${t("fat")} ${c.fat}g`,19,"#0b2f66"],
    [`${t("avg")} ${t("calories")}: ${avgK} ${t("kcal")}/${t("day")} (${days.length} ${t("day")})`,19,"#0b2f66"],
    [`${t("workout")}: ${DB.workouts.length} · 🔥 ${streakDays()} ${t("streak")}`,19,"#0b2f66"],
    ["",14,"#000"],
    [t("weightTrend")+":",21,"#0057d9"],
    ...w.slice(-20).map(x=>[`${x.date} — ${x.weight} kg`,17,"#0b2f66"]),
    ["",14,"#000"],
    [t("history")+" ("+t("workout")+"): ",21,"#0057d9"],
    ...[...DB.workouts].slice(-15).map(x=>[`${x.date} — ${x.title}`,17,"#0b2f66"]),
    ["",14,"#000"],[t("disclaimerText"),14,"#496581"]];
  // render A4 pages on canvas (correct Arabic shaping) -> JPEG in PDF
  const pages=[];let i=0;
  while(i<lines.length){
    const cv=document.createElement("canvas");cv.width=1240;cv.height=1754;const ctx=cv.getContext("2d");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,1240,1754);
    ctx.fillStyle="#0057d9";ctx.fillRect(0,0,1240,26);
    let y=110;const rtl=LANGS[lang].dir==="rtl";ctx.textAlign=rtl?"right":"left";
    while(i<lines.length&&y<1650){const[text,size,color]=lines[i];
      ctx.font=`${size>20?"800":"400"} ${size*1.9}px sans-serif`;ctx.fillStyle=color;
      const words=String(text).split(" ");let line="";
      for(const word of words){if(ctx.measureText(line+" "+word).width>1080){ctx.fillText(line,rtl?1160:80,y);y+=size*2.4;line=word}else line=line?line+" "+word:word}
      if(line)ctx.fillText(line,rtl?1160:80,y);
      y+=size*2.6;i++}
    pages.push(cv.toDataURL("image/jpeg",0.85));
  }
  const pdf=buildPdf(pages);
  await saveFile("tamreenetak-report.pdf",new Blob([pdf],{type:"application/pdf"}));
}
function buildPdf(jpegs){
  const enc=new TextEncoder();let out="%PDF-1.4\n";const offsets=[];
  const objects=[];
  const addObj=body=>{objects.push(body);return objects.length};
  const pagesId=2;const pageIds=[];
  let nextId=3;const imgIds=[],contentIds=[];
  jpegs.forEach(()=>{pageIds.push(nextId++);contentIds.push(nextId++);imgIds.push(nextId++)});
  const objs={};
  objs[1]="<< /Type /Catalog /Pages 2 0 R >>";
  objs[2]=`<< /Type /Pages /Kids [${pageIds.map(id=>id+" 0 R").join(" ")}] /Count ${pageIds.length} >>`;
  jpegs.forEach((jpg,i)=>{
    objs[pageIds[i]]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im${i} ${imgIds[i]} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`;
    const stream=`q 595 0 0 842 0 0 cm /Im${i} Do Q`;
    objs[contentIds[i]]=`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  let binary="";const parts=[enc.encode(out)];let pos=out.length;
  const maxId=nextId-1;const offs=new Array(maxId+1);
  for(let id=1;id<=maxId;id++){
    offs[id]=pos;
    if(imgIds.includes(id)){
      const jpg=jpegs[imgIds.indexOf(id)];const b64=jpg.split(",")[1];
      const bin=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));
      const head=enc.encode(`${id} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bin.length} >>\nstream\n`);
      const tail=enc.encode("\nendstream\nendobj\n");
      parts.push(head,bin,tail);pos+=head.length+bin.length+tail.length;
    }else{
      const s=`${id} 0 obj\n${objs[id]}\nendobj\n`;parts.push(enc.encode(s));pos+=enc.encode(s).length;
    }
  }
  let xref=`xref\n0 ${maxId+1}\n0000000000 65535 f \n`;
  for(let id=1;id<=maxId;id++)xref+=String(offs[id]).padStart(10,"0")+" 00000 n \n";
  xref+=`trailer\n<< /Size ${maxId+1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF`;
  parts.push(enc.encode(xref));
  const total=parts.reduce((a,p)=>a+p.length,0);const buf=new Uint8Array(total);let o=0;
  parts.forEach(p=>{buf.set(p,o);o+=p.length});
  return buf;
}

// ---------- init: splash 2s, language first run only ----------
(function init(){
  loadDB();document.body.classList.toggle("dark",DB.settings.theme==="dark");document.querySelector('meta[name="theme-color"]').content=DB.settings.theme==="dark"?"#05080d":"#f4f6f8";
  $("splashLogo").innerHTML=LOGO_SVG;
  const firstRun=!localStorage.getItem("tam-lang-chosen");
  $("splashGreet").textContent=session?t("welcomeName").replace("{n}",session.name||""):t("welcome");
  let done=false;
  const finish=()=>{
    if(done)return;done=true;$("splash").classList.add("hidden");
    if(firstRun){
      $("app").classList.remove("hidden");$("bottomnav").classList.add("hidden");$("topbar").classList.add("hidden");$("view").classList.add("noheader");
      const LANG_EN={ar:"Arabic",en:"English",fr:"French",es:"Spanish",tr:"Turkish",ur:"Urdu"};
      $("view").innerHTML=`<div class="lang-screen">
      <div class="lang-hero"><div class="lang-logo">${LOGO_IMG}</div>
      <h1 class="lang-app">${t("app")}</h1>
      <p class="lang-welcome">${t("welcome")}</p>
      <p class="lang-tagline">${t("tagline")}</p></div>
      <h2 class="lang-title">${t("chooseLang")}</h2>
      <div class="lang-list">${Object.entries(LANGS).map(([k,v])=>`<button class="lang-card ${k===lang?"selected":""}" dir="${v.dir}" aria-pressed="${k===lang}" onclick="lang='${k}';localStorage.setItem('tam-lang-chosen','1');applyLang();loadDB();scheduleNotifications();render()"><span class="lang-code" aria-hidden="true">${k.toUpperCase()}</span><span class="lang-names"><b>${v.name}</b><small>${LANG_EN[k]}</small></span><span class="lang-check" aria-hidden="true">✓</span></button>`).join("")}</div></div>`;
      return;
    }
    loadDB();scheduleNotifications();render();
  };
  $("splash").onclick=finish;
  setTimeout(finish,2000);
})();
