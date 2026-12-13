import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const style = document.createElement('style');
style.textContent = `
#nwa-edit-launch{position:fixed;left:18px;bottom:18px;z-index:9999;background:#c5cbd1;color:#08090a;border:0;border-radius:8px;padding:12px 18px;font:700 14px Cairo,Arial;cursor:pointer;box-shadow:0 8px 28px #0009}
#nwa-edit-panel{position:fixed;inset:0;z-index:10000;background:#000c;display:none;align-items:center;justify-content:center;padding:14px}
#nwa-edit-panel.open{display:flex}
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
@media(max-width:560px){#nwa-edit-box .edit-grid{grid-template-columns:1fr}}
`;
document.head.append(style);

const launch=document.createElement('button');
launch.id='nwa-edit-launch';launch.textContent='تعديل الموقع';
document.body.append(launch);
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
<label>نبذة العصابة</label><textarea id="e-about"></textarea>
<label>مقدمة الحكاية</label><textarea id="e-history"></textarea>
<h3>محطات الحكاية</h3><div id="e-stories"></div>
<h3>قيادة NWA</h3><div id="e-leaders"></div>
<h3>الإنجازات</h3><div class="edit-grid"><div><label>عدد الانتصارات</label><input id="e-wins" type="number" min="0"></div><div><label>عنوان الإنجاز</label><input id="e-ach-title"></div></div>
<label>وصف الإنجاز</label><textarea id="e-ach-text"></textarea>
<label>رابط صورة الواجهة (رابط مباشر)</label><input id="e-hero" type="url" placeholder="https://...">
<div class="edit-actions"><button id="nwa-edit-save" type="submit">حفظ التعديلات</button><button class="secondary" id="nwa-edit-logout" type="button">تسجيل الخروج</button></div>
</form><div id="nwa-edit-status" role="status"></div></div>`;
document.body.append(panel);
const $=id=>document.getElementById(id);
const status=m=>{$('nwa-edit-status').textContent=m};
const cfg=window.NWA_SUPABASE_URL&&window.NWA_SUPABASE_PUBLISHABLE_KEY;
let db=null, content={};
if(cfg) db=createClient(window.NWA_SUPABASE_URL,window.NWA_SUPABASE_PUBLISHABLE_KEY);
else launch.disabled=true;

launch.addEventListener('click',()=>{panel.classList.add('open');status(cfg?'أدخل حساب الإدارة للبدء.':'إعداد الاتصال غير مكتمل.');});
$('nwa-edit-close').addEventListener('click',()=>panel.classList.remove('open'));
panel.addEventListener('click',e=>{if(e.target===panel)panel.classList.remove('open');});

function fill(d){
 content=d||{};
 $('e-about').value=content.about||'';
 $('e-history').value=content.historyIntro||'';
 $('e-wins').value=content.wins??7;
 $('e-ach-title').value=content.achievementTitle||'';
 $('e-ach-text').value=content.achievementText||'';
 $('e-hero').value=content.heroImage||'';
 const stories=content.stories||[];
 $('e-stories').innerHTML=stories.map((s,i)=>`<div class="edit-grid"><div><label>تصنيف المحطة ${i+1}</label><input data-story="${i}" data-key="tag"></div><div><label>عنوان المحطة ${i+1}</label><input data-story="${i}" data-key="title"></div><div style="grid-column:1/-1"><label>الوصف</label><textarea data-story="${i}" data-key="text"></textarea></div></div>`).join('');
 $('e-stories').querySelectorAll('[data-story]').forEach(el=>el.value=stories[+el.dataset.story]?.[el.dataset.key]||'');
 const leaders=content.leaders||[];
 $('e-leaders').innerHTML=leaders.map((m,i)=>`<div class="edit-grid"><div><label>اسم القائد ${i+1}</label><input data-leader="${i}" data-key="name"></div><div><label>الرتبة</label><input data-leader="${i}" data-key="role"></div><div style="grid-column:1/-1"><label>رابط صورة القائد (رابط مباشر)</label><input data-leader="${i}" data-key="image" type="url" placeholder="https://..."></div></div>`).join('');
 $('e-leaders').querySelectorAll('[data-leader]').forEach(el=>el.value=leaders[+el.dataset.leader]?.[el.dataset.key]||'');
}
function collect(){
 const d={...content,about:$('e-about').value,historyIntro:$('e-history').value,wins:Number($('e-wins').value)||0,achievementTitle:$('e-ach-title').value,achievementText:$('e-ach-text').value,heroImage:$('e-hero').value};
 d.stories=(content.stories||[]).map((s,i)=>({tag:$('e-stories').querySelector(`[data-story="${i}"][data-key="tag"]`)?.value||'',title:$('e-stories').querySelector(`[data-story="${i}"][data-key="title"]`)?.value||'',text:$('e-stories').querySelector(`[data-story="${i}"][data-key="text"]`)?.value||''}));
 d.leaders=(content.leaders||[]).map((m,i)=>({name:$('e-leaders').querySelector(`[data-leader="${i}"][data-key="name"]`)?.value||'',role:$('e-leaders').querySelector(`[data-leader="${i}"][data-key="role"]`)?.value||'',image:$('e-leaders').querySelector(`[data-leader="${i}"][data-key="image"]`)?.value||''}));
 return d;
}
const defaults={
 about:'هنا تبدأ حكاية NWA. صفحة تجمع هوية العصابة وأبرز محطاتها داخل عالم الرول بلاي.',
 historyIntro:'محطات من تاريخ العصابة داخل Respect RP.',
 stories:[{tag:'البداية',title:'بداية الحكاية',text:'أضف تفاصيل بداية NWA.'},{tag:'مرحلة التطور',title:'تكوين الهوية',text:'أضف تفاصيل تطور العصابة.'},{tag:'محطات لا تُنسى',title:'ذكريات من المدينة',text:'أضف أبرز الذكريات.'}],
 leaders:[{name:'كاسبر باتريونس',role:'البوس',image:''},{name:'انزو سلفاتور',role:'كوبوس',image:''},{name:'ايريك سلفاتور',role:'كوبوس',image:''},{name:'باتريك كلارك',role:'كوبوس',image:''}],
 wins:7,achievementTitle:'فوز على عصابات كاملة',achievementText:'حققت NWA حتى الآن 7 انتصارات على عصابات كاملة.',heroImage:''
};
async function loadContent(){
 status('جارٍ تحميل بيانات الموقع...');
 const {data,error}=await db.from('nwa_content').select('content').eq('id',1).maybeSingle();
 if(error)throw error;
 content={...defaults,...(data?.content||{})};
 fill(content);$('nwa-edit-login').hidden=true;$('nwa-edit-form').hidden=false;
 status(data?.content?'تم تحميل بيانات الموقع. عدّل البيانات ثم احفظ.':'لم يوجد سجل بعد؛ ظهرت البيانات الافتراضية. اضغط حفظ التعديلات لإنشاء السجل الأول.');
}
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
$('nwa-edit-logout').addEventListener('click',async()=>{await db.auth.signOut();$('nwa-edit-form').hidden=true;$('nwa-edit-login').hidden=false;$('nwa-edit-password').value='';status('تم تسجيل الخروج.');});
if(db){
 const {data}=await db.auth.getSession();
 if(data.session){try{await loadContent();}catch(e){status('تعذّر تحميل البيانات: '+e.message);}}
}
