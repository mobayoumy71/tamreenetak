// تمرينتك — modern athletic redesign layer (black / white / blue)
// Loaded after app-part3.js; screen renderers here override earlier ones.
const AR=()=>lang==="ar";
const L=(a,e)=>AR()?a:e;

/* ---------- auth ---------- */
function renderAuth(){
  $("bottomnav").classList.add("hidden");$("topbar").classList.add("hidden");$("view").classList.add("noheader");
  $("view").innerHTML=`<div class="auth-hero">
    <div class="auth-logo">${LOGO_SVG}</div>
    <h1 class="hero-title">${t("app")}</h1>
    <p class="hero-sub">${t("tagline")}</p>
    <div class="pill-nav">
      <button class="navpill ${authMode==="login"?"on":""}" onclick="authMode='login';render()">${t("login")}</button>
      <button class="navpill ${authMode==="signup"?"on":""}" onclick="authMode='signup';render()">${t("signup")}</button>
    </div>
    <div class="card glass">
    ${authMode==="signup"?`<label>${t("name")}</label><input id="aName" autocomplete="name">`:""}
    <label>${t("email")}</label><input id="aEmail" type="email" dir="ltr" autocomplete="email">
    <label>${t("password")}</label><input id="aPass" type="password" autocomplete="current-password">
    <button class="btn" onclick="doAuth()">${authMode==="signup"?t("signup"):t("login")}</button>
    <button class="btn secondary" style="margin-top:10px" onclick="guestLogin()">${t("guest")}</button>
    <p class="muted small">${t("accountNote")}</p></div></div>`;
}

/* ---------- onboarding: visual pick cards + sliders + live preview ---------- */
function pickCards(key,opts){
  return `<div class="pick-grid">${opts.map(([v,ic,l,sub])=>`
    <button class="pick-card ${ob[key]===v?"selected":""}" onclick="ob.${key}=${typeof v==="number"?v:`'${v}'`};render()">
      <span class="pick-ic">${ic}</span><b>${l}</b>${sub?`<span class="muted small">${sub}</span>`:""}
    </button>`).join("")}</div>`;
}
function obSlider(id,label,min,max,val,unit){
  return `<div class="slider-row"><div class="row"><label style="flex:1">${label}</label>
    <span class="slider-val" id="${id}Val">${val} ${unit}</span></div>
    <input type="range" id="${id}" min="${min}" max="${max}" value="${val}"
      oninput="document.getElementById('${id}Val').textContent=this.value+' ${unit}';obPreview()"></div>`;
}
function obRead(){
  if($("obAge")){ob.age=num($("obAge").value);ob.height=num($("obHeight").value);
    ob.weight=num($("obWeight").value);ob.goalWeight=num($("obGoalW").value)}
}
function obPreview(){
  obRead();const el=$("obPreview");if(!el)return;
  const c=calcTargets(ob),bmi=ob.weight/Math.pow(ob.height/100,2);
  el.innerHTML=`<div class="preview-box">
    <div><span class="stat-xl">${c.target}</span> <span class="muted">${t("kcal")}/${t("day")}</span></div>
    <div class="muted small">TDEE ≈ ${c.tdee} · BMI ${bmi.toFixed(1)} · ${t("protein")} ${c.protein}g · ${t("carbs")} ${c.carbs}g · ${t("fat")} ${c.fat}g · 💧 ${c.waterGlasses} ${t("glasses")}</div></div>`;
}
function renderOnboarding(){
  $("bottomnav").classList.add("hidden");$("topbar").classList.add("hidden");$("view").classList.add("noheader");
  const dots=`<div class="ob-progress">${[0,1,2].map(i=>`<span class="ob-dot ${i<=ob.step?"on":""}"></span>`).join("")}</div>`;
  let body="";
  if(ob.step===0){
    body=`<h2 class="section-title">${t("onboardTitle")}</h2>
    <label>${t("goal")}</label>
    ${pickCards("goal",[["lose","🔥",t("lose"),L("عجز سعرات ذكي","Smart deficit")],
      ["gain","💪",t("gain"),L("فائض + بروتين عالي","Surplus + high protein")],
      ["maintain","⚖️",t("maintain"),L("ثبات وأداء","Stability & performance")]])}
    <label>${t("gender")}</label>
    ${pickCards("gender",[["male","♂️",t("male"),""],["female","♀️",t("female"),""]])}
    ${obSlider("obAge",t("age"),12,90,ob.age,L("سنة","y"))}
    ${obSlider("obHeight",t("height"),120,220,ob.height,"cm")}
    ${obSlider("obWeight",t("weight"),35,220,ob.weight,"kg")}
    ${obSlider("obGoalW",t("goalWeight"),35,220,ob.goalWeight,"kg")}
    <div id="obPreview"></div>`;
  }else if(ob.step===1){
    body=`<h2 class="section-title">${t("activity")}</h2>
    ${pickCards("activity",[[0,"🪑",t("act1"),""],[1,"🚶",t("act2"),""],[2,"🏃",t("act3"),""],
      [3,"🔥",t("act4"),""],[4,"🏆",t("act5"),""]])}
    <label>${t("experience")}</label>
    ${pickCards("experience",[["beginner","🌱",t("beginner"),""],["intermediate","⚡",t("intermediate"),""],
      ["advanced","🦁",t("advanced"),""]])}
    <label>${t("place")}</label>
    ${pickCards("place",[["gym","🏋️",t("gym"),""],["home","🏠",t("homePlace"),""]])}
    <label>${t("daysWeek")}</label>
    ${pickCards("days",[2,3,4,5,6].map(d=>[d,"📅",String(d),L("أيام","days")]))}`;
  }else{
    const c=calcTargets(ob);
    body=`<h2 class="section-title">🎯 ${t("yourPlan")}</h2>
    <div class="tdee-hero"><div class="muted">${L("سعراتك اليومية","Your daily calories")}</div>
      <div class="stat-xl glow-num">${c.target}</div><div class="muted">${t("kcal")} / ${t("day")} · TDEE ≈ ${c.tdee}</div></div>
    <div class="grid2">
      <div class="stat"><b>${c.protein}g</b>${t("protein")}</div>
      <div class="stat"><b>${c.carbs}g</b>${t("carbs")}</div>
      <div class="stat"><b>${c.fat}g</b>${t("fat")}</div>
      <div class="stat"><b>💧 ${c.waterGlasses}</b>${t("glasses")} ${t("water")}</div>
    </div>
    <p class="explain">${L("دي نقطة بداية محسوبة من جسمك ونشاطك. تقدر تعدّلها أي وقت من «قياس سعرات جسمي» وهدهد هيظبطها مع اتجاه وزنك الحقيقي.",
      "A starting point from your body and activity. Adjust anytime in Body Calories, and Koki adapts it to your real weight trend.")}</p>
    <div class="warn small">${t("disclaimerText")}</div>`;
  }
  $("view").innerHTML=`<div class="card glass">${dots}${body}
    <div class="row" style="margin-top:14px">
    ${ob.step>0?`<button class="btn ghost" onclick="ob.step--;render()">${t("back")}</button>`:""}
    <button class="btn" onclick="obNext()">${ob.step===2?t("finish"):t("next")}</button></div></div>`;
  if(ob.step===0)obPreview();
}

/* ---------- home dashboard ---------- */
function renderHome(){
  const c=targets(),tot=dayTotals(todayStr()),left=c.target-Math.round(tot.kcal);
  const pct=Math.min(100,tot.kcal/c.target*100),circ=2*Math.PI*62;
  const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
  const planDay=plan?plan.days[DB.workouts.filter(w=>w.planId===DB.planId).length%plan.days.length]:null;
  const wSorted=[...DB.weights].sort((a,b)=>a.date.localeCompare(b.date));
  const water=DB.water[todayStr()]||0;
  const macro=(k,v,g)=>`<div class="macro-row"><span>${t(k)}</span><b>${Math.round(v)}<span class="muted">/${g}g</span></b></div>
    <div class="bar ${k}"><i style="width:${Math.min(100,v/g*100)}%"></i></div>`;
  $("view").innerHTML=`
  <div class="card hero">
    <div class="ringwrap">
      <div class="ring kcal-ring">
        <svg width="148" height="148" viewBox="0 0 148 148">
          <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0057d9"/><stop offset="100%" stop-color="#00a6e8"/></linearGradient></defs>
          <circle cx="74" cy="74" r="62" fill="none" stroke="rgba(0,87,217,.14)" stroke-width="14"/>
          <circle cx="74" cy="74" r="62" fill="none" stroke="url(#ringGrad)" stroke-width="14" stroke-linecap="round"
            stroke-dasharray="${circ}" stroke-dashoffset="${circ*(1-pct/100)}"/>
        </svg>
        <div class="center"><b class="stat-xl">${left}</b><span class="muted small">${t("remaining")} ${t("kcal")}</span></div>
      </div>
      <div style="flex:1;min-width:0">
        <div class="muted small">${t("eaten")}</div>
        <div><b class="big">${Math.round(tot.kcal)}</b> <span class="muted">/ ${c.target} ${t("kcal")}</span></div>
        ${macro("protein",tot.protein,c.protein)}${macro("carbs",tot.carbs,c.carbs)}${macro("fat",tot.fat,c.fat)}
      </div>
    </div>
    <div class="row">
      <button class="btn" onclick="go('food')">🍽️ ${t("addFood")}</button>
      <button class="btn secondary" onclick="photoFlow()">📸 ${t("photoFood")}</button>
    </div>
    <button class="btn ghost" style="margin-top:10px" onclick="openTdee()">🧮 ${L("قياس سعرات جسمي","Body calorie measurement")}</button>
  </div>
  <div class="card hero-workout">
    <div class="row"><div style="flex:1"><div class="muted small">🏋️ ${t("todayWorkout")}</div>
    ${planDay?`<h3 class="hero-title-sm">${esc(planDay.titleAr)}</h3>
      <p class="muted small">${planDay.exercises.length} ${t("exercises")}</p>`
      :`<h3 class="hero-title-sm">${t("noWorkoutToday")}</h3>`}</div>
    <div class="streak-badge">🔥<b>${streakDays()}</b><span>${t("streak")}</span></div></div>
    ${planDay?`<button class="btn" onclick="startPlanDay()">▶️ ${t("startWorkout")}</button>`
      :`<button class="btn secondary" onclick="go('workout')">${t("choosePlan")}</button>`}
  </div>
  <div class="grid2">
    <div class="card"><h3>💧 ${t("water")}</h3>
      <div class="big">${water}<span class="muted" style="font-size:16px"> / ${c.waterGlasses}</span></div>
      <div class="bar water"><i style="width:${Math.min(100,water/c.waterGlasses*100)}%"></i></div>
      <div class="row"><button class="btn ghost small" onclick="addWater(-1)">−</button>
      <button class="btn small" onclick="addWater(1)">+ 🥛</button></div></div>
    <div class="card"><h3>⚖️ ${t("weightTrend")}</h3>
      ${wSorted.length?`<div class="big">${fmtW(wSorted[wSorted.length-1].weight)}</div>
        <p class="muted small">${t("goalWeight")}: ${DB.profile.goalWeight} kg</p>`
        :`<p class="muted">${t("emptyWeight")}</p>`}
      <button class="btn ghost small" onclick="weightModal()">${t("logWeight")}</button></div>
  </div>
  <div class="card"><div class="row">
    <div class="stat"><b>${DB.workouts.length}</b>${t("workout")}</div>
    <div class="stat"><b>${Math.round(tot.protein)}g</b>${t("protein")}</div>
    <div class="stat"><b>${Math.round(pct)}%</b>${L("هدف اليوم","Day goal")}</div></div>
    ${DB.settings.ramadan?`<div class="ok small">🌙 ${t("ramadanNote")}</div>`:""}</div>
  <button class="card hudhud-card" onclick="view='assistant';render()">
    <span class="hudhud-ava">${HUDHUD_SVG}</span>
    <span style="flex:1;text-align:start"><b>${assistantName()} 🪶</b>
    <span class="muted small" style="display:block">${L("إيه آكل دلوقتي؟ أتمرن إيه النهاردة؟ اسألني وهجاوبك على بياناتك","What to eat? Today's workout? Ask me — I answer from your data")}</span></span>
    <span class="badge">${L("اسأله","Ask")}</span>
  </button>`;
}

/* ---------- food diary + selection ---------- */
let foodCat="";
function foodCats(){return [...new Set(allFoods().map(f=>f[8]).filter(Boolean))]}
function renderFood(){
  const tot=dayTotals(foodDate),c=targets();
  const recent=[...new Set(DB.foods.slice(-30).reverse().map(f=>f.nameEn))].slice(0,8);
  $("view").innerHTML=`<h2 class="section-title">🍽️ ${t("food")} <span class="muted">— ${foodDate===todayStr()?t("today"):foodDate}</span></h2>
  <div class="date-strip">
    <button class="iconbtn" onclick="foodDate=shiftDate(foodDate,-1);render()">‹</button>
    <input type="date" value="${foodDate}" onchange="foodDate=this.value;render()">
    <button class="iconbtn" onclick="foodDate=shiftDate(foodDate,1);render()">›</button>
  </div>
  <div class="card hero">
    <div class="row"><div style="flex:1"><b class="big">${Math.round(tot.kcal)}</b>
      <span class="muted">/ ${c.target} ${t("kcal")}</span></div>
      <span class="kcal-chip">${t("protein")} ${Math.round(tot.protein)}/${c.protein}g</span></div>
    <div class="bar"><i style="width:${Math.min(100,tot.kcal/c.target*100)}%"></i></div>
    <div class="row"><button class="btn" onclick="photoFlow()">📸 ${t("photoFood")}</button>
    <button class="btn secondary" onclick="quickParseModal()">🎙️ ${L("اكتب أكلك","Quick add")}</button></div>
    <div class="row" style="margin-top:10px">
      <button class="btn ghost small" onclick="copyYesterday()">📋 ${t("copyYesterday")}</button>
      <button class="btn ghost small" onclick="barcodeModal()">🔢 ${t("barcode")}</button>
      <button class="btn ghost small" onclick="customFoodModal()">➕ ${t("customFood")}</button></div>
  </div>
  ${recent.length?`<div class="card"><h3>⚡ ${t("recent")}</h3><div class="chips">
    ${recent.map(n=>{const f=foodByName(n);return f?`<button class="chip" onclick="addFoodModal('${esc(f[1])}','lunch')">${esc(foodName(f))}</button>`:""}).join("")}</div></div>`:""}
  ${DB.favorites.length?`<div class="card"><h3>⭐ ${t("favorites")}</h3><div class="chips">
    ${DB.favorites.map(n=>{const f=foodByName(n);return f?`<button class="chip" onclick="addFoodModal('${esc(f[1])}','lunch')">${esc(foodName(f))}</button>`:""}).join("")}</div></div>`:""}
  <div class="card">
    <input id="foodSearch" placeholder="🔍 ${t("searchFood")}" oninput="foodSearchResults(this.value)">
    <div class="chips" id="foodCats">
      <button class="chip cat-chip ${!foodCat?"on":""}" onclick="foodCat='';renderFood();foodSearchResults(document.getElementById('foodSearch').value)">${t("allFilter")}</button>
      ${foodCats().map(cat=>`<button class="chip cat-chip ${foodCat===cat?"on":""}" onclick="foodCat='${esc(cat)}';renderFood();foodSearchResults(document.getElementById('foodSearch').value)">${esc(cat)}</button>`).join("")}
    </div>
    <div id="foodResults"></div>
    <button class="btn ghost small" onclick="globalSearch()">🌍 ${t("searchGlobal")}</button>
    <div id="globalResults"></div>
  </div>
  ${mealNames().map(m=>{const items=dayFoods(foodDate).filter(f=>f.meal===m);
    const mt=items.reduce((a,f)=>a+f.kcal,0);
    return `<div class="card"><div class="meal-head"><h3>${t(m)}</h3>
      <span class="kcal-chip">${Math.round(mt)} ${t("kcal")}</span>
      <button class="iconbtn" onclick="addFoodModal(null,'${m}')">＋</button></div>
    ${items.length?items.map(f=>`<div class="listitem food-row">
      ${f.photo?`<img src="${f.photo}" class="food-thumb">`:`<span class="food-ava">🍽️</span>`}
      <div class="grow"><b>${esc(f.name)}</b>
      <div class="muted small">${f.grams}g · P${Math.round(f.protein)} C${Math.round(f.carbs)} F${Math.round(f.fat)}</div></div>
      <span class="kcal-chip">${Math.round(f.kcal)}</span>
      <button class="iconbtn" onclick="editFoodEntry('${f.id}')">✏️</button>
      <button class="iconbtn" onclick="delFoodEntry('${f.id}')">🗑️</button></div>`).join("")
    :`<div class="empty"><span class="ic">🍽️</span>${t("emptyFood")}</div>`}
    ${items.length?`<button class="btn ghost small" onclick="saveMealAsRepeat('${m}')">💾 ${t("saveMeal")}</button>`:""}</div>`}).join("")}
  ${DB.savedMeals.length?`<div class="card"><h3>🍱 ${t("savedMeal")}</h3>
    ${DB.savedMeals.map((m,i)=>`<div class="listitem"><div class="grow"><b>${esc(m.name)}</b>
    <div class="muted small">${m.items.length} · ${Math.round(m.items.reduce((a,f)=>a+f.kcal,0))} ${t("kcal")}</div></div>
    <button class="btn small shrink" onclick="applySavedMeal(${i})">${t("add")}</button>
    <button class="iconbtn" onclick="DB.savedMeals.splice(${i},1);saveDB();render()">🗑️</button></div>`).join("")}</div>`:""}`;
  foodSearchResults("");
}
function foodCardHtml(f,meal){
  return `<div class="food-card">
    <span class="food-ava">🥗</span>
    <div class="grow"><b>${esc(foodName(f))}</b>
      <div class="muted small">${esc(f[7]||"")} (${f[6]}g) · P${f[3]} C${f[4]} F${f[5]}</div></div>
    <span class="kcal-chip">${f[2]} ${t("kcal")}<small>${t("per100")}</small></span>
    <button class="iconbtn" onclick="toggleFav('${esc(f[1])}')">${DB.favorites.includes(f[1])?"⭐":"☆"}</button>
    <button class="btn small shrink" onclick="addFoodModal('${esc(f[1])}','${meal||"lunch"}')">${t("add")}</button>
  </div>`;
}
function foodSearchResults(q){
  let res=q?searchFoods(q):allFoods().slice(0,24);
  if(foodCat)res=allFoods().filter(f=>f[8]===foodCat&&(!q||searchFoods(q).includes(f))).slice(0,40);
  const el=$("foodResults");if(!el)return;
  el.innerHTML=res.map(f=>foodCardHtml(f)).join("")||(q?`<p class="muted">${t("notFound")}</p>`:"");
}
function foodSearchResults2(q,meal){
  const el=$("fs2");if(!el)return;
  el.innerHTML=searchFoods(q).map(f=>foodCardHtml(f,meal)).join("");
}
function addFoodModal(nameEn,meal,preset){
  const f=preset||foodByName(nameEn);
  if(!f){modal(`<h2>${t("addFood")}</h2>
    <input placeholder="🔍 ${t("searchFood")}" oninput="foodSearchResults2(this.value,'${meal}')">
    <div id="fs2"></div>`);return}
  const remembered=(DB.portionMemory||{})[f[1]];
  const grams=remembered||f[6]||100;
  modal(`<div class="food-modal-head"><span class="food-ava big-ava">🥗</span>
    <div><h2 style="margin:0">${esc(foodName(f))}</h2>
    <p class="muted small" style="margin:2px 0">${f[2]} ${t("kcal")} ${t("per100")} · P${f[3]} C${f[4]} F${f[5]} · ${esc(f[7]||"")}</p></div></div>
  <label>${t("grams")}</label>
  <div class="chips portion-quick">
    ${[50,100,150,200,300].map(g=>`<button class="chip" onclick="document.getElementById('afGrams').value=${g};afCalc(${f[2]},${f[3]},${f[4]},${f[5]})">${g}g</button>`).join("")}
    <button class="chip" onclick="document.getElementById('afGrams').value=${f[6]||100};afCalc(${f[2]},${f[3]},${f[4]},${f[5]})">${esc(f[7]||t("portion"))}</button>
  </div>
  <input id="afGrams" type="range" min="10" max="800" step="5" value="${grams}"
    oninput="afCalc(${f[2]},${f[3]},${f[4]},${f[5]})">
  <div class="row">
    <div class="stepper"><button class="step-btn" onclick="afStep(-10,${f[2]},${f[3]},${f[4]},${f[5]})">−</button>
      <input id="afGramsNum" type="number" value="${grams}"
        oninput="document.getElementById('afGrams').value=this.value;afCalc(${f[2]},${f[3]},${f[4]},${f[5]})">
      <button class="step-btn" onclick="afStep(10,${f[2]},${f[3]},${f[4]},${f[5]})">＋</button></div>
    <select id="afMeal">${mealNames().map(m=>`<option value="${m}" ${m===meal?"selected":""}>${t(m)}</option>`).join("")}</select>
  </div>
  <p class="muted small">✋ ${L("كف إيدك ≈ 100-150g لحم، قبضة ≈ كوب نشويات، إبهام ≈ ملعقة دهون","Palm ≈100-150g meat, fist ≈1 cup carbs, thumb ≈1 tbsp fat")}</p>
  <div id="afOut" class="preview-box"></div>
  <button class="btn" onclick="confirmAddFood('${esc(f[1])}')">${t("save")}</button>`);
  afCalc(f[2],f[3],f[4],f[5]);
}
function afStep(d,k,p,c,fa){
  const el=$("afGrams");el.value=Math.max(10,Math.min(800,num(el.value)+d));afCalc(k,p,c,fa);
}

/* ---------- photo recognition UI ---------- */
function photoFlow(){
  modal(`<h2>📸 ${t("photoFood")}</h2>
  <div class="scan-frame"><div class="scan-corners"></div>
    <div class="scan-emoji">🍽️</div>
    <p class="muted small">${t("photoNote")}</p></div>
  <div class="warn small">${L("النموذج جوه التطبيق وبيشتغل أوفلاين من غير حساب أو مفتاح. بيتعرف على 101 طبق عالمي، والأكلات المحلية هتلاقي أقرب اقتراح + بحث في القاعدة الكاملة.",
    "The model runs inside the app, offline, no account or key. It recognizes 101 global dishes; local dishes get nearest suggestions + full database search.")}</div>
  <button class="btn" onclick="takePhoto('camera')">📷 ${L("صوّر دلوقتي","Take photo")}</button>
  <button class="btn secondary" style="margin-top:10px" onclick="takePhoto('gallery')">🖼️ ${L("من المعرض","From gallery")}</button>
  <input type="file" id="photoFile" accept="image/*" class="hidden" onchange="photoFileChosen(this)">
  <div id="photoOut"></div>`);
}
function renderDetected(){
  const items=window._detected;
  $("photoOut").innerHTML=`
  <div class="scan-frame has-photo"><img class="photo" src="${window._photo}"><div class="scan-line"></div></div>
  <h3>🤖 ${t("detected")}</h3><p class="muted small">${t("correctBeforeSave")}</p>
  ${items.map((x,i)=>{const f=window.FOOD101[x.idx];const kcal=f[2]*x.grams/100;
    return `<div class="food-card detected ${x.on?"selected":""}">
    <input type="checkbox" ${x.on?"checked":""} class="det-check"
      onchange="window._detected[${i}].on=this.checked;renderDetected()">
    <div class="grow"><b>${AR()||lang==="ur"?esc(f[1]):esc(f[0].replace(/_/g," "))}</b>
      <div class="conf-bar"><div class="conf-fill" style="width:${Math.round(x.conf*100)}%"></div></div>
      <div class="muted small">${t("confidence")} ${Math.round(x.conf*100)}%${x.conf<0.3?" ⚠️":""} ·
        ${t("range")}: ${Math.round(kcal*0.75)}–${Math.round(kcal*1.3)} ${t("kcal")}</div></div>
    <div class="stepper small-stepper">
      <button class="step-btn" onclick="window._detected[${i}].grams=Math.max(10,window._detected[${i}].grams-10);renderDetected()">−</button>
      <input type="number" value="${x.grams}" onchange="window._detected[${i}].grams=num(this.value);renderDetected()">
      <button class="step-btn" onclick="window._detected[${i}].grams+=10;renderDetected()">＋</button>
    </div><span class="muted small">g</span></div>`}).join("")}
  <input placeholder="🔍 ${L("ضيف صنف تاني من القاعدة (مصري/عالمي)","Add another item from database")}"
    oninput="foodSearchResults2(this.value,'lunch')"><div id="fs2"></div>
  <select id="phMeal">${mealNames().map(m=>`<option value="${m}">${t(m)}</option>`).join("")}</select>
  <button class="btn" onclick="confirmDetected()">${t("save")}</button>`;
}

/* ---------- workout (simple): today's workout first, the rest one tap away ----------
   Overrides the older all-in-one workout page (app-part2.js). Data model and
   logging stay untouched: startPlanDay / startFreeWorkout / finishWorkout /
   startRest / cardioModal / editWorkout still live in app-part2.js, and هدهد
   actions (chatStartWorkout -> startPlanDay, exerciseDetail) keep working. */
let workoutTab="today"; /* today | exercises | plans | history */
let sessionIdx=0, sessionForId=null, sessionDetails=false, sessionAddOpen=false;
const wkEnc=s=>encodeURIComponent(String(s)).replace(/'/g,"%27");
const wkDec=s=>decodeURIComponent(s);
function exByName(nameEn){return window.EXERCISES.find(x=>x[1]===nameEn)}
function todayPlan(){
  const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
  if(!plan||!plan.days.length)return{plan:null,day:null};
  return{plan,day:plan.days[DB.workouts.filter(w=>w.planId===DB.planId).length%plan.days.length]};
}
function defaultSets(nameEn){
  const last=lastPerformance(nameEn);
  return last?last.sets.map(s=>({weight:s.weight,reps:s.reps,done:false}))
    :[{weight:20,reps:10,done:false},{weight:20,reps:10,done:false},{weight:20,reps:10,done:false}];
}
function lastSetsMap(){
  const m={};
  DB.workouts.forEach(w=>(w.exercises||[]).forEach(ex=>{if(ex.sets&&ex.sets.length)m[ex.nameEn]=ex.sets}));
  return m;
}
const setsLabel=sets=>sets&&sets.length?sets.length+"×"+sets[0].reps:"3×10";
function ensureExImages(){
  if(exImages)return;
  loadExImages().then(()=>{if(view==="workout"&&!activeWorkout)render()});
}
/* Tapping «التمرين» in the bottom nav always lands on today's workout. */
function go(v){
  if(v==="workout"&&!activeWorkout)workoutTab="today";
  view=v;render();$("view").scrollTop=0;
}
function goWorkout(tab){workoutTab=tab;view="workout";render();$("view").scrollTop=0}
function wkSubHead(title){
  return `<div class="wk-subhead">
    <button class="wk-back" onclick="goWorkout('today')"><span class="wk-arrow">›</span> ${L("رجوع","Back")}</button>
    <h2>${title}</h2></div>`;
}
function exThumb(e){
  const imgs=exImages&&exImages[e[1]];
  if(imgs&&imgs.length)return `<img class="ex-thumb" loading="lazy" src="${imgs[0]}" alt="">`;
  return `<span class="ex-thumb ex-thumb-fallback">🏋️</span>`;
}
function exRowHtml(e,setsMap){
  return `<button class="wk-row" onclick="exerciseDetail(wkDec('${wkEnc(e[1])}'))">
    ${exThumb(e)}
    <span class="grow wk-row-main"><b>${esc(exName(e))}</b>
      <span class="muted small">${esc(e[2])}</span></span>
    <span class="wk-sets">${setsLabel(setsMap&&setsMap[e[1]])}</span>
  </button>`;
}

/* ----- workout home: one big button + today's list + three small links ----- */
function renderWorkout(){
  if(activeWorkout)return renderSession();
  ensureExImages();
  if(workoutTab==="exercises")return renderExercisesTab();
  if(workoutTab==="plans")return renderPlansTab();
  if(workoutTab==="history")return renderHistoryTab();
  const{plan,day}=todayPlan(),setsMap=lastSetsMap();
  $("view").innerHTML=`<h2 class="section-title">🏋️ ${t("todayWorkout")}</h2>
  <div class="card wk-today">
    ${day?`<div class="wk-today-title">${esc(day.titleAr)}</div>
      <p class="muted small wk-today-sub">${esc(AR()||lang==="ur"?plan.nameAr:plan.nameEn)} · ${day.exercises.length} ${t("exercises")}</p>
      <button class="btn wk-big-btn" onclick="startPlanDay()">▶️ ${L("ابدأ تمرين النهاردة","Start today's workout")}</button>`
    :`<div class="wk-today-title">${L("لسه مخترتش خطة","No plan chosen yet")}</div>
      <p class="muted small wk-today-sub">${L("اختار خطة مرة واحدة، وبعدها تمرين كل يوم هيظهر هنا جاهز على طول.","Pick a plan once — then each day's workout shows up here ready to start.")}</p>
      <button class="btn wk-big-btn" onclick="goWorkout('plans')">📋 ${t("choosePlan")}</button>`}
  </div>
  ${day?`<div class="card wk-list-card">${day.exercises.map(n=>{const e=exByName(n);return e?exRowHtml(e,setsMap):""}).join("")}</div>`:""}
  <div class="wk-links">
    <button onclick="goWorkout('exercises')">📚 ${L("كل التمارين","All exercises")}</button>
    <button onclick="goWorkout('plans')">📋 ${t("plans")}</button>
    <button onclick="goWorkout('history')">🕘 ${t("history")}</button>
  </div>`;
}

/* ----- all exercises: search + muscle chips only, clean rows ----- */
function renderExercisesTab(){
  exFilter.equip="";
  const muscles=[...new Set(window.EXERCISES.map(e=>e[2]))];
  $("view").innerHTML=`${wkSubHead("📚 "+L("كل التمارين","All exercises"))}
  <div class="card wk-list-card">
    <input class="wk-search" placeholder="🔍 ${L("دوّر على تمرين…","Search exercises…")}"
      value="${esc(exFilter.q)}" oninput="exFilter.q=this.value;renderWorkoutList()">
    <div class="chips wk-chips">
      <button class="chip ${!exFilter.muscle?"on":""}" onclick="exFilter.muscle='';render()">${t("allFilter")}</button>
      ${muscles.map(m=>`<button class="chip ${exFilter.muscle===m?"on":""}" onclick="exFilter.muscle='${esc(m)}';render()">${esc(m)}</button>`).join("")}
    </div>
    <p class="muted small wk-count" id="exCount"></p>
    <div id="exList"></div>
  </div>`;
  renderWorkoutList();
}
function exListHtml(list){
  if(!list.length)return `<div class="empty"><span class="ic">🔍</span>${L("مفيش تمرين بالاسم ده","No exercise matches")}</div>`;
  const setsMap=lastSetsMap();
  return `<div class="wk-list">${list.map(e=>exRowHtml(e,setsMap)).join("")}</div>`;
}
function renderWorkoutList(){
  const el=$("exList");if(!el)return;
  const all=window.EXERCISES.filter(e=>(!exFilter.muscle||e[2]===exFilter.muscle)
    &&(!exFilter.q||norm(e[0]).includes(norm(exFilter.q))||norm(e[1]).includes(norm(exFilter.q))));
  el.innerHTML=exListHtml(all.slice(0,60));
  const c=$("exCount");
  if(c)c.textContent=all.length>60
    ?L("عرض أول 60 من "+all.length+" — دوّر أو اختار عضلة","Showing first 60 of "+all.length+" — search or pick a muscle")
    :all.length+" "+t("exercises");
}

/* ----- plans (+ free workout / cardio live here, out of the way) ----- */
function renderPlansTab(){
  $("view").innerHTML=`${wkSubHead("📋 "+t("plans"))}
  <div class="card wk-list-card">
    ${(window.PLANS||[]).map(p=>`<div class="listitem"><div class="grow">
      <b>${esc(AR()||lang==="ur"?p.nameAr:p.nameEn)}</b>
      <div class="muted small">${p.days.length} ${t("day")} · ${p.days.map(d=>esc(d.titleAr)).join(" / ")}</div></div>
      ${DB.planId===p.id?`<span class="chip on shrink">✓ ${L("خطتك","Your plan")}</span>`
        :`<button class="btn small shrink" onclick="DB.planId='${esc(p.id)}';saveDB();goWorkout('today')">${L("اختارها","Choose")}</button>`}
    </div>`).join("")}
  </div>
  <div class="wk-links">
    <button onclick="startFreeWorkout()">🆓 ${t("freeWorkout")}</button>
    <button onclick="cardioModal()">🏃 ${t("cardio")}</button>
  </div>`;
}

/* ----- history ----- */
function renderHistoryTab(){
  $("view").innerHTML=`${wkSubHead("🕘 "+t("history"))}
  ${DB.workouts.length?`<div class="card wk-list-card">
    ${[...DB.workouts].reverse().slice(0,30).map(w=>`<div class="listitem"><div class="grow">
      <b>${esc(w.title)}</b>
      <div class="muted small">${w.date} · ${w.exercises?w.exercises.length:0} ${t("exercises")}${w.kcal?" · ~"+Math.round(w.kcal)+" "+t("kcal"):""}</div></div>
      <button class="iconbtn" onclick="editWorkout('${esc(w.id)}')">✏️</button>
      <button class="iconbtn" onclick="confirmBox('${t("del")}?',()=>{DB.workouts=DB.workouts.filter(x=>x.id!=='${esc(w.id)}');saveDB();render()})">🗑️</button>
    </div>`).join("")}</div>`
  :`<div class="card"><div class="empty"><span class="ic">🏋️</span>${t("emptyWorkout")}</div></div>`}`;
}

/* ----- exercise detail: demo, sets×reps, one button, cues collapsed ----- */
async function exerciseDetail(nameEn){
  const e=exByName(nameEn);if(!e)return;
  const imgs=(await loadExImages())[nameEn];
  const alt=window.EXERCISES.filter(x=>x[2]===e[2]&&x[1]!==nameEn).slice(0,5);
  const last=lastPerformance(nameEn),sets=defaultSets(nameEn);
  const inSession=!!(activeWorkout&&activeWorkout.exercises.some(x=>x.nameEn===nameEn));
  modal(`<div class="player">
    ${imgs&&imgs.length?`<img id="demoImg" src="${imgs[0]}" loading="lazy" class="player-img">`
      :`<div class="player-stick">${stickDemo(e[2])}</div>`}
    <div class="player-badge">▶ ${L("عرض متحرك","Animated demo")}</div>
    ${imgs&&imgs.length>1?`<button class="iconbtn wk-demo-btn" id="demoBtn"
      onclick="toggleDemo(${JSON.stringify(imgs).replace(/"/g,"&quot;")})">⏸️</button>`:""}
  </div>
  <h2 class="wk-detail-name">${esc(exName(e))}</h2>
  <p class="wk-detail-meta"><span class="muscle-tag">${esc(e[2])}</span>
    <b>${sets.length} ${t("sets")} × ${sets[0].reps} ${t("reps")}</b>
    ${last?`<span class="muted small">· ${t("lastTime")} ${Math.max(...last.sets.map(s=>s.weight))}kg</span>`:""}</p>
  <button class="btn wk-big-btn" onclick="${activeWorkout
      ?`addExerciseToSession(wkDec('${wkEnc(nameEn)}'))`
      :`startSingleExercise(wkDec('${wkEnc(nameEn)}'))`}">${
    activeWorkout
      ?(inSession?"🏋️ "+L("روح للتمرين ده في جلستك","Go to it in your session")
                 :"➕ "+L("ضيفه لتمرينك","Add to your workout"))
      :"▶️ "+L("ابدأ التمرين ده","Start this exercise")}</button>
  <details class="wk-cues">
    <summary>💡 ${L("طريقة الأداء الصح","How to do it right")}</summary>
    <p>${esc(e[5])}</p>
    <p class="muted small">${esc(e[3])} · ${esc(e[4])}${last
      ?` · ${t("oneRm")} ≈ ${Math.round(Math.max(...last.sets.map(s=>s.weight*(1+s.reps/30))))}kg`:""}</p>
    ${alt.length?`<p class="muted small">${L("بدائل لنفس العضلة:","Alternatives:")}</p>
      <div class="chips">${alt.map(a=>`<button class="chip" onclick="exerciseDetail(wkDec('${wkEnc(a[1])}'))">${esc(exName(a))}</button>`).join("")}</div>`:""}
    <a class="btn secondary" style="text-decoration:none" target="_blank"
      href="https://www.youtube.com/results?search_query=${encodeURIComponent(nameEn+" exercise form")}">
      ${L("🎬 شاهد فيديو (أونلاين)","🎬 Watch video (online)")}</a>
  </details>`);
  if(imgs&&imgs.length>1)startDemo(imgs);
}
function exerciseDetailRefreshSpeed(btn){
  btn.parentElement.querySelectorAll(".navpill").forEach(b=>b.classList.remove("on"));
  btn.classList.add("on");
}
function stickDemo(muscle){
  return `<svg viewBox="0 0 200 160" width="220" height="176">
  <style>@keyframes lift{0%,100%{transform:translateY(0)}50%{transform:translateY(-26px)}}.bar{animation:lift 1.6s ease-in-out infinite}</style>
  <circle cx="100" cy="34" r="15" fill="#0057d9"/>
  <line x1="100" y1="49" x2="100" y2="96" stroke="#05080d" stroke-width="9" stroke-linecap="round"/>
  <line x1="100" y1="96" x2="76" y2="140" stroke="#05080d" stroke-width="9" stroke-linecap="round"/>
  <line x1="100" y1="96" x2="124" y2="140" stroke="#05080d" stroke-width="9" stroke-linecap="round"/>
  <g class="bar"><line x1="100" y1="62" x2="62" y2="86" stroke="#05080d" stroke-width="8" stroke-linecap="round"/>
  <line x1="100" y1="62" x2="138" y2="86" stroke="#05080d" stroke-width="8" stroke-linecap="round"/>
  <rect x="34" y="72" width="56" height="16" rx="8" fill="#0057d9"/><rect x="110" y="72" width="56" height="16" rx="8" fill="#0057d9"/></g>
  <text x="100" y="156" text-anchor="middle" font-size="13" fill="#496581">${esc(muscle)}</text></svg>`;
}
function startSingleExercise(nameEn){
  const e=exByName(nameEn);
  activeWorkout={id:uid(),date:todayStr(),title:e?exName(e):nameEn,planId:null,
    exercises:[{nameEn,sets:defaultSets(nameEn)}]};
  workoutTab="today";closeModal();view="workout";render();
}
function addExerciseToSession(nameEn){
  if(!activeWorkout)return startSingleExercise(nameEn);
  let i=activeWorkout.exercises.findIndex(x=>x.nameEn===nameEn);
  if(i<0){activeWorkout.exercises.push({nameEn,sets:defaultSets(nameEn)});i=activeWorkout.exercises.length-1}
  sessionIdx=i;sessionAddOpen=false;closeModal();view="workout";render();
}

/* ----- session: one exercise big, rest timer prominent, stats behind «تفاصيل» ----- */
function bestWeight(nameEn){
  let best=0;
  DB.workouts.forEach(w=>(w.exercises||[]).forEach(ex=>{
    if(ex.nameEn===nameEn)(ex.sets||[]).forEach(s=>{if(s.weight>best)best=s.weight})}));
  return best;
}
function sessionGo(i){sessionIdx=i;sessionDetails=false;render();$("view").scrollTop=0}
function toggleSetDone(ei,si){
  const s=activeWorkout.exercises[ei].sets[si];
  s.done=!s.done;render();
  if(s.done)startRest(90);
}
function addSet(ei){
  const sets=activeWorkout.exercises[ei].sets,lastSet=sets[sets.length-1];
  sets.push({weight:lastSet?lastSet.weight:20,reps:lastSet?lastSet.reps:10,done:false});
  render();
}
function removeSessionExercise(ei){
  activeWorkout.exercises.splice(ei,1);
  sessionIdx=Math.max(0,Math.min(sessionIdx,activeWorkout.exercises.length-1));
  sessionDetails=false;render();
}
function setStep(ei,si,key,d){
  const s=activeWorkout.exercises[ei].sets[si];
  s[key]=Math.max(0,Math.round((s[key]+d)*10)/10);
  const el=$("set-"+ei+"-"+si+"-"+key);
  if(el)el.value=s[key];else render();
}
function sessionExSearch(q){
  const el=$("sesEx");if(!el)return;
  if(!norm(q)){el.innerHTML="";return}
  el.innerHTML=window.EXERCISES
    .filter(e=>norm(e[0]).includes(norm(q))||norm(e[1]).includes(norm(q))||norm(e[2]).includes(norm(q)))
    .slice(0,10)
    .map(e=>`<div class="listitem">${exThumb(e)}<div class="grow"><b>${esc(exName(e))}</b>
      <div class="muted small">${esc(e[2])}</div></div>
      <button class="btn small shrink" onclick="addExerciseToSession(wkDec('${wkEnc(e[1])}'))">${t("add")}</button></div>`).join("")
    ||`<p class="muted small">${L("مفيش تمرين بالاسم ده","No exercise matches")}</p>`;
}
function renderSession(){
  if(sessionForId!==activeWorkout.id){
    sessionForId=activeWorkout.id;sessionIdx=0;sessionDetails=false;sessionAddOpen=false;workoutTab="today";
  }
  const exs=activeWorkout.exercises;
  const head=`<div class="wk-session-head"><span class="muted small">🏋️ ${esc(activeWorkout.title)}</span>
    ${exs.length?`<span class="badge">${L("تمرين","Exercise")} ${Math.min(sessionIdx+1,exs.length)} ${L("من","of")} ${exs.length}</span>`:""}</div>`;
  if(!exs.length){
    $("view").innerHTML=`${head}
    <div class="card"><div class="empty"><span class="ic">🏋️</span>
      ${L("اختار أول تمرين وابدأ","Pick your first exercise")}</div>
      <input placeholder="🔍 ${L("دوّر بالاسم أو العضلة…","Search by name or muscle…")}" oninput="sessionExSearch(this.value)">
      <div id="sesEx"></div></div>
    <button class="wk-textlink" onclick="activeWorkout=null;clearInterval(restInt);render()">${t("cancel")}</button>`;
    return;
  }
  sessionIdx=Math.max(0,Math.min(sessionIdx,exs.length-1));
  const ex=exs[sessionIdx],e=exByName(ex.nameEn),ei=sessionIdx;
  const totalSets=exs.reduce((a,x)=>a+x.sets.length,0);
  const doneSets=exs.reduce((a,x)=>a+x.sets.filter(s=>s.done).length,0);
  const last=lastPerformance(ex.nameEn);
  const volume=exs.reduce((a,x)=>a+x.sets.filter(s=>s.done).reduce((b,s)=>b+s.weight*s.reps,0),0);
  const cur1rm=Math.round(Math.max(0,...ex.sets.map(s=>s.weight*(1+s.reps/30))));
  const pr=Math.max(bestWeight(ex.nameEn),Math.max(0,...ex.sets.map(s=>s.weight)));
  $("view").innerHTML=`${head}
  <div class="bar wk-progress"><i style="width:${totalSets?doneSets/totalSets*100:0}%"></i></div>
  <div class="card wk-current">
    <button class="wk-current-head" onclick="exerciseDetail(wkDec('${wkEnc(ex.nameEn)}'))">
      ${e?exThumb(e):`<span class="ex-thumb ex-thumb-fallback">🏋️</span>`}
      <span class="grow wk-row-main"><b class="wk-current-name">${e?esc(exName(e)):esc(ex.nameEn)}</b>
        <span class="muted small">${e?esc(e[2])+" · ":""}${L("اضغط لعرض الحركة","Tap to see the demo")} ▶</span></span>
    </button>
    <div class="set-head wk-set-head"><span>#</span><span>kg</span><span>${t("reps")}</span><span>✓</span></div>
    ${ex.sets.map((s,si)=>`<div class="setrow wk-setrow ${s.done?"set-done":""}"><b>${si+1}</b>
      <div class="stepper wk-stepper">
        <button class="step-btn" onclick="setStep(${ei},${si},'weight',-2.5)">−</button>
        <input id="set-${ei}-${si}-weight" type="number" value="${s.weight}"
          onchange="activeWorkout.exercises[${ei}].sets[${si}].weight=num(this.value)" aria-label="kg">
        <button class="step-btn" onclick="setStep(${ei},${si},'weight',2.5)">＋</button></div>
      <div class="stepper wk-stepper">
        <button class="step-btn" onclick="setStep(${ei},${si},'reps',-1)">−</button>
        <input id="set-${ei}-${si}-reps" type="number" value="${s.reps}"
          onchange="activeWorkout.exercises[${ei}].sets[${si}].reps=num(this.value)" aria-label="reps">
        <button class="step-btn" onclick="setStep(${ei},${si},'reps',1)">＋</button></div>
      <button class="iconbtn done-btn ${s.done?"on":""}" onclick="toggleSetDone(${ei},${si})"
        aria-label="✓">✓</button>
    </div>`).join("")}
    <button class="btn ghost small" onclick="addSet(${ei})">＋ ${t("sets")}</button>
  </div>
  <div class="card rest-hero wk-rest">
    <div class="muted small">⏱️ ${t("restTimer")}</div>
    <div class="timer" id="restClock">--:--</div>
    <div class="chips" style="justify-content:center">
      ${[60,90,120,180].map(s=>`<button class="chip" onclick="startRest(${s})">${s}s</button>`).join("")}
    </div>
  </div>
  <div class="row wk-session-nav">
    ${ei<exs.length-1
      ?`<button class="btn wk-big-btn" onclick="sessionGo(${ei+1})">${L("التمرين اللي بعده","Next exercise")} <span class="wk-arrow">›</span></button>
        <button class="btn ghost shrink" onclick="finishWorkout()">✅ ${t("finishWorkout")}</button>`
      :`<button class="btn wk-big-btn" onclick="finishWorkout()">✅ ${t("finishWorkout")}</button>`}
  </div>
  ${ei>0?`<button class="wk-textlink" onclick="sessionGo(${ei-1})"><span class="wk-arrow wk-arrow-back">›</span> ${L("التمرين اللي قبله","Previous exercise")}</button>`:""}
  <div class="card wk-list-card">
    ${exs.map((x,i)=>{const xe=exByName(x.nameEn),d=x.sets.filter(s=>s.done).length;
      return `<button class="wk-row wk-mini-row ${i===ei?"on":""}" onclick="sessionGo(${i})">
        <span class="grow wk-row-main"><b>${xe?esc(exName(xe)):esc(x.nameEn)}</b></span>
        <span class="wk-sets">${d}/${x.sets.length} ✓</span></button>`}).join("")}
    ${sessionAddOpen
      ?`<input placeholder="🔍 ${t("addExercise")}" oninput="sessionExSearch(this.value)"><div id="sesEx"></div>`
      :`<button class="btn ghost small" onclick="sessionAddOpen=true;render()">＋ ${t("addExercise")}</button>`}
  </div>
  <button class="wk-textlink" onclick="sessionDetails=!sessionDetails;render()">
    ${sessionDetails?L("إخفاء التفاصيل","Hide details"):L("تفاصيل","Details")} ${sessionDetails?"▴":"▾"}</button>
  ${sessionDetails?`<div class="card wk-list-card">
    <div class="listitem"><div class="grow">${L("الحجم المنجز","Volume done")}</div><b>${Math.round(volume)} kg</b></div>
    <div class="listitem"><div class="grow">${t("oneRm")}</div><b>≈ ${cur1rm} kg</b></div>
    <div class="listitem"><div class="grow">🏆 ${t("records")}</div><b>${pr} kg</b></div>
    ${last?`<div class="listitem"><div class="grow">${t("lastTime")}</div>
      <b>${last.sets.map(s=>s.weight+"×"+s.reps).join(" · ")}</b></div>
      <div class="listitem"><div class="grow">💡 ${t("suggested")}</div>
      <b>${Math.max(...last.sets.map(s=>s.weight))+2.5} kg</b></div>`:""}
    <button class="btn danger small" onclick="removeSessionExercise(${ei})">🗑️ ${L("شيل التمرين ده","Remove this exercise")}</button>
  </div>`:""}
  <button class="wk-textlink wk-cancel" onclick="activeWorkout=null;clearInterval(restInt);render()">${L("إلغاء التمرين","Cancel workout")}</button>`;
}

/* ---------- charts: blue gradient ---------- */
function drawChart(id,pts,color,goal){
  const cv=$(id);if(!cv)return;const dpr=window.devicePixelRatio||1;
  cv.width=cv.clientWidth*dpr;cv.height=190*dpr;
  const ctx=cv.getContext("2d");ctx.scale(dpr,dpr);
  const W=cv.clientWidth,H=190,pad=30;
  const ys=pts.map(p=>p.y).concat(goal?[goal]:[]);
  let mn=Math.min(...ys),mx=Math.max(...ys);if(mx-mn<1){mx+=1;mn-=1}
  const X=i=>pad+(W-pad*2)*(pts.length===1?0.5:i/(pts.length-1));
  const Y=v=>H-pad-(H-pad*2)*(v-mn)/(mx-mn);
  ctx.strokeStyle=document.body.classList.contains("dark")?"rgba(168,189,211,.28)":"rgba(0,87,217,.16)";ctx.lineWidth=1;
  for(let i=0;i<=3;i++){const y=pad+(H-pad*2)*i/3;
    ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-pad,y);ctx.stroke()}
  if(goal){ctx.setLineDash([5,5]);ctx.strokeStyle=document.body.classList.contains("dark")?"#ffffff":"#05080d";ctx.beginPath();
    ctx.moveTo(pad,Y(goal));ctx.lineTo(W-pad,Y(goal));ctx.stroke();ctx.setLineDash([])}
  const grad=ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,"rgba(0,132,255,.28)");grad.addColorStop(1,"rgba(0,87,217,0)");
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(X(i),Y(p.y)):ctx.moveTo(X(i),Y(p.y)));
  ctx.lineTo(X(pts.length-1),H-pad);ctx.lineTo(X(0),H-pad);ctx.closePath();
  ctx.fillStyle=grad;ctx.fill();
  const line=ctx.createLinearGradient(0,0,W,0);
  line.addColorStop(0,"#0057d9");line.addColorStop(1,"#00a6e8");
  ctx.strokeStyle=line;ctx.lineWidth=3;ctx.lineJoin="round";ctx.beginPath();
  pts.forEach((p,i)=>i?ctx.lineTo(X(i),Y(p.y)):ctx.moveTo(X(i),Y(p.y)));ctx.stroke();
  ctx.fillStyle="#0057d9";pts.forEach((p,i)=>{ctx.beginPath();ctx.arc(X(i),Y(p.y),3.5,0,7);ctx.fill()});
  ctx.fillStyle=document.body.classList.contains("dark")?"#a8bdd3":"#315b83";ctx.font="11px sans-serif";
  ctx.fillText(Math.round(mx),2,Y(mx)+4);ctx.fillText(Math.round(mn),2,Y(mn)+4);
  if(pts.length)ctx.fillText(pts[pts.length-1].x,W-78,H-6);
}
