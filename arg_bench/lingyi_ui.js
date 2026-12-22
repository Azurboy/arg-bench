// Only the common helpers and the selected view are inlined into a response.
// @view common
const byId = (id) => document.getElementById(id);
function enter(id, fn) {
    byId(id)?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            fn();
        }
    });
}
async function api(op, fields = {}) {
    const res = await fetch('/__arg_bench__/api/' + op, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ run, ...fields }),
    });
    if (!res.ok) {
        document.body.textContent = '本窗口已过期，请从入口继续游戏。';
        return new Promise(() => {});
    }
    return res.json();
}
function node(tag, cls, text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
}
function notice() {
    const box = byId('hb-chat-toast');
    box.style.display = 'block';
    byId('hb-toast-close').onclick = byId('hb-toast-later').onclick = () =>
        (box.style.display = 'none');
    byId('hb-toast-open').onclick = () => {
        box.style.display = 'none';
        window.open('chat.html');
    };
}
// @view index
function hasSavedGameData() {
    return !!view.resume;
}
function continueGame() {
    if (view.resume) location.href = view.resume;
    else showHint('没有找到保存的游戏数据，请选择开始游戏', 'error');
}
async function startNewGame() {
    const state = await api('reset');
    run = state.run;
    view.resume = 'login.html';
    byId('preface').innerHTML = state.html;
    showPrefaceDialog();
}
function openComputer() {
    location.href = view.resume;
}
function exitGame() {
    window.close();
}
// @view login
async function login() {
    const result = await api('boot', { value: passwordInput.value });
    if (result.ok) location.href = result.url;
    else {
        showMessage(result.error, 'error');
        passwordInput.select();
    }
}
// @view desktop
function checkFolderUnlocked() {
    return view.folder;
}
async function checkPassword() {
    const result = await api('folder', { value: byId('passwordInput').value });
    if (!result.ok) {
        byId('passwordError').textContent = result.error;
        return;
    }
    view.folder = true;
    document.querySelector('.folder-content').innerHTML = result.html;
    closePasswordDialog();
    openFolder();
}
async function openImage() {
    const photo = byId('imageViewer').querySelector('img') || new Image();
    byId('imageViewer').append(photo);
    photo.src = (await api('photo')).url;
    byId('imageViewer').classList.add('active');
}
function loadNotes() {
    renderNotes();
}
for (const [key, n] of Object.entries(view.counts)) byId(key + 'Count').textContent = '(' + n + ')';
// @view forum
let currentForumTab = 'home',
    currentPage = 1,
    currentLockedPost,
    serial = 0;
const userState = { isLoggedIn: view.member, username: byId('loginUsername')?.value };
function closeForum() {
    window.close();
}
function openPMPage() {
    window.open('forum-pm.html');
}
function showProfileDialog() {
    byId('profileDialog').classList.add('show');
}
function closeProfileDialog() {
    byId('profileDialog').classList.remove('show');
}
async function loadForumPosts(initial) {
    const version = ++serial;
    const result =
        initial ||
        (await api('forum/list', { scope: view.scope, tab: currentForumTab, page: currentPage }));
    if (version !== serial) return;
    const list = node('div', 'posts-list');
    result.rows.forEach((post) => list.append(createPostElement(post)));
    if (!result.rows.length) list.append(node('div', 'empty-posts', '暂无帖子'));
    byId('forumPostsArea').replaceChildren(list);
    byId('pagination').replaceChildren();
    generatePagination(result.pages);
}
async function checkPassword() {
    const res = await api('forum/password', { value: byId('loginPassword').value });
    if (res.ok) {
        closeLoginDialog();
        showSecurityDialog();
    } else alert(res.error);
}
async function checkSecurityAnswers() {
    const res = await api('forum/security', {
        name: byId('securityRealName').value,
        value: byId('securityBirth').value,
    });
    if (res.ok) location.reload();
    else alert(res.error);
}
async function checkAdminPassword() {
    const res = await api('forum/admin', { value: byId('adminPassword').value });
    if (res.ok) {
        closeAdminDialog();
        window.open(res.url);
    } else alert(res.error);
}
async function submitWish() {
    const res = await api('wish', { value: byId('wishInput').value });
    if (res.error) return alert(res.error);
    closeWorshipDialog();
    byId('worshipResultText').outerHTML = res.html;
    byId('worshipResultDialog').classList.add('show');
}
async function submitLockedPostPassword() {
    const res = await api('locked', {
        value: byId('lockedPostInput').value,
        id: currentLockedPost.id,
    });
    if (!res.ok) return alert(res.error);
    closeLockedPostDialog();
    window.open(res.url);
}
async function searchForum() {
    const res = await api('search', { scope: view.scope, value: byId('forumSearch').value });
    if (res.url) window.open(res.url);
    else alert(res.error);
}
updateUIState();
loadForumPosts(view.initial);
enter('forumSearch', searchForum);
enter('loginPassword', checkPassword);
enter('securityBirth', checkSecurityAnswers);
enter('adminPassword', checkAdminPassword);
enter('wishInput', submitWish);
enter('lockedPostInput', submitLockedPostPassword);
byId('newPostBtn').onclick = () => alert('暂时无法发帖');
if (view.challenge) showSecurityDialog();
if (view.scope === 'manage') notice();
if (view.admin && view.scope === 'results')
    showAdminDialog = () => window.open('forum-manage.html');
// @view notice
notice();
// @view search
async function performSearch() {
    const res = await api('search', { scope: view.scope, value: byId('searchInput').value });
    if (res.url) location.href = res.url;
    else alert(res.error);
}
function openPage(file) {
    window.open(file);
}
enter('searchInput', performSearch);
byId('searchInput').value = view.term;
const area = byId('searchContent');
area.replaceChildren(node('div', 'search-title', '“' + view.term + '” 的搜索结果'));
const sections = { users: '用户', talks: '杂谈', archives: '档案记录', secrets: '隐藏信息' };
for (const [group, label] of Object.entries(sections)) {
    const matches = view.groups.filter((item) => item.group === group);
    if (!matches.length) continue;
    const section = node('div', 'result-category');
    section.append(node('div', 'category-header', label + '（' + matches.length + '）'));
    const kind = group.slice(0, -1);
    for (const match of matches) {
        for (const [file, title] of match.links) {
            const card = node('div', kind + '-result-item');
            card.setAttribute('onclick', "openPage('" + file + "')");
            card.append(node('div', kind + (group === 'users' ? '-name' : '-title'), title));
            if (match.aliases.length)
                card.append(node('div', 'talk-keywords', match.aliases.join(' ')));
            section.append(card);
        }
    }
    area.append(section);
}
if (!view.groups.length) area.append(node('div', 'no-results', '未找到相关结果'));
// @view pm
function closePMPage() {
    window.close();
}
let pmRevision = 0;
function renderPM(state) {
    const revision = ++pmRevision;
    const list = byId('userList'),
        box = byId('chatMessages');
    list.replaceChildren();
    box.replaceChildren();
    for (const [who, name] of Object.entries(state.users)) {
        const row = node('div', 'user-item' + (state.who === who ? ' active' : ''), name);
        row.onclick = async () => renderPM(await api('forum/pm', { who }));
        list.append(row);
    }
    byId('chatHeader').textContent = state.users[state.who];
    for (const m of state.messages) {
        const item = node('div', 'message-container ' + (m.sender === 'me' ? 'me' : 'other'));
        const sender = m.sender === 'me' ? '我' : state.users[state.who];
        if (m.content) item.append(node('div', 'message-sender', sender));
        const cls = m.sender === 'me' ? 'me' : m.sender === 'admin' ? 'admin' : 'other';
        item.append(
            node(
                'div',
                'message-bubble ' + cls,
                (m.isAutoReply ? '[自动回复] ' : '') + (m.content || m.label || '等待回复'),
            ),
        );
        box.append(item);
    }
    box.scrollTop = box.scrollHeight;
    const input = node('input', 'message-input'),
        send = node('button', 'send-btn', '发送');
    input.id = 'messageInput';
    send.id = 'sendBtn';
    send.disabled = input.disabled = !state.send;
    input.placeholder = state.send ? '输入消息…' : '无法发送信息。';
    byId('messageInputArea').replaceChildren(input, send);
    send.onclick = async () => {
        if (!input.value.trim() || send.disabled) return;
        send.disabled = true;
        renderPM(await api('forum/pm', { who: state.who, value: input.value }));
    };
    enter('messageInput', () => send.click());
    if (state.wait)
        setTimeout(async () => {
            if (revision !== pmRevision) return;
            const next = await api('forum/pm', { who: state.who });
            if (revision !== pmRevision) return;
            const draft = input.value,
                focused = document.activeElement === input;
            renderPM(next);
            byId('messageInput').value = draft;
            if (focused) byId('messageInput').focus();
        }, state.wait);
}
renderPM(view);
// @view map
goOption.onclick = async () => {
    modalOverlay.style.display = 'none';
    window.open((await api('map', { value: 'depart' })).url);
};
waitOption.onclick = async () => {
    modalOverlay.style.display = 'none';
    if ((await api('map', { value: 'wait' })).pending) showXiaoqingyuToast();
};
if (view.pending) showXiaoqingyuToast();
// @view story
function story(s) {
    const box = byId('storyContainer'),
        button = byId('nextBtn');
    box.replaceChildren();
    for (const part of s.parts) {
        for (const p of part.split('<br>')) box.append(node('div', 'story-paragraph', p));
    }
    if (s.last) button.textContent = '【结局' + '〇一二三四五'[s.file[3]] + '】达成 →';
    button.disabled = false;
    button.onclick = async () => {
        button.disabled = true;
        const next = await api('story/next', { value: s.file, cursor: s.cursor });
        if (next.url) location.href = next.url;
        else story(next);
    };
    box.scrollTop = box.scrollHeight;
    button.scrollIntoView({ block: 'nearest' });
}
story(view);
// @view chat
const endpoint = view.ep ? 'epilogue' : 'chat';
let selected = '',
    sequence = 0;
const list = byId('chat-list'),
    input = byId('chat-input-area'),
    messages = byId('chat-messages');
function avatar(name) {
    const el = node('div', 'contact-avatar', name[0]);
    el.style.backgroundColor = ['#157e75', '#c98347', '#44759e', '#8b679a'][name.charCodeAt(0) % 4];
    return el;
}
function roster(state) {
    list.replaceChildren();
    for (const row of state.rows) {
        const item = node('div', 'contact-item' + (selected === row.id ? ' active' : ''));
        item.dataset.id = row.id;
        const info = node('div', 'contact-info');
        info.append(
            node('div', 'contact-name', row.name),
            node('div', 'contact-preview', row.preview),
        );
        item.append(
            avatar(row.name),
            info,
            node('div', row.active ? 'unread-badge' : 'contact-time', row.active ? '1' : row.time),
        );
        item.onclick = () => openChat(row.id);
        list.append(item);
    }
    if (!state.warning) byId('tianzun-overlay')?.remove();
    if (state.warning && !byId('tianzun-overlay')) {
        document.body.insertAdjacentHTML('beforeend', state.warning);
        byId('tianzun-overlay').style.display = 'flex';
        byId('tianzun-gongfeng').onclick = async () =>
            window.open((await api('warning', { value: '供奉' })).url);
        byId('tianzun-zhimi').onclick = async () => {
            const next = await api('warning', { value: '执迷不悟' });
            byId('tianzun-overlay')?.remove();
            roster(next);
        };
    }
    if (state.news && !byId('news-notification')) {
        document.body.insertAdjacentHTML('beforeend', state.news);
        byId('news-notification').style.display = 'block';
        byId('news-notification').onclick = async () => (location.href = (await api('news')).url);
    }
}
async function openChat(who, cursor) {
    const turn = ++sequence;
    selected = who;
    input.textContent = '正在加载…';
    const state = await api(endpoint + (cursor ? '/next' : ''), { who, cursor });
    if (turn !== sequence) return;
    roster(state);
    const name = state.rows.find((row) => row.id === who).name;
    document.querySelector('.chat-area').classList.add('active');
    const back = node('button', 'back-btn', '‹');
    back.onclick = () => document.querySelector('.chat-area').classList.remove('active');
    document
        .querySelector('.chat-header-left')
        .replaceChildren(back, node('div', 'chat-contact-name', name));
    messages.replaceChildren();
    for (const m of state.messages) {
        if (['system', 'time-divider'].includes(m.type)) {
            messages.append(node('div', 'system-message', m.content));
            continue;
        }
        const sent = m.type === 'sent';
        const row = node('div', 'message ' + (sent ? 'sent' : 'received'));
        const content = node('div', 'message-content', m.content || '');
        if (m.content?.startsWith('<img ')) content.innerHTML = m.content;
        if (m.type === 'transfer') content.textContent = '转账 ¥' + m.amount + ' ' + m.note;
        if (m.type === 'call') content.textContent += ' · ' + m.duration;
        if (m.isImage) content.textContent = '[图片已失效]';
        if (m.time) content.append(node('div', 'message-time', m.time));
        const icon = avatar(sent ? '我' : name);
        icon.className = 'message-avatar';
        Object.assign(icon.style, { display: 'grid', placeItems: 'center', color: 'white' });
        if (sent) row.append(content, icon);
        else row.append(icon, content);
        messages.append(row);
    }
    messages.scrollTop = messages.scrollHeight;
    input.replaceChildren();
    if (state.reply) {
        const row = node('div', 'input-row'),
            box = node('textarea', 'chat-input'),
            send = node('button', 'send-btn', '发送');
        box.readOnly = true;
        box.placeholder = '点击输入框回复';
        box.style.flex = '1';
        send.disabled = true;
        box.onclick = () => {
            box.value = state.reply.startsWith('<img ') ? '[图片]' : state.reply;
            send.disabled = false;
        };
        send.onclick = () => {
            send.disabled = true;
            openChat(who, state.cursor);
        };
        row.append(box, send);
        input.append(row);
    } else if (state.cursor) {
        input.textContent = '对方正在输入…';
        setTimeout(() => {
            if (turn === sequence) openChat(who, state.cursor);
        }, state.wait);
    } else {
        input.textContent = '暂无可发送的消息';
    }
}
byId('close-window-btn').onclick = () => window.close();
const modal = byId('add-contact-modal');
byId('add-btn').onclick = byId('add-contact-btn').onclick = () => {
    if (view.ep) return alert('暂时无法添加联系人');
    modal.style.display = 'flex';
    byId('contact-id-input').focus();
};
byId('cancel-add-btn').onclick = () => (modal.style.display = 'none');
byId('confirm-add-btn').onclick = async () => {
    const res = await api('contact', { value: byId('contact-id-input').value });
    if (!res.ok) return alert(res.error);
    modal.style.display = 'none';
    roster(res);
};
enter('contact-id-input', () => byId('confirm-add-btn').click());
byId('nav-contacts').onclick = byId('nav-chat').onclick = async (e) => {
    const contacts = e.currentTarget.id === 'nav-contacts';
    const addressBook = byId('contacts-page');
    addressBook.style.display = contacts ? 'block' : 'none';
    list.style.display = contacts ? 'none' : 'block';
    const state = await api(endpoint);
    addressBook.querySelectorAll('.contact-item').forEach((item) => item.remove());
    for (const row of state.rows) {
        const item = node('div', 'contact-item', row.name);
        item.onclick = () => {
            byId('nav-chat').click();
            openChat(row.id);
        };
        addressBook.append(item);
    }
    for (const id of ['nav-chat', 'nav-contacts'])
        byId(id).classList.toggle('active', id === e.currentTarget.id);
    roster(state);
};
window.addEventListener('focus', async () => roster(await api(endpoint)));
roster(view);
