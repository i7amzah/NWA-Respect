import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const root = document.getElementById('nwa-wins-list');
const status = document.getElementById('nwa-wins-status');
if (root && status) {
  const url = window.NWA_SUPABASE_URL;
  const key = window.NWA_SUPABASE_PUBLISHABLE_KEY;

  function makeLine(label, value) {
    const line = document.createElement('span');
    line.textContent = label + ': ' + value;
    return line;
  }

  function renderWins(rows) {
    root.replaceChildren();
    const wins = (Array.isArray(rows) ? rows : []).filter(item => item && item.winner_identity);
    if (!wins.length) {
      const empty = document.createElement('p');
      empty.className = 'game-stats-empty';
      empty.textContent = 'لسه ما في انتصارات مسجلة. أول لاعب يفوز بلعبة كاملة رح تظهر بطاقته هون.';
      root.append(empty);
      status.textContent = 'بانتظار أول فائز في ساحة الألعاب.';
      return;
    }

    wins.forEach(item => {
      const username = String(item.winner_kick_username || item.winner_name || 'لاعب').replace(/^@/, '');
      const game = String(item.title || 'لعبة NWA');
      const score = Number(item.winner_score) || 0;
      const card = document.createElement('details');
      card.className = 'member-id nwa-winner-card';

      const summary = document.createElement('summary');
      const avatar = document.createElement('span');
      avatar.className = 'member-id-mark nwa-winner-avatar';
      if (item.avatar_url) {
        const image = document.createElement('img');
        image.src = String(item.avatar_url);
        image.alt = 'صورة KICK لـ ' + username;
        image.loading = 'lazy';
        image.referrerPolicy = 'no-referrer';
        image.addEventListener('error', () => {
          avatar.replaceChildren();
          avatar.textContent = 'KICK';
        }, { once: true });
        avatar.append(image);
      } else {
        avatar.textContent = 'KICK';
      }

      const info = document.createElement('span');
      info.className = 'member-id-info';
      const name = document.createElement('strong');
      name.textContent = '@' + username;
      const sub = document.createElement('small');
      sub.textContent = 'فائز في ' + game;
      info.append(name, sub);

      const open = document.createElement('span');
      open.className = 'member-id-open';
      open.textContent = 'عرض البطاقة +';
      summary.append(avatar, info, open);

      const details = document.createElement('div');
      details.className = 'member-id-details nwa-winner-details';
      const brand = document.createElement('b');
      brand.textContent = 'NWA WIN RECORD';
      const when = item.completed_at
        ? new Date(item.completed_at).toLocaleDateString('ar-JO-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
        : '—';
      details.append(
        brand,
        makeLine('يوزر KICK', '@' + username),
        makeLine('النقاط', String(score) + ' نقطة'),
        makeLine('اللعبة', game),
        makeLine('تاريخ الفوز', when)
      );

      card.append(summary, details);
      root.append(card);
    });
    status.textContent = 'عدد الانتصارات المسجلة: ' + wins.length;
  }

  async function loadWins() {
    if (!url || !key || String(key).includes('PASTE_')) {
      status.textContent = 'تعذر الاتصال بسجل الانتصارات حالياً.';
      return;
    }
    status.textContent = 'جارٍ تحميل سجل الانتصارات…';
    try {
      const db = createClient(url, key);
      const { data, error } = await db.functions.invoke('nwa-game-room', {
        body: { action: 'stats', limit: 100 }
      });
      if (error) throw error;
      renderWins(data?.history || []);
    } catch (error) {
      console.warn('NWA wins load:', error);
      status.textContent = 'تعذر تحميل سجل الانتصارات. حاول تحديث الصفحة.';
      const empty = document.createElement('p');
      empty.className = 'game-stats-empty';
      empty.textContent = 'سجل الانتصارات غير متاح حالياً.';
      root.replaceChildren(empty);
    }
  }

  loadWins();
}
