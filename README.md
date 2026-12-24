# تمرينتك (Tamreenetak) 🏋️

تطبيق لياقة عالمي عربي أولاً: تمرين جيم + حساب سعرات + إدارة وزن، مع تعرّف تلقائي على الأكل من الصورة **بنموذج جوه التطبيق** ومساعد مدمج اسمه **هدهد** (Koki بباقي اللغات). كل حاجة بتشتغل أوفلاين، من غير أي API أو مفاتيح أو حسابات خارجية.

Global Arabic-first fitness app: gym workouts + calorie counting + weight management, with **on-device** food-photo recognition and a built-in assistant **هدهد / Koki**. Everything works offline — no external AI API, no keys, no accounts.

## المميزات / Features

- **بداية نضيفة**: شاشة ترحيب ثانيتين، اختيار لغة أول مرة بس (بعدها من الإعدادات)، معالج إعداد (هدف/عمر/طول/وزن/نشاط/مستوى/مكان/أيام) بيحسب TDEE بمعادلة Mifflin-St Jeor وهدف سعرات وماكروز وبروتين، بأرضيات أمان 1200/1500 سعرة. مفيش أي بيانات تجريبية.
- **حسابات على الجهاز**: إيميل وكلمة سر (SHA-256 مملّحة) أو ضيف، بيانات كل حساب منفصلة. تسجيل Google الحقيقي محتاج OAuth وهييجي لاحقًا — مش بنمثّل إنه موجود.
- **أكل**: قاعدة 322 صنف (مصري/عربي + عالمي) بمقادير محلية، بحث بالعربي والإنجليزي والفرانكو، مفضلة وأخيرة بلمسة، نسخ أكل امبارح، وجبات محفوظة، أكلة خاصة، تعديل وحذف كل حاجة، إدخال سريع بالنص («اكلت رغيف وبيضتين»)، باركود عبر Open Food Facts (أونلاين اختياري) وبحث عالمي Open Food Facts + USDA، حلقة سعرات وماكروز وماء، وضع رمضان (سحور/إفطار).
- **تصوير الأكل**: نموذج MobileNetV2 مدرّب على Food-101 (101 طبق عالمي) شغال جوه التطبيق بـ ONNX Runtime Web، أوفلاين تمامًا. بيقترح أعلى 5 أطباق بنسبة ثقة، والمستخدم يصحّح الأصناف والجرامات قبل الحفظ، والسعرات بتتعرض كنطاق. الدراسات: خطأ تقدير الصورة غالبًا 20–35% وبينقص السعرات منهجيًا — الصورة مسودة سريعة مش ميزان. الأكلات المصرية مش في الـ101 طبق، فبيظهر أقرب اقتراح + بحث سريع في القاعدة الكاملة.
- **تمرين**: مكتبة 238 تمرين بالعربي (عضلة/معدات/مستوى/نصيحة فورم)، خطط Full Body وUpper/Lower وPush-Pull-Legs ومنزل ودمبل، تسجيل مجموعات وتكرارات وأوزان، مؤقت راحة بإشعار واهتزاز، اقتراح تقدم تدريجي من آخر أداء، 1RM تقديري، حجم عضلات أسبوعي، أرقام قياسية، كارديو بتقدير MET.
- **عرض التمارين**: 158 تمرين بصور بداية/نهاية متحركة (free-exercise-db، ملكية عامة/Unlicense) بتتولد وقت البناء، والباقي رسم SVG متحرك أصلي، + رابط بحث فيديو يوتيوب اختياري أونلاين. مفيش فيديوهات منسوخة.
- **هدهد / Koki**: مساعد مدمج أوفلاين (قاعدة معرفة + منطق تخصيص، مش نموذج لغوي سحابي): خطة أكل يوم على هدفك، «إيه آكل دلوقتي؟» على فاضل سعراتك وبروتينك، تمرين النهاردة، بدائل تمارين، وأكتر من 60 سؤال شائع بإجابات عربية. حدود أمان: مش بيشخّص، وبيحوّل للدكتور في الحالات الطبية.
- **اتجاهات**: وزن ممهّد (متوسط متحرك) وسعرات وحجم تمرين بفترات يوم/أسبوع/شهر/6 شهور/سنة/الكل، كل التسجيلات محفوظة، واقتراح معايرة TDEE من اتجاه الوزن الفعلي.
- **إشعارات في معادها أوفلاين**: تذكير تمرين وأكل وماء بمنبهات دقيقة (allowWhileIdle + SCHEDULE_EXACT_ALARM)، ساعات هدوء، إشعار تجريبي. بعض التليفونات محتاجة استثناء من توفير البطارية.
- **تقرير PDF A4** يتحمّل على التليفون (عربي سليم) + تصدير CSV ونسخة احتياطية JSON واستيرادها — مجانًا دايمًا.
- **6 لغات**: عربي (مصري، RTL) وإنجليزي وفرنساوي وإسباني وتركي وأردو. وحدات متري/إمبراطوري، خط كبير، مساحات أمان أندرويد، الشريط العلوي في الرئيسية بس.

## اللوجو / Logo

- اللوجو الرسمي من تصميم/تقديم **محمد** (شخصية برتقالية بتجري + خط نبض + كيتل بل على كحلي غامق). مضمّن base64 كنص في `scripts/logo-data.mjs` (512px، لأيقونات أندرويد والسبلاش عبر `scripts/generate-icons.mjs`) و`www/logo.js` (256px، لواجهة التطبيق: الترحيب والهيدر وتسجيل الدخول)، عشان الريبو يفضل نصي. لون خلفية الأيقونة التكيفية `#182635`.

## النموذج والتراخيص / Model & licenses

- نموذج التعرف: MobileNetV2 على Food-101 بصيغة ONNX (~13.8MB) من `huggingface.co/spaces/annie66/food101-classifier`، بيتنزّل وقت البناء بـ `scripts/fetch-model.mjs` مع التحقق من SHA-256. **تنبيه ترخيص**: الصفحة دي مش معلنة ترخيص صريح، وبيانات Food-101 معيار بحثي — لازم مراجعة الترخيص أو استبدال النموذج قبل الإطلاق التجاري.
- ONNX Runtime Web (MIT) بيتنسخ من `node_modules` وقت البناء (~14MB wasm).
- صور التمارين: free-exercise-db (Unlicense / public domain) عبر `scripts/fetch-exercise-images.mjs`، بتتضغط لـ480px.
- حجم التطبيق التقريبي: النموذج 14MB + runtime ‏14MB + صور 6MB + التطبيق نفسه — APK حوالي 40MB.
- عشان الريبو يفضل نصي، `www/model` و`www/vendor` و`www/eximg` مش بيترفعوا؛ الـCI بيجيبهم قبل `cap sync`.

## البناء / Build

```bash
npm ci
node scripts/fetch-model.mjs
node scripts/fetch-exercise-images.mjs
npx cap add android   # أول مرة بس
npx cap sync android  # بيولّد الأيقونات تلقائيًا (capacitor:sync:after)
cd android && ./gradlew assembleDebug
```

محتاج JDK 21 وAndroid SDK 35. على GitHub: workflow في `.github/workflows/build-apk.yml` بيبني Debug APK وبينشره في Releases بتاج `tamreenetak-latest`.

## خطوات محمد للإطلاق / Owner steps

1. اعمل ريبو عام على GitHub باسم `tamreenetak` تحت حسابك.
2. ارفع ملفات المشروع (من غير `node_modules` و`android` و`www/model` و`www/vendor` و`www/eximg`).
3. اعمل ملف `.github/workflows/build-apk.yml` في الريبو والصق فيه محتوى `tamreenetak-build-apk.yml` اللي اتبعتلك (تكامل GitHub مش بيقدر يرفع workflows).
4. البناء هيشتغل لوحده والـAPK هيظهر في Releases.
5. قبل النشر على Play: سياسة خصوصية، إعلان Health apps (نشاط ولياقة + تغذية وإدارة وزن)، وصف بيقول إن التطبيق مش جهاز طبي، مراجعة ترخيص نموذج الصورة، ومراجعة قانونية لبيانات صحية (قانون حماية البيانات المصري 151/2020).

## تنبيه طبي / Disclaimer

تمرينتك مش جهاز طبي ومش بيخصّص أو يعالج أي حالة. لو أقل من 18 أو حامل/بترضعي أو عندك سكري أو اضطراب أكل أو أي حالة صحية، استشير دكتور قبل عجز سعرات أو تمرين شديد.

## v1.1.0 — Athletic redesign (black / white / blue)
- Full modern sporty redesign: light white/light-gray theme with black buttons and blue writing by default (dark black/blue toggle in Settings), glassy cards, blue-gradient calorie ring, visual pick-cards + sliders in onboarding with live BMI/TDEE preview, food category chips + portion steppers, photo scan frame with confidence bars, exercise demo player + thumbnail grid, workout session steppers + rest hero, blue-gradient trend charts, modern chat UI.
- Body Calorie Measurement screen: Mifflin-St Jeor + Katch-McArdle (body-fat %), detailed activity (job/steps/training), safe goal-rate slider, macro presets + protein g/kg, BMI/healthy range, projected goal date, adaptive TDEE from logged intake vs weight trend, target history.
- هدهد/Koki upgraded: context memory and follow-ups («والبروتين؟», «بدّلها», «أخف»), fuzzy Arabic dialect matching, rich actionable cards (add meal/plan to diary, start workout, swap exercise), typing indicator + streamed replies, voice input where available, 118 FAQ entries. Still fully on-device, no API.

- Mohamed theme: default background white leaning to lightest gray (`#f4f6f8`/`#eef1f4`), black buttons, blue headings/key numbers/text (`#0057d9`/`#0a4fd6` on light surfaces); dark mode remains optional in Settings.
