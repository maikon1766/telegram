/* ============================================
   SK EDITOR PRO — IA.JS
   Integração com Groq / Gemini / OpenAI
============================================ */

let iaAberta = false;

// ─── Toggle painel IA ────────────────────────
function toggleIA() {
    const panel = document.getElementById('iaPanel');
    iaAberta = !iaAberta;
    panel.style.display = iaAberta ? 'flex' : 'none';
}

// ─── Enviar mensagem para IA ─────────────────
async function enviarIA() {
    const input = document.getElementById('iaInput');
    const msg   = input.value.trim();
    if (!msg) return;

    if (!CFG.iaKey) {
        toast('Configure uma chave de IA nas configurações', 'warn');
        return;
    }

    adicionarMensagem(msg, 'user');
    input.value = '';

    const loading = adicionarMensagem('⏳ Pensando...', 'loading');

    try {
        const resposta = await chamarIA(msg);
        loading.remove();
        adicionarMensagem(resposta, 'bot');
    } catch(e) {
        loading.remove();
        adicionarMensagem('❌ Erro: ' + e.message, 'bot');
    }
}

// ─── Analisar código atual ───────────────────
async function analisarCodigo() {
    if (!projetoAtivo || !arquivoAtivo) {
        toast('Abra um arquivo primeiro', 'warn');
        return;
    }

    const codigo = document.getElementById('codeEditor').value;
    if (!codigo.trim()) { toast('Editor vazio', 'warn'); return; }

    const prompt = `Analise este código ${arquivoAtivo} e dê um feedback detalhado sobre qualidade, possíveis erros e melhorias:\n\n\`\`\`\n${codigo}\n\`\`\``;

    document.getElementById('iaInput').value = prompt;
    await enviarIA();
}

// ─── Corrigir código ─────────────────────────
async function corrigirCodigo() {
    if (!projetoAtivo || !arquivoAtivo) {
        toast('Abra um arquivo primeiro', 'warn');
        return;
    }

    const codigo = document.getElementById('codeEditor').value;
    if (!codigo.trim()) { toast('Editor vazio', 'warn'); return; }

    const prompt = `Corrija este código ${arquivoAtivo}, retorne APENAS o código corrigido sem explicações:\n\n\`\`\`\n${codigo}\n\`\`\``;

    adicionarMensagem('Corrigindo código...', 'user');

    const loading = adicionarMensagem('⏳ Corrigindo...', 'loading');

    try {
        const resposta = await chamarIA(prompt);
        loading.remove();

        // Extrai código da resposta
        const codigoLimpo = extrairCodigo(resposta);

        if (codigoLimpo) {
            document.getElementById('codeEditor').value = codigoLimpo;
            atualizarLinhas();
            projetoAtivo.arquivos[arquivoAtivo] = codigoLimpo;
            adicionarMensagem('✅ Código corrigido e aplicado!', 'bot');
            toast('Código corrigido!', 'success');
        } else {
            adicionarMensagem(resposta, 'bot');
        }
    } catch(e) {
        loading.remove();
        adicionarMensagem('❌ Erro: ' + e.message, 'bot');
    }
}

// ─── Chamar API de IA ────────────────────────
async function chamarIA(prompt) {
    switch(CFG.iaProvider) {
        case 'groq':   return await chamarGroq(prompt);
        case 'gemini': return await chamarGemini(prompt);
        case 'openai': return await chamarOpenAI(prompt);
        default:       return await chamarGroq(prompt);
    }
}

// ─── Groq ────────────────────────────────────
async function chamarGroq(prompt) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${CFG.iaKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: 'Você é um assistente de programação especialista. Responda em português brasileiro. Seja direto e objetivo.'
                },
                { role: 'user', content: prompt }
            ],
            max_tokens: 2048,
            temperature: 0.3
        })
    });

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.choices[0].message.content;
}

// ─── Gemini ──────────────────────────────────
async function chamarGemini(prompt) {
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${CFG.iaKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { maxOutputTokens: 2048, temperature: 0.3 }
            })
        }
    );

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.candidates[0].content.parts[0].text;
}

// ─── OpenAI ──────────────────────────────────
async function chamarOpenAI(prompt) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${CFG.iaKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
                {
                    role: 'system',
                    content: 'Você é um assistente de programação especialista. Responda em português brasileiro.'
                },
                { role: 'user', content: prompt }
            ],
            max_tokens: 2048
        })
    });

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.choices[0].message.content;
}

// ─── Adicionar mensagem no chat ──────────────
function adicionarMensagem(texto, tipo) {
    const chat = document.getElementById('iaChat');
    const div  = document.createElement('div');
    div.className = `ia-msg ${tipo}`;
    div.textContent = texto;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight
