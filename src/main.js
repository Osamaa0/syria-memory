import './styles.css';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-110m.json';
import './provinceMap.js';
import './floatingAction.js';
import { supabase } from './lib/supabase.js';

const demoPeople = [
  { id: 'demo-001', name: 'سجل تجريبي 01', year: '2012', place: 'ريف دمشق', memory: 'هذا سجل تجريبي للتصميم فقط — لم تتم مراجعته أو نسبه إلى شخص حقيقي.' },
  { id: 'demo-002', name: 'سجل تجريبي 02', year: '2013', place: 'حمص', memory: 'مساحة مخصصة لشهادة العائلة بعد الموافقة والمراجعة.' },
  { id: 'demo-003', name: 'سجل تجريبي 03', year: '2011', place: 'درعا', memory: 'محتوى توضيحي مؤقت يبيّن شكل السجل، وليس مصدراً تاريخياً.' }
];
const cityLocations = [
  ['دمشق',33.5138,36.2765],['حلب',36.2021,37.1343],['حمص',34.7324,36.7137],['حماة',35.1318,36.7578],['إدلب',35.9306,36.6339],['اللاذقية',35.5317,35.7918],['طرطوس',34.8959,35.8867],['درعا',32.6259,36.1059],['الرقة',35.9594,39.0079],['دير الزور',35.3359,40.1408],['الحسكة',36.4924,40.7506],['السويداء',32.7089,36.5661],['القنيطرة',33.1259,35.8246],['تدمر',34.5624,38.2846],['القامشلي',37.0562,41.2282]
];

const nav = [
  ['/', 'الرئيسية'], ['/archive', 'سجل الشهداء'], ['/stories', 'حكاياتهم'], ['/exhibition', 'المعرض الوثائقي'], ['/map', 'الخريطة']
];

function header() {
  return `<header class="site-header"><a class="brand" href="#/" aria-label="العودة إلى الرئيسية"><span class="brand-mark">ذ</span><span><b>ذاكرة سوريا</b><small>SYRIA MEMORY</small></span></a><nav aria-label="التنقل الرئيسي">${nav.map(([href, label]) => `<a class="nav-link ${location.hash === `#${href}` ? 'active' : ''}" href="#${href}">${label}</a>`).join('')}</nav><div class="header-actions"><button class="icon-btn" data-action="language" aria-label="تغيير اللغة">ع / EN</button><a class="text-link" href="#/contribute">ساهم في التوثيق <span>↗</span></a><button class="menu-btn" data-action="menu" aria-label="فتح القائمة">☰</button></div></header>`;
}

function footer() { return `<footer><div><span class="brand-mark small">ذ</span><b>ذاكرة سوريا</b></div><p>أرشيف إنساني مفتوح للذكرى والتوثيق والمراجعة.</p><span class="demo-note">نسخة أولية تجريبية · جميع السجلات المعروضة هنا بيانات تصميمية</span><a class="admin-link" href="#/admin">لوحة إدارة التوثيق التجريبية ↗</a></footer>`; }
function eyebrow(t) { return `<p class="eyebrow"><span></span>${t}</p>`; }
function card(person) { return `<a class="person-card" href="#/person/${person.id}"><div class="portrait" aria-hidden="true"><span>${person.name.slice(-2)}</span></div><div class="person-info"><span class="demo-chip">سجل تجريبي</span><h3>${person.name}</h3><p>${person.place} · ${person.year}</p><span class="card-arrow">←</span></div></a>`; }

function home() { return `<main class="home"><section class="hero"><div class="hero-copy">${eyebrow('متحف رقمي · ذاكرة وطنية')}<h1>كي لا يصبح<br/><em>الغياب</em> بلا اسم.</h1><p class="hero-lede">ذاكرة سوريا مساحة إنسانية لحفظ أسماء شهداء الثورة السورية، وسيرهم، وحكايات عائلاتهم — بكرامة، ودقة، ومسؤولية.</p><div class="hero-actions"><a class="button primary" href="#/archive">استكشف السجل <span>←</span></a><a class="button quiet" href="#/about">عن المشروع <span>↗</span></a></div></div><div class="hero-art"><div class="art-orbit orbit-a"></div><div class="art-orbit orbit-b"></div><div class="art-stamp">نحفظ<br/><b>الذاكرة</b></div><span class="art-caption">أرشيف مفتوح · 2011—</span></div></section><section class="intro-grid"><div>${eyebrow('لماذا هذا الأرشيف؟')}<h2>كل اسم<br/><span>حكاية.</span></h2></div><div class="intro-copy"><p>نؤمن أن الذاكرة فعل مقاومة هادئ. نجمع ما تحفظه العائلات، ونبني أرشيفاً يمكن الرجوع إليه، والتحقق منه، وتوسيعه بأمان.</p><a class="inline-link" href="#/method">اقرأ عن منهجية التوثيق ←</a></div></section><section class="featured"><div class="section-head">${eyebrow('من السجل · عرض تجريبي')}<a class="inline-link" href="#/archive">عرض كل السجلات ←</a></div><div class="cards">${demoPeople.map(card).join('')}</div></section><section class="home-band"><div><span class="band-number">01</span><h2>ذاكرة لا تُختصر<br/>في رقم.</h2></div><p>المعلومات هنا ليست إحصاءات فقط. إنها أسماء، وجوه، أصوات، وأماكن عاشت فيها حكايات تستحق أن تُروى بعناية.</p><a class="button outline" href="#/exhibition">ادخل المعرض الوثائقي <span>←</span></a></section></main>`; }

function archive() { return `<main class="page"><div class="page-heading">${eyebrow('الأرشيف')}<h1>سجل الشهداء</h1><p>مساحة بحث واستكشاف للسجلات الموثقة. النسخة الحالية تستخدم بيانات تجريبية لعرض الواجهة فقط.</p></div><div class="archive-tools"><label class="search"><span>⌕</span><input id="search" placeholder="ابحث بالاسم أو المكان أو السنة" /></label><button class="filter-button">كل السنوات⌄</button><button class="filter-button">كل المناطق⌄</button></div><div id="results" class="archive-grid">${demoPeople.map(card).join('')}</div><div class="privacy-callout"><span>◌</span><div><b>التوثيق مسؤولية مشتركة</b><p>لا ننشر أي معلومة حساسة أو موقع دقيق دون مراجعة وموافقة واضحة من أصحاب العلاقة.</p></div></div></main>`; }

function person(id) { const p = demoPeople.find(x => x.id === id) || demoPeople[0]; return `<main class="page person-page"><a class="back-link" href="#/archive">→ العودة إلى السجل</a><div class="person-layout"><div class="large-portrait"><span>${p.name.slice(-2)}</span><small>صورة غير متوفرة<br/>سجل تجريبي</small></div><article class="person-detail">${eyebrow('سجل تجريبي · قيد المراجعة')}<h1>${p.name}</h1><p class="person-meta">${p.place} <i>·</i> ${p.year}</p><div class="notice"><b>تنبيه للزائر</b><p>${p.memory}</p></div><div class="detail-section"><h2>عن هذا السجل</h2><p>هذا القالب مصمم لاستقبال السيرة، شهادة العائلة، المصادر، وتاريخ آخر مراجعة. لن تُضاف بيانات شخصية قبل التحقق والموافقة.</p></div><div class="detail-section"><h2>المصادر والمراجعة</h2><p class="muted">لا توجد مصادر مرتبطة — مساحة مخصصة للمراجعة المستقبلية.</p></div><a class="button primary" href="#/contribute">أضف تصحيحاً أو شهادة <span>↗</span></a></article></div></main>`; }

function stories() { return `<main class="page stories"><div class="page-heading">${eyebrow('الأصوات')}<h1>حكاياتهم</h1><p>شهادات وذكريات تُروى بإذن أصحابها، وتبقى قريبة من الإنسان قبل الحدث.</p></div><div class="story-feature"><div class="story-quote">“<br/><span>الذاكرة ليست ما حدث فقط، بل ما نختار ألا ننساه.</span></div><div><span class="demo-chip">نص تجريبي</span><h2>مساحة لصوت العائلة</h2><p>سيضم هذا القسم تسجيلات وكتابات وصوراً يشاركها أصحابها، مع خيارات واضحة للخصوصية والموافقة.</p><a class="inline-link" href="#/contribute">تعرّف على المساهمة الآمنة ←</a></div></div><div class="story-list"><div><span>01</span><h3>رسالة إلى الغائب</h3><p>قالب لحكاية قصيرة من العائلة.</p></div><div><span>02</span><h3>أشياء بقيت</h3><p>قالب لمجموعة صور أو مقتنيات.</p></div><div><span>03</span><h3>شهادة مكان</h3><p>قالب لذاكرة مرتبطة بمكان عام.</p></div></div></main>`; }

function exhibition() { return `<main class="page exhibition"><div class="page-heading">${eyebrow('المعرض الوثائقي · الفصل الأول')}<h1>سنوات<br/><em>الذاكرة</em></h1><p>مسار بصري زمني يضع الحكايات في سياقها، مع احترام تعقيد التجربة وتعدد الأصوات.</p></div><div class="timeline"><div class="time-item"><span>2011</span><div><b>البداية</b><p>مساحة سياقية للمصادر العامة والمواد التي يراجعها فريق التوثيق.</p></div></div><div class="time-item"><span>2012—2015</span><div><b>اتساع الحكايات</b><p>قسم مخصص لشهادات العائلات والمواد الأرشيفية المعتمدة.</p></div></div><div class="time-item future"><span>قريباً</span><div><b>الخريطة والخط الزمني</b><p>بنية جاهزة لإضافة الاستكشاف الجغرافي والزمني دون نشر مواقع دقيقة أو حساسة.</p></div></div></div></main>`; }
function mapPage() { return `<main class="page map-page"><div class="page-heading">${eyebrow('الاستكشاف الجغرافي · نسخة تجريبية')}<h1>خريطة<br/><em>الذاكرة</em></h1><p>استكشف المدن والسجلات من خلال خريطة سورية التفاعلية. انقر على مدينة لإبرازها وعرض السجلات المرتبطة بها.</p></div><div class="map-controls"><label>السنة<select id="map-year"><option value="all">كل السنوات</option><option value="2011">2011</option><option value="2012">2012</option><option value="2013">2013</option></select></label><label>المدينة / المنطقة<select id="map-region"><option value="all">كل المدن</option>${cityLocations.map(([name]) => `<option value="${name}">${name}</option>`).join('')}</select></label><button class="map-reset" data-action="map-reset">إعادة ضبط</button></div><div class="map-layout"><div id="syria-map" class="syria-map" aria-label="خريطة تفاعلية لسورية"></div><aside class="map-results"><div class="map-result-head"><b id="map-result-count">3</b><span>سجلات تجريبية</span></div><div id="map-result-list">${demoPeople.map(mapCard).join('')}</div><div class="map-privacy"><b>حماية الخصوصية</b><p>لا تُحفظ أو تُعرض إحداثيات دقيقة. تظهر المدن العامة فقط بعد المراجعة والموافقة.</p></div><span class="map-source">خريطة متجهية محلية · أسماء المدن وإحداثياتها جغرافية</span></aside></div></main>`; }
function mapCard(p) { return `<a class="map-card" href="#/person/${p.id}"><span class="map-card-dot"></span><span><b>${p.name}</b><small>${p.place} · ${p.year}</small></span><span>←</span></a>`; }
function initSyriaMap() { const host=document.querySelector('#syria-map'); if (!host) return; const width=760,height=560; const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox',`0 0 ${width} ${height}`); svg.setAttribute('role','img'); svg.setAttribute('aria-label','خريطة سورية مع مواقع المدن الحقيقية'); const world=feature(countries,countries.objects.countries); const syria=world.features.find(f=>String(f.id)==='760'); const projection=geoMercator().fitExtent([[40,30],[width-40,height-35]],syria); const path=geoPath(projection); const country=document.createElementNS('http://www.w3.org/2000/svg','path'); country.setAttribute('d',path(syria)); country.setAttribute('class','syria-country'); svg.appendChild(country); cityLocations.forEach(([name,lat,lng])=>{ const [x,y]=projection([lng,lat]); const g=document.createElementNS('http://www.w3.org/2000/svg','g'); g.setAttribute('class','city-point'); g.dataset.city=name; const dot=document.createElementNS('http://www.w3.org/2000/svg','circle'); dot.setAttribute('cx',x); dot.setAttribute('cy',y); dot.setAttribute('r','5'); const label=document.createElementNS('http://www.w3.org/2000/svg','text'); label.setAttribute('x',x+8); label.setAttribute('y',y-8); label.textContent=name; g.append(dot,label); g.addEventListener('click',()=>{ const select=document.querySelector('#map-region'); select.value=name; select.dispatchEvent(new Event('change')); }); svg.appendChild(g); }); host.appendChild(svg); }

function contribute() { return `<main class="page simple-page">${eyebrow('المشاركة')}<h1>أضف شهيداً إلى الذاكرة</h1><p>يمكن للعائلة أو الأصدقاء أو رفاق الثورة إرسال طلب توثيق. لن يُنشر أي شيء قبل المراجعة والتحقق والموافقة.</p><div class="form-card contribution-form"><div class="form-section-title">البيانات الأساسية <small>مطلوبة</small></div><div class="form-two"><label>الاسم الكامل<input required placeholder="اسم الشهيد كما تفضّلون ظهوره" /></label><label>صلة مقدم الطلب<select required><option value="">اختر الصلة</option><option>من العائلة</option><option>رفيق ثورة</option><option>صديق / معرفة</option><option>أخرى</option></select></label></div><div class="form-three"><label>تاريخ الميلاد<input required type="date" /></label><label>تاريخ الاستشهاد<input required type="date" /></label><label>من أين هو؟<input required placeholder="المدينة أو البلدة" /></label></div><label>أين استشهد؟<input required placeholder="المدينة أو المنطقة — دون إحداثيات دقيقة" /></label><label>صورة الشهيد <small class="optional">اختياري</small><input type="file" accept="image/jpeg,image/png,image/webp" /></label><div class="form-section-title">معلومات إضافية <small>اختيارية</small></div><div class="form-two"><label>ماذا كان يعمل؟<input placeholder="المهنة أو العمل قبل الثورة" /></label><label>المستوى التعليمي<input placeholder="مثال: طالب جامعي" /></label></div><label>نبذة أو معلومات تساعد على التحقق<textarea placeholder="اكتب ما تعرفه من تفاصيل أو أرفق مصدراً عاماً..." rows="4"></textarea></label><div class="form-section-title">بيانات التواصل <small>اختيارية</small></div><label>رقم الهاتف<input type="tel" placeholder="09xxxxxxxx" /><span class="field-help">نطلبه فقط للاحتياط، إذا احتاج فريق الإدارة إلى التأكد من معلومة. لن يُعرض للزوار أو يُنشر.</span></label><label class="check"><input type="checkbox" required/> أقرّ بأن لدي الحق في مشاركة هذه المعلومات، وأفهم أن الإرسال لا يعني النشر.</label><button class="button primary" type="button" data-action="save-request">إرسال الطلب للمراجعة <span>↗</span></button><p class="form-success" id="form-success" hidden>تم حفظ الطلب كمسودة محلية للمراجعة. لم يتم نشر أي بيانات.</p></div></main>`; }

function admin() { return `<main class="page admin-page"><div class="page-heading">${eyebrow('إدارة التوثيق')}<h1>مراجعة الطلبات</h1><p>لوحة أولية داخلية لمراجعة الطلبات قبل النشر. البيانات المعروضة تجريبية، ولا تمثل طلبات حقيقية.</p></div><div class="admin-stats"><div><b>03</b><span>قيد المراجعة</span></div><div><b>12</b><span>بانتظار التحقق</span></div><div><b>08</b><span>مقبول هذا الشهر</span></div></div><div class="request-table"><div class="request-row head"><span>الطلب</span><span>الصلة</span><span>البيانات</span><span>الحالة</span><span>إجراء</span></div><div class="request-row"><span><b>طلب تجريبي 001</b><small>وصل منذ ساعتين</small></span><span>من العائلة</span><span>بيانات أساسية + صورة</span><span class="status pending">قيد المراجعة</span><button class="review-button">فتح</button></div><div class="request-row"><span><b>طلب تجريبي 002</b><small>وصل أمس</small></span><span>رفيق ثورة</span><span>بيانات أساسية فقط</span><span class="status waiting">بانتظار التحقق</span><button class="review-button">فتح</button></div><div class="request-row"><span><b>طلب تجريبي 003</b><small>22 تشرين الثاني</small></span><span>صديق / معرفة</span><span>يحتاج مصدراً</span><span class="status rejected">يحتاج استكمالاً</span><button class="review-button">فتح</button></div></div><div class="admin-note"><b>سير العمل المقترح</b><p>استلام الطلب → فحص البيانات والمصادر → تواصل اختياري مع مقدم الطلب → موافقة ومراجعة ثانية → نشر السجل.</p></div></main>`; }

function app() { const route = location.hash.slice(1) || '/'; if (route === '/admin-login') { renderAdminLogin(); return; } let content = route === '/' ? home() : route === '/archive' ? archive() : route === '/stories' ? stories() : route === '/exhibition' ? exhibition() : route === '/map' ? mapPage() : route === '/contribute' ? contribute() : route === '/admin' ? admin() : route.startsWith('/person/') ? person(route.split('/')[2]) : `<main class="page"><h1>الصفحة غير موجودة</h1><a class="button primary" href="#/">العودة للرئيسية</a></main>`; document.getElementById('app').innerHTML = header() + content + footer(); bind(); }
function bind() { const search = document.querySelector('#search'); if (search) search.addEventListener('input', e => { const q = e.target.value.trim(); document.querySelector('#results').innerHTML = demoPeople.filter(p => `${p.name} ${p.place} ${p.year}`.includes(q)).map(card).join('') || '<p class="empty">لا توجد نتائج في البيانات التجريبية.</p>'; }); document.querySelector('[data-action="language"]')?.addEventListener('click', () => alert('النسخة الإنجليزية قيد الإعداد — بنية LTR جاهزة للتوسعة.')); document.querySelector('[data-action="menu"]')?.addEventListener('click', () => document.querySelector('nav').classList.toggle('open')); document.querySelector('[data-action="save-request"]')?.addEventListener('click', () => { const form = document.querySelector('.contribution-form'); if (!form.checkValidity()) { form.reportValidity(); return; } const success = document.querySelector('#form-success'); success.hidden = false; success.scrollIntoView({behavior:'smooth', block:'center'}); }); const year = document.querySelector('#map-year'); const region = document.querySelector('#map-region'); const updateMap = () => { if (!year || !region) return; const filtered = demoPeople.filter(p => (year.value === 'all' || p.year === year.value) && (region.value === 'all' || p.place === region.value)); document.querySelector('#map-result-count').textContent = filtered.length; document.querySelector('#map-result-list').innerHTML = filtered.map(mapCard).join('') || '<p class="empty">لا توجد سجلات تجريبية بهذا الاختيار.</p>'; document.querySelectorAll('.city-point').forEach(el => el.classList.toggle('selected', region.value !== 'all' && el.dataset.city === region.value)); }; year?.addEventListener('change', updateMap); region?.addEventListener('change', updateMap); document.querySelector('[data-action="map-reset"]')?.addEventListener('click', () => { year.value='all'; region.value='all'; updateMap(); }); if (document.querySelector('#syria-map')) { initSyriaMap(); updateMap(); } }
if (supabase) supabase.auth.getSession().then(({ data }) => { if (data.session) sessionStorage.setItem('syria-memory-admin-session', '1'); });
if (supabase) supabase.auth.onAuthStateChange((_event, session) => { if (session) sessionStorage.setItem('syria-memory-admin-session', '1'); else sessionStorage.removeItem('syria-memory-admin-session'); });

async function submitContribution(event) {
  event.preventDefault();
  const form = document.querySelector('.contribution-form');
  const button = form.querySelector('[data-action="save-request"]');
  const success = document.querySelector('#form-success');
  const invalidField = [...form.querySelectorAll('[required]')].find(field => !field.checkValidity());
  if (invalidField) { success.hidden = false; success.textContent = 'يرجى إكمال جميع الحقول المطلوبة قبل الإرسال.'; invalidField.focus(); return; }
  if (form.querySelector('.date-parts[data-error]')) { success.hidden = false; success.textContent = 'اختر الشهر واليوم معًا، أو اتركهما فارغين للاكتفاء بالسنة.'; return; }
  button.disabled = true;
  success.hidden = false;
  success.textContent = 'جارٍ إرسال الطلب للمراجعة…';
  if (!supabase) {
    success.textContent = 'تعذر الاتصال بخدمة التوثيق حالياً. حاول مرة أخرى لاحقاً.';
    button.disabled = false;
    return;
  }
  const inputs = form.querySelectorAll('input'); const relationshipField = form.querySelector('select:not(.date-year):not(.date-month):not(.date-day)'); const textarea = form.querySelector('textarea'); const consentField = form.querySelector('input[type="checkbox"]'); const birthField = form.querySelectorAll('input[data-parts-ready]')[0]; const deathField = form.querySelectorAll('input[data-parts-ready]')[1];
  const parseMemorialDate = value => { const normalized = value.trim().replace(/\//g, '-'); if (/^\d{4}$/.test(normalized)) return { year: Number(normalized), date: null }; const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(normalized); if (!match) return null; const year = Number(match[1]); let first = Number(match[2]); let second = Number(match[3]); let month = first; let day = second; if (first > 12 && second <= 12) { day = first; month = second; } const check = new Date(Date.UTC(year, month - 1, day)); if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null; return { year, date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` }; };
  const birthParsed = parseMemorialDate(birthField.value); const deathParsed = parseMemorialDate(deathField.value);
  if (!birthParsed || !deathParsed) { success.hidden = false; success.textContent = 'أدخل السنة فقط مثل 1997، أو التاريخ الكامل مثل 1997-04-01.'; button.disabled = false; return; }
  const data = { full_name: inputs[0].value, relationship: relationshipField.value, birth_date: birthParsed.date, birth_year: birthParsed.year, death_date: deathParsed.date, death_year: deathParsed.year, hometown: inputs[3].value, death_place_general: inputs[4].value, occupation: inputs[6].value, education: inputs[7].value, story: textarea.value, applicant_phone: inputs[8].value };
  if (data.death_year < data.birth_year || (data.death_year === data.birth_year && data.birth_date && data.death_date && data.death_date < data.birth_date)) { success.hidden = false; success.textContent = 'تاريخ الاستشهاد يجب أن يكون بعد تاريخ الميلاد.'; button.disabled = false; return; }
  const image = inputs[5].files?.[0];
  let attachmentPath = null;
  if (image) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024) { success.textContent = 'الصورة يجب أن تكون JPG أو PNG أو WebP وبحجم لا يتجاوز 5 ميغابايت.'; button.disabled = false; return; }
    attachmentPath = `incoming/${crypto.randomUUID()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error: uploadError } = await supabase.storage.from('memorial-submissions').upload(attachmentPath, image, { contentType: image.type, upsert: false });
    if (uploadError) { success.textContent = `تعذر رفع الصورة: ${uploadError.message}`; button.disabled = false; return; }
  }
  let error;
  try {
    ({ error } = await supabase.from('submission_requests').insert({
    full_name: data.full_name.trim(), relationship: ({'من العائلة':'family','رفيق ثورة':'revolution_companion','صديق / معرفة':'friend','أخرى':'other'})[data.relationship] || data.relationship,
    birth_date: data.birth_date, birth_year: data.birth_year, death_date: data.death_date, death_year: data.death_year,
    hometown: data.hometown.trim(), death_place_general: data.death_place_general.trim(),
    occupation: data.occupation?.trim() || null, education: data.education?.trim() || null,
    story: data.story?.trim() || null, applicant_phone: data.applicant_phone?.trim() || null,
      consent_to_review: consentField.checked, status: 'pending', attachment_path: attachmentPath
    }));
  } catch (requestError) {
    error = requestError;
  }
  if (error) {
    console.error('Contribution submission failed', error);
    success.textContent = `لم يتم إرسال الطلب. ${error.message || 'تحقق من الاتصال وحاول مرة أخرى.'}`;
    button.disabled = false;
    return;
  }
  success.textContent = 'تم إرسال الطلب بنجاح. سيُراجع من فريق التوثيق قبل نشر أي معلومة.';
  form.querySelectorAll('input, select, textarea').forEach(field => {
    if (field.type === 'checkbox') field.checked = false;
    else if (field.type !== 'file') field.value = '';
  });
  button.disabled = false;
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-action="save-request"]')) submitContribution(event);
});
function renderAdminLogin() { document.getElementById('app').innerHTML = header() + `<main class="page simple-page admin-login"><div class="page-heading">${eyebrow('إدارة التوثيق')}<h1>تسجيل دخول المدير</h1><p>هذه المساحة مخصصة لفريق التوثيق المصرّح له فقط.</p></div><form class="form-card" id="admin-login-form"><label>البريد الإلكتروني<input name="email" type="email" autocomplete="username" required /></label><label>كلمة المرور<input name="password" type="password" autocomplete="current-password" required /></label><button class="button primary" type="submit">دخول آمن</button><p class="form-success" id="login-message" hidden></p></form></main>` + footer(); bindAdminLogin(); }
function bindAdminLogin() { document.querySelector('#admin-login-form')?.addEventListener('submit', async (event) => { event.preventDefault(); const form = event.currentTarget; const message = document.querySelector('#login-message'); const button = form.querySelector('button'); button.disabled = true; message.hidden = false; message.textContent = 'جارٍ التحقق…'; if (!supabase) { message.textContent = 'إعدادات المصادقة غير متوفرة حالياً.'; button.disabled = false; return; } const { data, error } = await supabase.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value }); if (error || !data.session) { message.textContent = 'بيانات الدخول غير صحيحة أو الحساب غير مفعّل.'; button.disabled = false; return; } sessionStorage.setItem('syria-memory-admin-session', '1'); location.hash = '#/admin'; }); }
// The admin screen is intentionally unreachable without a Supabase session.
if (location.hash === '#/admin' && !sessionStorage.getItem('syria-memory-admin-session')) location.hash = '#/admin-login';
window.addEventListener('hashchange', () => { if (location.hash === '#/admin' && !sessionStorage.getItem('syria-memory-admin-session')) location.hash = '#/admin-login'; if (location.hash === '#/admin-login') renderAdminLogin(); });
window.addEventListener('hashchange', app); app(); if (location.hash === '#/admin-login') renderAdminLogin();
/*

function admin() { return `<main class="page admin-page"><div class="page-heading">${eyebrow('إدارة التوثيق')}<h1>مراجعة الطلبات</h1><p>هذه الطلبات وصلت من نموذج المساهمة وتبقى قيد المراجعة قبل النشر.</p></div><div class="admin-stats"><div><b id="admin-total">—</b><span>إجمالي الطلبات</span></div><div><b id="admin-pending">—</b><span>قيد المراجعة</span></div><div><b id="admin-approved">—</b><span>مقبول</span></div></div><div id="admin-message" class="admin-note">جارٍ تحميل الطلبات…</div><div class="request-table" id="admin-request-list"></div></main>`; }

*/
async function loadAdminRequests() {
  const message = document.querySelector('#admin-message');
  const list = document.querySelector('#admin-request-list');
  if (!message || !list) return;
  if (!supabase) { message.textContent = 'إعدادات قاعدة البيانات غير متوفرة.'; return; }
  const { data: sessionData } = await supabase.auth.refreshSession();
  if (!sessionData.session) { message.textContent = 'انتهت جلسة المدير. سجّل الدخول مرة أخرى.'; return; }
  const { data, error } = await supabase.from('submission_requests').select('id,created_at,status,full_name,relationship,birth_date,birth_year,death_date,death_year,hometown,death_place_general,occupation,education,story,applicant_phone,attachment_path').order('created_at', { ascending: false });
  if (error) { message.textContent = `تعذر تحميل الطلبات: ${error.message}`; return; }
  const rows = data || [];
  window.__adminRows = rows;
  setTimeout(decorateAdminRows, 0);
  const pending = rows.filter(row => row.status === 'pending' || row.status === 'needs_more_info').length;
  document.querySelector('#admin-total').textContent = rows.length;
  document.querySelector('#admin-pending').textContent = pending;
  document.querySelector('#admin-approved').textContent = rows.filter(row => row.status === 'approved').length;
  message.hidden = rows.length > 0;
  list.innerHTML = rows.length ? `<div class="request-row head"><span>الاسم</span><span>الصلة</span><span>المكان والتاريخ</span><span>الحالة</span><span>الهاتف</span></div>${rows.map(row => `<div class="request-row"><span><b>${row.full_name}</b><small>${new Date(row.created_at).toLocaleString('ar-SY')}</small></span><span>${({family:'من العائلة',revolution_companion:'رفيق ثورة',friend:'صديق / معرفة',other:'أخرى'})[row.relationship] || row.relationship}</span><span>${row.hometown} · ${row.death_place_general}<small>${row.birth_date} → ${row.death_date}</small></span><span class="status ${row.status === 'approved' ? 'waiting' : row.status === 'rejected' ? 'rejected' : 'pending'}">${({pending:'قيد المراجعة',needs_more_info:'يحتاج معلومات',approved:'مقبول',rejected:'مرفوض'})[row.status] || row.status}</span><span>${row.applicant_phone || '—'}</span></div>`).join('')}` : '';
}

window.addEventListener('hashchange', () => { if (location.hash === '#/admin') loadAdminRequests(); });
if (location.hash === '#/admin') loadAdminRequests();

function adminLive() { return `<main class="page admin-page"><div class="page-heading">${eyebrow('إدارة التوثيق')}<h1>مراجعة الطلبات</h1><p>هذه الطلبات وصلت من نموذج المساهمة وتبقى قيد المراجعة قبل النشر.</p></div><div class="admin-stats"><div><b id="admin-total">—</b><span>إجمالي الطلبات</span></div><div><b id="admin-pending">—</b><span>قيد المراجعة</span></div><div><b id="admin-approved">—</b><span>مقبول</span></div></div><div id="admin-message" class="admin-note">جارٍ تحميل الطلبات…</div><div class="request-table" id="admin-request-list"></div></main>`; }
function renderLiveAdmin() { document.getElementById('app').innerHTML = header() + adminLive() + footer(); bind(); loadAdminRequests(); }
window.addEventListener('hashchange', () => { if (location.hash === '#/admin') renderLiveAdmin(); });
if (location.hash === '#/admin') renderLiveAdmin();

async function loadPublishedMemorials() {
  const results = document.querySelector('#results');
  if (!results || !supabase) return;
  const { data, error } = await supabase.from('memorials').select('id,full_name,birth_date,birth_year,death_date,death_year,hometown,death_place_general,occupation,education,story,public_image_path').eq('is_published', true).order('death_year', { ascending: false });
  if (error || !data?.length) return;
  results.innerHTML = data.map((item, index) => { const imageUrl = item.public_image_path ? `https://zewelnnbpexfeqalpgyb.supabase.co/storage/v1/object/public/memorial-public/${item.public_image_path.split('/').map(encodeURIComponent).join('/')}` : ''; const extra = [item.occupation, item.education].filter(Boolean).join(' · '); const deathDate = item.death_date || item.death_year; return `<a class="archive-card memorial-card" href="#/person/${item.id}"><div class="archive-card-image">${imageUrl ? `<img src="${imageUrl}" alt="صورة ${item.full_name}" loading="eager" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${item.full_name.slice(-2)}</span>` : `<span>${item.full_name.slice(-2)}</span>`}<small>سجل موثق</small><b class="card-index">${String(index + 1).padStart(2, '0')}</b></div><div class="archive-card-body"><div class="card-kicker">سجل الذاكرة · موثق</div><h3>${item.full_name}</h3><dl><div><dt>من</dt><dd>${item.hometown}</dd></div><div><dt>تاريخ الاستشهاد</dt><dd>${deathDate}</dd></div></dl>${extra ? `<p class="card-extra">${extra}</p>` : ''}<span class="card-link">فتح السجل <i>←</i></span></div></a>`; }).join('');
}
window.addEventListener('hashchange', () => { if (location.hash === '#/archive') loadPublishedMemorials(); });
if (location.hash === '#/archive') loadPublishedMemorials();

async function loadHomeMemorials() {
  const host = document.querySelector('.featured .cards');
  if (!host || !supabase) return;
  const { data, error } = await supabase.from('memorials').select('id,full_name,death_year,death_date,hometown,public_image_path').eq('is_published', true).order('death_year', { ascending: false }).limit(6);
  if (error || !data?.length) return;
  host.innerHTML = data.map((item, index) => { const imageUrl = item.public_image_path ? `https://zewelnnbpexfeqalpgyb.supabase.co/storage/v1/object/public/memorial-public/${item.public_image_path.split('/').map(encodeURIComponent).join('/')}` : ''; return `<a class="card memorial-home-card" href="#/person/${item.id}"><div class="card-portrait">${imageUrl ? `<img src="${imageUrl}" alt="صورة ${item.full_name}" loading="lazy">` : `<span>${String(index + 1).padStart(2, '0')}</span>`}</div><div class="card-meta"><small>سجل موثق</small><h3>${item.full_name}</h3><p>${item.hometown} · ${item.death_date || item.death_year}</p></div></a>`; }).join('');
}
window.addEventListener('hashchange', () => { if (location.hash === '#/') loadHomeMemorials(); });
if (location.hash === '#' || location.hash === '#/') loadHomeMemorials();

async function loadPublishedMapRecords() {
  const list = document.querySelector('#map-result-list'); const count = document.querySelector('#map-result-count'); const year = document.querySelector('#map-year'); const region = document.querySelector('#map-region');
  if (!list || !supabase) return;
  const { data, error } = await supabase.from('memorials').select('id,full_name,death_year,death_date,hometown,death_place_general').eq('is_published', true).order('death_year', { ascending: false });
  if (error || !data) return;
  const records = data.map(item => ({ id: item.id, name: item.full_name, year: String(item.death_year || (item.death_date || '').slice(0, 4)), place: item.hometown || item.death_place_general || 'غير محدد' }));
  const render = () => { const filtered = records.filter(item => (!year || year.value === 'all' || item.year === year.value) && (!region || region.value === 'all' || normalizeSearch(item.place).includes(normalizeSearch(region.value)))); if (count) count.textContent = filtered.length; list.innerHTML = filtered.map(mapCard).join('') || '<p class="empty">لا توجد سجلات منشورة بهذا الاختيار.</p>'; };
  year?.addEventListener('change', render); region?.addEventListener('change', render); render();
}
window.addEventListener('hashchange', () => { if (location.hash === '#/map') loadPublishedMapRecords(); });
if (location.hash === '#/map') loadPublishedMapRecords();

function normalizeSearch(value) { return String(value || '').toLowerCase().replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '').replace(/\s+/g, ' ').trim(); }
document.addEventListener('input', async event => {
  if (event.target.id !== 'search' || location.hash !== '#/archive' || !supabase) return;
  event.stopImmediatePropagation();
  const results = document.querySelector('#results'); const query = normalizeSearch(event.target.value); const tokens = query.split(' ').filter(Boolean);
  const { data } = await supabase.from('memorials').select('id,full_name,birth_date,birth_year,death_date,death_year,hometown,death_place_general,occupation,education,story,public_image_path').eq('is_published', true).order('death_year', { ascending: false });
  const filtered = (data || []).filter(item => { const text = normalizeSearch([item.full_name, item.hometown, item.death_place_general, item.occupation, item.education, item.death_year, item.death_date].join(' ')); return tokens.every(token => text.includes(token)); });
  if (!filtered.length) { results.innerHTML = '<p class="empty">لا توجد سجلات منشورة تطابق البحث.</p>'; return; }
  results.innerHTML = filtered.map((item, index) => { const imageUrl = item.public_image_path ? `https://zewelnnbpexfeqalpgyb.supabase.co/storage/v1/object/public/memorial-public/${item.public_image_path.split('/').map(encodeURIComponent).join('/')}` : ''; const extra = [item.occupation, item.education].filter(Boolean).join(' · '); return `<a class="archive-card memorial-card" href="#/person/${item.id}"><div class="archive-card-image">${imageUrl ? `<img src="${imageUrl}" alt="صورة ${item.full_name}" loading="lazy"><span hidden>${item.full_name.slice(-2)}</span>` : `<span>${item.full_name.slice(-2)}</span>`}<small>سجل موثق</small><b class="card-index">${String(index + 1).padStart(2, '0')}</b></div><div class="archive-card-body"><div class="card-kicker">سجل الذاكرة · موثق</div><h3>${item.full_name}</h3><dl><div><dt>من</dt><dd>${item.hometown}</dd></div><div><dt>تاريخ الاستشهاد</dt><dd>${item.death_date || item.death_year}</dd></div></dl>${extra ? `<p class="card-extra">${extra}</p>` : ''}<span class="card-link">فتح السجل <i>←</i></span></div></a>`; }).join('');
}, true);

async function loadPublishedPerson(id) {
  const detail = document.querySelector('.person-detail');
  if (!detail || !supabase) return;
  const { data: item, error } = await supabase.from('memorials').select('full_name,birth_date,birth_year,death_date,death_year,hometown,death_place_general,occupation,education,story,public_image_path').eq('id', id).eq('is_published', true).maybeSingle();
  if (error || !item) return;
  const imageUrl = item.public_image_path ? supabase.storage.from('memorial-public').getPublicUrl(item.public_image_path).data.publicUrl : '';
  const portrait = document.querySelector('.large-portrait');
  if (portrait && imageUrl) portrait.innerHTML = `<img class="portrait-image" src="${imageUrl}" alt="صورة ${item.full_name}" loading="eager"><small>صورة موثقة</small>`;
  detail.innerHTML = `${eyebrow('سجل موثق')}<h1>${item.full_name}</h1><p class="person-meta">${item.hometown} <i>·</i> ${item.death_date || item.death_year}</p>${imageUrl ? `<img class="person-image" src="${imageUrl}" alt="صورة ${item.full_name}" loading="lazy">` : ''}<div class="detail-section"><h2>البيانات الأساسية</h2><p>تاريخ الميلاد: ${item.birth_date || item.birth_year}</p><p>مكان الاستشهاد: ${item.death_place_general}</p></div>${item.occupation || item.education ? `<div class="detail-section"><h2>معلومات إضافية</h2><p>${item.occupation || ''}${item.occupation && item.education ? ' · ' : ''}${item.education || ''}</p></div>` : ''}${item.story ? `<div class="detail-section"><h2>نبذة</h2><p>${item.story}</p></div>` : ''}`;
}
window.addEventListener('hashchange', () => { const match = location.hash.match(/^#\/person\/(.+)$/); if (match) loadPublishedPerson(match[1]); });
if (location.hash.startsWith('#/person/')) loadPublishedPerson(location.hash.split('/')[2]);

function prepareContributionDates() { const form = document.querySelector('.contribution-form'); if (!form) return; const currentYear = new Date().getFullYear(); form.querySelectorAll('input[type="date"]').forEach((input, index) => { input.type = 'text'; input.required = true; input.hidden = true; if (input.dataset.partsReady) return; input.dataset.partsReady = '1'; const years = Array.from({length: currentYear - 1899}, (_, i) => currentYear - i).map(year => `<option value="${year}">${year}</option>`).join(''); const months = Array.from({length: 12}, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}">${String(i + 1).padStart(2, '0')}</option>`).join(''); const days = Array.from({length: 31}, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}">${String(i + 1).padStart(2, '0')}</option>`).join(''); input.insertAdjacentHTML('afterend', `<span class="date-parts" dir="ltr"><select class="date-year" aria-label="السنة"><option value="">السنة</option>${years}</select><select class="date-month" aria-label="الشهر"><option value="">الشهر (اختياري)</option>${months}</select><select class="date-day" aria-label="اليوم"><option value="">اليوم (اختياري)</option>${days}</select></span><small class="date-help">اختر السنة، ويمكن إضافة الشهر واليوم اختياريًا</small>`); const parts = input.nextElementSibling; const sync = () => { const year = parts.querySelector('.date-year').value; const month = parts.querySelector('.date-month').value; const day = parts.querySelector('.date-day').value; input.value = year ? (month && day ? `${year}-${month}-${day}` : year) : ''; if ((month && !day) || (!month && day)) parts.setAttribute('data-error', 'اختر الشهر واليوم معًا'); else parts.removeAttribute('data-error'); }; parts.querySelectorAll('select').forEach(select => select.addEventListener('change', sync)); }); }
window.addEventListener('hashchange', prepareContributionDates); prepareContributionDates();

function decorateAdminRows() {
  const list = document.querySelector('#admin-request-list');
  if (!list || !window.__adminRows) return;
  list.querySelectorAll('.request-row:not(.head)').forEach((row, index) => {
    if (row.querySelector('[data-review]')) return;
    const request = window.__adminRows[index];
    if (!request) return;
    if (request.status === 'approved') { row.dataset.requestId = request.id; row.insertAdjacentHTML('beforeend', '<span class="review-actions"><button class="review-button danger" data-remove>حذف من الموقع</button></span>'); return; }
    if (request.status !== 'pending' && request.status !== 'needs_more_info') return;
    row.dataset.requestId = request.id;
    row.insertAdjacentHTML('beforeend', `<span class="review-actions"><button class="review-button" data-review="approve">قبول</button><button class="review-button reject" data-review="reject">رفض</button></span>`);
  });
}

async function reviewRequest(button) {
  const row = button.closest('[data-request-id]');
  if (!row || !supabase) return;
  const status = button.dataset.review;
  const note = status === 'reject' ? (window.prompt('سبب الرفض (اختياري):') || '').trim() : null;
  if (status === 'reject' && note === null) return;
  button.disabled = true;
  const request = window.__adminRows.find(item => item.id === row.dataset.requestId);
  if (status === 'approve' && request) {
    let publicImagePath = null;
    if (request.attachment_path) {
      publicImagePath = `approved/${request.id}-${request.attachment_path.split('/').pop()}`;
      const { data: imageBlob, error: downloadError } = await supabase.storage.from('memorial-submissions').download(request.attachment_path);
      if (downloadError) { window.alert(`تعذر قراءة الصورة: ${downloadError.message}`); button.disabled = false; return; }
      const { error: bucketError } = await supabase.storage.from('memorial-public').upload(publicImagePath, imageBlob, { contentType: imageBlob.type, upsert: false });
      if (bucketError && !/already exists/i.test(bucketError.message)) { window.alert(`تعذر حفظ الصورة العامة: ${bucketError.message}`); button.disabled = false; return; }
      await supabase.storage.from('memorial-submissions').remove([request.attachment_path]);
    }
    const { error: publishError } = await supabase.from('memorials').upsert({ request_id: request.id, full_name: request.full_name, birth_date: request.birth_date, birth_year: request.birth_year, death_date: request.death_date, death_year: request.death_year, hometown: request.hometown, death_place_general: request.death_place_general, occupation: request.occupation || null, education: request.education || null, story: request.story || null, public_image_path: publicImagePath, is_published: true }, { onConflict: 'request_id' });
    if (publishError) { window.alert(`تعذر نشر السجل: ${publishError.message}`); button.disabled = false; return; }
  }
  const { error } = await supabase.from('submission_requests').update({ status: status === 'approve' ? 'approved' : 'rejected', reviewer_notes: note, reviewed_at: new Date().toISOString() }).eq('id', row.dataset.requestId);
  if (error) { window.alert(`تعذر تحديث الطلب: ${error.message}`); button.disabled = false; return; }
  await loadAdminRequests();
}

document.addEventListener('click', event => { const button = event.target.closest('[data-review]'); if (button) reviewRequest(button); });

async function removePublishedMemorial(button) {
  const row = button.closest('[data-request-id]');
  if (!row || !window.confirm('سيتم حذف السجل المنشور من الموقع. هل تريد المتابعة؟')) return;
  button.disabled = true;
  const { data: memorial, error: findError } = await supabase.from('memorials').select('id,public_image_path').eq('request_id', row.dataset.requestId).maybeSingle();
  if (findError || !memorial) { window.alert(`تعذر العثور على السجل المنشور: ${findError?.message || 'السجل غير موجود'}`); button.disabled = false; return; }
  if (memorial.public_image_path) await supabase.storage.from('memorial-public').remove([memorial.public_image_path]);
  const { error } = await supabase.from('memorials').delete().eq('id', memorial.id);
  if (error) { window.alert(`تعذر حذف السجل: ${error.message}`); button.disabled = false; return; }
  await supabase.from('submission_requests').update({ status: 'rejected', reviewer_notes: 'أزيل السجل المنشور بناءً على قرار الإدارة.', reviewed_at: new Date().toISOString() }).eq('id', row.dataset.requestId);
  await loadAdminRequests();
}
document.addEventListener('click', event => { const button = event.target.closest('[data-remove]'); if (button) removePublishedMemorial(button); });

