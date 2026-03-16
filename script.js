// ============================================
// AI 创作助手 - 核心逻辑
// ============================================

const API_ENDPOINTS = {
    prompt: '/api/prompt',
    generate: '/api/generate',
    push: '/api/push',
    login: '/api/auth/login',
    me: '/api/auth/me',
    history: '/api/history'
};

// ─── Auth Module ───
let authToken = localStorage.getItem('auth_token') || '';

async function initAuth() {
    if (!authToken) {
        showLoginOverlay();
        return;
    }
    // Verify existing token
    try {
        const res = await fetch(API_ENDPOINTS.me, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (res.ok) {
            const data = await res.json();
            hideLoginOverlay();
            updateUserStatus(data.user);
            await loadCloudHistory();
        } else {
            authToken = '';
            localStorage.removeItem('auth_token');
            showLoginOverlay();
        }
    } catch {
        // Server offline, allow local mode
        hideLoginOverlay();
        updateUserStatus('离线模式');
    }
}

async function doLogin() {
    const passwordEl = document.getElementById('login-password');
    const errorEl = document.getElementById('login-error');
    const password = passwordEl.value.trim();
    if (!password) {
        errorEl.textContent = '请输入密码';
        errorEl.classList.remove('hidden');
        return;
    }

    const btn = document.getElementById('login-btn');
    btn.textContent = '登录中...';
    btn.disabled = true;

    try {
        const res = await fetch(API_ENDPOINTS.login, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });
        const data = await res.json();
        if (res.ok) {
            authToken = data.token;
            localStorage.setItem('auth_token', authToken);
            hideLoginOverlay();
            updateUserStatus(data.user);
            showToast('✅ 登录成功', 'success');
            await loadCloudHistory();
        } else {
            errorEl.textContent = data.error || '登录失败';
            errorEl.classList.remove('hidden');
        }
    } catch {
        errorEl.textContent = '服务器连接失败';
        errorEl.classList.remove('hidden');
    } finally {
        btn.textContent = '登录';
        btn.disabled = false;
    }
}

function doLogout() {
    authToken = '';
    localStorage.removeItem('auth_token');
    showLoginOverlay();
    showToast('已登出', 'success');
}

function showLoginOverlay() {
    document.getElementById('login-overlay').classList.remove('hidden');
}

function hideLoginOverlay() {
    document.getElementById('login-overlay').classList.add('hidden');
}

function updateUserStatus(user) {
    const el = document.getElementById('user-status');
    if (el) el.textContent = user ? `👤 ${user}` : '';
}

async function loadCloudHistory() {
    if (!authToken) return;
    try {
        const res = await fetch(API_ENDPOINTS.history, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (res.ok) {
            const data = await res.json();
            if (data.records && data.records.length > 0) {
                history = data.records;
                localStorage.setItem('art_history', JSON.stringify(history));
                renderHistory();
            }
        }
    } catch { /* use local fallback */ }
}

async function syncToCloud(item) {
    if (!authToken) return;
    try {
        await fetch(API_ENDPOINTS.history, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(item)
        });
    } catch { /* silent fail */ }
}

// ─── History & Init ───
let history = JSON.parse(localStorage.getItem('art_history') || '[]');
let activeHistoryIndex = -1;
renderHistory();
updateCanvasState();
bindShortcuts();
setStageStatus('idle', '等待创作', '先输入一句中文描述，系统会先优化 Prompt，再生成作品。');
initAuth(); // Check auth on load

// --- Config Toggle ---
function toggleConfig(evt) {
    const body = document.getElementById('config-body');
    const btn = evt?.target || document.querySelector('#config-card .collapse-btn');
    if (body.style.display === 'none') {
        body.style.display = 'block';
        btn.textContent = '收起';
    } else {
        body.style.display = 'none';
        btn.textContent = '展开';
    }
}

// --- Style Tags ---
function addStyle(style) {
    const input = document.getElementById('user-input');
    const current = input.value.trim();
    input.value = current ? `${current}，${style}` : style;
    setStageStatus('idle', '描述已更新', '你可以继续补充描述，或直接点击生成。');
}

// --- Generate ---
async function generate() {
    const userInput = document.getElementById('user-input').value.trim();
    if (!userInput) {
        setStageStatus('error', '缺少画面描述', '请先输入一句中文描述，再开始创作。');
        showToast('请输入画面描述', 'error');
        return;
    }

    const llmKey = document.getElementById('llm-key').value.trim();
    const imgKey = document.getElementById('img-key').value.trim() || llmKey;

    const btn = document.getElementById('generate-btn');
    btn.querySelector('.btn-text').classList.add('hidden');
    btn.querySelector('.btn-loading').classList.remove('hidden');
    btn.disabled = true;

    try {
        // Step 1: Optimize Prompt
        setStageStatus('loading', '正在优化 Prompt', '系统正在把你的中文描述翻译成更专业的视觉指令。');
        showToast('🧠 正在优化 Prompt...', 'success');
        const optimizedPrompt = await optimizePrompt(userInput, llmKey);
        setPromptValue(optimizedPrompt);
        document.getElementById('prompt-card').classList.remove('hidden');

        // Step 2: Generate Image
        setStageStatus('loading', '正在生成画作', 'Prompt 已准备完成，正在调用图片模型生成结果。');
        showToast('🎨 正在生成画作...', 'success');
        const imageUrl = await generateImage(optimizedPrompt, imgKey);
        document.getElementById('result-image').src = imageUrl;
        document.getElementById('result-card').classList.remove('hidden');
        document.getElementById('push-status').classList.add('hidden');
        updateCanvasState();
        document.getElementById('result-card').scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Save to history
        const item = { input: userInput, prompt: optimizedPrompt, image: imageUrl, time: new Date().toLocaleString() };
        history.unshift(item);
        activeHistoryIndex = 0;
        if (history.length > 20) history.pop();
        localStorage.setItem('art_history', JSON.stringify(history));
        renderHistory();
        syncToCloud(item); //  Cloud sync

        setStageStatus('success', '创作完成', '结果已生成并写入最近作品，你可以下载、重生成或推送到群。');
        showToast('✅ 创作完成！', 'success');
    } catch (err) {
        setStageStatus('error', '生成失败', err.message || '本次请求没有成功，请检查模型配置或接口返回。');
        showToast('❌ ' + err.message, 'error');
    } finally {
        btn.querySelector('.btn-text').classList.remove('hidden');
        btn.querySelector('.btn-loading').classList.add('hidden');
        btn.disabled = false;
    }
}

function regenerate() { generate(); }

async function generateFromPrompt() {
    const editedPrompt = getPromptValue().trim();
    const imgKey = document.getElementById('img-key').value.trim() || document.getElementById('llm-key').value.trim();

    if (!editedPrompt) {
        setStageStatus('error', 'Prompt 为空', '请先生成一次 Prompt，或者手动填写编辑版 Prompt。');
        showToast('请先填写可用于生图的 Prompt', 'error');
        return;
    }

    const btn = document.getElementById('generate-btn');
    btn.querySelector('.btn-text').classList.add('hidden');
    btn.querySelector('.btn-loading').classList.remove('hidden');
    btn.disabled = true;

    try {
        setStageStatus('loading', '按编辑版 Prompt 生成中', '这一步会跳过 Prompt 优化，直接使用你手动编辑后的文本生图。');
        showToast('🪄 正在按编辑版 Prompt 生成...', 'success');
        const imageUrl = await generateImage(editedPrompt, imgKey);
        document.getElementById('result-image').src = imageUrl;
        document.getElementById('result-card').classList.remove('hidden');
        document.getElementById('push-status').classList.add('hidden');
        updateCanvasState();

        const item = {
            input: document.getElementById('user-input').value.trim() || '手动编辑 Prompt 生成',
            prompt: editedPrompt,
            image: imageUrl,
            time: new Date().toLocaleString()
        };
        history.unshift(item);
        activeHistoryIndex = 0;
        if (history.length > 20) history.pop();
        localStorage.setItem('art_history', JSON.stringify(history));
        renderHistory();
        syncToCloud(item); //  Cloud sync

        setStageStatus('success', '按编辑版 Prompt 生成完成', '你刚刚验证了 Prompt 二次编辑链路，这更像真实创作工作流。');
        document.getElementById('result-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('✅ 编辑版 Prompt 已生成结果', 'success');
    } catch (err) {
        setStageStatus('error', '编辑版生成失败', err.message || '编辑后的 Prompt 请求失败。');
        showToast('❌ ' + err.message, 'error');
    } finally {
        btn.querySelector('.btn-text').classList.remove('hidden');
        btn.querySelector('.btn-loading').classList.add('hidden');
        btn.disabled = false;
    }
}

async function copyPrompt() {
    const text = getPromptValue().trim();
    if (!text) {
        setStageStatus('error', '没有可复制的 Prompt', '请先生成一次 Prompt，或者手动填写后再复制。');
        showToast('没有可复制的 Prompt', 'error');
        return;
    }
    try {
        await navigator.clipboard.writeText(text);
        setStageStatus('success', 'Prompt 已复制', '你可以把这段 Prompt 拿去别的工具继续使用。');
        showToast('✅ Prompt 已复制', 'success');
    } catch (err) {
        setStageStatus('error', '复制失败', '当前环境不支持直接复制，请手动选中 Prompt。');
        showToast('❌ 复制失败，请手动复制', 'error');
    }
}

async function copyShowcaseText() {
    const source = document.getElementById('showcase-copy-source');
    if (!source) return;
    const cards = [...source.querySelectorAll('.showcase-card')].map((card) => {
        const title = card.querySelector('strong')?.textContent?.trim() || '';
        const text = card.querySelector('p')?.textContent?.trim() || '';
        return `${title}\n${text}`;
    });
    const payload = cards.join('\n\n');

    try {
        await navigator.clipboard.writeText(payload);
        setStageStatus('success', '作品集讲稿已复制', '你可以直接把这段结构化说明粘到飞书、Notion 或作品集文档里。');
        showToast('✅ 作品集讲稿已复制', 'success');
    } catch (err) {
        setStageStatus('error', '复制失败', '当前环境不支持直接复制，请手动复制作品集说明内容。');
        showToast('❌ 复制失败，请手动复制', 'error');
    }
}

// --- Optimize Prompt via LLM ---
async function optimizePrompt(userInput, apiKey) {
    const model = document.getElementById('llm-model').value;

    const res = await fetch(API_ENDPOINTS.prompt, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            input: userInput,
            model,
            apiKey
        })
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || 'LLM 请求失败');
    }

    const data = await res.json();
    return data.optimizedPrompt.trim();
}

// --- Generate Image via DALL·E ---
async function generateImage(prompt, apiKey) {
    const model = document.getElementById('img-model').value;

    const res = await fetch(API_ENDPOINTS.generate, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model,
            prompt,
            apiKey
        })
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || '图片生成失败');
    }

    const data = await res.json();
    return data.imageUrl;
}

// --- Push to WeChat ---
async function pushToWechat() {
    const webhookUrl = document.getElementById('webhook-url').value.trim();
    const imageUrl = document.getElementById('result-image').src;
    const statusEl = document.getElementById('push-status');

    if (!imageUrl) {
        setStageStatus('error', '没有可推送的图片', '请先生成图片，再执行推送。');
        showToast('请先生成图片', 'error');
        return;
    }

    statusEl.classList.remove('hidden', 'success', 'error');
    statusEl.textContent = '📤 正在推送到微信群...';
    setStageStatus('loading', '正在推送到群', '系统正在将当前作品发送到企业微信群。');

    try {
        const res = await fetch(API_ENDPOINTS.push, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                webhookUrl,
                imageUrl,
                description: document.getElementById('user-input').value,
                title: '🎨 AI 创作助手 · 新作品'
            })
        });

        if (res.ok) {
            statusEl.classList.add('success');
            statusEl.textContent = '✅ 已成功推送到微信群！';
            setStageStatus('success', '推送成功', '当前作品已经通过 webhook 推送到企业微信群。');
            showToast('✅ 推送成功', 'success');
        } else {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || '推送失败，请检查 Webhook URL');
        }
    } catch (err) {
        statusEl.classList.add('error');
        statusEl.textContent = '❌ ' + err.message;
        setStageStatus('error', '推送失败', '请求没有成功，可能是 webhook 无效、后端代理未配置或企业微信返回错误。');
        showToast('❌ 推送失败：请检查 webhook 或服务端配置', 'error');
    }
}

// --- Download Image ---
function downloadImage() {
    const url = document.getElementById('result-image').src;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-art-' + Date.now() + '.png';
    a.target = '_blank';
    a.click();
}

// --- History ---
function renderHistory() {
    const grid = document.getElementById('history-grid');
    if (history.length === 0) {
        grid.innerHTML = '<div class="history-empty">暂无创作记录，开始你的第一幅作品吧！</div>';
        return;
    }
    grid.innerHTML = history.map((item, i) => `
        <div class="history-item ${i === activeHistoryIndex ? 'active' : ''}" onclick="viewHistory(${i})" title="${item.input}">
            <img src="${item.image}" alt="${item.input}" onerror="this.parentElement.remove()">
            <div class="history-meta">
                <div class="history-label">${item.input}</div>
                <div class="history-time">${item.time}</div>
            </div>
        </div>
    `).join('');
}

function viewHistory(i) {
    const item = history[i];
    activeHistoryIndex = i;
    document.getElementById('user-input').value = item.input;
    setPromptValue(item.prompt);
    document.getElementById('result-image').src = item.image;
    document.getElementById('prompt-card').classList.remove('hidden');
    document.getElementById('result-card').classList.remove('hidden');
    updateCanvasState();
    renderHistory();
    setStageStatus('success', '已载入历史记录', '原始输入、Prompt 和图片都已回填，你可以直接继续修改或重生成。');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateCanvasState() {
    const empty = document.getElementById('canvas-empty');
    const resultCard = document.getElementById('result-card');
    const resultImage = document.getElementById('result-image');
    if (!empty || !resultCard || !resultImage) return;

    const hasResult = Boolean(resultImage.getAttribute('src'));
    if (hasResult) {
        empty.classList.add('hidden');
        resultCard.classList.remove('hidden');
    } else {
        empty.classList.remove('hidden');
        resultCard.classList.add('hidden');
    }
}

function setPromptValue(value) {
    const promptEl = document.getElementById('optimized-prompt');
    if (promptEl) promptEl.value = value;
}

function getPromptValue() {
    const promptEl = document.getElementById('optimized-prompt');
    return promptEl ? promptEl.value : '';
}

function setStageStatus(type, title, text) {
    const container = document.getElementById('stage-status');
    const titleEl = document.getElementById('stage-status-title');
    const textEl = document.getElementById('stage-status-text');
    if (!container || !titleEl || !textEl) return;
    container.dataset.state = type;
    titleEl.textContent = title;
    textEl.textContent = text;
}

function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindShortcuts() {
    const userInput = document.getElementById('user-input');
    const promptInput = document.getElementById('optimized-prompt');

    userInput?.addEventListener('keydown', (evt) => {
        if ((evt.metaKey || evt.ctrlKey) && evt.key === 'Enter') {
            evt.preventDefault();
            generate();
        }
    });

    promptInput?.addEventListener('keydown', (evt) => {
        if ((evt.metaKey || evt.ctrlKey) && evt.key === 'Enter') {
            evt.preventDefault();
            generateFromPrompt();
        }
    });

    // Login Enter key
    const loginInput = document.getElementById('login-password');
    loginInput?.addEventListener('keydown', (evt) => {
        if (evt.key === 'Enter') {
            evt.preventDefault();
            doLogin();
        }
    });
}

// --- Toast ---
function showToast(msg, type = 'success') {
    const old = document.querySelector('.toast');
    if (old) old.remove();
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
}
