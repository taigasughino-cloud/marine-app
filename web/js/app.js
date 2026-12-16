// アプリの入口。アドレスの # より後ろを見て、表示する画面を決める。
// 画面を増やすときは、js/ にファイルを作り、ここと index.html に1行ずつ足す。
const SCREENS = {
  '': homeScreen,
  members: membersScreen,
  maintenance: maintenanceScreen,
  equipment: equipmentScreen,
  calendar: calendarScreen,
  boats: boatsScreen,
  docs: docsScreen,
  handover: handoverScreen,
  notices: noticesScreen,
  search: searchScreen,
};

const roleSelect = document.getElementById('role');
let lastScreen = null;

// "#/boats/1110" → ['boats', '1110']
function currentRoute() {
  try {
    return location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  } catch {
    return [''];
  }
}

async function render() {
  const main = document.getElementById('main');
  try {
    const data = await loadData(roleSelect.value);
    const [name, ...args] = currentRoute();
    const id = Object.keys(SCREENS).includes(name) ? name : '';
    const screen = SCREENS[id](data, args);

    document.getElementById('title').textContent = screen.title;
    document.title = id ? `${screen.title}｜早稲田マリン` : '早稲田マリン';
    const back = document.getElementById('back');
    back.hidden = !id;
    back.href = screen.back || '#/';
    document.querySelectorAll('.tabbar a').forEach(a => {
      if (a.dataset.tab === (id || 'home')) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    main.innerHTML = screen.html;
    if (screen.mount) screen.mount();
    // カレンダーの中で日付を押したときは、見ている位置を動かさない
    if (!(screen.keepScroll && lastScreen === id)) scrollTo(0, 0);
    lastScreen = id;
  } catch (error) {
    console.error(error);
    main.innerHTML = '<p class="empty">データを表示できませんでした。ページを読み込み直してください。</p>';
  }
}

roleSelect.onchange = render;
addEventListener('hashchange', render);
render();
