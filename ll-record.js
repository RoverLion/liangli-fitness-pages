/* Training history uses local calendar dates. UTC day numbers keep intervals independent of DST. */
const llrPages = (() => {
  let month = null;
  let selected = '';
  const pad = n => String(n).padStart(2, '0');
  const dayId = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);
  const dayNumber = date => Date.parse(date + 'T00:00:00Z') / 86400000;
  const fromDay = n => new Date(n * 86400000).toISOString().slice(0, 10);
  const text = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const arrow = '<svg class="llr-arrow" width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m7 4 6 6-6 6" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const tick = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#93a980"/><path d="m4.5 8 2.2 2.2 4.8-4.8" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const groups = [
    ['坚持与积累', '每一次训练，都留下痕迹。', [
      ['first', '初次启程', '完成第一次训练', '', 'gold'],
      ...[5, 10, 30, 50].map(n => ['days'+n, '训练'+n+'天', '累计训练'+n+'天', n, 'leaf']),
      ...[2, 10, 30, 50].map(n => ['hours'+n, '训练'+n+'小时', '累计训练'+n+'小时', n, 'rose']),
      ['rounds1', '完整一轮', '完成一轮训练', 1, 'tea'],
      ['rounds5', '完整5轮', '累计完成5轮训练', 5, 'tea'],
      ['rounds10', '十轮坚持', '累计完成10轮训练', 10, 'tea'],
      ['weeks4', '活跃4周', '累计4周有训练', 4, 'leaf'],
      ['weeks12', '活跃12周', '累计12周有训练', 12, 'leaf'],
      ['weekly', '一周四练', '一周内训练4天', 4, 'gold'],
      ...[30, 60, 90].map(n => ['since'+n, '同行'+n+'天', '从首次训练起'+n+'天', n, 'gold'])
    ]],
    ['量力而行', '允许中断，也欢迎重新开始。', [
      ['return', '重新出发', '间隔14天或更久后再次训练', '', 'rose']
    ]],
    ['自主探索', '逐渐找到自己的训练方式。', [
      ['custom', '自己的方式', '首次用个人模板完成正式训练', '', 'leaf'],
      ['explore', '发现新大陆', '完成10种正式动作', 10, 'tea']
    ]]
  ];
  const badges = groups.flatMap(group => group[2]);

  function history(today) {
    const byDay = new Map(), weeks = new Map(), moves = new Set(), earned = new Map();
    let minutes = 0, rounds = 0, previous, first;
    const award = (id, date) => { if (!earned.has(id)) earned.set(id, date); };
    for (const log of state.logs || []) {
      const day = dayNumber(log.date);
      if (!Number.isInteger(day) || fromDay(day) !== log.date) continue;
      if (first == null) first = day;
      if (previous != null && day - previous >= 14) award('return', log.date);
      previous = day;
      if (!byDay.has(log.date)) byDay.set(log.date, []);
      byDay.get(log.date).push(log);
      const week = Math.floor((day + 3) / 7);
      weeks.set(week, (weeks.get(week) || 0) + Number(byDay.get(log.date).length === 1));
      minutes += Math.max(0, Number(log.minutes) || 0);
      if (log.roundCompleted) rounds++;
      for (const name of (log.names || [])) if (String(name).trim()) moves.add(String(name).trim());
      award('first', log.date);
      if (log.custom) award('custom', log.date);
      if (moves.size >= 10) award('explore', log.date);
      if (weeks.get(week) >= 4) award('weekly', log.date);
      const totals = {days:byDay.size, hours:minutes / 60, rounds, weeks:weeks.size};
      for (const [id,,,n] of badges) {
        const kind = id.replace(/\d+$/, '');
        if (totals[kind] >= n) award(id, log.date);
      }
    }
    if (first != null) {
      for (const n of [30,60,90]) {
        if (previous >= first + n - 1) award('since'+n, fromDay(first + n - 1));
      }
      for (const n of [1,5,10]) if (Number(state.completedRounds) >= n) award('rounds'+n, fromDay(previous));
    }
    return {byDay, earned};
  }

  function medal(item, lit) {
    const [,,,number, palette] = item;
    const center = number
      ? `<text x="50" y="58" text-anchor="middle" fill="var(--llr-ink)" font-family="Arial,sans-serif" font-weight="800" font-size="${number > 9 ? 35 : 42}">${number}</text>`
      : '<path d="m50 21 7 14 16 2-12 12 3 16-14-8-14 8 3-16-12-12 16-2Z" fill="var(--llr-accent)" stroke="var(--llr-ink)" stroke-width="2.5" stroke-linejoin="round"/><path d="m45 39 5-10" stroke="#fff9e5" stroke-width="2.8" stroke-linecap="round"/>';
    return `<svg viewBox="0 0 100 108" class="llr-medal llr-${palette} ${lit ? 'llr-lit' : ''}" aria-hidden="true">
      <g stroke="var(--llr-ink)" stroke-width="2.4" stroke-linejoin="round">
        <path fill="var(--llr-accent)" d="m28 62-12 39 16-6 10 10 11-34m19-9 12 39-16-6-10 10-11-34"/>
        <path stroke="#fff" stroke-width="3" opacity=".7" d="m34 73-5 18m37-18 5 18"/>
        <circle cx="50" cy="44" r="41" fill="var(--llr-rim)"/>
        <circle cx="50" cy="44" r="35" fill="var(--llr-face)" stroke-width="1.9"/>
        <circle cx="50" cy="44" r="30" fill="none" stroke-width="1.8" stroke-dasharray="1 4.9" stroke-linecap="round" opacity=".62"/>
      </g>${center}
    </svg>`;
  }

  function calendar(today, byDay) {
    const y = Math.floor(month / 12), m = month % 12;
    const offset = new Date(y, m, 1).getDay();
    const count = new Date(y, m + 1, 0).getDate();
    let days = '', activeDays = 0, total = 0;
    for (let d = 1; d <= count; d++) {
      const id = dayId(y, m, d), records = byDay.get(id) || [];
      if (records.length) activeDays++;
      total += records.length;
      days += `<button type="button" class="llr-day${id === today ? ' llr-today' : ''}${records.length ? ' llr-done' : ''}"
        ${d === 1 ? 'style="grid-column-start:' + (offset + 1) + '"' : ''}
        ${id === today ? 'aria-current="date"' : ''} aria-pressed="${id === selected}"
        aria-label="${m + 1}月${d}日，${records.length ? '完成' + records.length + '次训练' : '无训练记录'}"
        data-llr-day="${id}">${d}${records.length ? tick : ''}</button>`;
    }
    const note = byDay.size ? `本月训练 ${activeDays} 天，共完成 ${total} 次训练。` : '完成第一次训练，点亮你的训练日历。';
    const detail = (byDay.get(selected) || []).map(log => `<div class="llr-session">
        <div><strong>${text(log.title)}</strong><span>${log.minutes ? text(log.minutes)+' 分钟' : '不足 1 分钟'}</span></div>
        ${log.names?.length ? '<p>'+text(log.names.join(' · '))+'</p>' : ''}
      </div>`).join('');
    return `<section class="llr-card llr-calendar" aria-label="训练日历">
      <div class="llr-month">
        <button type="button" data-llr-month="-1" aria-label="上个月" ${month <= 12000 ? 'disabled' : ''}>${arrow}</button>
        <strong aria-live="polite">${y}年${m + 1}月</strong>
        <button type="button" data-llr-month="1" aria-label="下个月" ${month >= 119999 ? 'disabled' : ''}>${arrow}</button>
      </div>
      <div class="llr-days">${[...'日一二三四五六'].map(w => '<span>'+w+'</span>').join('')}${days}</div>
      <div class="llr-note" aria-live="polite">${selected ? `${m + 1}月${Number(selected.slice(-2))}日${detail ? '的训练' : '暂无训练记录。'}` : note}</div>
      ${detail}
    </section>`;
  }

  function trail(earned) {
    const unlocked = badges.filter(([id]) => earned.has(id));
    const trail = [badges[0], ...unlocked.slice(1,4)];
    const positions = [[14,56],[38,30],[62,57],[86,32]];
    return `<button type="button" class="llr-card llr-trail" data-llr-to="journey">
      <span class="llr-trail-title">训练旅程${arrow}</span>
      <span class="llr-paper">
        <svg class="llr-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M14 56C25 56 27 30 38 30S51 57 62 57 75 32 86 32" fill="none" stroke="#d6b58c" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>
        </svg>
        ${positions.map(([x,y], i) => `<span class="llr-point" style="left:${x}%;top:${y}%">${trail[i] ? medal(trail[i], !!unlocked.length) + '<span>' + trail[i][1] + '</span>' : ''}</span>`).join('')}
      </span>
      <span class="llr-note">${unlocked.length ? '已留下 '+unlocked.length+' 枚印章，看看一路走来的足迹。' : '完成第一次训练，即可留下第一枚印章'}</span>
    </button>`;
  }

  function journey(earned) {
    const unlocked = badges.filter(([id]) => earned.has(id))
      .sort((a,b) => earned.get(b[0]).localeCompare(earned.get(a[0])));
    const current = unlocked[0] || badges[0];
    return `<div class="llr-head">
        <div><h2>每一步，都算数。</h2><p>${unlocked.length ? '已留下 '+unlocked.length+' 枚印章' : '旅程尚未开启'}</p></div>
        <button type="button" class="llr-wall" data-llr-to="stamps">印章墙${arrow}</button>
      </div>
      <section class="llr-feature">
        <div class="llr-orbit">${medal(current, !!unlocked.length)}</div>
        <h3>${current[1]}</h3>
        <p>${unlocked.length ? current[2]+' · '+earned.get(current[0]).replaceAll('-', '.') : '第一次训练，会留下第一枚印章。'}</p>
      </section>
      ${unlocked.slice(1).map(item => `<div class="llr-past">${medal(item, true)}<div><b>${item[1]}</b><p>${item[2]}</p></div><time>${earned.get(item[0]).replaceAll('-', '.')}</time></div>`).join('')}`;
  }

  function stamps(earned) {
    return `<div class="llr-head"><div><h2>成长，不止一种方式。</h2><p>积累、回归、探索，每一种成长都值得记住。</p></div></div>
      ${groups.map(([heading, sub, items]) => `<section class="llr-group">
        <h3>${heading}</h3><p>${sub}</p>
        <div class="llr-grid">${items.map(item => {
          const [id, name, desc] = item;
          const date = earned.get(id);
          return `<div class="llr-stamp" title="${date ? date+' 获得' : '尚未获得'}">
            ${medal(item, !!date)}<b>${name}</b><p>${desc}</p>
            ${date ? '<time>'+date.replaceAll('-', '.')+'</time>' : ''}
          </div>`;
        }).join('')}</div>
      </section>`).join('')}
      <p class="llr-end">印章是成长的记录，不是必须完成的任务。</p>`;
  }

  document.addEventListener('click', event => {
    const btn = event.target.closest('.llr-root button');
    if (!btn || btn.disabled) return;
    const { llrTo, llrMonth, llrDay } = btn.dataset;
    if (llrTo) return goto(llrTo);
    if (llrMonth) {
      month += Number(llrMonth);
      selected = '';
    } else if (llrDay) {
      selected = selected === llrDay ? '' : llrDay;
    } else return;
    draw();
    const selector = llrDay ? '[data-llr-day="' + llrDay + '"]' : '[data-llr-month="' + llrMonth + '"]';
    document.querySelector('.llr-root ' + selector)?.focus({preventScroll:true});
  });

  return page => {
    const now = new Date(), today = dayId(now.getFullYear(), now.getMonth(), now.getDate());
    if (month == null) month = now.getFullYear() * 12 + now.getMonth();
    const {byDay, earned} = history(today);
    const body = page === 'journey' ? journey(earned) : page === 'stamps' ? stamps(earned) :
      '<h2 class="llr-title">训练记录</h2>' + calendar(today, byDay) + trail(earned);
    return '<div class="llr-root">' + body + '</div>';
  };
})();

function renderRecord(page) {
  return llrPages(page);
}
