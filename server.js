const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
loadEnvFile(path.join(ROOT, '.env'));

// ─── Auth Config ───
const AUTH_PASSWORD = process.env.AUTH_PASSWORD || 'demo123';
const AUTH_SECRET = process.env.AUTH_SECRET || 'ai-creative-secret-2026';
const sessions = new Map(); // token -> { created, user }

function generateToken() {
    const raw = AUTH_SECRET + Date.now() + Math.random();
    return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 48);
}

function verifyToken(req) {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token || !sessions.has(token)) return null;
    const session = sessions.get(token);
    // 24h expiry
    if (Date.now() - session.created > 24 * 60 * 60 * 1000) {
        sessions.delete(token);
        return null;
    }
    return session;
}

// ─── History Storage ───
const DATA_DIR = path.join(ROOT, 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const MAX_HISTORY = 100;

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readHistory() {
    ensureDataDir();
    if (!fs.existsSync(HISTORY_FILE)) return [];
    try {
        return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    } catch { return []; }
}

function writeHistory(records) {
    ensureDataDir();
    const trimmed = records.slice(0, MAX_HISTORY);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed, null, 2), 'utf8');
}

const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

const PROMPT_PROVIDERS = {
    openai: {
        url: 'https://api.openai.com/v1/chat/completions',
        model: 'gpt-4o',
        envKey: 'OPENAI_API_KEY'
    },
    deepseek: {
        url: 'https://api.deepseek.com/v1/chat/completions',
        model: 'deepseek-chat',
        envKey: 'DEEPSEEK_API_KEY'
    }
};

function loadEnvFile(filePath) {
    if (!fs.existsSync(filePath)) return;

    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;

        const separator = line.indexOf('=');
        if (separator === -1) continue;

        const key = line.slice(0, separator).trim();
        let value = line.slice(separator + 1).trim();
        if (!key || process.env[key]) continue;

        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }

        process.env[key] = value;
    }
}

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end(JSON.stringify(payload));
}

function sendFile(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => sendJson(res, 500, { error: 'Failed to read file.' }));
    res.writeHead(200, { 'Content-Type': contentType });
    stream.pipe(res);
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', chunk => {
            data += chunk;
            if (data.length > 1024 * 1024) {
                reject(new Error('Payload too large.'));
                req.destroy();
            }
        });
        req.on('end', () => {
            if (!data) return resolve({});
            try {
                resolve(JSON.parse(data));
            } catch (error) {
                reject(new Error('Invalid JSON body.'));
            }
        });
        req.on('error', reject);
    });
}

async function handlePromptProxy(req, res) {
    const body = await readBody(req);
    const input = (body.input || body.userInput || '').trim();
    const providerName = body.model || 'openai';
    const provider = PROMPT_PROVIDERS[providerName];

    if (!input) {
        return sendJson(res, 400, { error: 'Missing input.' });
    }
    if (!provider) {
        return sendJson(res, 400, { error: 'Unsupported prompt provider.' });
    }

    const apiKey = (body.apiKey || process.env[provider.envKey] || '').trim();
    if (!apiKey) {
        return sendJson(res, 400, { error: `Missing API key for ${providerName}.` });
    }

    const systemPrompt = `你是一位专业的AI绘画Prompt工程师。用户会给你一句简单的中文描述，你需要将它优化为一段高质量的英文DALL·E Prompt。

要求：
1. 输出纯英文Prompt，不要任何解释
2. 包含：主体描述、风格、光影、构图、细节、氛围
3. 控制在80词以内
4. 避免敏感、暴力、色情内容`;

    const upstream = await fetch(provider.url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: provider.model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: input }
            ],
            temperature: 0.8,
            max_tokens: 200
        })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
        return sendJson(res, upstream.status, {
            error: data.error?.message || 'Prompt proxy request failed.'
        });
    }

    const optimizedPrompt = data.choices?.[0]?.message?.content?.trim();
    if (!optimizedPrompt) {
        return sendJson(res, 502, { error: 'Prompt proxy returned empty content.' });
    }

    return sendJson(res, 200, { optimizedPrompt });
}

async function handleImageProxy(req, res) {
    const body = await readBody(req);
    const prompt = (body.prompt || '').trim();
    const model = body.model || 'dall-e-3';
    const apiKey = (body.apiKey || process.env.OPENAI_API_KEY || '').trim();

    if (!prompt) {
        return sendJson(res, 400, { error: 'Missing prompt.' });
    }
    if (!apiKey) {
        return sendJson(res, 400, { error: 'Missing OpenAI API key for image generation.' });
    }

    const upstream = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model,
            prompt,
            n: 1,
            size: model === 'dall-e-3' ? '1024x1024' : '512x512',
            response_format: 'url'
        })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
        return sendJson(res, upstream.status, {
            error: data.error?.message || 'Image proxy request failed.'
        });
    }

    const imageUrl = data.data?.[0]?.url;
    if (!imageUrl) {
        return sendJson(res, 502, { error: 'Image proxy returned empty url.' });
    }

    return sendJson(res, 200, { imageUrl });
}

async function handlePushProxy(req, res) {
    const body = await readBody(req);
    const imageUrl = (body.imageUrl || '').trim();
    const description = (body.description || '来自 AI 创作助手的新作品').trim();
    const title = (body.title || '🎨 AI 创作助手 · 新作品').trim();
    const webhookUrl = (body.webhookUrl || process.env.WECHAT_WEBHOOK_URL || '').trim();

    if (!webhookUrl) {
        return sendJson(res, 400, { error: 'Missing WeChat webhook url.' });
    }
    if (!imageUrl) {
        return sendJson(res, 400, { error: 'Missing image url.' });
    }

    const upstream = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            msgtype: 'news',
            news: {
                articles: [
                    {
                        title,
                        description,
                        url: imageUrl,
                        picurl: imageUrl
                    }
                ]
            }
        })
    });

    const rawText = await upstream.text().catch(() => '');
    let data = {};
    try {
        data = rawText ? JSON.parse(rawText) : {};
    } catch (error) {
        data = { raw: rawText };
    }

    if (!upstream.ok) {
        return sendJson(res, upstream.status, {
            error: data.errmsg || 'WeChat push proxy request failed.'
        });
    }

    if (typeof data.errcode !== 'number') {
        return sendJson(res, 502, {
            error: 'WeChat webhook returned malformed response.'
        });
    }

    if (data.errcode !== 0) {
        return sendJson(res, 502, {
            error: data.errmsg || 'WeChat webhook returned non-zero errcode.'
        });
    }

    return sendJson(res, 200, {
        success: true,
        message: 'Push sent successfully.'
    });
}

// ─── Auth Handlers ───
function handleLogin(req, res) {
    return readBody(req).then(body => {
        const password = (body.password || '').trim();
        if (!password) return sendJson(res, 400, { error: '请输入密码' });
        if (password !== AUTH_PASSWORD) return sendJson(res, 401, { error: '密码错误' });

        const token = generateToken();
        sessions.set(token, { created: Date.now(), user: 'creator' });
        return sendJson(res, 200, { token, user: 'creator' });
    });
}

function handleAuthMe(req, res) {
    const session = verifyToken(req);
    if (!session) return sendJson(res, 401, { error: '未登录或登录已过期' });
    return sendJson(res, 200, { user: session.user });
}

// ─── History Handlers ───
function handleGetHistory(req, res) {
    const session = verifyToken(req);
    if (!session) return sendJson(res, 401, { error: '请先登录' });
    const records = readHistory();
    return sendJson(res, 200, { records });
}

async function handlePostHistory(req, res) {
    const session = verifyToken(req);
    if (!session) return sendJson(res, 401, { error: '请先登录' });

    const body = await readBody(req);
    const { input, prompt, image } = body;
    if (!input && !prompt) return sendJson(res, 400, { error: '缺少创作内容' });

    const record = {
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2),
        input: input || '',
        prompt: prompt || '',
        image: image || '',
        time: new Date().toISOString(),
        user: session.user
    };

    const records = readHistory();
    records.unshift(record);
    writeHistory(records);

    return sendJson(res, 200, { success: true, record });
}

function handleHealth(res) {
    return sendJson(res, 200, {
        ok: true,
        runtime: 'node-http',
        promptProviders: Object.keys(PROMPT_PROVIDERS),
        env: {
            openai: Boolean(process.env.OPENAI_API_KEY),
            deepseek: Boolean(process.env.DEEPSEEK_API_KEY),
            wechatWebhook: Boolean(process.env.WECHAT_WEBHOOK_URL)
        }
    });
}

function resolveStaticPath(urlPath) {
    const sanitized = urlPath === '/' ? '/index.html' : urlPath;
    const fullPath = path.join(ROOT, sanitized);
    if (!fullPath.startsWith(ROOT)) return null;
    return fullPath;
}

const server = http.createServer(async (req, res) => {
    try {
        if (req.method === 'OPTIONS') {
            res.writeHead(204, {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            });
            return res.end();
        }

        if (req.url === '/api/health' && req.method === 'GET') {
            return handleHealth(res);
        }

        if (req.url === '/api/auth/login' && req.method === 'POST') {
            return await handleLogin(req, res);
        }
        if (req.url === '/api/auth/me' && req.method === 'GET') {
            return handleAuthMe(req, res);
        }
        if (req.url === '/api/history' && req.method === 'GET') {
            return handleGetHistory(req, res);
        }
        if (req.url === '/api/history' && req.method === 'POST') {
            return await handlePostHistory(req, res);
        }

        if (req.url === '/api/prompt' && req.method === 'POST') {
            return await handlePromptProxy(req, res);
        }

        if (req.url === '/api/generate' && req.method === 'POST') {
            return await handleImageProxy(req, res);
        }

        if (req.url === '/api/push' && req.method === 'POST') {
            return await handlePushProxy(req, res);
        }

        if (req.method !== 'GET') {
            return sendJson(res, 405, { error: 'Method not allowed.' });
        }

        const filePath = resolveStaticPath(req.url);
        if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
            return sendJson(res, 404, { error: 'Not found.' });
        }

        return sendFile(res, filePath);
    } catch (error) {
        return sendJson(res, 500, { error: error.message || 'Internal server error.' });
    }
});

server.listen(PORT, () => {
    console.log(`AI creative assistant server running at http://127.0.0.1:${PORT}`);
});
