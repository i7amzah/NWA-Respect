import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const db = window.NWA_SUPABASE_URL && window.NWA_SUPABASE_PUBLISHABLE_KEY
  ? createClient(window.NWA_SUPABASE_URL, window.NWA_SUPABASE_PUBLISHABLE_KEY)
  : null;

const games = {
  general: { title: 'معلومات عامة', kind: 'quiz' },
  flags: { title: 'أعلام الدول', kind: 'quiz' },
  draw: { title: 'قرعة الإقصاء', kind: 'elimination' },
  chairs: { title: 'الكراسي', kind: 'elimination' },
  football: { title: 'كرة القدم', kind: 'quiz' },
  fastest: { title: 'الأسرع', kind: 'quiz' }
};

const banks = {
  general: [
    ['ما عاصمة الأردن؟',['عمّان','إربد','العقبة','الزرقاء'],0],
    ['ما أكبر كوكب في المجموعة الشمسية؟',['الأرض','المشتري','زحل','المريخ'],1],
    ['كم عدد قارات العالم؟',['5','6','7','8'],2],
    ['ما الكوكب المعروف بالكوكب الأحمر؟',['الزهرة','عطارد','المريخ','نبتون'],2],
    ['ما اللغة الرسمية في البرازيل؟',['الإسبانية','البرتغالية','الإنجليزية','الفرنسية'],1],
    ['كم ضلعاً للمثلث؟',['2','3','4','5'],1],
    ['ما أسرع حيوان بري؟',['الأسد','الفهد','الحصان','النمر'],1],
    ['في أي قارة تقع مصر؟',['آسيا','أوروبا','أفريقيا','أمريكا الجنوبية'],2],
    ['كم دقيقة في الساعة؟',['30','45','60','90'],2],
    ['ما أكبر محيط في العالم؟',['الأطلسي','الهندي','المتجمد الشمالي','الهادئ'],3]
  ],
  flags: [
    ['🇯🇴 ما الدولة التي يمثلها هذا العلم؟',['الأردن','فلسطين','العراق','سوريا'],0],
    ['🇸🇦 ما الدولة التي يمثلها هذا العلم؟',['الإمارات','السعودية','الكويت','قطر'],1],
    ['🇧🇷 ما الدولة التي يمثلها هذا العلم؟',['البرتغال','الأرجنتين','البرازيل','المكسيك'],2],
    ['🇯🇵 ما الدولة التي يمثلها هذا العلم؟',['الصين','اليابان','كوريا الجنوبية','تايلاند'],1],
    ['🇫🇷 ما الدولة التي يمثلها هذا العلم؟',['إيطاليا','فرنسا','هولندا','روسيا'],1],
    ['🇩🇪 ما الدولة التي يمثلها هذا العلم؟',['ألمانيا','بلجيكا','النمسا','سويسرا'],0],
    ['🇹🇷 ما الدولة التي يمثلها هذا العلم؟',['تونس','تركيا','المغرب','أذربيجان'],1],
    ['🇪🇬 ما الدولة التي يمثلها هذا العلم؟',['الأردن','ليبيا','مصر','السودان'],2],
    ['🇨🇦 ما الدولة التي يمثلها هذا العلم؟',['كندا','أمريكا','بريطانيا','أستراليا'],0],
    ['🇮🇹 ما الدولة التي يمثلها هذا العلم؟',['إسبانيا','اليونان','إيطاليا','فرنسا'],2]
  ],
  football: [
    ['كم لاعباً يبدأ به كل فريق مباراة كرة القدم داخل الملعب؟',['9','10','11','12'],2],
    ['ما مدة الشوط الواحد في المباراة الرسمية؟',['30 دقيقة','40 دقيقة','45 دقيقة','50 دقيقة'],2],
    ['ما اسم البطولة العالمية للمنتخبات؟',['كأس العالم','دوري الأبطال','كأس الاتحاد','كوبا ليبرتادوريس'],0],
    ['كم دقيقة مدة المباراة الأساسية دون الوقت بدل الضائع؟',['80','90','100','120'],1],
    ['ما لون البطاقة التي تعني الطرد؟',['الصفراء','الخضراء','الحمراء','الزرقاء'],2],
    ['ما اسم المنطقة التي يقف فيها حارس المرمى لحماية المرمى؟',['منطقة الجزاء','منتصف الملعب','منطقة التماس','دائرة الوسط'],0],
    ['كم نقطة يحصل الفريق على الفوز في نظام الدوري المعتاد؟',['1','2','3','4'],2],
    ['ما اسم الركلة التي تنفذ من علامة تبعد 11 متراً؟',['ركلة ركنية','ركلة جزاء','ركلة مرمى','ركلة حرة غير مباشرة'],1],
    ['أي جزء من الجسم لا يسمح للاعب الميداني استخدامه عمداً؟',['الرأس','القدم','اليد','الصدر'],2],
    ['ماذا يسمى تسجيل ثلاثة أهداف للاعب في مباراة واحدة؟',['هاتريك','أسيست','كلين شيت','ديربي'],0]
  ],
  fastest: [
    ['كم يساوي 8 × 7؟',['54','56','58','64'],1],
    ['ما عاصمة اليابان؟',['بكين','سيول','طوكيو','بانكوك'],2],
    ['ما ناتج 100 ÷ 4؟',['20','25','30','40'],1],
    ['كم يوماً في الأسبوع؟',['5','6','7','8'],2],
    ['ما أقرب نجم إلى الأرض؟',['الشمس','القمر','الشعرى','النجم القطبي'],0],
    ['أي حاسة نستخدمها لسماع الأصوات؟',['البصر','السمع','اللمس','الشم'],1],
    ['ما ناتج 15 + 17؟',['30','31','32','33'],2],
    ['ما عاصمة إيطاليا؟',['مدريد','روما','أثينا','باريس'],1],
    ['كم شهراً في السنة؟',['10','11','12','13'],2],
    ['ما الغاز الذي تحتاجه معظم الكائنات للتنفس؟',['الأكسجين','الهيليوم','النيتروجين فقط','الهيدروجين'],0]
  ]
};

const modal = document.getElementById('game-room-modal');
if (!modal) throw new Error('Game room UI is missing');
const $ = id => document.getElementById(id);
const show = id => { ['game-room-choice','game-room-join-panel','game-room-live'].forEach(x => $(x).hidden = x !== id); };
let selectedGame = 'general';
let roomCode = '';
let hostToken = '';
let playerToken = '';
let roomState = null;
let pollHandle = null;
let lastAction = '';

function note(message, bad = false) {
  const el = $('game-room-note');
  el.textContent = message || '';
  el.style.color = bad ? '#ffb5a9' : '#c5d0d8';
}
async function callGameApi(action, payload = {}) {
  const { data, error } = await db.functions.invoke('nwa-game-room', { body: { action, ...payload } });
  if (error) {
    let message = error.message || 'تعذر الاتصال بخدمة الألعاب.';
    try {
      const details = await error.context.json();
      if (details?.message) message = details.message;
    } catch (_) {}
    throw new Error(message);
  }
  return data;
}
function openModal(game) {
  selectedGame = games[game] ? game : 'general';
  $('game-room-title').textContent = games[selectedGame].title;
  $('game-room-description').textContent = selectedGame === 'draw' || selectedGame === 'chairs'
    ? 'أنشئ الجولة، والمتابعون يدخلون تلقائياً بكتابة !دخول في شات KICK.'
    : 'أنشئ الجولة، والمتابعون يدخلون تلقائياً بكتابة !دخول في شات KICK.';
  $('game-room-code-input').value = '';
  $('game-room-name-input').value = '';
  $('game-room-host-title').value = 'جولة ' + games[selectedGame].title + ' - NWA';
  note('');
  show('game-room-choice');
  modal.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  modal.classList.remove('show');
  document.body.style.overflow = '';
  if (pollHandle) clearInterval(pollHandle);
  pollHandle = null;
}
document.querySelectorAll('[data-game]').forEach(button => button.addEventListener('click', () => openModal(button.dataset.game)));
$('game-room-close').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('show')) closeModal(); });

function setRoomView(code, host, player) {
  roomCode = code;
  hostToken = host || '';
  playerToken = player || '';
  $('game-room-live-title').textContent = games[roomState?.game_type || selectedGame]?.title || 'جولة NWA';
  $('game-room-live-code').textContent = ''; // Internal room identifier; not shown to viewers.
  $('game-room-host-controls').hidden = !hostToken;
  $('game-room-player-hint').hidden = !!hostToken;
  show('game-room-live');
  note('');
  if (pollHandle) clearInterval(pollHandle);
  refreshRoom();
  pollHandle = setInterval(refreshRoom, 1800);
}

async function createRoom() {
  if (!db) return note('الاتصال بقاعدة البيانات غير جاهز.', true);
  const btn = $('game-room-create');
  btn.disabled = true;
  note('جارٍ إنشاء الغرفة…');
  try {
    const token = crypto.randomUUID();
    const quiz = banks[selectedGame] || [];
    const questions = quiz.map(q => ({ text: q[0], options: q[1] }));
    const keys = quiz.map(q => q[2]);
    const data = await callGameApi('create', {
      p_game_type: selectedGame,
      p_host_token: token,
      p_channel_username: window.NWA_ACTIVE_KICK_CHANNEL || '',
      p_title: $('game-room-host-title').value.trim() || ('جولة ' + games[selectedGame].title),
      p_questions: questions,
      p_answer_keys: keys
    });
    if (!data?.ok) throw new Error(data?.message || 'تعذر إنشاء الغرفة.');
    sessionStorage.setItem('nwaGameHost:' + data.code, token);
    roomState = { game_type: selectedGame };
    setRoomView(data.code, token, '');
  } catch (error) {
    note(error.message || 'تعذر إنشاء الغرفة.', true);
  } finally {
    btn.disabled = false;
  }
}
$('game-room-create').addEventListener('click', createRoom);

async function joinRoom() {
  if (!db) return note('الاتصال بقاعدة البيانات غير جاهز.', true);
  const code = $('game-room-code-input').value.trim().toUpperCase();
  const nickname = $('game-room-name-input').value.trim();
  if (!/^[A-F0-9]{6}$/.test(code)) return note('اكتب رمز الغرفة المكوّن من 6 أحرف وأرقام.', true);
  if (!nickname) return note('اكتب اسم اللاعب أولاً.', true);
  const btn = $('game-room-join');
  btn.disabled = true;
  note('جارٍ الانضمام إلى الغرفة…');
  try {
    const data = await callGameApi('join', { p_room_code: code, p_nickname: nickname });
    if (!data?.ok) throw new Error(data?.message || 'تعذر الانضمام.');
    sessionStorage.setItem('nwaGamePlayer:' + code, data.player_token);
    roomState = { game_type: selectedGame };
    setRoomView(code, '', data.player_token);
  } catch (error) {
    note(error.message || 'تعذر الانضمام إلى الغرفة.', true);
  } finally {
    btn.disabled = false;
  }
}
$('game-room-join').addEventListener('click', joinRoom);
$('game-room-show-join').addEventListener('click', () => { show('game-room-join-panel'); note(''); });
$('game-room-back-choice').addEventListener('click', () => { show('game-room-choice'); note(''); });
$('game-room-code-input').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(); });
$('game-room-name-input').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(); });

function addPlayerRow(player) {
  const row = document.createElement('div');
  row.className = 'game-room-player';
  const name = document.createElement('span');
  name.textContent = player.nickname + (player.eliminated ? ' — مستبعد' : '');
  const score = document.createElement('strong');
  score.textContent = player.eliminated ? '—' : (player.score + ' نقطة');
  row.append(name, score);
  return row;
}
function renderRoom(state) {
  roomState = state;
  $('game-room-live-title').textContent = games[state.game_type]?.title || 'جولة NWA';
  $('game-room-live-status').textContent = state.status === 'lobby' ? 'بانتظار بدء الجولة' : state.status === 'active' ? 'الجولة جارية' : 'انتهت الجولة';
  $('game-room-player-list').replaceChildren();
  (state.players || []).forEach(player => $('game-room-player-list').append(addPlayerRow(player)));
  if (!state.players?.length) {
    const empty = document.createElement('p'); empty.className = 'game-room-muted'; empty.textContent = 'بانتظار انضمام اللاعبين…';
    $('game-room-player-list').append(empty);
  }
  const elim = ['draw','chairs'].includes(state.game_type);
  $('game-room-quiz-area').hidden = elim || state.status !== 'active';
  $('game-room-elimination-area').hidden = !elim || state.status !== 'active';
  $('game-room-waiting').hidden = state.status !== 'lobby';
  $('game-room-finished').hidden = state.status !== 'finished';
  $('game-room-start').hidden = state.status !== 'lobby';
  $('game-room-next').hidden = state.status !== 'active' || elim || state.game_type === 'fastest';
  $('game-room-spin').hidden = state.status !== 'active' || !elim;
  $('game-room-end').hidden = state.status === 'finished';
  if (state.status === 'lobby') $('game-room-waiting').textContent = 'بانتظار المتابعين… اكتبوا !دخول في شات KICK للانضمام تلقائياً.';
  if (state.status === 'finished') $('game-room-finished').textContent = state.players?.find(p => !p.eliminated)?.nickname
    ? 'الفائز: ' + state.players.find(p => !p.eliminated).nickname
    : 'انتهت الجولة. يعطيكم العافية!';
  if (!elim && state.status === 'active') {
    const q = state.question;
    if (q) {
      $('game-room-question-count').textContent = 'السؤال ' + (state.current_question + 1) + ' من ' + state.question_count;
      $('game-room-question').textContent = q.text;
      const opts = $('game-room-options'); opts.replaceChildren();
      q.options.forEach((option, index) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'game-room-option'; b.textContent = option;
        const answered = sessionStorage.getItem('nwaGameAnswered:' + roomCode + ':' + state.current_question) === '1';
        b.disabled = !!hostToken || answered || state.status !== 'active';
        b.addEventListener('click', () => sendAnswer(index));
        opts.append(b);
      });
      $('game-room-question-hint').textContent = state.game_type === 'fastest'
        ? 'في لعبة الأسرع، أول إجابة صحيحة تحصل على النقطة.'
        : 'اختر إجابة واحدة فقط لكل سؤال.';
    } else {
      $('game-room-question').textContent = 'انتهت الأسئلة.';
      $('game-room-options').replaceChildren();
    }
  }
  if (elim && state.status === 'active') {
    $('game-room-elimination-count').textContent = 'اللاعبون المتبقون: ' + state.active_count;
    $('game-room-elimination-help').textContent = state.game_type === 'chairs'
      ? 'المضيف يوقف الجولة الموسيقية ويختار النظام لاعباً واحداً للاستبعاد.'
      : 'اضغط سحب لاختيار لاعب واحد عشوائياً من المشاركين المتبقين.';
  }
}
async function refreshRoom() {
  if (!db || !roomCode) return;
  try {
    const data = await callGameApi('state', { p_room_code: roomCode });
    if (!data?.ok) throw new Error(data?.message || 'الغرفة غير موجودة.');
    renderRoom(data);
  } catch (error) {
    note(error.message || 'تعذر تحديث الغرفة.', true);
  }
}
async function sendAnswer(index) {
  if (!playerToken || !roomState) return note('انضم إلى الغرفة كلاعب أولاً.', true);
  const key = 'nwaGameAnswered:' + roomCode + ':' + roomState.current_question;
  if (sessionStorage.getItem(key) === '1') return;
  try {
    const data = await callGameApi('answer', {
      p_room_code: roomCode,
      p_player_token: playerToken,
      p_question_index: roomState.current_question,
      p_answer_index: index
    });
    if (data?.ok || data?.duplicate) {
      sessionStorage.setItem(key, '1');
      note(data.duplicate ? 'تم تسجيل إجابتك مسبقاً.' : data.correct
        ? (data.first ? 'إجابة صحيحة! أنت الأسرع وحصلت على النقطة.' : 'إجابة صحيحة! حصلت على نقطة.')
        : 'إجابة غير صحيحة. بالتوفيق بالسؤال التالي.');
      await refreshRoom();
    } else note(data?.message || 'تعذر تسجيل الإجابة.', true);
  } catch (error) {
    note(error.message || 'تعذر إرسال الإجابة.', true);
  }
}
async function hostAction(action) {
  if (!hostToken) return note('هذه الأزرار للمضيف فقط.', true);
  const buttons = ['game-room-start','game-room-next','game-room-spin','game-room-end'].map($);
  buttons.forEach(b => b.disabled = true);
  try {
    const data = await callGameApi('advance', {
      p_room_code: roomCode, p_host_token: hostToken, p_action: action
    });
    if (!data?.ok) throw new Error(data?.message || 'تعذر تنفيذ الإجراء.');
    if (action === 'spin') {
      if (data.eliminated) note('تم اختيار ' + data.eliminated + ' للاستبعاد. المتبقون: ' + data.active_count);
      else if (data.winner) note('الفائز: ' + data.winner);
      if (data.winner) note('الفائز: ' + data.winner);
    } else note(action === 'start' ? 'بدأت الجولة!' : action === 'next' ? 'تم الانتقال للسؤال التالي.' : 'تم إنهاء الجولة.');
    await refreshRoom();
  } catch (error) {
    note(error.message || 'تعذر تنفيذ الإجراء.', true);
  } finally {
    buttons.forEach(b => b.disabled = false);
  }
}
$('game-room-start').addEventListener('click', () => hostAction('start'));
$('game-room-next').addEventListener('click', () => hostAction('next'));
$('game-room-spin').addEventListener('click', () => hostAction('spin'));
$('game-room-end').addEventListener('click', () => hostAction('end'));
$('game-room-copy-code').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(roomCode); note('تم نسخ رمز الغرفة.'); }
  catch { note('رمز الغرفة: ' + roomCode); }
});

$('game-room-reopen').addEventListener('click', async () => {
  const code = $('game-room-reopen-code').value.trim().toUpperCase();
  if (!/^[A-F0-9]{6}$/.test(code)) return note('اكتب رمز الغرفة أولاً.', true);
  const host = sessionStorage.getItem('nwaGameHost:' + code) || '';
  const player = sessionStorage.getItem('nwaGamePlayer:' + code) || '';
  if (!host && !player) return note('ما في جلسة محفوظة لهذا الرمز في هذا المتصفح.', true);
  roomCode = code; hostToken = host; playerToken = player;
  setRoomView(code, host, player);
});
$('game-room-leave').addEventListener('click', () => {
  if (pollHandle) clearInterval(pollHandle);
  pollHandle = null; roomCode = ''; hostToken = ''; playerToken = ''; roomState = null;
  show('game-room-choice'); note('غادرت عرض الغرفة. تقدر ترجع لها بالرمز من نفس المتصفح.');
});
