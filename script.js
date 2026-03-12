// ============================================
// AI 创作助手 - 核心逻辑
// ============================================

const LLM_URLS = {
    openai: 'https://api.openai.com/v1/chat/completions',
    deepseek: 'https://api.deepseek.com/v1/chat/completions'
};
const LLM_MODELS = { openai: 'gpt-4o', deepseek: 'deepseek-chat' };
let history = JSON.parse(localStorage.getItem('art_history') || '[]');
renderHistory();

// --- Config Toggle ---
function toggleConfig() {
    const body = document.getElementById('config-body');
    const btn = event.target;
    if (body.style.display === 'none') { body.style.display = 'block'; btn.textContent = '收起 ▲'; }
    else { body.style.display = 'none'; btn.textContent = '展开 ▼'; }
}

// --- Style Tags ---
function addStyle(style) {
    const input = document.getElementById('user-input');
    input.value = input.value.trim() + '，' + style;
}

// --- Generate ---
async function generate() {
    const userInput = document.getElementById('user-input').value.trim();
    if (!userInput) { showToast('请输入画面描述', 'error'); return; }

    const llmKey = document.getElementById('llm-key').value.trim();
    const imgKey = document.getElementById('img-key').value.trim() || llmKey;
    if (!llmKey) { showToast('请配置 LLM API Key', 'error'); return; }
    if (!imgKey) { showToast('请配置图片生成 API Key', 'error'); return; }

    const btn = document.getElementById('generate-btn');
    btn.querySelector('.btn-text').classList.add('hidden');
    btn.querySelector('.btn-loading').classList.remove('hidden');
    btn.disabled = true;

    try {
        // Step 1: Optimize Prompt
        showToast('🧠 正在优化 Prompt...', 'success');
        const optimizedPrompt = await optimizePrompt(userInput, llmKey);
        document.getElementById('optimized-prompt').textContent = optimizedPrompt;
        document.getElementById('prompt-card').classList.remove('hidden');

        // Step 2: Generate Image
        showToast('🎨 正在生成画作...', 'success');
        const imageUrl = await generateImage(optimizedPrompt, imgKey);
        document.getElementById('result-image').src = imageUrl;
        document.getElementById('result-card').classList.remove('hidden');
        document.getElementById('push-status').classList.add('hidden');

        // Save to history
        const item = { input: userInput, prompt: optimizedPrompt, image: imageUrl, time: new Date().toLocaleString() };
        history.unshift(item);
        if (history.length > 20) history.pop();
        localStorage.setItem('art_history', JSON.stringify(history));
        renderHistory();

        showToast('✅ 创作完成！', 'success');
    } catch (err) {
        showToast('❌ ' + err.message, 'error');
    } finally {
        btn.querySelector('.btn-text').classList.remove('hidden');
        btn.querySelector('.btn-loading').classList.add('hidden');
        btn.disabled = false;
    }
}

function regenerate() { generate(); }

// --- Optimize Prompt via LLM ---
async function optimizePrompt(userInput, apiKey) {
    const model = document.getElementById('llm-model').value;
    const url = LLM_URLS[model];
    const modelName = LLM_MODELS[model];

    const systemPrompt = `你是一位专业的AI绘画Prompt工程师。用户会给你一句简单的中文描述，你需要将它优化为一段高质量的英文DALL·E Prompt。

要求：
1. 输出纯英文Prompt，不要任何解释
2. 包含：主体描述、风格、光影、构图、细节、氛围
3. 控制在80词以内
4. 避免敏感、暴力、色情内容`;

    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: modelName,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userInput }
            ],
            temperature: 0.8,
            max_tokens: 200
        })
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || 'LLM 请求失败');
    }

    const data = await res.json();
    return data.choices[0].message.content.trim();
}

// --- Generate Image via DALL·E ---
async function generateImage(prompt, apiKey) {
    const model = document.getElementById('img-model').value;

    const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: model,
            prompt: prompt,
            n: 1,
            size: model === 'dall-e-3' ? '1024x1024' : '512x512',
            response_format: 'url'
        })
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || '图片生成失败');
    }

    const data = await res.json();
    return data.data[0].url;
}

// --- Push to WeChat ---
async function pushToWechat() {
    const webhookUrl = document.getElementById('webhook-url').value.trim();
    const imageUrl = document.getElementById('result-image').src;
    const statusEl = document.getElementById('push-status');

    if (!webhookUrl) { showToast('请配置企业微信 Webhook URL', 'error'); return; }
    if (!imageUrl) { showToast('请先生成图片', 'error'); return; }

    statusEl.classList.remove('hidden', 'success', 'error');
    statusEl.textContent = '📤 正在推送到微信群...';

    try {
        // Send as news type with image URL
        const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                msgtype: 'news',
                news: {
                    articles: [{
                        title: '🎨 AI 创作助手 · 新作品',
                        description: document.getElementById('user-input').value,
                        url: imageUrl,
                        picurl: imageUrl
                    }]
                }
            })
        });

        if (res.ok) {
            statusEl.classList.add('success');
            statusEl.textContent = '✅ 已成功推送到微信群！';
            showToast('✅ 推送成功', 'success');
        } else {
            throw new Error('推送失败，请检查 Webhook URL');
        }
    } catch (err) {
        statusEl.classList.add('error');
        statusEl.textContent = '❌ ' + err.message;
        showToast('❌ 推送失败：可能是跨域限制，建议通过后端或n8n中转', 'error');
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
        <div class="history-item" onclick="viewHistory(${i})" title="${item.input}">
            <img src="${item.image}" alt="${item.input}" onerror="this.parentElement.remove()">
            <div class="history-label">${item.input}</div>
        </div>
    `).join('');
}

function viewHistory(i) {
    const item = history[i];
    document.getElementById('user-input').value = item.input;
    document.getElementById('optimized-prompt').textContent = item.prompt;
    document.getElementById('result-image').src = item.image;
    document.getElementById('prompt-card').classList.remove('hidden');
    document.getElementById('result-card').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
