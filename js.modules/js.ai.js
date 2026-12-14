/**
 * Módulo de integração com IA (Groq, OpenAI, Gemini)
 */

async function enviarParaIA(systemPrompt, userPrompt) {
    try {
        const config = await getConfig();
        
        // Detectar qual chave usar
        const chaves = [config.chave1, config.chave2, config.chave3, config.chave4, config.chaveDemo]
            .filter(k => k && k.trim());
        
        if (chaves.length === 0) {
            return {
                erro: 'Nenhuma chave de IA configurada. Acesse Configurações para adicionar uma chave.',
                texto: '',
                provedor: 'Demo',
            };
        }
        
        // Tentar Groq (gsk_)
        const groqKey = chaves.find(k => k.startsWith('gsk_'));
        if (groqKey) {
            return await enviarGroq(systemPrompt, userPrompt, groqKey);
        }
        
        // Tentar OpenAI (sk-)
        const openaiKey = chaves.find(k => k.startsWith('sk-'));
        if (openaiKey) {
            return await enviarOpenAI(systemPrompt, userPrompt, openaiKey);
        }
        
        // Tentar Gemini (AIza)
        const geminiKey = chaves.find(k => k.startsWith('AIza'));
        if (geminiKey) {
            return await enviarGemini(systemPrompt, userPrompt, geminiKey);
        }
        
        return {
            erro: 'Formato de chave não reconhecido.',
            texto: '',
            provedor: 'Demo',
        };
    } catch (erro) {
        return {
            erro: erro.message,
            texto: '',
            provedor: 'Erro',
        };
    }
}

async function enviarGroq(systemPrompt, userPrompt, apiKey) {
    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'mixtral-8x7b-32768',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.7,
                max_tokens: 2048,
            }),
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Erro na API Groq');
        }
        
        const data = await response.json();
        return {
            erro: null,
            texto: data.choices[0].message.content,
            provedor: 'Groq',
        };
    } catch (erro) {
        return {
            erro: `Groq: ${erro.message}`,
            texto: '',
            provedor: 'Groq',
        };
    }
}

async function enviarOpenAI(systemPrompt, userPrompt, apiKey) {
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.7,
                max_tokens: 2048,
            }),
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Erro na API OpenAI');
        }
        
        const data = await response.json();
        return {
            erro: null,
            texto: data.choices[0].message.content,
            provedor: 'OpenAI',
        };
    } catch (erro) {
        return {
            erro: `OpenAI: ${erro.message}`,
            texto: '',
            provedor: 'OpenAI',
        };
    }
}

async function enviarGemini(systemPrompt, userPrompt, apiKey) {
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                { text: `${systemPrompt}\n\n${userPrompt}` },
                            ],
                        },
                    ],
                }),
            }
        );
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Erro na API Gemini');
        }
        
        const data = await response.json();
        return {
            erro: null,
            texto: data.candidates[0].content.parts[0].text,
            provedor: 'Gemini',
        };
    } catch (erro) {
        return {
            erro: `Gemini: ${erro.message}`,
            texto: '',
            provedor: 'Gemini',
        };
    }
}

export { enviarParaIA };
