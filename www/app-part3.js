// تمرينتك Part 3: TDEE screen + هدهد/Koki upgrade (loaded after app-part2.js, overrides).
// Loaded AFTER app-part2.js; function declarations here override earlier ones.
// New profile fields used: bodyFat, goalRate, macroPreset, proteinPerKg,
const isAr=()=>lang==="ar";
const hudPick=a=>a[Math.floor(Math.random()*a.length)];
const hudEnc=s=>encodeURIComponent(String(s)).replace(/'/g,"%27");
const hudClamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function tdProteinPerKg(preset,goal){
  if(preset==="high")return goal==="lose"?2.2:2.0;
  if(preset==="lowcarb")return goal==="lose"?2.0:1.8;
  return goal==="lose"?1.8:1.6;
}
function tdActivityMult(job,steps,days,intensity){
  const jobAdj={desk:0.05,standing:0.18,physical:0.38}[job]??0.05;
  const stepsAdj=Math.min(0.24,Math.max(0,(+steps||0))/1000*0.012);
  const per={light:0.15,moderate:0.28,hard:0.42}[intensity]??0.28;
  const trainAdj=(+days||0)*per/7;
  const base=1.15;
  return{base,jobAdj,stepsAdj,trainAdj,mult:hudClamp(base+jobAdj+stepsAdj+trainAdj,1.2,2.1)};
}
function calcTargets(p){
  p=p||(typeof DB!=="undefined"?DB.profile:null)||{};
  const weight=+p.weight||70,height=+p.height||170,age=+p.age||30;
  const bmrMifflin=10*weight+6.25*height-5*age+(p.gender==="male"?5:-161);
  let bmrKatch=null;
  if(+p.bodyFat>0){const lean=weight*(1-Math.min(60,+p.bodyFat)/100);bmrKatch=370+21.6*lean}
  const bmr=bmrKatch!=null?bmrKatch:bmrMifflin;
  let mult;
  if(p.job&&p.steps!=null)mult=tdActivityMult(p.job,p.steps,p.days,p.intensity).mult;
  else mult=[1.2,1.375,1.55,1.725,1.9][p.activity]||1.55;
  const tdee=bmr*mult;
  let delta=0;
  if(p.goal==="lose")delta=-(+p.goalRate>0?Math.min(1,+p.goalRate)*7700/7:500);
  else if(p.goal==="gain")delta=(+p.goalRate>0?Math.min(0.5,+p.goalRate)*7700/7:250);
  const floor=p.gender==="female"?1200:1500;
  const target=Math.max(floor,Math.round(tdee+delta));
  const preset=p.macroPreset||"balanced";
  const ppk=+p.proteinPerKg>0?+p.proteinPerKg:tdProteinPerKg(preset,p.goal);
  const protein=Math.round(weight*ppk);
  let fat=preset==="lowcarb"?Math.round(target*0.40/9)
    :Math.max(Math.round(weight*0.7),Math.round(target*0.25/9));
  fat=Math.max(30,fat);
  let carbs=Math.round((target-protein*4-fat*9)/4);
  if(carbs<0){fat=Math.max(25,Math.round((target-protein*4)/9));carbs=Math.max(0,Math.round((target-protein*4-fat*9)/4))}
  const waterMl=Math.round(weight*33);
  return{bmr:Math.round(bmr),tdee:Math.round(tdee),target,protein,carbs,fat,waterMl,
    waterGlasses:Math.max(4,Math.round(waterMl/250)),mult:+mult.toFixed(2),
    bmrMifflin:Math.round(bmrMifflin),bmrKatch:bmrKatch!=null?Math.round(bmrKatch):null,
    delta:Math.round(delta),floor};
}
function tdAdaptive(){
  const w=[...(DB.weights||[])].sort((a,b)=>a.date.localeCompare(b.date));
  const byDay={};(DB.foods||[]).forEach(f=>byDay[f.date]=(byDay[f.date]||0)+f.kcal);
  const foodDays=Object.keys(byDay).length;
  if(w.length<4||foodDays<7)return{ok:false,weights:w.length,foodDays,span:0};
  const span=(new Date(w[w.length-1].date)-new Date(w[0].date))/864e5;
  if(span<14)return{ok:false,weights:w.length,foodDays,span:Math.round(span)};
  const inSpan=Object.entries(byDay).filter(([d])=>d>=w[0].date&&d<=w[w.length-1].date);
  const days=inSpan.length>=7?inSpan:Object.entries(byDay);
  const avgIntake=days.reduce((a,[,v])=>a+v,0)/days.length;
  const changePerWeek=(w[w.length-1].weight-w[0].weight)/span*7;
  return{ok:true,estTdee:Math.round(avgIntake-changePerWeek*7700/7),
    avgIntake:Math.round(avgIntake),changePerWeek,foodDays:days.length,span:Math.round(span)};
}
let tdeeState=null;
function openTdee(){view="tdee";render()}
function tdInitState(){
  const p=DB.profile||{};
  const preset=p.macroPreset||"balanced";
  tdeeState={
    gender:p.gender||"male",goal:p.goal||"lose",
    age:+p.age||28,height:+p.height||175,weight:+p.weight||80,
    bodyFat:+p.bodyFat||0,goalWeight:+p.goalWeight||+p.weight||75,
    job:p.job||(p.activity>=4?"physical":p.activity===3?"standing":"desk"),
    steps:p.steps!=null?+p.steps:[3000,5000,7500,10000,13000][p.activity]||6000,
    days:p.days!=null?+p.days:3,intensity:p.intensity||"moderate",
    goalRate:+p.goalRate>0?+p.goalRate:(p.goal==="gain"?0.25:p.goal==="maintain"?0:0.5),
    macroPreset:preset,
    proteinPerKg:+p.proteinPerKg>0?+p.proteinPerKg:tdProteinPerKg(preset,p.goal||"lose")};
}
function tdSlider(key,label,min,max,step,unit){
  const v=tdeeState[key];
  return `<div class="slider-row"><div class="row" style="align-items:center">
    <label class="grow">${label}</label>
    <span class="slider-val shrink"><input id="tdNum_${key}" type="number" min="${min}" max="${max}" step="${step}"
      value="${v}" style="width:84px;margin:0;padding:8px;text-align:center"
      oninput="tdeeSet('${key}',this.value)"> ${unit}</span></div>
    <input id="td_${key}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"
      style="width:100%" oninput="tdeeSet('${key}',this.value)"></div>`;
}
function tdPickCards(key,options){
  return `<div class="tdee-grid" data-pick="${key}">${options.map(([v,ic,l,sub])=>
    `<button type="button" class="pick-card ${tdeeState[key]===v?"selected":""}"
      onclick="tdeePick('${key}','${v}',this)"><span class="pick-ic">${ic}</span>
      <b>${l}</b>${sub?`<span class="muted small">${sub}</span>`:""}</button>`).join("")}</div>`;
}
function renderTdee(){
  tdInitState();const ar=isAr(),s=tdeeState;
  const hist=(DB.targetHistory||[]).slice(-8).reverse();
  $("view").innerHTML=`
  <div class="tdee-hero"><h2>🔥 ${ar?"سعرات جسمك واحتياجك اليومي":"Your body calories & daily needs"}</h2>
    <p>${ar?"حرّك المؤشرات وشوف نتيجتك لحظيًا مع شرح بسيط لكل رقم."
      :"Move the sliders and see live results, with every number explained simply."}</p></div>
  <div class="card"><div class="section-title">🧍 ${ar?"بيانات جسمك":"Your body"}</div>
    ${tdPickCards("gender",[["male","♂️",t("male"),""],["female","♀️",t("female"),""]])}
    ${tdSlider("age",t("age"),14,90,1,ar?"سنة":"yrs")}
    ${tdSlider("height",t("height"),120,220,1,ar?"سم":"cm")}
    ${tdSlider("weight",t("weight"),35,250,0.5,ar?"كغ":"kg")}
    ${tdSlider("bodyFat",ar?"نسبة الدهون % (0 = مش عارف)":"Body fat % (0 = unknown)",0,50,0.5,"%")}
    <p class="explain">${ar?"لو عارف نسبة دهونك هنستخدم Katch-McArdle الأدق (على كتلتك العضلية)، ومن غيرها Mifflin-St Jeor."
      :"With body-fat % we use the more accurate Katch-McArdle; otherwise Mifflin-St Jeor."}</p>
    ${tdSlider("goalWeight",t("goalWeight"),35,250,0.5,ar?"كغ":"kg")}
  </div>
  <div class="card"><div class="section-title">🎯 ${ar?"هدفك وسرعته":"Goal & pace"}</div>
    ${tdPickCards("goal",[["lose","📉",t("lose"),""],["maintain","⚖️",t("maintain"),""],["gain","📈",t("gain"),""]])}
    ${tdSlider("goalRate",ar?"معدل التغيير في الأسبوع":"Rate of change per week",0,1,0.05,ar?"كغ/أسبوع":"kg/week")}
    <p class="explain">${ar?"نزول آمن: 0.25–0.75 كغ/أسبوع (حد أقصى 1)، زيادة نظيفة: 0.1–0.3 (حد أقصى 0.5). كل كيلو دهون ≈7700 سعرة."
      :"Safe loss: 0.25–0.75 kg/week (max 1); lean gain: 0.1–0.3 (max 0.5). 1 kg fat ≈ 7700 kcal."}</p>
  </div>
  <div class="card"><div class="section-title">🚶 ${ar?"نشاطك اليومي بالتفصيل":"Your daily activity in detail"}</div>
    <label>${ar?"طبيعة شغلك":"Your job type"}</label>
    ${tdPickCards("job",[["desk","🪑",ar?"مكتبي":"Desk",ar?"قاعد أغلب اليوم":"Mostly sitting"],
      ["standing","🧍",ar?"واقف/حركة":"Standing",ar?"مدرس، بائع":"Teacher, retail"],
      ["physical","🦺",ar?"بدني":"Physical",ar?"بناء، توصيل":"Construction, delivery"]])}
    ${tdSlider("steps",ar?"خطواتك في اليوم (متوسط)":"Steps per day (average)",0,25000,250,ar?"خطوة":"steps")}
    ${tdSlider("days",ar?"أيام التمرين في الأسبوع":"Training days per week",0,7,1,ar?"يوم":"days")}
    <label>${ar?"شدة التمرين":"Training intensity"}</label>
    ${tdPickCards("intensity",[["light","🌱",ar?"خفيفة":"Light",ar?"مشي، يوغا":"Walking, yoga"],
      ["moderate","💪",ar?"متوسطة":"Moderate",ar?"حديد/جري":"Weights / run"],
      ["hard","🔥",ar?"عالية":"Hard",ar?"حديد تقيل، HIIT":"Heavy lifting, HIIT"]])}
    <p class="explain">${ar?"معامل النشاط بيتبني قدامك: أساس + شغل + خطوات + تمرين. التفصيل تحت."
      :"Your activity multiplier is built transparently: base + job + steps + training."}</p>
  </div>
  <div class="card"><div class="section-title">🍽️ ${ar?"توزيع الماكروز":"Macro split"}</div>
    ${tdPickCards("macroPreset",[["balanced","⚖️",ar?"متوازن":"Balanced",ar?"لأغلب الناس":"For most"],
      ["high","🥩",ar?"بروتين عالي":"High-protein",ar?"شبع وحفاظ على العضل":"Fullness & muscle"],
      ["lowcarb","🥑",ar?"كربوهيدرات قليلة":"Low-carb",ar?"دهون أعلى":"Higher fat"]])}
    ${tdSlider("proteinPerKg",ar?"البروتين لكل كيلو من وزنك":"Protein per kg bodyweight",1.2,2.6,0.1,"g/kg")}
    <p class="explain">${ar?"البروتين بيحافظ على عضلاتك وبيشبعك. 1.6–2.2 جم/كغ نطاق ممتاز، والأعلى مفيد وقت التنشيف."
      :"Protein protects muscle and keeps you full. 1.6–2.2 g/kg is great; higher helps while cutting."}</p>
  </div>
  <div id="tdeePreview" class="preview-box"></div>
  <button class="btn" onclick="tdeeSave()">💾 ${ar?"احفظ وطبّق الهدف ده":"Save & apply this target"}</button>
  <p class="muted small">${ar?"الحفظ بيحدّث هدفك في كل التطبيق وبيتسجل في السجل تحت."
    :"Saving updates your target everywhere and logs it below."}</p>
  ${hist.length?`<div class="card"><div class="section-title">🕘 ${ar?"سجل أهدافك":"Target history"}</div>
    ${hist.map(h=>`<div class="listitem"><div class="grow"><b>${h.target} ${t("kcal")}</b>
      <span class="muted small">· TDEE ${h.tdee} · P${h.protein} C${h.carbs} F${h.fat}${h.weight?` · ${h.weight}kg`:""}</span></div>
      <span class="muted small shrink">${esc(h.date)}</span></div>`).join("")}</div>`:""}
  <p class="muted small">${t("disclaimerText")}</p>`;
  tdeeSyncRateSlider();tdeeUpdate();
}
function tdeeSyncRateSlider(){
  const s=tdeeState,r=$("td_goalRate"),n=$("tdNum_goalRate");if(!r)return;
  const max=s.goal==="gain"?0.5:1;
  r.max=max;if(n)n.max=max;
  const dis=s.goal==="maintain";r.disabled=dis;if(n)n.disabled=dis;
  r.value=s.goalRate;if(n)n.value=s.goalRate;
}
function tdeeSet(key,val){
  if(!tdeeState)tdInitState();
  tdeeState[key]=num(val);
  const r=$("td_"+key),n=$("tdNum_"+key);
  if(r&&document.activeElement!==r)r.value=tdeeState[key];
  if(n&&document.activeElement!==n)n.value=tdeeState[key];
  tdeeUpdate();
}
function tdeePick(key,val,el){
  if(!tdeeState)tdInitState();
  tdeeState[key]=val;
  if(el&&el.parentElement)[...el.parentElement.querySelectorAll(".pick-card")]
    .forEach(c=>c.classList.toggle("selected",c===el));
  if(key==="goal"){
    if(val==="maintain")tdeeState.goalRate=0;
    else if(val==="gain")tdeeState.goalRate=hudClamp(tdeeState.goalRate||0.25,0.05,0.5);
    else tdeeState.goalRate=hudClamp(tdeeState.goalRate||0.5,0.1,1);
    tdeeSyncRateSlider();
  }
  if(key==="macroPreset"){
    tdeeState.proteinPerKg=tdProteinPerKg(val,tdeeState.goal);
    const r=$("td_proteinPerKg"),n=$("tdNum_proteinPerKg");
    if(r)r.value=tdeeState.proteinPerKg;if(n)n.value=tdeeState.proteinPerKg;
  }
  tdeeUpdate();
}
function tdProjection(s){
  const ar=isAr();
  if(s.goal==="maintain"||!s.goalWeight||!(s.goalRate>0))return"";
  const diff=s.goalWeight-s.weight;
  if(Math.abs(diff)<0.1)return ar?"🎉 انت عند وزنك المستهدف بالفعل!":"🎉 You're already at your goal weight!";
  if((s.goal==="lose"&&diff>0)||(s.goal==="gain"&&diff<0))
    return ar?"⚠️ الوزن المستهدف عكس هدفك — عدّل واحد فيهم.":"⚠️ Goal weight opposes your goal — adjust one.";
  const weeks=Math.abs(diff)/s.goalRate;
  const date=new Date(Date.now()+weeks*7*864e5);
  let ds;try{ds=date.toLocaleDateString(ar?"ar-EG":"en-GB",{day:"numeric",month:"long",year:"numeric"})}catch(e){ds=todayStr(date)}
  return ar?`🗓️ بمعدل ${s.goalRate} كغ/أسبوع توصل لـ${s.goalWeight} كغ بعد حوالي <b>${Math.ceil(weeks)} أسبوع</b> (${ds}). خريطة مش وعد، الوزن بيتحرك بموجات.`
    :`🗓️ At ${s.goalRate} kg/week you reach ${s.goalWeight} kg in about <b>${Math.ceil(weeks)} weeks</b> (${ds}) if consistent. Real weight moves in waves — treat it as a map, not a promise.`;
}
function tdeeUpdate(){
  const box=$("tdeePreview");if(!box||!tdeeState)return;
  const ar=isAr(),s=tdeeState,c=calcTargets(s);
  const act=tdActivityMult(s.job,s.steps,s.days,s.intensity);
  const bmi=s.weight/Math.pow(s.height/100,2);
  const hM2=Math.pow(s.height/100,2);
  const bmiCat=bmi<18.5?(ar?"نحافة":"Underweight"):bmi<25?(ar?"طبيعي ✅":"Healthy ✅"):bmi<30?(ar?"وزن زائد":"Overweight"):(ar?"سمنة":"Obese");
  const pPct=Math.round(c.protein*4/c.target*100),cPct=Math.round(c.carbs*4/c.target*100),fPct=Math.max(0,100-pPct-cPct);
  const ad=tdAdaptive();
  const atFloor=c.target<=c.floor&&c.delta<0;
  box.innerHTML=`
  <div class="section-title">📊 ${ar?"نتيجتك":"Your results"}</div>
  <div class="stat-xl"><span class="muted small">${ar?"هدفك اليومي":"Daily target"}</span>
    <b>${c.target}</b><span>${t("kcal")} / ${ar?"يوم":"day"}</span>
    <div class="muted small">${c.delta===0?(ar?"تثبيت على احتياجك":"Maintenance at your TDEE")
      :`${c.delta>0?"+":""}${c.delta} ${t("kcal")} ${ar?"عن احتياجك":"vs your TDEE"} · ${s.goalRate} ${ar?"كغ/أسبوع":"kg/week"}`}</div></div>
  ${atFloor?`<div class="warn">⚠️ ${ar?`وصلت للحد الأدنى الآمن (${c.floor} سعرة). زوّد خطواتك بدل تقليل الأكل أكتر.`
    :`Your target hit the safe floor (${c.floor} kcal). Faster loss harms muscle and energy — add steps instead of cutting food further.`}</div>`:""}
  ${s.goal==="lose"&&s.goalRate>0.75?`<div class="warn">⚠️ ${ar?"معدل سريع جدًا؛ صعب تحافظ على عضلاتك. 0.5 كغ/أسبوع أذكى."
    :"Very fast; hard to keep muscle. 0.5 kg/week is smarter."}</div>`:""}
  <div class="tdee-grid">
    <div class="stat"><b>${c.bmr}</b>${ar?"الحرق الأساسي BMR":"BMR"}
      <div class="muted small">${c.bmrKatch!=null
        ?`Katch-McArdle ${c.bmrKatch} · Mifflin ${c.bmrMifflin}`
        :`Mifflin-St Jeor`}</div></div>
    <div class="stat"><b>${c.tdee}</b>${ar?"احتياجك الكلي TDEE":"TDEE"}
      <div class="muted small">× ${c.mult} ${ar?"نشاط":"activity"}</div></div>
    <div class="stat"><b>${bmi.toFixed(1)}</b>BMI · ${bmiCat}
      <div class="muted small">${ar?"الصحي لطولك":"Healthy range"}: ${(18.5*hM2).toFixed(0)}–${(24.9*hM2).toFixed(0)} kg</div></div>
    <div class="stat"><b>${c.waterGlasses} 🥤</b>${ar?"ماء يوميًا":"Water / day"}
      <div class="muted small">≈ ${(c.waterMl/1000).toFixed(1)} ${ar?"لتر":"L"} (33ml/kg)</div></div>
  </div>
  <p class="explain"><b>BMR</b> ${ar?"حرقك وانت مرتاح تمامًا. <b>TDEE</b> = BMR + حركتك وتمرينك. تاكل أقل منه تنزل، أكتر تزيد."
    :"is your burn at complete rest. <b>TDEE</b> adds movement and training. Eat below it to lose, above to gain."}</p>
  <div class="card" style="margin:0 0 10px"><b>${ar?"تفصيل معامل النشاط":"Activity multiplier breakdown"}: ×${c.mult}</b>
    <div class="muted small" style="line-height:1.9">
    • ${ar?"أساس المعيشة":"Base living"}: +${act.base.toFixed(2)}<br>
    • ${ar?"الشغل":"Job"}: +${act.jobAdj.toFixed(2)} · ${ar?"الخطوات":"Steps"} (${s.steps}): +${act.stepsAdj.toFixed(2)}<br>
    • ${ar?"التمرين":"Training"} (${s.days}×/${ar?"أسبوع":"week"}): +${act.trainAdj.toFixed(2)}</div></div>
  <b>${ar?"الماكروز اليومية":"Daily macros"}</b>
  <div class="muted small">${t("protein")} <b>${c.protein}g</b> (${pPct}%) · ${t("carbs")} <b>${c.carbs}g</b> (${cPct}%) · ${t("fat")} <b>${c.fat}g</b> (${fPct}%)</div>
  <div class="bar protein"><i style="width:${pPct}%"></i></div>
  <div class="bar carbs"><i style="width:${cPct}%"></i></div>
  <div class="bar fat"><i style="width:${fPct}%"></i></div>
  <p class="explain">${ar?"البروتين للعضل، الكربوهيدرات وقود التمرين، الدهون للهرمونات."
    :"Protein for muscle, carbs fuel training, fat supports hormones."}</p>
  ${tdProjection(s)?`<div class="ok">${tdProjection(s)}</div>`:""}
  <div class="card" style="margin:0"><b>🎯 ${ar?"احتياجك الحقيقي من بياناتك":"Your real TDEE from your data"}</b>
  ${ad.ok?`<p class="small">${ar?`من متوسط أكلك (<b>${ad.avgIntake}</b> سعرة/يوم، ${ad.foodDays} يوم) وتغيّر وزنك (${ad.changePerWeek>=0?"+":""}${ad.changePerWeek.toFixed(2)} كغ/أسبوع)، احتياجك الحقيقي ≈ <b>${ad.estTdee} سعرة</b> مقابل ${c.tdee} بالمعادلة.`
      :`From avg intake <b>${ad.avgIntake}</b> kcal/day (${ad.foodDays} days) and weight change (${ad.changePerWeek>=0?"+":""}${ad.changePerWeek.toFixed(2)} kg/week), real TDEE ≈ <b>${ad.estTdee} kcal</b> vs ${c.tdee} by formula.`}</p>
    <p class="explain">${ar?"ده أصدق رقم لأنه من جسمك، بشرط تسجيل صادق (الزيت والصوصات بتفرق). لو فرق عن المعادلة، صدّق بياناتك."
      :"The truest number, from your own body — if logging is honest. If it differs from the formula, trust your data."}</p>`
    :`<p class="small muted">${ar?`محتاجين بيانات أكتر: سجّل أكلك 7 أيام على الأقل (عندك ${ad.foodDays}) واوزن نفسك 4 مرات على مدى أسبوعين (عندك ${ad.weights}${ad.span?` على ${ad.span} يوم`:""}). بعدها الرقم ده أدق من أي معادلة.`
      :`Need more data: log food 7+ days (you have ${ad.foodDays}) and weigh in 4+ times over 2+ weeks (you have ${ad.weights}). Then this beats any formula.`}</p>`}
  </div>`;
}
function tdeeSave(){
  if(!tdeeState)tdInitState();
  const s=tdeeState,c=calcTargets(s);
  const bucket=c.mult<1.3?0:c.mult<1.45?1:c.mult<1.65?2:c.mult<1.85?3:4;
  Object.assign(DB.profile,{gender:s.gender,goal:s.goal,age:Math.round(s.age),
    height:Math.round(s.height),weight:+s.weight,bodyFat:+s.bodyFat||0,
    goalWeight:+s.goalWeight,goalRate:+s.goalRate,macroPreset:s.macroPreset,
    proteinPerKg:+s.proteinPerKg,steps:Math.round(s.steps),job:s.job,
    intensity:s.intensity,days:Math.round(s.days),activity:bucket});
  DB.targetHistory=DB.targetHistory||[];
  DB.targetHistory.push({date:todayStr(),target:c.target,tdee:c.tdee,bmr:c.bmr,
    protein:c.protein,carbs:c.carbs,fat:c.fat,weight:+s.weight,goal:s.goal});
  saveDB();toast(t("saved")+" 🎯 "+c.target+" "+t("kcal"));render();
}
var chatCtx={lastIntent:null,lastTopic:null,lastMealPlan:null,planAdded:false,
  lastFoods:[],lastExercise:null,exclude:[],scale:1,cheap:false};
function hudTokens(q){return norm(q).split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean)}
function hudLev1(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,d=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){i++;j++;continue}
    if(++d>1)return false;
    if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}
  }
  return d+(a.length-i)+(b.length-j)<=1;
}
function hudHas(q,tokens,...phrases){
  return phrases.some(ph=>{
    const p=norm(ph);if(!p)return false;
    if(q.includes(p))return true;
    if(!p.includes(" ")&&p.length>=4)return tokens.some(tk=>tk.length>=4&&hudLev1(tk,p));
    return false;
  });
}
function hudScrollChat(){
  const cb=$("chatBox");if(cb)cb.scrollTop=cb.scrollHeight;
  const v=$("view");if(v)v.scrollTop=v.scrollHeight;
}
function hudBubble(m){
  return `<div class="bubble-row ${m.me?"me":"bot"}">
    ${m.me?"":`<div class="chat-avatar">${HUDHUD_SVG}</div>`}
    <div class="bubble ${m.me?"bubble-me":"bubble-bot"}"${m.streamId?` id="${m.streamId}"`:""}>${m.html}</div></div>`;
}
function hudQuickChips(){
  const ar=isAr(),rem=remainingToday(),hour=new Date().getHours();
  const trainedToday=(DB.workouts||[]).some(w=>w.date===todayStr());
  const chips=[];
  if(rem.protein>30)chips.push(ar?"عايز بروتين أكتر":"More protein ideas");
  if(!trainedToday)chips.push(ar?"أتمرن إيه النهاردة؟":"What workout today?");
  chips.push(ar?"إيه آكل دلوقتي؟":"What should I eat now?");
  chips.push(ar?"فاضلي كام سعرة؟":"Calories left?");
  if(DB.settings.ramadan)chips.push(ar?"أتمرن إمتى في رمضان؟":"When to train in Ramadan?");
  else if(hour>=18)chips.push(ar?"عشا خفيف وبروتين عالي":"Light high-protein dinner");
  chips.push(ar?"اعملي خطة أكل اليوم":"Make me a meal plan");
  chips.push(ar?"تقدمي الأسبوع ده؟":"My progress this week?");
  chips.push(ar?"احتياجي من السعرات كام؟":"What are my calorie needs?");
  if(streakDays()>=3)chips.push(ar?"سلسلة التزامي كام يوم؟":"What's my streak?");
  return [...new Set(chips)].slice(0,8);
}
function renderAssistant(){
  const ar=isAr();
  if(!chatLog.length)chatLog.push({me:false,html:ar
    ?`أهلًا يا بطل 🪶 أنا <b>${assistantName()}</b>، أعرف هدفك وسجلاتك وبشتغل أوفلاين. اسألني عن أكلك أو تمرينك أو وزنك — وقولي «بدّلها» لتبديل أي اقتراح.`
    :`Hey champ 🪶 I'm <b>${assistantName()}</b>. I know your goal and logs and work offline. Ask about food, training or weight — say “shuffle” to swap a suggestion.`});
  const hasVoice=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
  $("view").innerHTML=`<div class="chat-wrap">
    <div class="chat-head"><div class="chat-avatar big">${HUDHUD_SVG}</div>
      <div class="grow"><h2 style="margin:0">${assistantName()} 🪶</h2>
      <div class="chat-status"><span class="online-dot"></span>${ar?"معاك دايمًا · أوفلاين":"Always here · offline"}</div></div></div>
    <div class="chips">${hudQuickChips().map(c=>
      `<button class="chip" onclick="askAssistant(decodeURIComponent('${hudEnc(c)}'))">${esc(c)}</button>`).join("")}</div>
    <div id="chatBox" class="chat-box">${chatLog.map(hudBubble).join("")}</div>
    <div class="chat-input row">
      <input id="chatIn" placeholder="${ar?"اسأل هدهد…":"Ask Koki…"}" style="margin:0"
        onkeydown="if(event.key==='Enter')askAssistant(this.value)">
      ${hasVoice?`<button class="iconbtn shrink" title="${ar?"اتكلم":"Voice"}" onclick="chatVoice()">🎤</button>`:""}
      <button class="btn shrink" style="width:auto" onclick="askAssistant(document.getElementById('chatIn').value)">${ar?"ابعت":"Send"} ➤</button>
    </div>
    <p class="muted small">${t("disclaimerText")}</p></div>`;
  hudScrollChat();
}
function chatVoice(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast(isAr()?"التعرف الصوتي مش متاح":"Voice input unavailable");
  try{
    const rec=new SR();rec.lang=isAr()?"ar-EG":"en-US";rec.interimResults=false;
    toast(isAr()?"🎤 بسمعك… اتكلم":"🎤 Listening… speak now");
    rec.onresult=e=>{const txt=e.results[0][0].transcript;if(txt)askAssistant(txt)};
    rec.onerror=()=>toast(isAr()?"مسمعتكش، جرّب تاني أو اكتب":"Didn't catch that — try again");
    rec.start();
  }catch(e){toast(isAr()?"التعرف الصوتي مش متاح":"Voice input unavailable")}
}
function askAssistant(q){
  q=(q||"").trim();if(!q)return;
  if(view!=="assistant")view="assistant";
  chatLog.push({me:true,html:esc(q)});
  const reply=assistantReply(q);
  chatLog.forEach(m=>delete m.streamId);
  const entry={me:false,html:`<span class="typing-dots"><i></i><i></i><i></i></span>`,streamId:"chatStream"};
  chatLog.push(entry);
  render();
  const inp=$("chatIn");if(inp&&window.innerWidth>700)inp.focus();
  setTimeout(()=>hudStreamReply(entry,reply),600+Math.random()*500);
}
function hudStreamReply(entry,html){
  const tokens=html.match(/<[^>]+>|[^<\s]+|\s+/g)||[html];
  const step=Math.max(1,Math.ceil(tokens.length/26));
  let i=0;
  const iv=setInterval(()=>{
    i+=step;
    const partial=tokens.slice(0,i).join("");
    entry.html=partial;
    const el=document.getElementById("chatStream");
    if(view!=="assistant"||!el){clearInterval(iv);entry.html=html;delete entry.streamId;return}
    el.innerHTML=partial;hudScrollChat();
    if(i>=tokens.length){clearInterval(iv);entry.html=html;el.innerHTML=html;
      el.removeAttribute("id");delete entry.streamId;hudScrollChat()}
  },35);
}
function hudDefaultMeal(){
  const names=mealNames(),h=new Date().getHours();
  let m;
  if(DB.settings.ramadan)m=h<5?"suhoor":h<19?"snacks":"iftar";
  else m=h<11?"breakfast":h<16?"lunch":h<22?"dinner":"snacks";
  return names.includes(m)?m:names[0];
}
function hudLogFood(f,grams,meal){
  DB.foods.push({id:uid(),date:todayStr(),meal:meal||hudDefaultMeal(),
    name:foodName(f),nameEn:f[1],grams:Math.round(grams),
    kcal:f[2]*grams/100,protein:f[3]*grams/100,carbs:f[4]*grams/100,fat:f[5]*grams/100});
}
function hudConfirm(html){chatLog.push({me:false,html});if(view==="assistant")render()}
function chatAddFood(nameEnEnc,grams,meal){
  const nameEn=decodeURIComponent(nameEnEnc);
  const f=allFoods().find(x=>x[1]===nameEn);if(!f)return;
  hudLogFood(f,+grams||f[6],meal);saveDB();
  const rem=remainingToday(),ar=isAr();
  toast("✅ "+esc(foodName(f)));
  hudConfirm(ar?`سجلت <b>${esc(foodName(f))}</b> (${Math.round(grams)} جم) في ${t(meal||hudDefaultMeal())} ✅ فاضلك ${rem.kcal} سعرة وبروتين ${rem.protein}g.`
    :`Done, logged <b>${esc(foodName(f))}</b> (${Math.round(grams)}g) for ${t(meal||hudDefaultMeal())} ✅ You now have ${rem.kcal} kcal and ${rem.protein}g protein left.`);
}
function hudAddPlanItems(){
  if(!chatCtx.lastMealPlan||chatCtx.planAdded)return 0;
  let n=0;
  chatCtx.lastMealPlan.items.forEach(it=>{
    const f=allFoods().find(x=>x[1]===it.nameEn);
    if(f){hudLogFood(f,it.grams,it.meal);n++}
  });
  chatCtx.planAdded=true;saveDB();return n;
}
function chatAddPlan(){
  const ar=isAr();
  if(!chatCtx.lastMealPlan)return toast(ar?"مفيش خطة جاهزة — اطلب خطة أكل الأول":"No plan ready — ask for a meal plan first");
  if(chatCtx.planAdded)return toast(ar?"الخطة دي اتسجلت خلاص ✅":"This plan is already logged ✅");
  const n=hudAddPlanItems(),rem=remainingToday();
  toast(t("saved"));
  hudConfirm(ar?`سجلت الخطة كلها (${n} صنف) ✅ فاضلك ${rem.kcal} سعرة وبروتين ${rem.protein}g 💪`
    :`Logged the whole plan (${n} items) ✅ ${rem.kcal} kcal and ${rem.protein}g protein left. Enjoy, champ 💪`);
}
function chatShuffle(){askAssistant(isAr()?"بدّلها":"Shuffle it")}
function chatStartWorkout(){
  const plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
  if(!plan){go("workout");return toast(isAr()?"اختار خطة الأول":"Pick a plan first")}
  go("workout");startPlanDay();
}
function chatSetPlan(id){
  DB.planId=id;saveDB();
  const plan=(window.PLANS||[]).find(p=>p.id===id),ar=isAr();
  toast(t("saved"));
  hudConfirm(ar?`فعّلت خطة <b>${esc(plan?plan.nameAr:id)}</b> ✅ قولي «أتمرن إيه النهاردة؟» أو «ابدأ».`
    :`Done, activated <b>${esc(plan?plan.nameEn:id)}</b> ✅ Ask “what workout today?” or say “start” when ready.`);
  chatCtx.lastTopic="workout";
}
const HUD_CHEAP=/فول|عدس|بيض|بطاطس|أرز|ارز|شوفان|قريش|زبادي|موز|فول سوداني|حمص|ترمس|عيش بلدي|جبنة قريش|lentil|egg|potato|rice|oat|cottage|yogurt|banana|peanut|chickpea|foul|beans/i;
function hudCheapPool(maxKcal,exclude){
  const prefs=DB.settings.prefs||{};
  return allFoods().filter(f=>!exclude.includes(f[1])&&HUD_CHEAP.test(f[0]+" "+f[1]))
    .filter(f=>!(prefs.vegetarian&&/لحم|دجاج|فراخ|سمك|تونة|كبدة|سجق|شاورما|كفتة|برجر|جمبري/.test(f[0])))
    .filter(f=>!/خنزير|pork|بيرة|نبيذ|كحول/i.test(f[0]+f[1]))
    .map(f=>({f,kcal:f[2]*f[6]/100,protein:f[3]*f[6]/100}))
    .filter(x=>x.kcal<=maxKcal*1.15&&x.kcal>40)
    .sort((a,b)=>(b.protein/Math.max(1,b.kcal))-(a.protein/Math.max(1,a.kcal)));
}
function hudFoodRow(o,meal){
  const ar=isAr();
  return `<div class="food-row"><div class="grow"><b>${esc(foodName(o.f))}</b>
    <div class="muted small">${esc(o.f[7])} · ${Math.round(o.kcal)} ${t("kcal")} · ${t("protein")} ${Math.round(o.protein)}g</div></div>
    <button class="chip shrink" onclick="chatAddFood('${hudEnc(o.f[1])}',${o.f[6]},'${meal||hudDefaultMeal()}')">➕ ${ar?"ضيف":"Add"}</button></div>`;
}
function hudBuildMealPlan(exclude,scale,cheap){
  const c=targets();
  const meals=DB.settings.ramadan?[["suhoor",.3],["iftar",.45],["snacks",.25]]
    :[["breakfast",.25],["lunch",.4],["dinner",.25],["snacks",.1]];
  const used=[...exclude],items=[],byMeal=[];let totalK=0,totalP=0;
  meals.forEach(([m,share])=>{
    const budget=c.target*share*(scale||1);
    const opts=cheap?hudCheapPool(budget,used):pickFoods(budget,0,used);
    const rot=opts.length>6?Math.floor(Math.random()*3):0;
    const pool=[...opts.slice(rot),...opts.slice(0,rot)];
    const picks=[];let k=0,p=0;
    for(const o of pool){
      if(picks.length>=3||k+o.kcal>budget*1.1)continue;
      picks.push(o);used.push(o.f[1]);k+=o.kcal;p+=o.protein;
      items.push({meal:m,nameEn:o.f[1],grams:o.f[6],kcal:o.kcal,protein:o.protein});
      if(k>budget*0.8)break;
    }
    totalK+=k;totalP+=p;byMeal.push({meal:m,picks,k,p});
  });
  return{items,byMeal,totalK,totalP,target:c.target,proteinTarget:c.protein};
}
function hudMealPlanAnswer(exclude,scale,cheap){
  const ar=isAr(),plan=hudBuildMealPlan(exclude||[],scale||1,cheap);
  chatCtx.lastMealPlan=plan;chatCtx.planAdded=false;chatCtx.lastIntent="mealplan";
  chatCtx.lastTopic="food";chatCtx.scale=scale||1;chatCtx.cheap=!!cheap;
  chatCtx.lastFoods=plan.items.map(i=>i.nameEn);
  const head=hudPick(ar?[
    `🍽️ خطة يوم على هدفك (${plan.target} سعرة، بروتين ${plan.proteinTarget}g)${cheap?" وبأصناف اقتصادية 💸":""}:`,
    `🍽️ يوم كامل حوالين ${plan.target} سعرة${cheap?" وبميزانية خفيفة 💸":""}:`,
    `🍽️ خطة النهاردة جاهزة يا بطل${cheap?" — أرخص اختيارات مشبعة 💸":""}:`]
    :[`🍽️ Here's a day plan for your target (${plan.target} kcal, protein ${plan.proteinTarget}g)${cheap?", budget-friendly 💸":""}:`,
      `🍽️ Built you a full day around ${plan.target} kcal${cheap?" on a light budget 💸":""}:`]);
  return `<div class="rich-card">${head}
    ${plan.byMeal.map(bm=>`<div class="meal-block"><b>${t(bm.meal)}</b>
      <span class="muted small">~${Math.round(bm.k)} ${t("kcal")} · P${Math.round(bm.p)}g</span>
      ${bm.picks.map(o=>hudFoodRow(o,bm.meal)).join("")||`<div class="muted small">${ar?"—":"—"}</div>`}</div>`).join("")}
    <b>${t("total")}: ~${Math.round(plan.totalK)} ${t("kcal")} · ${t("protein")} ~${Math.round(plan.totalP)}g</b>
    <div class="chips">
      <button class="chip on" onclick="chatAddPlan()">✅ ${ar?"سجّل الخطة كلها":"Log whole plan"}</button>
      <button class="chip" onclick="chatShuffle()">🔀 ${ar?"بدّلها":"Shuffle"}</button>
      <button class="chip" onclick="askAssistant('${ar?"أخف من كده":"Lighter please"}')">🪶 ${ar?"أخف":"Lighter"}</button>
      <button class="chip" onclick="askAssistant('${ar?"أرخص من كده":"Cheaper please"}')">💸 ${ar?"أرخص":"Cheaper"}</button>
    </div></div>`;
}
function hudEatAnswer(exclude,scale,cheap,proteinFocus){
  const ar=isAr(),rem=remainingToday();
  const budget=Math.max(220,rem.kcal)*(scale||1);
  let opts=(cheap?hudCheapPool(Math.max(budget,350),exclude||[])
    :pickFoods(Math.max(budget,300),0,exclude||[]));
  if(opts.length>6&&exclude&&exclude.length)opts=[...opts.slice(2),...opts.slice(0,2)];
  opts=opts.slice(0,proteinFocus?6:4);
  chatCtx.lastIntent=proteinFocus?"protein":"eat";chatCtx.lastTopic="food";
  chatCtx.scale=scale||1;chatCtx.cheap=!!cheap;chatCtx.lastFoods=opts.map(o=>o.f[1]);
  if(!opts.length)return ar?"مش لاقي اقتراحات مناسبة — قولي «بدّلها» أو راجع تفضيلاتك."
    :"No fitting suggestions — try “shuffle” or check preferences.";
  const head=proteinFocus
    ?hudPick(ar?[`🥩 فاضلك <b>${rem.protein}g</b> بروتين. دول أعلى بروتين مقابل سعرات:`,
        `🥩 عشان تقفل بروتينك (${rem.protein}g فاضلين)، جرّب دول:`]
      :[`🥩 <b>${rem.protein}g</b> protein to go. Best protein-per-calorie:`,
        `🥩 To close your protein gap (${rem.protein}g left), try these:`])
    :hudPick(ar?[`فاضلك <b>${rem.kcal}</b> سعرة وبروتين <b>${rem.protein}g</b>${cheap?" — أصناف اقتصادية 💸":""}، جرّب:`,
        `🍽️ اختيارات تشبعك وتخدم هدفك${cheap?" ومتوجعش المحفظة 💸":""}:`]
      :[`With <b>${rem.kcal} kcal</b> and <b>${rem.protein}g</b> protein left${cheap?", budget picks 💸":""}, try:`,
        `🍽️ Filling options that serve your goal${cheap?" and your wallet 💸":""}:`]);
  return `<div class="rich-card">${head}
    ${opts.map(o=>hudFoodRow(o)).join("")}
    <div class="chips"><button class="chip" onclick="chatShuffle()">🔀 ${ar?"بدّلها":"Shuffle"}</button>
    <button class="chip" onclick="askAssistant('${ar?"أخف من كده":"Lighter please"}')">🪶 ${ar?"أخف":"Lighter"}</button>
    <button class="chip" onclick="askAssistant('${ar?"أرخص من كده":"Cheaper please"}')">💸 ${ar?"أرخص":"Cheaper"}</button></div></div>`;
}
function hudWorkoutAnswer(offset){
  const ar=isAr(),plan=(window.PLANS||[]).find(p=>p.id===DB.planId);
  chatCtx.lastIntent="workout";chatCtx.lastTopic="workout";
  if(!plan)return ar?`لسه مخترتش خطة. قولي «اعملي خطة تمرين» وأرشحلك المناسبة، أو اختار من شاشة التمرين 💪`
    :`You haven't picked a training plan yet. Ask me to recommend one for your level and days, or choose in the Workout tab 💪`;
  const done=DB.workouts.filter(w=>w.planId===DB.planId).length;
  const day=plan.days[(done+(offset||0))%plan.days.length];
  const trainedToday=DB.workouts.some(w=>w.date===todayStr());
  return `<div class="rich-card">🏋️ <b>${esc(ar?day.titleAr:day.titleAr)}</b>
    <span class="muted small">· ${esc(ar?plan.nameAr:plan.nameEn)}${trainedToday&&!offset?(ar?" · اتمرنت النهاردة خلاص ✅":" · already trained today ✅"):""}</span>
    ${day.exercises.map(n=>{const e=(window.EXERCISES||[]).find(x=>x[1]===n);
      const last=typeof lastPerformance==="function"?lastPerformance(n):null;
      const hint=last&&last.sets&&last.sets.length
        ?`<span class="muted small"> (${ar?"آخر مرة":"last"}: ${last.sets.map(s=>s.weight+"×"+s.reps).join("، ")})</span>`:"";
      return `<div class="food-row"><div class="grow">• <b>${e?esc(exName(e)):esc(n)}</b>${hint}</div>
        ${e?`<button class="chip shrink" onclick="exerciseDetail(decodeURIComponent('${hudEnc(n)}'))">ℹ️</button>`:""}</div>`}).join("")}
    <div class="muted small">${ar?"سخّن 5 دقايق، وزوّد تكرار أو وزن صغير عن آخر مرة لو الفورم نضيف."
      :"Warm up 5 minutes; add a rep or a little weight vs last time if form is clean."}</div>
    <div class="chips"><button class="chip on" onclick="chatStartWorkout()">▶️ ${t("startWorkout")}</button>
    <button class="chip" onclick="askAssistant('${ar?"بدّلها":"Shuffle it"}')">🔀 ${ar?"يوم تاني":"Another day"}</button></div></div>`;
}
function hudPlanRecAnswer(){
  const ar=isAr(),p=DB.profile||{};
  chatCtx.lastIntent="planrec";chatCtx.lastTopic="workout";
  const recId=p.place==="home"?"home-no-equipment-3":p.days>=5?"push-pull-legs-6":p.days===4?"upper-lower-4":"full-body-3";
  const plan=(window.PLANS||[]).find(x=>x.id===recId);
  const why=ar?(p.place==="home"?"لأنك في البيت من غير معدات"
    :p.days>=5?"أيامك كتير، فدفع/سحب/أرجل بيدي كل عضلة حجم وراحة"
    :p.days===4?"4 أيام تناسبها علوي/سفلي: كل عضلة مرتين أسبوعيًا"
    :"3 أيام جسم كامل أفضل بداية: كل عضلة 3 مرات أسبوعيًا")
    :(p.place==="home"?"you train at home without equipment"
    :p.days>=5?"push/pull/legs gives each muscle volume and recovery"
    :p.days===4?"upper/lower: each muscle twice a week"
    :"full-body 3×/week is the best start");
  return `<div class="rich-card">${ar?`على هدفك و${p.days||3} أيام، أنسب خطة: <b>${plan?esc(plan.nameAr):""}</b> — ${why}.`
    :`For your goal, level and ${p.days||3} days, best plan: <b>${plan?esc(plan.nameEn):""}</b> — ${why}.`}
    ${plan?plan.days.map(d=>`<div class="muted small">• ${esc(d.titleAr)} (${d.exercises.length} ${ar?"تمارين":"exercises"})</div>`).join(""):""}
    <div class="small">${ar?"ابدأ بأوزان 8–12 تكرار بفورم نضيف، وسيب تكرارين في التانك أول أسبوعين."
      :"Start with weights you can lift for 8–12 clean reps, leaving 1–2 reps in reserve for the first two weeks."}</div>
    ${plan?`<div class="chips"><button class="chip on" onclick="chatSetPlan('${plan.id}')">✅ ${ar?"فعّل الخطة دي":"Activate this plan"}</button></div>`:""}</div>`;
}
const HUD_EX_ALIAS=[["بنش","bench press"],["سكوات","squat"],["ديدليفت","deadlift"],["عقله","pull-up"],
  ["عقلة","pull-up"],["ضغط","push-up"],["متوازي","dip"],["كيبل","cable"],["دمبل","dumbbell"],
  ["بار","barbell"],["رجلين","leg"],["ضهر","row"],["ظهر","row"],["كتف","shoulder"],["باي","curl"],
  ["تراي","pushdown"],["بطن","crunch"],["بلانك","plank"],["هيب ثراست","hip thrust"],["لانج","lunge"]];
function hudFindExercise(q,tokens){
  const list=window.EXERCISES||[];let best=null,bestScore=0;
  for(const e of list){
    const nameTokens=[...hudTokens(e[0]),...hudTokens(e[1])].filter(w=>w.length>=3);
    let score=0;
    for(const w of nameTokens){
      if(tokens.includes(w))score+=w.length>=5?2:1;
      else if(w.length>=5&&tokens.some(tk=>tk.length>=5&&hudLev1(tk,w)))score+=1;
    }
    if(q.includes(norm(e[0]))||q.includes(norm(e[1])))score+=4;
    if(score>bestScore){bestScore=score;best=e}
  }
  if(best&&bestScore>=2)return best;
  for(const [alias,en] of HUD_EX_ALIAS){
    if(q.includes(norm(alias))){
      const e=list.find(x=>norm(x[1]).includes(en));
      if(e)return e;
    }
  }
  return bestScore>=2?best:null;
}
function hudExerciseAltAnswer(e,q){
  const ar=isAr();chatCtx.lastExercise=e[1];chatCtx.lastIntent="exalt";chatCtx.lastTopic="workout";
  const home=/بيت|من غير|معنديش|home|no equipment|without/.test(q);
  let alts=(window.EXERCISES||[]).filter(x=>x[2]===e[2]&&x[1]!==e[1]);
  if(home)alts=[...alts.filter(x=>/وزن الجسم|دمبل|bodyweight|dumbbell/i.test(x[3]+" "+x[1])),
    ...alts.filter(x=>!/وزن الجسم|دمبل|bodyweight|dumbbell/i.test(x[3]+" "+x[1]))];
  else alts=[...alts.filter(x=>x[3]!==e[3]),...alts.filter(x=>x[3]===e[3])];
  alts=alts.slice(0,4);
  return `<div class="rich-card">${ar?`بدائل <b>${esc(exName(e))}</b> لنفس العضلة (${esc(e[2])})${home?" وتنفع في البيت":""}:`
    :`Alternatives to <b>${esc(exName(e))}</b> for the same muscle${home?", home-friendly":""}:`}
    ${alts.map(x=>`<div class="food-row"><div class="grow"><b>${esc(exName(x))}</b>
      <div class="muted small">${esc(x[3])} · ${esc(x[4])}</div></div>
      <button class="chip shrink" onclick="exerciseDetail(decodeURIComponent('${hudEnc(x[1])}'))">ℹ️ ${ar?"التفاصيل":"Details"}</button></div>`).join("")}
    <div class="muted small">${ar?"اختار اللي تعمله بفورم نضيف وتزود عليه تدريجيًا — أهم من اسم التمرين."
      :"Pick the one you can do with clean form and progress gradually — that matters more than the exercise name."}</div></div>`;
}
function hudExerciseFormAnswer(e){
  const ar=isAr();chatCtx.lastExercise=e[1];chatCtx.lastIntent="exform";chatCtx.lastTopic="workout";
  return `<div class="rich-card">🎯 <b>${esc(exName(e))}</b> <span class="muted small">· ${esc(e[2])} · ${esc(e[3])} · ${esc(e[4])}</span>
    <div>${esc(e[5]||"")}</div>
    <div class="small">${ar?"سخّن بمجموعة خفيفة، اتحكم في النزول (ثانيتين)، ووقف قبل ما الفورم يبوظ بتكرار أو اتنين."
      :"Warm up light, control the lowering (~2s), end the set 1–2 reps before form breaks."}</div>
    <div class="chips"><button class="chip" onclick="exerciseDetail(decodeURIComponent('${hudEnc(e[1])}'))">ℹ️ ${ar?"شوف التمرين بالصور":"See it with images"}</button>
    <button class="chip" onclick="askAssistant('${ar?"بديل التمرين ده":"Alternative to this exercise"}')">🔀 ${ar?"بديله":"Alternative"}</button></div></div>`;
}
function hudWeightAnswer(){
  const ar=isAr(),w=[...(DB.weights||[])].sort((a,b)=>a.date.localeCompare(b.date));
  chatCtx.lastIntent="weight";chatCtx.lastTopic="weight";
  if(w.length<2)return ar?"لسه وزناتك قليلة. اوزن نفسك الصبح قبل الأكل 3–4 مرات أسبوعيًا وسجلها، وبعد أسبوعين أقرأ اتجاهك بالظبط ⚖️"
    :"Not enough weigh-ins yet. Weigh in mornings before food, 3–4×/week, log it — in two weeks I'll read your trend ⚖️";
  const cur=w[w.length-1],now=new Date(cur.date);
  const near=days=>{const target=new Date(now-days*864e5);let best=null;
    for(const x of w){if(new Date(x.date)<=target)best=x}return best};
  const w7=near(7),w30=near(30);
  const span=(now-new Date(w[0].date))/864e5;
  const rate=span>=7?(cur.weight-w[0].weight)/span*7:null;
  const fmt=d=>`${d>=0?"+":""}${d.toFixed(1)} kg`;
  const goal=(DB.profile||{}).goal;
  let advice="";
  if(rate!=null){
    if(goal==="lose")advice=rate<=-0.25&&rate>=-1?(ar?"معدل نزول ممتاز، كمّل 👏":"Excellent sustainable loss rate, keep going 👏")
      :rate>-0.1?(ar?"النزول بطيء؛ راجع تسجيلك بصدق، ولو ملتزم قلّل 150 سعرة أو زوّد 2000 خطوة.":"Loss is slow/stalled; audit logging honestly for a week, and if consistent cut 150 kcal or add 2000 steps.")
      :(ar?"النزول سريع؛ زوّد 150–200 سعرة لحماية عضلاتك.":"Loss is a bit fast; add 150–200 kcal to protect muscle and energy.");
    else if(goal==="gain")advice=rate>=0.1&&rate<=0.5?(ar?"زيادة نضيفة ومظبوطة، كمّل 💪":"Clean, well-paced gain, keep going 💪")
      :rate<0.05?(ar?"الوزن مش بيزيد؛ زوّد 200 سعرة وراقب أسبوعين.":"Weight isn't rising; add 200 kcal/day and watch two weeks.")
      :(ar?"الزيادة سريعة، جزء منها دهون غالبًا؛ قلّل الفائض.":"Gaining fast, likely some fat; trim the surplus a bit.");
    else advice=Math.abs(rate)<0.15?(ar?"ثبات ممتاز ⚖️":"Excellent maintenance ⚖️"):(ar?"انحراف بسيط عن الثبات؛ عدّل سعراتك 100–150 عكسيًا.":"Slight drift from maintenance; adjust calories 100–150 the other way.");
  }
  return `<div class="rich-card">⚖️ ${ar?"وزنك الحالي":"Current weight"}: <b>${fmtW(cur.weight)}</b> <span class="muted small">(${esc(cur.date)})</span>
    ${w7?`<div class="small">${ar?"آخر 7 أيام":"Last 7 days"}: <b>${fmt(cur.weight-w7.weight)}</b></div>`:""}
    ${w30?`<div class="small">${ar?"آخر 30 يوم":"Last 30 days"}: <b>${fmt(cur.weight-w30.weight)}</b></div>`:""}
    ${rate!=null?`<div class="small">${ar?"معدلك":"Your rate"}: <b>${fmt(rate)}/${ar?"أسبوع":"week"}</b></div>`:""}
    <div class="small">${advice}</div>
    <div class="muted small">${ar?"الوزن اليومي بيتلخبط بالماء والملح 0.5–2 كغ، فاحكم على متوسط الأسبوع."
      :"Daily weight swings 0.5–2 kg with water/salt — judge the weekly average."}</div></div>`;
}
function hudProgressAnswer(){
  const ar=isAr(),c=targets();
  chatCtx.lastIntent="progress";chatCtx.lastTopic="progress";
  const since=todayStr(new Date(Date.now()-6*864e5));
  const wk=(DB.workouts||[]).filter(w=>w.date>=since).length;
  const byDay={};(DB.foods||[]).filter(f=>f.date>=since).forEach(f=>{
    byDay[f.date]=byDay[f.date]||{k:0,p:0};byDay[f.date].k+=f.kcal;byDay[f.date].p+=f.protein});
  const days=Object.values(byDay);
  const avgK=days.length?Math.round(days.reduce((a,d)=>a+d.k,0)/days.length):0;
  const protDays=days.filter(d=>d.p>=c.protein*0.9).length;
  const waterDays=Object.entries(DB.water||{}).filter(([d])=>d>=since);
  const avgW=waterDays.length?(waterDays.reduce((a,[,v])=>a+v,0)/waterDays.length).toFixed(1):0;
  return `<div class="rich-card">📈 <b>${ar?"ملخص آخر 7 أيام":"Your last 7 days"}</b>
    <div class="small">🏋️ ${ar?"تمارين":"Workouts"}: <b>${wk}</b> · 🔥 ${ar?"سلسلة التزام":"Streak"}: <b>${streakDays()} ${ar?"يوم":"days"}</b></div>
    <div class="small">🍽️ ${ar?"متوسط سعراتك":"Avg calories"}: <b>${avgK||"—"}</b> ${t("kcal")} (${ar?"الهدف":"target"} ${c.target}) · ${ar?"أيام تسجيل":"logged days"}: ${days.length}/7</div>
    <div class="small">🥩 ${ar?"أيام وصلت لبروتينك":"Days hitting protein"}: <b>${protDays}/${days.length||0}</b> · 🥤 ${ar?"متوسط الماء":"Avg water"}: <b>${avgW}</b> ${t("glasses")} (${ar?"الهدف":"target"} ${c.waterGlasses})</div>
    <div class="small">${wk>=3&&protDays>=Math.max(1,days.length-2)
      ?(ar?"أسبوع قوي 👏 الاستمرارية دي هي اللي بتعمل النتيجة.":"Strong week 👏 Consistency builds results.")
      :(ar?"ركّز الأسبوع الجاي على حاجة واحدة: تسجيل كل يوم + بروتينك.":"Next week focus on one thing: log daily + hit protein.")}</div></div>`;
}
function hudFaqScore(item,q,tokens){
  let score=0;
  const keys=String(item[0]||"").split(/\s+/).map(norm).filter(k=>k.length>=3);
  for(const k of keys){
    if(q.includes(k))score+=2;
    else if(k.length>=5&&tokens.some(tk=>tk.length>=5&&hudLev1(tk,k)))score+=1;
  }
  const qWords=[...hudTokens(item[1]),...hudTokens(item[3])].filter(w=>w.length>=3);
  for(const w of qWords)if(tokens.includes(w))score+=1;
  return score;
}
function assistantReply(qRaw){
  const q=norm(qRaw),tokens=hudTokens(qRaw),ar=isAr(),rem=remainingToday();
  const has=(...ps)=>hudHas(q,tokens,...ps);
  const short=tokens.length<=5;
  const name=assistantName();
  if(has("من غير لحمه","من غير لحم","بدون لحم","نباتي","vegetarian","vegan","no meat")){
    DB.settings.prefs=DB.settings.prefs||{};DB.settings.prefs.vegetarian=true;saveDB();
    const intro=ar?"فعّلت الوضع النباتي 🥗 اقتراحات من غير لحوم:<br>":"Done, vegetarian mode on 🥗 Meat-free suggestions:<br>";
    return intro+(chatCtx.lastIntent==="mealplan"
      ?hudMealPlanAnswer(chatCtx.lastFoods,chatCtx.scale,chatCtx.cheap)
      :hudEatAnswer(chatCtx.lastFoods,chatCtx.scale,chatCtx.cheap,chatCtx.lastIntent==="protein"));
  }
  if(short&&has("ضيفها","ضيفه","سجلها","سجله","ضيف","add it","log it","add that")){
    if(chatCtx.lastMealPlan&&!chatCtx.planAdded){
      const n=hudAddPlanItems(),r=remainingToday();
      return ar?`سجلت الخطة كلها (${n} صنف) ✅ فاضلك ${r.kcal} سعرة وبروتين ${r.protein}g. بالهنا 💪`
        :`Logged the whole plan (${n} items) ✅ ${r.kcal} kcal and ${r.protein}g protein left. Enjoy 💪`;
    }
    if(chatCtx.lastFoods.length){
      const f=allFoods().find(x=>x[1]===chatCtx.lastFoods[0]);
      if(f){hudLogFood(f,f[6]);saveDB();const r=remainingToday();
        return ar?`سجلت <b>${esc(foodName(f))}</b> ✅ فاضلك ${r.kcal} سعرة وبروتين ${r.protein}g.`
          :`Logged <b>${esc(foodName(f))}</b> ✅ ${r.kcal} kcal and ${r.protein}g protein left.`}
    }
    return ar?"مفيش اقتراح أضيفه — قولي «إيه آكل دلوقتي؟» الأول.":"Nothing to add yet — ask “what should I eat now?” first.";
  }
  if(short&&has("ابدا","ابدأ","يلا بينا","start","lets go")&&chatCtx.lastTopic==="workout"){
    setTimeout(()=>{if(view==="assistant")chatStartWorkout()},900);
    return ar?"يلا بينا يا بطل 💪 بفتحلك التمرين…":"Let's go, champ 💪 Opening your workout…";
  }
  if(has("اخف","أخف","اقل سعرات","أقل سعرات","خفف","lighter","less calories","lower calorie")){
    const ex=chatCtx.lastFoods;
    return (ar?"تمام، نسخة أخف 🪶<br>":"Got it, a lighter version 🪶<br>")+
      (chatCtx.lastIntent==="mealplan"?hudMealPlanAnswer(ex,0.8,chatCtx.cheap)
        :hudEatAnswer(ex,0.7,chatCtx.cheap,chatCtx.lastIntent==="protein"));
  }
  if(has("ارخص","أرخص","اقتصادي","موفر","cheap","cheaper","budget")){
    const ex=chatCtx.lastFoods;
    return (ar?"تمام، أرخص اختيارات مشبعة 💸<br>":"Got it, cheapest filling options 💸<br>")+
      (chatCtx.lastIntent==="mealplan"?hudMealPlanAnswer(ex,chatCtx.scale,true)
        :hudEatAnswer(ex,chatCtx.scale,true,chatCtx.lastIntent==="protein"));
  }
  if(short&&has("بدلها","بدله","بدل الخطة","بدل","غيرها","غيره","غير","shuffle","change it","another one","swap")){
    if(chatCtx.lastIntent==="mealplan")return hudMealPlanAnswer(chatCtx.lastFoods,chatCtx.scale,chatCtx.cheap);
    if(chatCtx.lastIntent==="eat"||chatCtx.lastIntent==="protein")
      return hudEatAnswer(chatCtx.lastFoods,chatCtx.scale,chatCtx.cheap,chatCtx.lastIntent==="protein");
    if(chatCtx.lastIntent==="workout")return hudWorkoutAnswer(1);
    if(chatCtx.lastExercise){
      const e=(window.EXERCISES||[]).find(x=>x[1]===chatCtx.lastExercise);
      if(e)return hudExerciseAltAnswer(e,q);
    }
    return ar?"أبدّل إيه؟ اطلب خطة أكل أو وجبة أو تمرين، وبعدين قولي «بدّلها» 🔀"
      :"Swap what? Ask for a meal plan, food or workout, then say “shuffle” 🔀";
  }
  if(has("انت مين","مين انت","اسمك ايه","who are you","your name")){
    chatCtx.lastTopic="chat";
    return ar?`أنا <b>${name}</b> 🪶 مساعدك في تمرينتك، بشتغل أوفلاين وأعرف هدفك وسجلاتك فإجاباتي على مقاسك. جرّب: «إيه آكل دلوقتي؟»`
      :`I'm <b>${name}</b> 🪶 your Tamreenetak assistant. I run offline and know your goal and logs, so answers fit you. Try “what should I eat now?”`;
  }
  if(has("شكرا","تسلم","thank","thanks","thx"))
    return hudPick(ar?["العفو يا بطل 🪶 أنا موجود وقت ما تحتاجني.","على إيه! كمّل وخليني فخور بيك 💪","حبيبي، أي وقت. عايز حاجة تانية؟"]
      :["Anytime, champ 🪶 I'm here when you need me.","Of course! Keep going and make me proud 💪","Anytime. Need anything else?"]);
  if(has("باي","مع السلامه","سلام عليكم","bye","goodbye","see you")&&short)
    return ar?"مع السلامة يا بطل 🪶 سجّل أكلك واشرب ميه. أشوفك في التمرين الجاي 💪"
      :"See you, champ 🪶 Don't forget to log your food and drink water. See you at the next workout 💪";
  if(has("اهلا","أهلا","هاي","ازيك","عامل ايه","صباح الخير","مساء الخير","hello","hey")||tokens.includes("hi")){
    chatCtx.lastTopic="chat";
    const s=streakDays();
    return hudPick(ar?[
      `أهلًا يا بطل 🪶 ${s>=2?`سلسلتك ${s} أيام، عاش! `:""}اسألني: إيه آكل دلوقتي؟ أتمرن إيه النهاردة؟`,
      `هلا 🪶 أنا ${name}، جاهز. خطة أكل، تمرين النهاردة، ولا سؤال سريع؟`,
      `أهلًا أهلًا يا بطل 💪 يومك ماشي إزاي؟ قولي محتاج إيه وأنا أظبطهولك.`]
      :[`Hey champ 🪶 ${s>=2?`${s}-day streak, great work! `:""}Ask me what to eat, today's workout, or calories left.`,
        `Hello 🪶 I'm ${name}, ready when you are. Meal plan, today's workout, or a quick question?`]);
  }
  if(has("احتياجي","احتياج","tdee","المفروض اكل كام","اكل كام سعره","كام سعره في اليوم","سعراتي المفروض","calorie needs","how many calories should","maintenance calories")){
    chatCtx.lastIntent="tdee";chatCtx.lastTopic="food";
    const c=targets(),p=DB.profile||{};
    const goalTxt=p.goal==="lose"?(ar?"عجز للنزول":"deficit for loss"):p.goal==="gain"?(ar?"فائض لبناء العضل":"surplus for muscle"):(ar?"تثبيت":"maintenance");
    return `<div class="rich-card">🔥 ${ar?`حرقك الأساسي BMR حوالي <b>${c.bmr}</b>، واحتياجك الكلي TDEE حوالي <b>${c.tdee}</b> سعرة. هدفك <b>${c.target} سعرة</b> (${goalTxt})، بروتين ${c.protein}g وكرب ${c.carbs}g ودهون ${c.fat}g.`
      :`Your BMR is about <b>${c.bmr}</b> kcal, and total needs with activity (TDEE) about <b>${c.tdee}</b> kcal. Your daily target is <b>${c.target} kcal</b> (${goalTxt}), protein ${c.protein}g, carbs ${c.carbs}g, fat ${c.fat}g.`}
      <div class="small muted">${ar?"BMR حرقك وانت مرتاح، وTDEE بيضيف حركتك وتمرينك. أقل منه تنزل، أكتر تزيد."
        :"BMR is your burn at complete rest; TDEE adds movement and training. Eat below TDEE to lose, above to gain."}</div>
      <div class="chips"><button class="chip on" onclick="openTdee()">🔥 ${ar?"احسبها بالتفصيل وعدّلها":"Calculate in detail & adjust"}</button></div></div>`;
  }
  if(has("فاضل","باقي","المتبقي","كام سعره","calories left","remaining","how many left")||
     (short&&has("والبروتين","البروتين","والسعرات","السعرات","والكربوهيدرات","والدهون","protein","carbs"))){
    chatCtx.lastIntent="remaining";chatCtx.lastTopic="food";
    const focus=has("بروتين","protein")?"protein":has("كربوهيدرات","كارب","carbs")?"carbs":has("دهون","fat")?"fat":"kcal";
    const over=rem.kcal<0;
    const main={kcal:ar?`فاضلك النهاردة <b>${rem.kcal} سعرة</b>`:`<b>${rem.kcal} kcal</b> left today`,
      protein:ar?`فاضلك <b>${rem.protein}g بروتين</b> النهاردة`:`<b>${rem.protein}g protein</b> left today`,
      carbs:ar?`فاضلك <b>${rem.carbs}g كربوهيدرات</b>`:`<b>${rem.carbs}g carbs</b> left`,
      fat:ar?`فاضلك <b>${rem.fat}g دهون</b>`:`<b>${rem.fat}g fat</b> left`}[focus];
    return hudPick(ar?[`${main}، من هدف ${rem.c.target} سعرة (أكلت ${Math.round(rem.tot.kcal)}). بروتين فاضل ${rem.protein}g، كربوهيدرات ${rem.carbs}g، دهون ${rem.fat}g.`,
        `${main}. ${over?"عدّيت هدفك شوية — عادي، كمّل ومتعاقبش نفسك 💪":"ماشي كويس، كمّل على نفس الخط 👏"} (بروتين ${rem.protein}g · كارب ${rem.carbs}g · دهون ${rem.fat}g)`]
      :[`${main}, of a ${rem.c.target} kcal target (eaten ${Math.round(rem.tot.kcal)}). Protein left ${rem.protein}g, carbs ${rem.carbs}g, fat ${rem.fat}g.`,
        `${main}. ${over?"A bit over target — one day changes nothing, keep going 💪":"On track, keep it up 👏"} (protein ${rem.protein}g · carbs ${rem.carbs}g · fat ${rem.fat}g)`]);
  }
  if(has("خطة اكل","خطة أكل","اكل اليوم","نظام غذائي","جدول اكل","meal plan","diet plan","food plan"))
    return hudMealPlanAnswer([],1,false);
  if(has("بروتين اكتر","بروتين أكتر","ازود بروتين","مصادر بروتين","protein ideas","more protein","high protein"))
    return hudEatAnswer([],1,false,true);
  if(has("اكل ايه","اكل دلوقتي","آكل ايه","عايز اكل","جوعان","وجبه خفيفه","سناك","عشا خفيف","فطار","عشا","غدا","eat now","what should i eat","hungry","snack","dinner idea","breakfast idea"))
    return hudEatAnswer([],1,false,false);
  if(has("خطة تمرين","برنامج تمرين","اعملي خطة","workout plan","training plan","program")&&has("تمرين","workout","training","برنامج","plan"))
    return hudPlanRecAnswer();
  if(has("اتمرن ايه","تمرين النهاردة","تمرين اليوم","workout today","what workout","train today"))
    return hudWorkoutAnswer(0);
  const ex=hudFindExercise(q,tokens);
  if(ex&&has("بديل","بدل","غير","معنديش","مش قادر اعمل","alternative","replace","substitute","instead"))
    return hudExerciseAltAnswer(ex,q);
  if(ex&&has("ازاي اعمل","ازاي","طريقه","طريقة","فورم","تنفيذ","how to","form","technique","tips"))
    return hudExerciseFormAnswer(ex);
  if(has("بديل","alternative")&&chatCtx.lastExercise){
    const e=(window.EXERCISES||[]).find(x=>x[1]===chatCtx.lastExercise);
    if(e)return hudExerciseAltAnswer(e,q);
  }
  if(ex&&tokens.length<=4)return hudExerciseFormAnswer(ex);
  if(has("وزني ثابت","ثبات الوزن","مش بنزل","الوزن واقف","plateau","weight stuck","not losing")){
    chatCtx.lastIntent="plateau";chatCtx.lastTopic="weight";
    const ad=tdAdaptive();
    return ar?`الثبات طبيعي. الوزن اليومي بيتلخبط بالماء والملح 0.5–2 كغ، فاحكم على متوسط 7 أيام.${ad.ok?` من بياناتك، احتياجك الحقيقي تقريبًا <b>${ad.estTdee} سعرة</b> ومتوسط أكلك ${ad.avgIntake} — قارنهم وانت تعرف المشكلة فين.`:""} لو المتوسط ثابت 3 أسابيع وانت ملتزم: راجع التسجيل بصدق (الزيت والصوصات بتتنسي)، ثم قلّل 150–200 سعرة أو زوّد 2000 خطوة.`
      :`Plateaus are normal; daily weight swings 0.5–2 kg, judge the 7-day average.${ad.ok?` Real TDEE ≈ <b>${ad.estTdee} kcal</b> vs avg intake ${ad.avgIntake}.`:""} Flat 3 weeks while consistent? Audit logging, then cut 150–200 kcal or add 2000 steps.`;
  }
  if(has("هوصل امتي","هوصل لهدفي","هدفي امتي","امتي اوصل","امتى اوصل","اوصل لهدفي","when will i reach","goal date","how long to reach")){
    chatCtx.lastIntent="projection";chatCtx.lastTopic="weight";
    const p=DB.profile||{},w=[...(DB.weights||[])].sort((a,b)=>a.date.localeCompare(b.date));
    const cur=w.length?w[w.length-1].weight:p.weight;
    if(!p.goalWeight||Math.abs(p.goalWeight-cur)<0.1)
      return ar?"انت عند وزنك المستهدف أو قريب منه 🎉 ركّز على تثبيت العادات والقوة."
        :`You're at/near your goal weight 🎉 Focus on habits and strength.`;
    const rate=+p.goalRate>0?+p.goalRate:(p.goal==="gain"?0.25:0.5);
    const weeks=Math.abs(p.goalWeight-cur)/rate;
    const date=new Date(Date.now()+weeks*7*864e5);
    let ds;try{ds=date.toLocaleDateString(ar?"ar-EG":"en-GB",{day:"numeric",month:"long",year:"numeric"})}catch(e){ds=todayStr(date)}
    return ar?`فاضلك ${Math.abs(p.goalWeight-cur).toFixed(1)} كغ لهدفك (${p.goalWeight}). بمعدل ${rate} كغ/أسبوع توصل بعد ~<b>${Math.ceil(weeks)} أسبوع</b> (${ds}). الاتجاه هو المهم 🪶`
      :`${Math.abs(p.goalWeight-cur).toFixed(1)} kg to goal (${p.goalWeight} kg). At ${rate} kg/week, ~<b>${Math.ceil(weeks)} weeks</b> (${ds}). Direction matters 🪶`;
  }
  if(has("وزني","الميزان","نزلت كام","زادت كام","اتجاه الوزن","weight trend","how much have i lost","my weight"))
    return hudWeightAnswer();
  if(has("تقدمي","ملخص","الاسبوع ده عملت","progress","summary","this week"))
    return hudProgressAnswer();
  if(has("سلسله","سلسلة","التزامي","محبط","زهقت","مش قادر اكمل","عايز استسلم","streak","motivation","give up","demotivated")){
    chatCtx.lastIntent="motivation";chatCtx.lastTopic="progress";
    const s=streakDays();
    return hudPick(ar?[
      `🔥 سلسلتك <b>${s} يوم</b>. ${s>=7?"دي عادة اتبنت، متكسرهاش النهاردة.":s>=1?"بداية حلوة، وكل يوم أسهل.":"ابدأ النهاردة: سجّل أكلك أو اتمرن 20 دقيقة."} النتيجة من أيام عادية كتير ورا بعض، مش يوم مثالي واحد.`,
      `عارف إن الطريق بيزهّق 🪶 بس انت بدأت وسلسلتك ${s} يوم. النهاردة بس: وجبة مظبوطة وتمرين أو مشي.`,
      `💪 محدش بيتحمس كل يوم، حتى الأبطال — بيكملوا في الأيام المملة. سلسلتك ${s} يوم، كمّلها النهاردة.`]
      :[`🔥 Streak: <b>${s} days</b>. ${s>=7?"A built habit — don't break it today.":s>=1?"Good start; each day gets easier.":"Start today: log food or train 20 minutes."} Results come from many ordinary days.`,
        `It gets tedious sometimes 🪶 But you started — the hardest step. Just today: one solid meal, a workout or walk.`]);
  }
  if(has("ميه","ماء","اشرب كام","عطشان","water","hydration","drink")){
    chatCtx.lastIntent="water";chatCtx.lastTopic="food";
    const c=targets(),drunk=(DB.water||{})[todayStr()]||0;
    return `<div class="rich-card">🥤 ${ar?`شربت <b>${drunk}</b> من <b>${c.waterGlasses}</b> كوبايات (≈${(c.waterMl/1000).toFixed(1)} لتر). ${drunk>=c.waterGlasses?"تمام كده، وصلت لهدفك ✅":"زوّد كوباية دلوقتي وخلي إزازة قدامك."}`
      :`You've had <b>${drunk}</b> of <b>${c.waterGlasses}</b> glasses (≈${(c.waterMl/1000).toFixed(1)} L). ${drunk>=c.waterGlasses?"Target reached ✅":"Have a glass now."}`}
      <div class="small muted">${ar?"العطش ولون البول الفاتح أصدق مؤشر. زوّد في الحر والتمرين الطويل."
        :"Thirst and pale urine are the truest guides. Drink more in heat and long sessions."}</div>
      <div class="chips"><button class="chip on" onclick="addWater(1)">➕ ${ar?"شربت كوباية":"I drank a glass"}</button></div></div>`;
  }
  if(has("رمضان","صيام","سحور","افطار","إفطار","ramadan","fasting")){
    chatCtx.lastIntent="ramadan";chatCtx.lastTopic="food";
    return ar?`🌙 في رمضان: التمرين الأساسي بعد الإفطار بساعة ونص لتلات ساعات أفضل للأداء، أو خفيف قبل الإفطار. ابدأ إفطارك بتمر وماء وشوربة ثم بروتين وكربوهيدرات معقولة. السحور: بروتين بطيء (زبادي، قريش، بيض) + كربوهيدرات معقدة وماء. اشرب ماءك بين الإفطار والسحور على دفعات، وقلّل حجم التمرين لو نومك متلخبط — الهدف الحفاظ على العضل. ${DB.settings.ramadan?"وضع رمضان مفعّل عندك ✅":"فعّل وضع رمضان من الإعدادات لوجبات سحور/إفطار."}`
      :`🌙 Ramadan: train mainly 1.5–3h after Iftar, or light before it. Break fast with dates, water, soup, then protein + moderate carbs. Suhoor: slow protein + complex carbs + water. Sip water overnight; trim volume if sleep suffers.`;
  }
  if(has("مكملات","مكمل","supplements","supplement")){
    chatCtx.lastIntent="supplements";chatCtx.lastTopic="food";
    return ar?`💊 الأكل والنوم والتمرين هم الأساس، والمكملات آخر 5%. الدليل القوي: <b>كرياتين</b> 3–5 جم يوميًا، و<b>واي</b> لو بروتينك ناقص من الأكل. فيتامين د لو نقص مثبت بتحليل، وأوميجا 3 لو مش بتاكل سمك. الباقي أغلبه تسويق — اسألني عن أي مكمل بالاسم.`
      :`💊 Food, sleep, training first; supplements are the last 5%. Strong evidence: <b>creatine</b> 3–5 g/day, <b>whey</b> if protein falls short, vitamin D if deficient, omega-3 if no fish. Rest is mostly marketing.`;
  }
  const faq=window.FAQ||[];
  const scored=faq.map(item=>({item,score:hudFaqScore(item,q,tokens)}))
    .sort((a,b)=>b.score-a.score);
  if(scored.length&&scored[0].score>=2){
    chatCtx.lastIntent="faq";chatCtx.lastTopic="faq";
    return ar?scored[0].item[2]:scored[0].item[4];
  }
  const closest=scored.filter(s=>s.score>0).slice(0,3);
  const sugg=closest.length?closest.map(s=>ar?s.item[1]:s.item[3])
    :(ar?["الكرياتين مفيد؟ وآخد قد إيه؟","أحتاج بروتين قد إيه في اليوم؟","إيه آكل دلوقتي؟"]
        :["Is creatine useful, and how much should I take?","How much protein do I need per day?","What should I eat now?"]);
  return `<div class="rich-card">${ar
    ?`سؤال حلو 🪶 معرفتي مركزة في أكلك وتمرينك ووزنك والتغذية والرياضة. يمكن قصدك واحد من دول؟`
    :`Good question 🪶 I focus on your food, training, weight and fitness. Maybe you meant one of these?`}
    <div class="chips">${sugg.map(sq=>
      `<button class="chip" onclick="askAssistant(decodeURIComponent('${hudEnc(sq)}'))">${esc(sq)}</button>`).join("")}</div>
    <div class="small muted">${ar?"أو جرّب: «إيه آكل دلوقتي؟» · «اعملي خطة أكل اليوم» · «أتمرن إيه النهاردة؟» · «فاضلي كام سعرة؟» · «وزني ماشي إزاي؟»"
      :"Or try: “What should I eat now?” · “Make me a meal plan” · “What workout today?” · “Calories left?” · “How is my weight doing?”"}</div></div>`;
}
window.FAQ=window.FAQ||[];
window.FAQ.push(...`نوم sleep قلة نوم ارق|النوم بيأثر على النتيجة؟|قلة النوم بتزود الجوع وبتضعف الاستشفاء. استهدف 7-9 ساعات.|Does sleep affect results?|Poor sleep raises hunger, hurts recovery. Aim for 7-9 hours.
خطوات steps امشي 10000|كام خطوة في اليوم؟|زوّد تدريجيًا لحد 8000-12000 خطوة؛ أسهل حرق إضافي من غير إجهاد.|How many steps a day?|Build to 8000-12000. Easiest way to burn more without fatigue.
نيات neat حركة يومية|إيه الـNEAT؟|حرق حركتك اليومية غير التمرين، وممكن يفرق مئات السعرات.|What is NEAT?|Daily movement outside training. Can differ by hundreds of kcal.
الياف fiber خضار|الألياف مهمة ليه؟|بتشبعك وبتظبط الهضم وسكر الدم. استهدف 25-35 جم يوميًا.|Why is fiber important?|Fills you up, helps digestion and blood sugar. Aim 25-35g/day.
سكر sugar حلويات|السكر ممنوع؟|مش ممنوع، بس سعرات فاضية وبيجوّع. خليه جزء صغير من سعراتك.|Is sugar forbidden?|Not forbidden, but empty calories. Keep it small.
ملح salt صوديوم احتباس|الملح بيبوّظ الدايت؟|بيحبس ماء مؤقتًا مش دهون. قلله لو ضغطك عالي وبإشراف دكتور.|Does salt ruin a diet?|Salt retains water temporarily, not fat. Reduce if BP is high.
قهوة coffee كافيين|القهوة مفيدة للتمرين؟|بيحسّن الأداء عند أغلب الناس. حد أقصى 400 مجم يوميًا ومش متأخر.|Is coffee good for training?|Caffeine improves performance for most. Under 400mg/day, not late.
صيام متقطع intermittent fasting 16:8|الصيام المتقطع بيخسس؟|أداة تنظيم مش سحر: بيخسس لو قلّل سعراتك. اختار ما تلتزم به.|Does intermittent fasting cause fat loss?|A scheduling tool, not magic: works if it cuts calories.
كيتو keto كيتوجينيك|الكيتو أحسن نظام؟|مش أحسن؛ بيخسس بالعجز زي غيره وصعب الالتزام به عند كثيرين.|Is keto the best diet?|Not better, just low-carb. Works via deficit; hard to sustain.
لو كارب low carb قليل الكربوهيدرات|اللو كارب مناسب لمين؟|لمن يشبع بالدهون والبروتين. المهم بروتين كافٍ وعجز سعرات للنزول.|Who suits low-carb?|Those full on fat/protein. Protein + deficit matter most.
تضخيم bulking زيادة عضل|أضخّم إزاي صح؟|فائض 200-300 سعرة وبروتين وتمرين متدرج. زيادة 0.1-0.3 كغ أسبوعيًا.|How do I bulk properly?|Surplus 200-300 kcal, protein, progressive training. Gain 0.1-0.3 kg/week.
تنشيف cutting خسارة دهون|أنشّف من غير ما أخسر عضل؟|عجز معتدل وبروتين عالٍ وحديد مستمر ونوم جيد. انزل 0.25-0.75 كغ أسبوعيًا.|Cut without losing muscle?|Moderate deficit, high protein, keep lifting. Lose 0.25-0.75 kg/week.
تكرارات reps عدات مدى|كام تكرار لكل مجموعة؟|5-30 تكرارًا تبني عضل قرب الفشل. 6-15 عملي لأغلب التمارين.|How many reps per set?|5-30 reps build muscle near failure. 6-15 is practical.
مجموعات sets حجم عضلة|كام مجموعة للعضلة أسبوعيًا؟|10-20 مجموعة أسبوعيًا للعضلة، وابدأ من الطرف القليل.|How many sets per muscle weekly?|10-20 sets/muscle/week suits most; start low.
راحة rest days ايام راحة|محتاج أيام راحة؟|أيوه. يوم أو يومان راحة أسبوعيًا، ولا تدرب نفس العضلة بقوة يومين متتاليين.|Do I need rest days?|Yes. Take 1-2 rest days weekly; do not hammer same muscle daily.
وجع عضلات doms تكسير|وجع العضلات بعد التمرين طبيعي؟|طبيعي أول أيام أو مع تمرين جديد ويقل مع التعود. ليس شرطًا للتقدم.|Is muscle soreness after training normal?|Yes early on; fades as you adapt. Not required for progress.
اطالة stretching مرونة|الإطالة قبل ولا بعد؟|إحماء متحرك قبل التمرين، وإطالة ثابتة بعده أو أيام منفصلة.|Stretch before or after?|Dynamic before; static after or separate days.
احماء warmup تسخين|أسخّن إزاي؟|5 دقائق حركة خفيفة ثم مجموعات متدرجة. يقلل الإصابة ويحسن الأداء.|How should I warm up?|5 min light movement, then ramp-up sets. Cuts injury risk.
كارديو cardio توقيت جري|الكارديو قبل ولا بعد الحديد؟|بعد الحديد أو منفصلًا. الكارديو المعتدل لا يقتل العضل.|Cardio before or after weights?|After weights or separate. Moderate cardio does not kill muscle.
هيت hiit عالي الشدة|الـHIIT أحسن من الكارديو العادي؟|يوفر وقتًا ويحرق جيدًا لكنه مجهد. مرتان أسبوعيًا تكفيان.|Is HIIT better than regular cardio?|Saves time, burns well, taxing. Twice weekly enough.
بنات حديد women weights عضلات ضخمة|الحديد بيضخّم البنات؟|لا. الحديد يشد الجسم ويقوي العظام ولا يضخّم بسهولة.|Do weights make women bulky?|No. Lifting tones the body and strengthens bones.
كرش belly fat دهون بطن موضعي|أخسس الكرش بس إزاي؟|لا حرق موضعي. اخسر دهون جسمك بعجز وتمرين، والبطن تتبع.|How do I lose only belly fat?|No spot reduction. Lose overall fat; belly follows.
حرق metabolism ايض بطيء|حرقي بطيء؟|غالبًا طبيعي؛ الفرق في الحركة والتسجيل. ركّز خطوات وبروتين ونوم.|Is my metabolism slow?|Usually normal; differences are movement/logging. Focus steps, protein, sleep.
وجبة مفتوحة cheat meal فري|الوجبة الفري تبوّظ الأسبوع؟|وجبة لا، لكن يومًا مفتوحًا قد يمسح عجز الأسبوع.|Does a cheat meal ruin the week?|One meal no; a full open day can erase the deficit.
اكل بره eating out مطعم|آكل بره وأنا عامل دايت؟|بروتين مشوي وخضار وصوص جانبًا، وقدّر بسخاء. مرة لا تضر.|Eating out on a diet?|Grilled protein, vegetables, sauce aside, estimate generously.
سفر travel اجازة|أحافظ على وزني في السفر؟|امشِ كثيرًا وبروتين كل وجبة واعتدال. الزيادة غالبًا ماء.|Maintain weight while traveling?|Walk a lot, protein each meal, moderate. Gain is mostly water.
ثبات قوة strength plateau اوزان ثابتة|أوزاني ثابتة، أعمل إيه؟|راجع النوم والأكل، زوّد تكرارات، غيّر المدى، أو أسبوع تخفيف.|My lifts are stuck, what now?|Check sleep/food, add reps, change ranges, or deload.
تدرج progressive overload زيادة اوزان|إيه التدرج في الحمل؟|زيادة الوزن أو التكرارات تدريجيًا؛ محرك العضل والقوة الأساسي.|What is progressive overload?|Gradually adding weight/reps/sets. Main driver of progress.
ديلود deload تخفيف|إمتى أعمل ديلود؟|مع تعب متراكم ونزول أداء، أسبوع أخف بكثير ثم عد أقوى.|When should I deload?|With fatigue and dropping performance, take a lighter week.
اصابة injury الم مفصل|عندي ألم أثناء التمرين؟|الألم الحاد/المفصلي إشارة توقف. بدّل، ولو استمر راجع دكتورًا.|Pain during training?|Sharp/joint pain = stop. Swap; if persistent, see a doctor.
سكري diabetes سكر دم|عندي سكري، أتمرن؟|مفيد غالبًا، لكن بخطة مع دكتورك ومراقبة السكر والأدوية.|I have diabetes, can I train?|Usually very beneficial, but plan with your doctor and monitor glucose.
ضغط blood pressure ضغط عالي|عندي ضغط عالي؟|المعتدل مفيد غالبًا؛ استشر دكتورك وتجنب الأوزان القصوى وحبس النفس.|I have high blood pressure?|Moderate training helps, but consult doctor; avoid max lifts.
حمل pregnancy حامل رضاعة|أتمرن وأنا حامل؟|الحركة المعتدلة آمنة غالبًا، بموافقة دكتورك وخطة لمرحلة الحمل.|Can I train while pregnant?|Moderate movement usually safe; get doctor approval first.
مراهقين teens سن صغير|الحديد آمن للمراهقين؟|بإشراف وفورم صحيح مفيد. لا أوزان قصوى ولا مكملات مشبوهة.|Are weights safe for teens?|With supervision and good form, yes. No max lifts.
كبار سن older adults مسنين|أبدأ تمرين وأنا كبير؟|أبدًا ليس متأخرًا: يحفظ العضل والعظام والتوازن. ابدأ خفيفًا.|Start training when older?|Never too late: protects muscle, bone, balance. Start light.
املاح electrolytes صوديوم بوتاسيوم|محتاج أملاح تعويض؟|مع عرق غزير/تمرين طويل بالحر نعم؛ غير ذلك الأكل والماء يكفيان.|Do I need electrolytes?|If sweating heavily/long in heat, yes. Otherwise food/water suffice.
كرياتين توقيت creatine timing قبل بعد|آخد الكرياتين إمتى؟|أي وقت؛ المهم 3-5 جم يوميًا. التوقيت لا يفرق تقريبًا.|When should I take creatine?|Any time; daily 3-5g matters, timing barely does.
واي whey بروتين بودر|الواي ضروري؟|لا، وسيلة سهلة لإكمال البروتين. الأكل الحقيقي أولًا.|Is whey necessary?|No, just convenient protein. Real food first.
فيتامينات vitamins مالتي فيتامين|آخد مالتي فيتامين؟|مع أكل متنوع غالبًا لا. د/حديد فقط لو تحليل أثبت نقصًا.|Should I take a multivitamin?|Varied diet: usually not needed. D/iron if test shows deficiency.
اوميجا omega3 زيت سمك|الأوميجا 3 مفيدة؟|لو لا سمك دهني مرتين أسبوعيًا، مكملها خيار معقول.|Is omega-3 useful?|If no oily fish twice weekly, supplement is reasonable.
مغنيسيوم magnesium نوم|المغنيسيوم بيساعد النوم؟|قد يساعد على الاسترخاء؛ دليل متوسط. اسأل دكتورك مع الأدوية.|Does magnesium help sleep?|May help relaxation; moderate evidence. Ask doctor if medicated.
بري ورك اوت preworkout كافيين قبل تمرين|البري ورك أوت يستاهل؟|أغلبه كافيين غالٍ. القهوة تعطي الفائدة نفسها تقريبًا.|Is pre-workout worth it?|Mostly expensive caffeine. Coffee does nearly the same.
كحول alcohol خمر|الكحول بيأثر على العضل؟|نعم: سعرات فاضية ويضعف النوم والاستشفاء والعضل. الأقل أفضل.|Does alcohol affect muscle?|Yes: empty calories, worse sleep/recovery. Less is better.
تدخين smoking سجاير|التدخين بيأثر على التمرين؟|يضعف النفس والاستشفاء والدورة الدموية. الإقلاع الأفضل.|Does smoking affect training?|Harms breathing, recovery, circulation. Quitting helps most.
نفسية mental health اكتئاب قلق|التمرين بيحسن النفسية؟|نعم، تقلل القلق وتحسن المزاج والنوم. اطلب مختصًا إن تعبت نفسيًا.|Does exercise help mental health?|Yes, reduces anxiety, improves mood/sleep. Seek help if struggling.
عادة habit التزام استمرارية|أبني عادة التمرين إزاي؟|ابدأ صغيرًا ثابتًا: موعد وهدف سهل وتسجيل يومي. الاستمرارية تنتصر.|How do I build the training habit?|Start small: fixed time, easy target, daily logging.
`.trim().split("\n").map(l=>{const p=l.split("|");return[p[0],p[1],p[2],p[3],p[4]]}));
