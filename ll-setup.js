const llsetup = (() => {
  const orders = {
    3: ['推日', '拉日', '蹲日'],
    4: ['胸', '背', '臀腿', '肩'],
    5: ['胸', '背', '手臂', '肩', '臀腿'],
    6: ['胸', '背', '手臂', '肩', '臀腿', '腹']
  };
  const groups = [
    ['gender', '你的性别', [['男', 'male'], ['女', 'female']]],
    ['days', '每周大致训练几天', [[3], [4], [5], [6]]],
    ['level', '你的训练经验', [['完全新手', 'rookie'], ['有点基础', 'regular'], ['我是高手', 'expert']]],
    ['place', '训练场地', [['健身房'], ['居家']]]
  ];
  const close = '<button type="button" class="llsetup-close" data-llsetup="close" aria-label="关闭"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg></button>';
  const handle = '<svg class="llsetup-grip" viewBox="0 0 24 15" width="21" height="13" fill="none" aria-hidden="true"><path d="M3 2.5h18M3 7.5h18M3 12.5h18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  let draft, picked = null, drag = null, suppressUntil = 0;

  function preferences() {
    return `<div class="llsetup llsetup-prefs">
      ${close}
      <div class="llsetup-intro">
        <div><h2>先简单了解一下你</h2><p>找到适合自己的训练节奏</p></div>
        ${art('calendar')}
      </div>
      ${groups.map(([field, label, values]) => `
        <section class="llsetup-section">
          <h3>${label}</h3>
          <div class="llsetup-options llsetup-${field}" role="group" aria-label="${label}">
            ${values.map(([v, image]) => `
              <button type="button" data-llsetup="option" data-llsetup-field="${field}" data-llsetup-value="${v}" aria-pressed="${draft.prefs[field] === v}">
                ${image ? art(image) : ''}<span>${v}${field === 'days' ? '天' : ''}</span>
              </button>`).join('')}
          </div>
        </section>`).join('')}
      <p class="llsetup-tip">之后也可以在『我的』中调整</p>
      <button type="button" class="llsetup-confirm" data-llsetup="save">为我安排训练</button>
    </div>`;
  }

  function splitContent() {
    const hasCardio = draft.order.includes('有氧');
    const nums = [[3, 10, 75], [4, 33, 24.5], [5, 67, 24.5], [6, 90, 75]];
    return `<div class="llsetup-split-head">
        <p>训练分化</p>
        <h2 aria-live="polite">${'零一二三四五六'[draft.split]}分化</h2>
      </div>
      <div class="llsetup-arc" role="group" aria-label="选择训练分化">
        <svg viewBox="0 0 340 154" fill="none" aria-hidden="true">
          <path d="M32 128A138 101 0 0 1 308 128" stroke="#f3e5d5" stroke-width="48" stroke-linecap="round"/>
          <path d="M32 128A138 101 0 0 1 308 128" stroke="#f9efe3" stroke-width="38" stroke-linecap="round"/>
          <path d="M68 127A102 66 0 0 1 272 127" stroke="#d5b291" stroke-width="1.8" stroke-dasharray="1 7" stroke-linecap="round"/>
        </svg>
        ${nums.map(([n,x,y]) => `<button type="button" data-llsetup="split" data-llsetup-value="${n}"
          style="left:${x}%;top:${y}%" aria-label="${n}分化" aria-pressed="${draft.split === n}">${n}</button>`).join('')}
      </div>
      <div class="llsetup-sequence-head">
        <h3>训练顺序</h3>
        <button type="button" class="llsetup-add" data-llsetup="cardio" aria-label="${hasCardio ? '移除有氧' : '添加有氧'}">${hasCardio ? '−' : '＋'} 有氧</button>
      </div>
      <div class="llsetup-sequence" role="group" aria-label="训练顺序">
        ${draft.order.map((item, i) => `
          <div class="llsetup-slot">
            <button type="button" class="llsetup-day${item === '有氧' ? ' llsetup-cardio' : ''}" data-llsetup="day"
              data-llsetup-index="${i}" aria-label="第${i + 1}天，${escape(item)}" aria-pressed="false">
              <span>${escape(item)}</span>${handle}
            </button>
            ${item === '有氧' ? '<button type="button" class="llsetup-remove" data-llsetup="cardio" aria-label="删除有氧日">×</button>' : ''}
          </div>`).join('')}
      </div>
      <p class="llsetup-tip" role="status">长按调整训练顺序，或点选两项交换</p>`;
  }

  function refresh(root, focus) {
    picked = null;
    root.querySelector('.llsetup-body').innerHTML = splitContent();
    if (focus) root.querySelector(focus)?.focus({preventScroll:true});
  }

  function pick(root, index) {
    const seq = draft.order;
    const tip = root.querySelector('.llsetup-tip');
    if (picked !== null && picked !== index) {
      [seq[picked], seq[index]] = [seq[index], seq[picked]];
      refresh(root, '[data-llsetup-index="' + index + '"]');
      return;
    }
    picked = picked === index ? null : index;
    root.querySelectorAll('.llsetup-day').forEach((b,i) => b.setAttribute('aria-pressed', String(i === picked)));
    tip.textContent = picked === null ? '长按调整训练顺序，或点选两项交换' : '已选「' + seq[picked] + '」，点选另一项交换';
  }

  document.addEventListener('click', e => {
    const button = e.target.closest('.llsetup [data-llsetup]');
    if (!button) return;
    if (e.detail && Date.now() < suppressUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const root = button.closest('.llsetup');
    const {llsetup: action, llsetupValue: value, llsetupField: field, llsetupIndex: index} = button.dataset;
    if (action === 'close') { finishDrag(false); closeSheet(); return; }
    if (action === 'save') { finishDrag(false); applySettings(draft); return; }
    if (action === 'option') {
      draft.prefs[field] = field === 'days' ? Number(value) : value;
      for (const option of button.parentElement.children) option.setAttribute('aria-pressed', String(option === button));
    } else if (action === 'split' && draft.split !== Number(value)) {
      const cardio = draft.order.includes('有氧');
      draft.split = Number(value);
      draft.order = orders[draft.split].slice();
      if (cardio) draft.order.push('有氧');
      refresh(root, '[data-llsetup-value="' + value + '"]');
    } else if (action === 'cardio') {
      const i = draft.order.indexOf('有氧');
      if (i === -1) draft.order.push('有氧');
      else draft.order.splice(i, 1);
      refresh(root, '.llsetup-add');
    } else if (action === 'day') pick(root, Number(index));
  }, true);

  // Keep the original row geometry while the item follows the pointer.
  function startDrag() {
    if (!drag || !drag.button.isConnected) return;
    drag.active = true;
    drag.button.classList.add('llsetup-dragging');
    drag.root.querySelector('.llsetup-tip').textContent = '拖到想要的位置，松开即可调整';
    if (drag.button.hasPointerCapture?.(drag.id) === false) drag.button.setPointerCapture(drag.id);
  }

  function finishDrag(commit) {
    if (!drag) return;
    const {timer, root, button, active, from, to, id} = drag;
    clearTimeout(timer);
    drag = null;
    if (!active) return;
    if (button.hasPointerCapture?.(id)) button.releasePointerCapture(id);
    if (!root.isConnected) return;
    if (commit) {
      suppressUntil = Date.now() + 230;
      if (from !== to) draft.order.splice(to, 0, draft.order.splice(from, 1)[0]);
    }
    refresh(root);
  }

  document.addEventListener('pointerdown', e => {
    const button = e.target.closest('.llsetup-day');
    if (!button || !e.isPrimary || e.button !== 0 || drag) return;
    suppressUntil = 0;
    const root = button.closest('.llsetup');
    const from = Number(button.dataset.llsetupIndex);
    const buttons = [...root.querySelectorAll('.llsetup-day')];
    const xs = buttons.map(b => { const rect = b.getBoundingClientRect(); return rect.left + rect.width/2; });
    drag = {id:e.pointerId, x:e.clientX, root, button, buttons, from, to:from, xs, active:false, timer:setTimeout(startDrag, 260)};
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.active && Math.abs(dx) >= 7) startDrag();
    if (!drag.active) return;
    const {from, xs, button, buttons} = drag;
    const center = Math.max(xs[0], Math.min(xs[xs.length - 1], xs[from] + dx));
    const to = xs.reduce((a, x, i) => Math.abs(x-center) < Math.abs(xs[a]-center) ? i : a, 0);
    drag.to = to;
    button.style.transform = 'translateX(' + (center-xs[from]) + 'px) translateY(-6px) scale(1.04)';
    buttons.forEach((b,i) => {
      if (i === from) return;
      const dest = i > from && i <= to ? i-1 : i < from && i >= to ? i+1 : i;
      b.style.transform = 'translateX(' + (xs[dest]-xs[i]) + 'px)';
    });
  });
  document.addEventListener('pointerup', e => { if (drag?.id === e.pointerId) finishDrag(true); });
  document.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) finishDrag(false); });
  window.addEventListener('blur', () => finishDrag(false));

  return which => {
    finishDrag(false);
    suppressUntil = 0;
    picked = null;
    if (which === 'prefs') {
      draft = {prefs:{...state.prefs}};
      sheet(preferences());
    } else {
      draft = {split:Number(state.split), order:state.order.slice()};
      sheet(`<div class="llsetup llsetup-split">${close}<div class="llsetup-body">${splitContent()}</div>
        <button type="button" class="llsetup-confirm" data-llsetup="save">确认安排</button>
      </div>`);
    }
  };
})();

function setupOpen(which) {
  llsetup(which);
}
