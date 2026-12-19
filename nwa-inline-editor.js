import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Public share view: hide the editing controls when ?view=public is present.
if (new URLSearchParams(window.location.search).get('view') === 'admin') {
document.body.classList.add('nwa-admin-preview');

const style = document.createElement('style');
style.textContent = `
#nwa-edit-box .category-edit-pencil{display:inline-flex;align-items:center;justify-content:center;width:25px;height:25px;padding:4px;margin-right:8px;background:#252b30;color:#cbd2d8;border:1px solid #4a535b;border-radius:6px;vertical-align:middle}
#nwa-edit-box .category-edit-pencil svg{width:14px;height:14px}
.nav-category-edit-pencil{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:4px;margin-right:8px;background:#252b30;color:#cbd2d8;border:1px solid #59636c;border-radius:6px;cursor:pointer;vertical-align:middle}
.nav-category-edit-pencil:hover{background:#3a4249;color:#fff}
.nav-category-edit-pencil svg{width:14px;height:14px}
.nav-category-edit-pencil{position:static;display:inline-flex;align-items:center;justify-content:center;flex:0 0 24px;width:24px;height:24px;margin:0 8px;padding:4px;background:#252b30;color:#cbd2d8;border:1px solid #59636c;border-radius:6px;cursor:pointer;vertical-align:middle}.nav-group-title,.nav-sub-link{display:flex;align-items:center;gap:5px;width:100%}.nav-move-controls{display:inline-flex;gap:4px;margin-right:auto}.nav-move-controls button{width:23px;height:23px;padding:0;border:1px solid #59636c;border-radius:5px;background:#252b30;color:#dce1e5;cursor:pointer;line-height:1}.nav-move-controls button:hover{background:#3a4249;color:#fff}
#nwa-edit-shortcuts{position:fixed;left:18px;bottom:18px;z-index:9999;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:min(250px,calc(100vw - 28px));gap:6px;padding:7px;background:linear-gradient(145deg,#171c20f5,#090b0df5);border:1px solid #aeb8c055;border-radius:12px;box-shadow:0 10px 28px #000a;backdrop-filter:blur(12px)}
#nwa-edit-launch,#nwa-archive-edit-launch,#nwa-event-admin-launch,#nwa-suggestions-admin-launch,#nwa-visitor-photos-launch{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;min-height:62px;padding:7px 4px;background:linear-gradient(145deg,#252c32,#151a1e);color:#e8edf1;border:1px solid #77828c55;border-radius:8px;font:800 10.5px Cairo,Arial;line-height:1.35;text-align:center;cursor:pointer;box-shadow:inset 0 1px #ffffff12;transition:background .2s,border-color .2s,transform .2s}
#nwa-edit-launch:before,#nwa-archive-edit-launch:before,#nwa-event-admin-launch:before,#nwa-suggestions-admin-launch:before,#nwa-visitor-photos-launch:before{display:block;color:#c5cdd4;font:normal 21px Arial,sans-serif;line-height:1}
#nwa-edit-launch:before{content:"⚙"}
#nwa-archive-edit-launch:before{content:"▧"}
#nwa-event-admin-launch:before{content:"▶"}#nwa-event-admin-launch:before{content:none!important;display:none!important}#nwa-event-admin-launch .nwa-event-admin-icon{display:block;color:#c5cdd4;font:normal 21px Arial,sans-serif;line-height:1}
#nwa-suggestions-admin-launch:before{content:"✎"}
 #nwa-visitor-photos-launch:before{content:"▣"}

#nwa-edit-launch:hover,#nwa-archive-edit-launch:hover,#nwa-event-admin-launch:hover,#nwa-suggestions-admin-launch:hover,#nwa-visitor-photos-launch:hover{background:linear-gradient(145deg,#343d45,#1c2227);border-color:#c5cdd4aa;transform:translateY(-2px)}
@media(max-width:560px){#nwa-edit-shortcuts{left:12px;bottom:12px;transform:none;width:min(250px,calc(100vw - 148px));grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:6px}#nwa-edit-launch,#nwa-archive-edit-launch,#nwa-event-admin-launch,#nwa-suggestions-admin-launch,#nwa-visitor-photos-launch{min-width:0;min-height:48px;padding:6px 3px;font-size:10px}#nwa-edit-launch:before,#nwa-archive-edit-launch:before,#nwa-event-admin-launch:before,#nwa-suggestions-admin-launch:before,#nwa-visitor-photos-launch:before{font-size:18px}}
#nwa-edit-panel{position:fixed;inset:0;z-index:10000;background:#000c;display:none;align-items:center;justify-content:center;padding:14px}
#nwa-edit-panel.open{display:flex}
#nwa-suggestions-panel{position:fixed;inset:0;z-index:10001;background:#000d;display:none;align-items:center;justify-content:center;padding:14px;font-family:Cairo,Arial}
#nwa-suggestions-panel.open{display:flex}
#nwa-suggestions-box{width:min(650px,100%);max-height:88vh;overflow:auto;background:#111416;border:1px solid #59636c;border-radius:14px;padding:20px;color:#f3f4f5}
#nwa-suggestions-box h2{margin:0 0 8px}
#nwa-suggestions-box p{color:#aeb6bd;line-height:1.7}
#nwa-suggestions-box input{width:100%;box-sizing:border-box;background:#080a0b;color:white;border:1px solid #41484f;border-radius:7px;padding:10px;font:14px Cairo,Arial;margin:5px 0 12px}
#nwa-suggestions-box button{border:0;border-radius:7px;padding:9px 14px;font-weight:700;cursor:pointer;background:#dce1e5;color:#080a0b}
#nwa-suggestions-box button.secondary{background:#292f34;color:#f3f4f5;border:1px solid #485058}
#nwa-suggestions-box .standalone-suggestions-list{border:1px solid #343c42;border-radius:9px;padding:12px;margin:12px 0;background:#0b0e10;min-height:60px}

#nwa-edit-box{width:min(760px,100%);max-height:90vh;overflow:auto;background:#111416;border:1px solid #485058;border-radius:14px;padding:22px;color:#f3f4f5;font-family:Cairo,Arial}
#nwa-edit-box h2{margin:0 0 8px}#nwa-edit-box p{color:#aeb6bd;line-height:1.7}
#nwa-edit-box label{display:block;margin:12px 0 5px;color:#c6cdd3;font-size:13px}
#nwa-edit-box input,#nwa-edit-box textarea{width:100%;background:#080a0b;color:white;border:1px solid #41484f;border-radius:7px;padding:10px;font:14px Cairo,Arial}
#nwa-edit-box textarea{min-height:72px;resize:vertical}
#nwa-edit-box .edit-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#nwa-edit-box .edit-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:18px}
#nwa-edit-box button{border:0;border-radius:7px;padding:10px 16px;font-weight:700;cursor:pointer;background:#dce1e5;color:#080a0b}
#nwa-edit-box button.secondary{background:#292f34;color:#f3f4f5;border:1px solid #485058}
#nwa-edit-status{min-height:24px;color:#c6d0d7;margin-top:10px}
#nwa-edit-box .manage-list{border:1px solid #343c42;border-radius:9px;padding:12px;margin:12px 0;background:#0b0e10}
#nwa-edit-box .manage-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(100px,.7fr) auto;gap:8px;align-items:center;margin:8px 0}
#nwa-edit-box .manage-row.kick-row{grid-template-columns:minmax(0,1fr) auto}
#nwa-edit-box .manage-row button{padding:8px 11px;background:#392729;color:#f4dede;border:1px solid #684448}
#nwa-edit-box .add-row{margin-top:10px}
#nwa-edit-box .manage-hint{font-size:12px;color:#9da7af;margin:4px 0 10px}
@media(max-width:560px){#nwa-edit-box .manage-row{grid-template-columns:1fr auto}#nwa-edit-box .manage-row input[data-key="role"]{grid-column:1/-1;grid-row:2}}
@media(max-width:560px){#nwa-edit-box .edit-grid{grid-template-columns:1fr}}
`;
document.head.append(style);

const shortcuts=document.createElement('div');
shortcuts.id='nwa-edit-shortcuts';
shortcuts.setAttribute('aria-label','اختصارات التعديل');
const launch=document.createElement('button');
launch.id='nwa-edit-launch';launch.type='button';launch.textContent='تعديل الموقع';
const archiveLaunch=document.createElement('button');
archiveLaunch.id='nwa-archive-edit-launch';
archiveLaunch.type='button';
archiveLaunch.textContent='تعديل صور أرشيف NWA';
const eventAdminLaunch=document.createElement('button');
eventAdminLaunch.id='nwa-event-admin-launch';
eventAdminLaunch.type='button';
eventAdminLaunch.innerHTML='<span class="nwa-event-admin-icon">▶</span><span>إدارة ساحة الألعاب</span>';
const suggestionsLaunch=document.createElement('button');
suggestionsLaunch.id='nwa-suggestions-admin-launch';
suggestionsLaunch.type='button';
suggestionsLaunch.textContent='اقتراحات الزوار';
const visitorPhotosLaunch=document.createElement('button');
visitorPhotosLaunch.id='nwa-visitor-photos-launch';
visitorPhotosLaunch.type='button';
visitorPhotosLaunch.textContent='صور الزوار';
const galleryLaunch=document.createElement('button');
galleryLaunch.id='nwa-gallery-edit-launch';galleryLaunch.type='button';galleryLaunch.innerHTML='<span aria-hidden="true">✎</span><span>تعديل صور المعرض</span>';
galleryLaunch.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:62px;padding:7px 4px;background:linear-gradient(145deg,#252c32,#151a1e);color:#e8edf1;border:1px solid #77828c55;border-radius:8px;font:800 10.5px Cairo,Arial;cursor:pointer';
galleryLaunch.firstElementChild.style.cssText='font:21px Arial;line-height:1';
const quizEditLaunch=document.createElement('button');
quizEditLaunch.type='button';
quizEditLaunch.id='nwa-quiz-edit-launch';
quizEditLaunch.innerHTML='<span aria-hidden="true">✎</span><span>تعديل حلبة التحدي</span>';
quizEditLaunch.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:62px;padding:7px 4px;background:linear-gradient(145deg,#252c32,#151a1e);color:#e8edf1;border:1px solid #77828c55;border-radius:8px;font:800 10.5px Cairo,Arial;cursor:pointer';
quizEditLaunch.firstElementChild.style.cssText='font:21px Arial;line-height:1';
quizEditLaunch.addEventListener('click',()=>{window.location.href='./games.html?panel=admin&edit=general';});
shortcuts.append(launch,archiveLaunch,eventAdminLaunch,quizEditLaunch,suggestionsLaunch,visitorPhotosLaunch,galleryLaunch);
document.body.append(shortcuts);
let pendingArchiveJump=false;let pendingGalleryJump=false;
const panel=document.createElement('div');
panel.id='nwa-edit-panel';
panel.innerHTML=`<div id="nwa-edit-box" dir="rtl">
<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2>تعديل موقع NWA</h2><button class="secondary" id="nwa-edit-close" type="button">إغلاق</button></div>
<p>سجّل دخول الإدارة، ثم عدّل محتوى الموقع واحفظه. التغييرات ستظهر للزوار بعد تحديث الصفحة.</p>
<div id="nwa-edit-login">
<label for="nwa-edit-email">البريد الإلكتروني</label><input id="nwa-edit-email" type="email" autocomplete="username">
<label for="nwa-edit-password">كلمة المرور</label><input id="nwa-edit-password" type="password" autocomplete="current-password">
<div class="edit-actions"><button id="nwa-edit-login-btn" type="button">تسجيل الدخول</button></div>
</div>
<form id="nwa-edit-form" hidden>
<h3>نصوص الموقع العامة</h3>
<p class="manage-hint">كل عنوان ووصف ظاهر بالموقع موجود هون. عدّل النص اللي بدك إياه ثم احفظ.</p>
<div id="e-site-texts" class="manage-list"></div>
<label>نبذة العصابة</label><textarea id="e-about"></textarea>
<label>مقدمة الحكاية</label><textarea id="e-history"></textarea>
<h3>محطات الحكاية</h3><div id="e-stories"></div>
<h3>قيادة NWA</h3><div id="e-leaders"></div>
<h3>إدارة الأعضاء</h3>
<p class="manage-hint">أضف عضوًا جديدًا أو احذف اسم عضو خرج من NWA. تقدر تعدّل الرتبة أيضًا.</p>
<div id="e-members" class="manage-list"></div>
<button class="secondary add-row" id="e-add-member" type="button">+ إضافة عضو</button>
<h3>إدارة قنوات Kick</h3>
<p class="manage-hint">اكتب اسم القناة فقط، بدون رابط kick.com.</p>
<div id="e-kicks" class="manage-list"></div>
<button class="secondary add-row" id="e-add-kick" type="button">+ إضافة قناة</button>
<h3 id="e-suggestions-title">اقتراحات الزوار</h3><p class="manage-hint">الاقتراحات المرسلة من زوار الموقع تظهر هنا بعد تسجيل دخول الإدارة.</p><div id="e-suggestions" class="manage-list"><p class="manage-hint">سجّل الدخول لعرض الاقتراحات.</p></div><div class="edit-actions"><button class="secondary" id="e-refresh-suggestions" type="button">تحديث الاقتراحات</button></div>
<h3>حالة الفعالية</h3><p class="manage-hint">اختر الحالة التي ستظهر للزوار أسفل قسم الفعاليات في الموقع الرئيسي.</p><label for="e-event-status">حالة الفعالية</label><select id="e-event-status"><option value="available">متاحة الآن</option><option value="closed">مغلقة الآن</option><option value="none">لا توجد فعاليات الآن</option></select>
<h3>الإنجازات</h3><div class="edit-grid"><div><label>عدد الانتصارات</label><input id="e-wins" type="number" min="0"></div><div><label>عنوان الإنجاز</label><input id="e-ach-title"></div></div>
<label>وصف الإنجاز</label><textarea id="e-ach-text"></textarea>
<h3 id="e-archive-events-title">إدارة انتصارات وأحداث أرشيف NWA</h3>
<p class="manage-hint">أضف فوزًا جديدًا أو عدّل عنوان الحدث وتاريخه ووصفه ورابط صورته، أو احذف حدثًا. سيتم ترقيم الأحداث تلقائيًا حسب ترتيبها هنا.</p>
<div id="e-archive-events" class="manage-list"></div>
<button class="secondary add-row" id="e-add-archive-event" type="button">+ إضافة فوز / حدث</button>
<p class="manage-hint">صورة الغلاف اختيارية وتظهر أعلى قسم الأرشيف.</p>
<label>رابط صورة غلاف الأرشيف</label><input id="e-archive-image" type="url" placeholder="https://...">
<h3 id="e-archive-photos-title">صور أرشيف NWA</h3><div id="e-archive-photos" class="manage-list"></div><button class="secondary add-row" id="e-add-archive-photo" type="button">+ إضافة صورة للأرشيف</button>
<h3>معرض الذكريات — إدارة الصور</h3><p class="manage-hint">غيّر رابط الصورة أو عنوانها ووصفها، أو أضف صورة جديدة. استخدم رابط صورة مباشر يبدأ بـ https://.</p><div id="e-gallery" class="manage-list"></div><button class="secondary add-row" id="e-add-gallery" type="button">+ إضافة صورة للمعرض</button>
<label>رابط صورة الواجهة (رابط مباشر)</label><input id="e-hero" type="url" placeholder="https://...">
<div class="edit-actions"><button id="nwa-edit-save" type="submit">حفظ التعديلات</button><button class="secondary" id="nwa-edit-logout" type="button">تسجيل الخروج</button></div>
</form><div id="nwa-edit-status" role="status"></div></div>`;
document.body.append(panel);
const suggestionsPanel=document.createElement('div');
suggestionsPanel.id='nwa-suggestions-panel';
suggestionsPanel.innerHTML=`<div id="nwa-suggestions-box" dir="rtl">
<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2>اقتراحات الزوار</h2><button class="secondary" id="nwa-suggestions-close" type="button">إغلاق</button></div>
<p>هنا بتظهر اقتراحات الزوار مباشرة، بدون فتح قائمة تعديل الموقع.</p>
<div id="nwa-suggestions-login">
<label for="nwa-suggestions-email">البريد الإلكتروني للإدارة</label><input id="nwa-suggestions-email" type="email" autocomplete="username">
<label for="nwa-suggestions-password">كلمة المرور</label><input id="nwa-suggestions-password" type="password" autocomplete="current-password">
<button id="nwa-suggestions-login-btn" type="button">تسجيل الدخول</button>
</div>
<div id="nwa-suggestions-content" hidden><div id="nwa-suggestions-standalone-list" class="standalone-suggestions-list"><p>جارٍ التحميل...</p></div><button class="secondary" id="nwa-suggestions-refresh" type="button">تحديث</button> <button class="secondary" id="nwa-suggestions-logout" type="button">تسجيل الخروج</button></div>
<div id="nwa-suggestions-status" role="status" style="margin-top:10px;color:#c6d0d7"></div>
</div>`;
document.body.append(suggestionsPanel);
const $=id=>document.getElementById(id);
const status=m=>{$('nwa-edit-status').textContent=m};
const cfg=window.NWA_SUPABASE_URL&&window.NWA_SUPABASE_PUBLISHABLE_KEY;
let db=null, content={};
const timelineImageDefaults=[
 {title:'تأسيس البرازيل',image:''},
 {title:'الفوز على الروسيين',image:'https://pbs.twimg.com/media/Gy_QVu-WUAAoaPl?format=jpg&name=large'},
 {title:'الفوز على 99Street',image:'https://media.discordapp.net/attachments/1498790483512659978/1544000124886450226/0217C8C0-B458-4EBE-B718-36E5C2D81AAB.png?ex=6b1eb42b&is=6b1d62ab&hm=35fb792e2c417978db45bc27cc580e643&format=webp&quality=lossless'},
 {title:'تحقيق أول بطولة عصابات',image:''},
 {title:'بداية NWA',image:''},
 {title:'الفوز على عصابة الشرق',image:''},
 {title:'الفوز على الكارتيل',image:''},
 {title:'تحقيق ثاني بطولة عصابات',image:''},
 {title:'الفوز على عصابة القلق',image:'./win-al-qalaq.webp'},
 {title:'الفوز على عصابة الـ21',image:'./win-21.webp'}
];
const archiveEventDefaults=[
 {title:'تأسيس البرازيل',date:'2025-01-09',dateLabel:'9 January 2025',description:'بداية العصابة باسم البرازيل، باللون الأخضر، في منطقة الجنوب.',image:''},
 {title:'الفوز على الروسيين',date:'2025-08-23',dateLabel:'23 August 2025',description:'تحقيق الفوز على عصابة الروسيين.',image:'https://pbs.twimg.com/media/Gy_QVu-WUAAoaPl?format=jpg&name=large'},
 {title:'الفوز على 99Street',date:'2025-10-10',dateLabel:'10 October 2025',description:'تحقيق الفوز على عصابة 99Street.',image:'https://pbs.twimg.com/media/G27EVo-W0AA2-nm?format=jpg&name=medium'},
 {title:'تحقيق أول بطولة عصابات 🏆',date:'2025-11-30',dateLabel:'30 November 2025',description:'تحقيق أول بطولة عصابات في تاريخ الفريق.',image:'https://pbs.twimg.com/media/G7BL4HFWsAAGsv1?format=jpg&name=large'},
 {title:'بداية NWA',date:'2025-12-16',dateLabel:'16 December 2025',description:'انتهاء مرحلة البرازيل والانتقال إلى الاسم الجديد NWA، مع اعتماد اللونين الأسود والرصاصي.',image:'https://pbs.twimg.com/media/G8RCQzzXcAUH7_p?format=jpg&name=large'},
 {title:'تحقيق الفوز على عصابة البلس',date:'2026-02-16',dateLabel:'16 February 2026',description:'تحقيق الفوز على عصابة البلس.',image:'./win-al-bals.webp'},
 {title:'الفوز على عصابة الشرق',date:'2026-04-04',dateLabel:'4 April 2026',description:'تحقيق الفوز على عصابة الشرق.',image:'https://pbs.twimg.com/media/HFBy1FVbUAAt8Zb?format=jpg&name=large'},
 {title:'الفوز على الكارتيل',date:'2026-04-10',dateLabel:'10 April 2026',description:'تحقيق الفوز على عصابة الكارتيل.',image:'https://pbs.twimg.com/media/HFkViOEWAAAZ5LS?format=jpg&name=large'},
 {title:'تحقيق ثاني بطولة عصابات 🏆',date:'2026-06-09',dateLabel:'9 June 2026',description:'تحقيق ثاني بطولة عصابات.',image:'https://pbs.twimg.com/media/HKZM1SCWIAALbYj?format=jpg&name=4096x4096'},
 {title:'الفوز على عصابة القلق',date:'2026-09-18',dateLabel:'18 September 2026',description:'تحقيق الفوز على عصابة القلق.',image:'./win-al-qalaq.webp'},
 {title:'الفوز على عصابة الـ21',date:'2026-12-04',dateLabel:'4 December 2026',description:'تحقيق الفوز على عصابة الـ21.',image:'./win-21.webp'}
];

if(cfg) db=createClient(window.NWA_SUPABASE_URL,window.NWA_SUPABASE_PUBLISHABLE_KEY);
else launch.disabled=true;

launch.addEventListener('click',()=>{panel.classList.add('open');status(cfg?'أدخل حساب الإدارة للبدء.':'إعداد الاتصال غير مكتمل.');});
galleryLaunch.addEventListener('click',()=>{
 pendingGalleryJump=true;panel.classList.add('open');
 if(!$('nwa-edit-form').hidden){pendingGalleryJump=false;requestAnimationFrame(()=>$('e-gallery').scrollIntoView({behavior:'smooth',block:'start'}));}
 else status('سجّل دخول الإدارة لتعديل صور المعرض.');
});
archiveLaunch.addEventListener('click',()=>{
 pendingArchiveJump=true;
 panel.classList.add('open');
 if(!$('nwa-edit-form').hidden){
  pendingArchiveJump=false;
  requestAnimationFrame(()=>$('e-archive-events-title').scrollIntoView({behavior:'smooth',block:'start'}));
 }else status(cfg?'سجّل دخول الإدارة، وبعدها بنفتح لك صور محطات الخط الزمني مباشرة.':'إعداد الاتصال غير مكتمل.');
});
eventAdminLaunch.addEventListener('click',()=>{window.location.href='./games.html?panel=admin';});
 visitorPhotosLaunch.addEventListener('click',()=>{window.location.href='./admin.html#nwa-gallery-moderation';});
suggestionsLaunch.addEventListener('click',async()=>{
 suggestionsPanel.classList.add('open');
 $('nwa-suggestions-status').textContent=cfg?'':'إعداد الاتصال غير مكتمل.';
 if(!db)return;
 const {data}=await db.auth.getSession();
 $('nwa-suggestions-login').hidden=!!data.session;
 $('nwa-suggestions-content').hidden=!data.session;
 if(data.session)await loadSuggestions('nwa-suggestions-standalone-list');
});
$('nwa-edit-close').addEventListener('click',()=>panel.classList.remove('open'));
panel.addEventListener('click',e=>{if(e.target===panel)panel.classList.remove('open');});

function fill(d){
 content=d||{};
 $('e-about').value=content.about||'';
 $('e-history').value=content.historyIntro||'';
 $('e-wins').value=content.wins??7;
 $('e-event-status').value=['available','closed','none'].includes(content.eventStatus)?content.eventStatus:'none';
 $('e-ach-title').value=content.achievementTitle||'';
 $('e-ach-text').value=content.achievementText||'';
 $('e-hero').value=content.heroImage||'';
 $('e-archive-image').value=content.archiveImage||'';
 const stories=content.stories||[];
 $('e-stories').innerHTML=stories.map((s,i)=>`<div class="edit-grid"><div><label>تصنيف المحطة ${i+1}</label><input data-story="${i}" data-key="tag"></div><div><label>عنوان المحطة ${i+1}</label><input data-story="${i}" data-key="title"></div><div style="grid-column:1/-1"><label>الوصف</label><textarea data-story="${i}" data-key="text"></textarea></div></div>`).join('');
 $('e-stories').querySelectorAll('[data-story]').forEach(el=>el.value=stories[+el.dataset.story]?.[el.dataset.key]||'');
 const leaders=content.leaders||[];
 $('e-leaders').innerHTML=leaders.map((m,i)=>`<div class="edit-grid"><div><label>اسم القائد ${i+1}</label><input data-leader="${i}" data-key="name"></div><div><label>الرتبة</label><input data-leader="${i}" data-key="role"></div><div style="grid-column:1/-1"><label>رابط صورة القائد (رابط مباشر)</label><input data-leader="${i}" data-key="image" type="url" placeholder="https://..."></div></div>`).join('');
 $('e-leaders').querySelectorAll('[data-leader]').forEach(el=>el.value=leaders[+el.dataset.leader]?.[el.dataset.key]||'');
 renderSiteTexts();renderMembers();renderKicks();renderGallery();renderArchivePhotos();renderArchiveEvents();applyNavCategories();applyNavOrder();applyNavLinkLabels();renderCategoryPencils();
}


const siteTextFields=[["#about .section-head h2","عنوان قسم من نحن"],["#about .section-head p","وصف قسم من نحن"],["#about .about-card p","النص الرئيسي عن NWA"],["#about .stat:nth-child(1) span","وصف الإحصائية الأولى"],["#about .stat:nth-child(2) span","وصف الإحصائية الثانية"],["#about .stat:nth-child(3) span","وصف الإحصائية الثالثة"],["#history .section-head h2","عنوان الحكاية"],["#history .section-head p","وصف الحكاية"],["#leaders .section-head h2","عنوان القيادة"],["#leaders .section-head p","وصف القيادة"],["#gallery .section-head h2","عنوان معرض الذكريات"],["#gallery .section-head p","وصف معرض الذكريات"],["#gallery .photo:nth-child(1) .photo-info h3","عنوان الصورة الأولى"],["#gallery .photo:nth-child(1) .photo-info p","وصف الصورة الأولى"],["#gallery .photo:nth-child(2) .photo-info h3","عنوان الصورة الثانية"],["#gallery .photo:nth-child(2) .photo-info p","وصف الصورة الثانية"],["#gallery .photo:nth-child(3) .photo-info h3","عنوان الصورة الثالثة"],["#gallery .photo:nth-child(3) .photo-info p","وصف الصورة الثالثة"],["#achievements .section-head h2","عنوان الإنجازات"],["#achievements .section-head p","وصف قسم الإنجازات"],["#discord .section-head h2","عنوان المنصات"],["#discord .section-head p","وصف قسم المنصات"],["#discord .feature:nth-child(1) h3","اسم منصة Discord"],["#discord .feature:nth-child(1) p","وصف منصة Discord"],["#discord .feature:nth-child(1) a","نص زر Discord"],["#discord .feature:nth-child(2) h3","اسم منصة X"],["#discord .feature:nth-child(2) p","وصف منصة X"],["#discord .feature:nth-child(2) a","نص زر X"],["#kick-channels .section-head h2","عنوان قنوات Kick"],["#kick-channels .section-head p","وصف قنوات Kick"],
["#about .stat:nth-child(1) strong","قيمة الإحصائية الأولى"],["#about .stat:nth-child(2) strong","قيمة الإحصائية الثانية"],["#about .stat:nth-child(3) strong","عدد الأعضاء المعروض"],
["nav .links a:nth-child(1)","رابط القائمة: الرئيسية"],["nav .links a:nth-child(2)","رابط القائمة: من نحن"],["nav .links a:nth-child(3)","رابط القائمة: الحكاية"],["nav .links a:nth-child(4)","رابط القائمة: القيادة"],["nav .links a:nth-child(5)","رابط القائمة: قائمة الأعضاء"],["nav .links a:nth-child(6)","رابط القائمة: قنوات Kick"],["nav .links a:nth-child(7)","رابط القائمة: المعرض"],["nav .links a:nth-child(8)","رابط القائمة: الإنجازات"],["footer span","نص حقوق التصميم"]];
function renderSiteTexts(){
 const values=content.siteTexts||{};
 $('e-site-texts').innerHTML=siteTextFields.map(([selector,label],i)=>'<div style="margin:10px 0"><label>'+safe(label)+'</label><textarea data-site-text="'+i+'"></textarea></div>').join('');
 $('e-site-texts').querySelectorAll('[data-site-text]').forEach(el=>{
  const item=siteTextFields[Number(el.dataset.siteText)];el.value=values[item[0]]??document.querySelector(item[0])?.textContent??'';
 });
}
function safe(v){return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function renderMembers(){
 const list=content.members||[];
 $('e-members').innerHTML=list.map((m,i)=>'<div class="manage-row"><input data-member="'+i+'" data-key="name" aria-label="اسم العضو" placeholder="اسم العضو" value="'+safe(m.name)+'"><input data-member="'+i+'" data-key="role" aria-label="الرتبة" placeholder="الرتبة" value="'+safe(m.role||'عضو')+'"><button type="button" data-remove-member="'+i+'">حذف</button></div>').join('');
}
function renderKicks(){
 const list=content.kickChannels||[];
 $('e-kicks').innerHTML=list.map((v,i)=>'<div class="manage-row kick-row"><input data-kick="'+i+'" aria-label="اسم قناة Kick" placeholder="اسم القناة" value="'+safe(v)+'"><button type="button" data-remove-kick="'+i+'">حذف</button></div>').join('');
}
function getNavCategoryElements(){return [...document.querySelectorAll('nav .links .nav-group')].map((group,i)=>{if(group.dataset.navCategoryIndex===undefined)group.dataset.navCategoryIndex=String(i);return group;});}
function setNavTextNode(element,value){
 let node=[...element.childNodes].find(n=>n.nodeType===Node.TEXT_NODE);
 if(!node){node=document.createTextNode('');element.append(node);}
 node.textContent=value;
}
function applyNavCategories(){
 const groups=getNavCategoryElements(), saved=content.navCategories||[];
 groups.forEach((group,i)=>{
  const index=Number(group.dataset.navCategoryIndex??i),item=saved[index];if(!item)return;
  const title=group.querySelector('.nav-group-title'),sub=group.querySelector('.nav-sub-link');
  if(title&&item.title)setNavTextNode(title,item.title);
  if(sub&&item.link)sub.textContent=item.link;
 });
}
function navItems(){
 const links=document.querySelector('nav .links');
 return [...links.children].filter(el=>el.matches('a,.nav-group'));
}
function navItemKey(el){
 if(el.classList.contains('nav-group')){
  if(el.classList.contains('archive-group'))return 'group:archive';
  const label=el.querySelector('.nav-group-title')?.childNodes;
  const text=label?[...label].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim():'';
  if(text.includes('فعال'))return 'group:events';
  if(text.includes('منصات'))return 'group:platforms';
  return 'group:'+text;
 }
 return 'link:'+el.getAttribute('href');
}
function applyNavOrder(){
 const links=document.querySelector('nav .links');if(!links)return;
 const defaultOrder=['group:الرئيسية','group:من نحن','group:الحكاية','group:القيادة','group:قائمة الأعضاء','group:قنوات Kick','group:معرض الذكريات','group:archive','group:events','group:الإنجازات','group:platforms'];
 if(content.navOrderVersion!==3){
  content.navOrder=defaultOrder.slice();content.navOrderVersion=3;
  if(db)db.from('nwa_content').upsert({id:1,content},{onConflict:'id'}).then(({error})=>{if(error)console.warn('NWA navigation order:',error);});
 }
 const items=navItems(),saved=content.navOrder||[];
 if(!saved.length)return;
 const byKey=new Map(items.map(el=>[navItemKey(el),el]));
 saved.forEach(key=>{const el=byKey.get(key);if(el)links.append(el);});
}
function applyNavLinkLabels(){
 const labels=content.navLinkLabels||{};
 document.querySelectorAll('nav .links a').forEach(link=>{
  const key=link.getAttribute('href');
  if(key&&labels[key])link.childNodes.forEach(node=>{if(node.nodeType===Node.TEXT_NODE)node.textContent=labels[key];});
 });
}
function addNavPencil(target,handler){
 if([...target.children].some(el=>el.classList?.contains('nav-category-edit-pencil')))return;
 const pencil=document.createElement('button');
 pencil.type='button';
 pencil.className='nav-category-edit-pencil';
 pencil.textContent='✎';
 pencil.setAttribute('aria-label','تعديل اسم القسم');
 pencil.title='تعديل اسم القسم';
 pencil.style.cssText='display:inline-flex!important;visibility:visible!important;opacity:1!important;align-items:center!important;justify-content:center!important;flex:0 0 28px!important;width:28px!important;height:28px!important;min-width:28px!important;margin:0 8px!important;padding:0!important;border:1px solid #aeb7bf!important;border-radius:6px!important;background:#20262b!important;color:#fff!important;font-size:19px!important;line-height:1!important;cursor:pointer!important;position:relative!important;z-index:50!important;pointer-events:auto!important;';
 pencil.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler(pencil);});
 target.appendChild(pencil);
}
async function saveNavLabels(next,control,apply,message='تم حفظ تعديل القسم بنجاح.'){
 control.disabled=true;
 try{
  const {error}=await db.from('nwa_content').upsert({id:1,content:next},{onConflict:'id'});
  if(error)throw error;
  content=next;apply();status(message);
 }catch(err){status('تعذّر حفظ التعديل: '+(err.message||'خطأ غير معروف'));}
 finally{control.disabled=false;}
}
function renderCategoryPencils(){
 const groups=[...document.querySelectorAll('.links .nav-group')];
 groups.forEach(group=>{
  const i=Number(group.dataset.navCategoryIndex);
  const title=group.querySelector('.nav-group-title'),sub=group.querySelector('.nav-sub-link');
  if(title){
   addNavPencil(title,async pencil=>{
    const currentTitle=content.navCategories?.[i]?.title||[...title.childNodes].find(n=>n.nodeType===Node.TEXT_NODE)?.textContent?.trim()||title.textContent.trim();
    const currentLink=content.navCategories?.[i]?.link||sub?.textContent.trim()||'';
    const nextTitle=window.prompt('اكتب اسم الكاتيجوري:',currentTitle);if(nextTitle===null)return;
    const cleanTitle=nextTitle.trim();if(!cleanTitle){window.alert('اسم الكاتيجوري ما بصير يكون فارغ.');return;}
    let cleanLink=currentLink;
    if(sub){const nextLink=window.prompt('اكتب اسم القسم الموجود داخل الكاتيجوري:',currentLink);if(nextLink===null)return;cleanLink=nextLink.trim();if(!cleanLink){window.alert('اسم القسم ما بصير يكون فارغ.');return;}}
    const navCategories=[...(content.navCategories||[])];navCategories[i]={title:cleanTitle,link:cleanLink};
    await saveNavLabels({...content,navCategories},pencil,()=>{
     setNavTextNode(title,cleanTitle);
     if(sub)sub.childNodes.forEach(n=>{if(n.nodeType===Node.TEXT_NODE)n.textContent=cleanLink;});
    });
   });
   if(!title.querySelector(':scope > .nav-move-controls')){
    const controls=document.createElement('span');controls.className='nav-move-controls';
    controls.innerHTML='<button type="button" class="nav-move-up" aria-label="رفع الكاتيجوري" title="رفع الكاتيجوري">↑</button><button type="button" class="nav-move-down" aria-label="تنزيل الكاتيجوري" title="تنزيل الكاتيجوري">↓</button>';
    controls.addEventListener('click',async e=>{
     const button=e.target.closest('button');if(!button)return;e.preventDefault();e.stopPropagation();
     const item=group,neighbor=button.classList.contains('nav-move-up')?item.previousElementSibling:item.nextElementSibling;
     if(!neighbor||!neighbor.matches('a,.nav-group'))return;
     if(button.classList.contains('nav-move-up'))item.parentNode.insertBefore(item,neighbor);
     else item.parentNode.insertBefore(neighbor,item);
     const navOrder=navItems().map(navItemKey);
     await saveNavLabels({...content,navOrder},button,()=>{},'تم تغيير ترتيب الكاتيجوري وحفظه.');
    });
    title.append(controls);
   }
  }
  if(sub)addNavPencil(sub,async pencil=>{
   const current=content.navCategories?.[i]?.link||sub.childNodes[0]?.textContent?.trim()||sub.textContent.trim();
   const next=window.prompt('اكتب اسم الرابط:',current);if(next===null)return;
   const clean=next.trim();if(!clean){window.alert('اسم الرابط ما بصير يكون فارغ.');return;}
   const navLinkLabels={...(content.navLinkLabels||{}),[sub.getAttribute('href')]:clean};
   await saveNavLabels({...content,navLinkLabels},pencil,()=>{sub.childNodes.forEach(n=>{if(n.nodeType===Node.TEXT_NODE)n.textContent=clean;});});
  });
 });
 document.querySelectorAll('.links > a').forEach(link=>{
  addNavPencil(link,async pencil=>{
   const key=link.getAttribute('href'),current=content.navLinkLabels?.[key]||[...link.childNodes].find(n=>n.nodeType===Node.TEXT_NODE)?.textContent?.trim()||link.textContent.trim();
   const next=window.prompt('اكتب اسم القسم:',current);if(next===null)return;
   const clean=next.trim();if(!clean){window.alert('اسم القسم ما بصير يكون فارغ.');return;}
   const navLinkLabels={...(content.navLinkLabels||{}),[key]:clean};
   await saveNavLabels({...content,navLinkLabels},pencil,()=>{link.childNodes.forEach(n=>{if(n.nodeType===Node.TEXT_NODE)n.textContent=clean;});});
  });
 });
}
function renderGallery(){
 const list=content.galleryImages||[];
 $('e-gallery').innerHTML=list.map((v,i)=>'<div class="manage-row gallery-row" style="grid-template-columns:1fr auto"><div><label>اختر صورة من جهازك</label><input data-gallery-file="'+i+'" type="file" accept="image/*"><label>رابط الصورة '+(i+1)+'</label><input data-gallery="'+i+'" data-key="image" type="text" placeholder="https://..." value="'+safe(v.image||'')+'"><label>ارتفاع الصورة (بالبكسل)</label><input data-gallery="'+i+'" data-key="height" type="number" min="100" max="700" value="'+safe(v.height||250)+'"><label>طريقة عرض الصورة</label><select data-gallery="'+i+'" data-key="fit"><option value="cover" '+(v.fit!=='contain'?'selected':'')+'>ملء البطاقة</option><option value="contain" '+(v.fit==='contain'?'selected':'')+'>إظهار الصورة كاملة</option></select><label>عنوان الذكرى</label><input data-gallery="'+i+'" data-key="title" placeholder="عنوان الذكرى" value="'+safe(v.title||'')+'"><label>وصف الذكرى</label><textarea data-gallery="'+i+'" data-key="description" placeholder="وصف مختصر">'+safe(v.description||'')+'</textarea></div><button type="button" data-remove-gallery="'+i+'">حذف</button></div>').join('');
}
function renderArchivePhotos(){
 const list=content.archivePhotos||[];
 $('e-archive-photos').innerHTML=list.map((v,i)=>'<div class="manage-row gallery-row" style="grid-template-columns:1fr auto"><div><label>اختر صورة من جهازك</label><input data-archive-file="'+i+'" type="file" accept="image/*"><label>أو رابط صورة مباشر</label><input data-archive-photo="'+i+'" data-key="image" type="text" placeholder="https://..." value="'+safe(v.image||'')+'"><label>عنوان الصورة</label><input data-archive-photo="'+i+'" data-key="title" placeholder="عنوان الصورة" value="'+safe(v.title||'')+'"><label>وصف الصورة</label><textarea data-archive-photo="'+i+'" data-key="description" placeholder="وصف مختصر">'+safe(v.description||'')+'</textarea></div><button type="button" data-remove-archive-photo="'+i+'">حذف</button></div>').join('');
}
function renderArchiveEvents(){
 const list=content.archiveEvents||[];
 $('e-archive-events').innerHTML=list.map((v,i)=>'<div class="manage-row gallery-row" style="grid-template-columns:1fr auto;align-items:start"><div><strong style="display:block;margin:4px 0 8px;color:#e4e9ed">الحدث '+String(i+1).padStart(2,'0')+'</strong><label>عنوان الحدث</label><input data-archive-event="'+i+'" data-key="title" value="'+safe(v.title||'')+'" placeholder="عنوان الفوز أو الحدث"><label>التاريخ</label><input data-archive-event="'+i+'" data-key="date" type="date" value="'+safe(v.date||'')+'"><label>الوصف</label><textarea data-archive-event="'+i+'" data-key="description" placeholder="وصف الحدث">'+safe(v.description||'')+'</textarea><label>رابط الصورة (اختياري)</label><input data-archive-event="'+i+'" data-key="image" type="text" value="'+safe(v.image||'')+'" placeholder="رابط الصورة أو مسارها"></div><button type="button" data-remove-archive-event="'+i+'">حذف</button></div>').join('');
}
async function compressArchiveImage(file){
 if(!file||!file.type.startsWith('image/'))throw new Error('اختَر ملف صورة صحيح.');
 const bitmap=await createImageBitmap(file);
 let scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height)),blob=null;
 for(let attempt=0;attempt<8;attempt++){
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.76));
  if(blob&&blob.size<=300*1024)break;
  scale*=0.78;
 }
 bitmap.close?.();
 if(!blob||blob.size>300*1024)throw new Error('حجم الصورة كبير. جرّب صورة أصغر.');
 return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('تعذّر قراءة الصورة.'));reader.readAsDataURL(blob);});
}
function readManageLists(){
 content.members=[...$('e-members').querySelectorAll('[data-member][data-key="name"]')].map((el,i)=>({
  name:el.value.trim(),
  role:$('e-members').querySelector('[data-member="'+i+'"][data-key="role"]')?.value.trim()||'عضو'
 })).filter(m=>m.name);
 content.kickChannels=[...$('e-kicks').querySelectorAll('[data-kick]')].map(el=>el.value.trim().replace(/^@/,'')).filter(Boolean);
 content.galleryImages=[...$('e-gallery').querySelectorAll('[data-gallery][data-key="image"]')].map((el,i)=>({image:el.value.trim(),title:$('e-gallery').querySelector('[data-gallery="'+i+'"][data-key="title"]')?.value.trim()||'',description:$('e-gallery').querySelector('[data-gallery="'+i+'"][data-key="description"]')?.value.trim()||'',height:Math.max(100,Math.min(700,Number($('e-gallery').querySelector('[data-gallery="'+i+'"][data-key="height"]')?.value)||250)),fit:$('e-gallery').querySelector('[data-gallery="'+i+'"][data-key="fit"]')?.value==='contain'?'contain':'cover'}));
 content.archivePhotos=[...$('e-archive-photos').querySelectorAll('[data-archive-photo][data-key="image"]')].map((el,i)=>({image:el.value.trim(),title:$('e-archive-photos').querySelector('[data-archive-photo="'+i+'"][data-key="title"]')?.value.trim()||'',description:$('e-archive-photos').querySelector('[data-archive-photo="'+i+'"][data-key="description"]')?.value.trim()||''})).filter(v=>v.image);
 content.archiveEvents=[...$('e-archive-events').querySelectorAll('[data-archive-event][data-key="title"]')].map((el,i)=>{
  const get=key=>$('e-archive-events').querySelector('[data-archive-event="'+i+'"][data-key="'+key+'"]')?.value.trim()||'';
  const date=get('date');
  return {title:get('title'),date,dateLabel:date?new Date(date+'T12:00:00').toLocaleDateString('ar-JO-u-nu-latn',{day:'numeric',month:'long',year:'numeric'}):'',description:get('description'),image:get('image')};
 }).filter(v=>v.title&&v.date);
}
function collect(){
 readManageLists();
 const siteTexts={...(content.siteTexts||{})};
 $('e-site-texts').querySelectorAll('[data-site-text]').forEach(el=>{const item=siteTextFields[Number(el.dataset.siteText)];if(item)siteTexts[item[0]]=el.value;});
 const d={...content,siteTexts,about:$('e-about').value,historyIntro:$('e-history').value,wins:Number($('e-wins').value)||0,eventStatus:$('e-event-status').value,achievementTitle:$('e-ach-title').value,achievementText:$('e-ach-text').value,heroImage:$('e-hero').value,archiveImage:$('e-archive-image').value.trim()};
 d.stories=(content.stories||[]).map((s,i)=>({tag:$('e-stories').querySelector(`[data-story="${i}"][data-key="tag"]`)?.value||'',title:$('e-stories').querySelector(`[data-story="${i}"][data-key="title"]`)?.value||'',text:$('e-stories').querySelector(`[data-story="${i}"][data-key="text"]`)?.value||''}));
 d.leaders=(content.leaders||[]).map((m,i)=>({name:$('e-leaders').querySelector(`[data-leader="${i}"][data-key="name"]`)?.value||'',role:$('e-leaders').querySelector(`[data-leader="${i}"][data-key="role"]`)?.value||'',image:$('e-leaders').querySelector(`[data-leader="${i}"][data-key="image"]`)?.value||''}));
 return d;
}
const defaults={
 members:[["كاسبر باتريونس","البوس"],["انزو سلفاتور","كوبوس"],["ايريك سلفاتور","كوبوس"],["باتريك كلارك","كوبوس"],["كارليتو سلفاتور","كوبوس"],["ولد مكه","كوبوس"],["ستارك","عضو"],["باسل","عضو"],["ابو عتب","عضو"],["معاذ","عضو"],["أسد","عضو"],["حودا","عضو"],["نيكست","عضو"],["احمد","عضو"],["فالكون","عضو"],["ايفونو","عضو"],["هيسوكا","عضو"],["رايز","عضو"],["ابو فهد","عضو"],["حسني","عضو"],["نرد","عضو"],["زعيتر","عضو"],["فياض","عضو"],["محمود","عضو"],["ابو علي","عضو"],["نايف","عضو"],["ريان","عضو"],["عمر","عضو"],["اوزيكس","عضو"],["ابو زهره","عضو"],["عجمي","عضو"],["بوليت","عضو"],["طبرجل","عضو"],["ستارك-حمدان","عضو"],["ناصر","عضو"],["كريم","عضو"]],
 galleryImages:[{image:"",title:"لقطة من المدينة",description:""},{image:"https://media.discordapp.net/attachments/1498790483512659978/1544000124886450226/0217C8C0-B458-4EBE-B718-36E5C2D81AAB.png?ex=6b1eb42b&is=6b1d62ab&hm=35fb792e2c417978db45ec87619f24b833afb593da44512fbc31e87cc580e643&format=webp&quality=lossless",title:"اجتماع الأعضاء",description:"اجتماع أعضاء NWA"},{image:"",title:"ذكرى مميزة",description:""}],
 kickChannels:["moustache","klash","ZAiKRx","T_HR","ABO_ZHRHx","iiAz77","7OUDA_11","OGxHusni","Wj7x","xmo3az","lRYAN1","ABU2LI","Falcon212c","iZ3ETR","OGzSTARK","PrimeBasil","AboBander_1","F2_RT","OGsBuLLet","nsr-rt","3jmiRT","Abu3tb12","NEXT_3","0NrD","ALAWER","xASAD","fyad-rt","abofahd0","lavanda0","wld-makah","abu3tg","wizard_rt","oh2-3","ameer335","rezt0","starkrt","gnn1","s6-1","reko-mb","abu_sl07","riflle","ryyze1","7bibooo","moh-rt","saqr31","OziXoo","IFONO","INIIF","Task","rt-hisoka"],
 about:'هنا تبدأ حكاية NWA. صفحة تجمع هوية العصابة وأبرز محطاتها داخل عالم الرول بلاي.',
 historyIntro:'محطات من تاريخ العصابة داخل Respect RP.',
 stories:[{"tag":"البداية","title":"بداية الحكاية","text":"بدأت الحكاية مع بداية السيزون حيث تعرفنا على بعضنا وبدأت علاقتنا تتطور مع مرور الأيام. ومع الوقت قررنا توحيد مظهرنا وارتدينا لباسا موحدا باللون الأخضر وأطلقنا على عصابتنا اسم البرازيليين. استمر هذا الاسم لفترة من الزمن حتى قررنا لاحقا تغيير هويتنا بالكامل حيث أصبح اسم العصابة NWA واعتمدنا اللونين الأسود والرصاصي ليكونا شعارا لهويتنا الجديدة وبداية مرحلة مختلفة في مسيرتنا."},{"tag":"مرحلة التطور","title":"تكوين الهوية","text":"مع انتقالنا إلى اسم NWA اعتمدنا اللونين الأسود والرصاصي في لباسنا ومظهرنا ليصبحا جزءا من هويتنا التي تميزنا داخل المدينة. ومن هنا بدأت NWA تأخذ طابعها الخاص وتبني اسمها وشخصيتها بين العصابات."},{"tag":"محطات لا تُنسى","title":"ذكريات من المدينة","text":"تواصل NWA كتابة حكايتها داخل المدينة من خلال المواقف والذكريات التي تجمع أفرادها. وتبقى كل محطة جديدة جزءا من مسيرة العصابة وتاريخها."}],
 leaders:[{"name":"كاسبر باتريونس","role":"البوس","image":""},{"name":"أبو محمد (بهلول عكاش)","role":"نائب مسؤول","image":""},{"name":"انزو سلفاتور","role":"كوبوس","image":""},{"name":"ايريك سلفاتور","role":"كوبوس","image":""},{"name":"باتريك كلارك","role":"كوبوس","image":""},{"name":"كارليتو سلفاتور","role":"كوبوس","image":""},{"name":"ولد مكه","role":"كوبوس","image":""},{"name":"ريان","role":"كوبوس","image":"https://raw.githubusercontent.com/i7amzah/NWA-Respect/main/RYAN.png"},{"name":"حمدان (ستارك حمدان)","role":"كوبوس","image":""}],
 archivePhotos:[],
 timelineImages:timelineImageDefaults,
 archiveEvents:archiveEventDefaults,
 wins:7,eventStatus:'none',achievementTitle:'فوز على عصابات كاملة',achievementText:'حققت NWA حتى الآن 7 انتصارات على عصابات كاملة.',heroImage:''
};
async function loadSuggestions(targetId='e-suggestions'){
 const box=$(targetId);if(!box||!db)return;
 box.innerHTML='<p class="manage-hint">جارٍ تحميل الاقتراحات...</p>';
 const {data,error}=await db.from('nwa_suggestions').select('id,suggestion,created_at').order('created_at',{ascending:false}).limit(100);
 if(error){box.innerHTML='<p class="manage-hint">تعذّر تحميل الاقتراحات. تأكد من إعداد جدول الاقتراحات وصلاحيات الإدارة.</p>';console.warn('NWA suggestions:',error);return;}
 if(!data?.length){box.innerHTML='<p class="manage-hint">ما وصلتنا اقتراحات لحد الآن.</p>';return;}
 box.replaceChildren();
 data.forEach(item=>{
  const row=document.createElement('article');row.className='manage-row';row.style.cssText='grid-template-columns:minmax(0,1fr) auto;align-items:start;padding:10px 0;border-bottom:1px solid #343c42';
  const body=document.createElement('div');
  const p=document.createElement('p');p.textContent=item.suggestion;p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 6px;color:#f0f2f4';
  const date=document.createElement('small');date.textContent=new Date(item.created_at).toLocaleString('ar-JO');date.style.color='#9da7af';
  body.append(p,date);
  const del=document.createElement('button');del.type='button';del.textContent='حذف';del.dataset.deleteSuggestion=String(item.id);
  row.append(body,del);box.append(row);
 });
}
async function loadContent(){
 status('جارٍ تحميل بيانات الموقع...');
 const {data,error}=await db.from('nwa_content').select('content').eq('id',1).maybeSingle();
 if(error)throw error;
 const saved=data?.content||{};
 // Restore the complete original directory, then preserve any additional saved members (such as Habib).
 const mergedMembers=defaults.members.map(([name,role])=>({name,role}));
 (Array.isArray(saved.members)?saved.members:[]).forEach(m=>{
  const name=String(m?.name||'').trim();
  if(name && !mergedMembers.some(x=>x.name.toLowerCase()===name.toLowerCase())) mergedMembers.push({name,role:String(m?.role||'عضو').trim()||'عضو'});
 });
 const savedArchivePhotos=Array.isArray(saved.archivePhotos)?saved.archivePhotos:[];
 const savedTimelineImages=Array.isArray(saved.timelineImages)?saved.timelineImages:[];
 const mergedTimelineImages=timelineImageDefaults.map((v,i)=>({...v,...(savedTimelineImages[i]||{}),title:v.title,image:savedTimelineImages[i]?String(savedTimelineImages[i].image||'').trim():v.image}));
 const mergedArchivePhotos=savedArchivePhotos.filter(p=>!String(p?.image||'').includes('/RYAN.png'));
 content={...defaults,...saved,
  archivePhotos:mergedArchivePhotos,
  timelineImages:mergedTimelineImages,
  archiveEvents:Array.isArray(saved.archiveEvents)?saved.archiveEvents:archiveEventDefaults,
  members:mergedMembers,
  stories:defaults.stories.map((v,i)=>({...v,...(saved.stories?.[i]||{})})),
  leaders:defaults.leaders.map(v=>{const savedLeader=(Array.isArray(saved.leaders)?saved.leaders.find(s=>String(s?.name||'').trim()===v.name):null)||{};return {...v,...savedLeader,image:v.name==='ريان'?v.image:(String(savedLeader.image||'').trim()||v.image||'')};})
 };
 content.stories.forEach((v,i)=>{if(!v.text||v.text.startsWith('أضف تفاصيل'))v.text=defaults.stories[i].text;});
 fill(content);$('nwa-edit-login').hidden=true;$('nwa-edit-form').hidden=false;
 if(pendingGalleryJump){pendingGalleryJump=false;requestAnimationFrame(()=>$('e-gallery').scrollIntoView({behavior:'smooth',block:'start'}));}
 if(pendingArchiveJump){pendingArchiveJump=false;requestAnimationFrame(()=>$('e-archive-events-title').scrollIntoView({behavior:'smooth',block:'start'}));}
 status(data?.content?'تم تحميل بيانات الموقع. عدّل البيانات ثم احفظ.':'لم يوجد سجل بعد؛ ظهرت البيانات الافتراضية. اضغط حفظ التعديلات لإنشاء السجل الأول.');
}

$('e-add-member').addEventListener('click',()=>{readManageLists();content.members.push({name:'',role:'عضو'});renderMembers();});
$('e-add-kick').addEventListener('click',()=>{readManageLists();content.kickChannels.push('');renderKicks();});
$('e-add-gallery').addEventListener('click',()=>{readManageLists();content.galleryImages.push({image:'',title:'',description:''});renderGallery();});
$('e-add-archive-photo').addEventListener('click',()=>{readManageLists();content.archivePhotos=content.archivePhotos||[];content.archivePhotos.push({image:'',title:'',description:''});renderArchivePhotos();});
$('e-add-archive-event').addEventListener('click',()=>{readManageLists();content.archiveEvents=content.archiveEvents||[];content.archiveEvents.push({title:'',date:'',dateLabel:'',description:'',image:''});renderArchiveEvents();});
$('e-archive-events').addEventListener('click',e=>{const b=e.target.closest('[data-remove-archive-event]');if(!b)return;if(!confirm('هل تريد حذف هذا الحدث من أرشيف NWA؟'))return;readManageLists();content.archiveEvents.splice(Number(b.dataset.removeArchiveEvent),1);renderArchiveEvents();});
$('e-archive-photos').addEventListener('click',e=>{const b=e.target.closest('[data-remove-archive-photo]');if(!b)return;readManageLists();content.archivePhotos.splice(Number(b.dataset.removeArchivePhoto),1);renderArchivePhotos();});
$('e-archive-photos').addEventListener('change',async e=>{
 const fileInput=e.target.closest('[data-archive-file]');if(!fileInput||!fileInput.files?.[0])return;
 const i=Number(fileInput.dataset.archiveFile),file=fileInput.files[0],target=$('e-archive-photos').querySelector('[data-archive-photo="'+i+'"][data-key="image"]');
 status('جارٍ تجهيز الصورة وحفظها ضمن بيانات الأرشيف...');
 try{const dataUrl=await compressArchiveImage(file);if(target)target.value=dataUrl;status('تمت إضافة الصورة. اضغط «حفظ التعديلات» لتثبيتها بالموقع.');}
 catch(err){status('تعذّرت إضافة الصورة: '+err.message);fileInput.value='';}
});
$('e-gallery').addEventListener('change',async e=>{
 const input=e.target.closest('[data-gallery-file]');if(!input||!input.files?.[0])return;
 const i=Number(input.dataset.galleryFile),target=$('e-gallery').querySelector('[data-gallery="'+i+'"][data-key="image"]');
 status('جارٍ تجهيز الصورة...');
 try{const url=await compressArchiveImage(input.files[0]);if(target)target.value=url;status('تمت إضافة الصورة. احفظ التعديلات لتظهر بالموقع.');}
 catch(err){status('تعذّرت إضافة الصورة: '+err.message);input.value='';}
});
$('e-gallery').addEventListener('click',e=>{const b=e.target.closest('[data-remove-gallery]');if(!b)return;readManageLists();content.galleryImages.splice(Number(b.dataset.removeGallery),1);renderGallery();});
$('e-members').addEventListener('click',e=>{const b=e.target.closest('[data-remove-member]');if(!b)return;readManageLists();content.members.splice(Number(b.dataset.removeMember),1);renderMembers();});
$('e-kicks').addEventListener('click',e=>{const b=e.target.closest('[data-remove-kick]');if(!b)return;readManageLists();content.kickChannels.splice(Number(b.dataset.removeKick),1);renderKicks();});
$('nwa-edit-login-btn').addEventListener('click',async()=>{
 const b=$('nwa-edit-login-btn');b.disabled=true;status('جارٍ تسجيل الدخول...');
 try{
  const {error}=await db.auth.signInWithPassword({email:$('nwa-edit-email').value.trim(),password:$('nwa-edit-password').value});
  if(error)throw error;
 }catch(e){
  status('فشل تسجيل الدخول: '+(e.message||'تحقق من البريد الإلكتروني وكلمة المرور.'));
  b.disabled=false;
  return;
 }
 try{
  await loadContent();
  await loadSuggestions();
 }catch(e){
  const code=e.code?(' ['+e.code+']'):'';
  status('تم تسجيل الدخول، لكن تعذّر تحميل بيانات الموقع: '+(e.message||'خطأ غير معروف')+code+' — أرسل لي صورة هذه الرسالة.');
 }finally{b.disabled=false;}
});
$('nwa-edit-form').addEventListener('submit',async e=>{
 e.preventDefault();const b=$('nwa-edit-save');b.disabled=true;status('جارٍ حفظ التعديلات...');
 try{const next=collect();const {error}=await db.from('nwa_content').upsert({id:1,content:next},{onConflict:'id'});if(error)throw error;content=next;status('تم الحفظ بنجاح. حدّث الصفحة لرؤية التغييرات.');}
 catch(err){status('فشل الحفظ: '+err.message);}
 finally{b.disabled=false;}
});
$('nwa-suggestions-close').addEventListener('click',()=>suggestionsPanel.classList.remove('open'));
suggestionsPanel.addEventListener('click',e=>{if(e.target===suggestionsPanel)suggestionsPanel.classList.remove('open');});
$('nwa-suggestions-login-btn').addEventListener('click',async()=>{
 const b=$('nwa-suggestions-login-btn');b.disabled=true;$('nwa-suggestions-status').textContent='جارٍ تسجيل الدخول...';
 try{
  const {error}=await db.auth.signInWithPassword({email:$('nwa-suggestions-email').value.trim(),password:$('nwa-suggestions-password').value});
  if(error)throw error;
  $('nwa-suggestions-login').hidden=true;$('nwa-suggestions-content').hidden=false;
  await loadSuggestions('nwa-suggestions-standalone-list');
 }catch(e){$('nwa-suggestions-status').textContent='فشل تسجيل الدخول: '+(e.message||'تحقق من بيانات الإدارة.');}
 finally{b.disabled=false;}
});
$('nwa-suggestions-refresh').addEventListener('click',()=>loadSuggestions('nwa-suggestions-standalone-list'));
$('nwa-suggestions-logout').addEventListener('click',async()=>{
 await db.auth.signOut();$('nwa-suggestions-content').hidden=true;$('nwa-suggestions-login').hidden=false;$('nwa-suggestions-password').value='';$('nwa-suggestions-status').textContent='تم تسجيل الخروج.';
});
$('nwa-suggestions-standalone-list').addEventListener('click',async e=>{
 const button=e.target.closest('[data-delete-suggestion]');if(!button)return;
 if(!confirm('تحذف هذا الاقتراح؟'))return;
 button.disabled=true;
 const {error}=await db.from('nwa_suggestions').delete().eq('id',button.dataset.deleteSuggestion);
 if(error){$('nwa-suggestions-status').textContent='تعذّر حذف الاقتراح: '+error.message;button.disabled=false;return;}
 await loadSuggestions('nwa-suggestions-standalone-list');
});
$('e-refresh-suggestions')?.addEventListener('click',loadSuggestions);
$('e-suggestions')?.addEventListener('click',async e=>{
 const button=e.target.closest('[data-delete-suggestion]');if(!button)return;
 if(!confirm('تحذف هذا الاقتراح؟'))return;
 button.disabled=true;
 const {error}=await db.from('nwa_suggestions').delete().eq('id',button.dataset.deleteSuggestion);
 if(error){status('تعذّر حذف الاقتراح: '+error.message);button.disabled=false;return;}
 await loadSuggestions();
});
$('nwa-edit-logout').addEventListener('click',async()=>{await db.auth.signOut();$('nwa-edit-form').hidden=true;$('nwa-edit-login').hidden=false;$('nwa-edit-password').value='';status('تم تسجيل الخروج.');});
if(db){
 const {data}=await db.auth.getSession();
 if(data.session){try{await loadContent();await loadSuggestions();}catch(e){status('تعذّر تحميل البيانات: '+e.message);}}
}

}
