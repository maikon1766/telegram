/**
 * Funções auxiliares gerais
 */

// ─── FORMATAÇÃO ───
function formatarData(data) {
    return new Date(data).toLocaleDateString('pt-BR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatarTamanhoArquivo(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function truncarTexto(texto, limite = 100) {
    return texto.length > limite ? texto.slice(0, limite) + '...' : texto;
}

// ─── VALIDAÇÃO ───
function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

function validarURL(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

function validarTelefone(telefone) {
    const regex = /^\(?[1-9]{2}\)?[\s9]?[6-9]\d{3}-?\d{4}$/;
    return regex.test(telefone.replace(/\s/g, ''));
}

// ─── BUSCA E FILTRO ───
function buscarNoArray(array, termo, campos) {
    if (!termo.trim()) return array;
    
    const termoLower = termo.toLowerCase();
    return array.filter(item => 
        campos.some(campo => 
            String(item[campo]).toLowerCase().includes(termoLower)
        )
    );
}

function filtrarPorCategoria(array, categoria, campoCategoria = 'categoria') {
    if (!categoria) return array;
    return array.filter(item => item[campoCategoria] === categoria);
}

function ordenarArray(array, campo, direcao = 'asc') {
    const copia = [...array];
    return copia.sort((a, b) => {
        const aVal = a[campo];
        const bVal = b[campo];
        
        if (typeof aVal === 'string') {
            return direcao === 'asc' 
                ? aVal.localeCompare(bVal) 
                : bVal.localeCompare(aVal);
        }
        
        return direcao === 'asc' ? aVal - bVal : bVal - aVal;
    });
}

// ─── DETECÇÃO ───
function detectarHtml(texto) {
    return /<[^>]*>/.test(texto);
}

function detectarMarkdown(texto) {
    return /^#+\s|^\*\*|^\-\s|^\[.*\]\(.*\)/.test(texto);
}

function detectarJSON(texto) {
    try {
        JSON.parse(texto);
        return true;
    } catch {
        return false;
    }
}

// ─── CONVERSÃO ───
function htmlParaTexto(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
}

function markdownParaHtml(markdown) {
    if (typeof marked !== 'undefined') {
        return marked.parse(markdown);
    }
    return markdown;
}

function textoParaHtml(texto) {
    return texto
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
        .replace(/\n/g, '<br>');
}

// ─── DEBOUNCE E THROTTLE ───
function debounce(func, delay = 300) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };
}

function throttle(func, limit = 300) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// ─── GERADOR DE ID ───
function gerarId(prefixo = '') {
    return `${prefixo}${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function gerarUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// ─── NOTIFICAÇÕES ───
function mostrarNotificacao(mensagem, tipo = 'info', duracao = 3000) {
    const notif = document.createElement('div');
    notif.className = `notificacao notificacao-${tipo}`;
    notif.textContent = mensagem;
    notif.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 12px 16px;
        border-radius: 8px;
        background-color: ${
            tipo === 'sucesso' ? '#3a9a5a' :
            tipo === 'erro' ? '#d94a4a' :
            tipo === 'aviso' ? '#f5a623' :
            '#4a90d9'
        };
        color: #fff;
        font-size: 13px;
        font-weight: 600;
        z-index: 9999;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notif.remove(), 300);
    }, duracao);
}

// ─── DEEP CLONE ───
function clonarProfundo(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (obj instanceof Array) return obj.map(item => clonarProfundo(item));
    if (obj instanceof Object) {
        const clonado = {};
        for (const chave in obj) {
            if (obj.hasOwnProperty(chave)) {
                clonado[chave] = clonarProfundo(obj[chave]);
            }
        }
        return clonado;
    }
}

// ─── COMPARAÇÃO ───
function compararObjetos(obj1, obj2) {
    return JSON.stringify(obj1) === JSON.stringify(obj2);
}

// ─── ANIMAÇÕES ───
function adicionarAnimacao(elemento, nomeAnimacao, duracao = 300) {
    elemento.style.animation = `${nomeAnimacao} ${duracao}ms ease`;
    setTimeout(() => {
        elemento.style.animation = '';
    }, duracao);
}

// ─── STORAGE LOCAL ───
function salvarLocalStorage(chave, valor) {
    try {
        localStorage.setItem(chave, JSON.stringify(valor));
        return true;
    } catch (erro) {
        console.error('Erro ao salvar no localStorage:', erro);
        return false;
    }
}

function carregarLocalStorage(chave, padrao = null) {
    try {
        const item = localStorage.getItem(chave);
        return item ? JSON.parse(item) : padrao;
    } catch (erro) {
        console.error('Erro ao carregar do localStorage:', erro);
        return padrao;
    }
}

function removerLocalStorage(chave) {
    try {
        localStorage.removeItem(chave);
        return true;
    } catch (erro) {
        console.error('Erro ao remover do localStorage:', erro);
        return false;
    }
}

// ─── LOGGER ───
const Logger = {
    info: (msg, dados = null) => {
        console.log(`ℹ️ [INFO] ${msg}`, dados || '');
    },
    sucesso: (msg, dados = null) => {
        console.log(`✅ [SUCESSO] ${msg}`, dados || '');
    },
    aviso: (msg, dados = null) => {
        console.warn(`⚠️ [AVISO] ${msg}`, dados || '');
    },
    erro: (msg, dados = null) => {
        console.error(`❌ [ERRO] ${msg}`, dados || '');
    },
    debug: (msg, dados = null) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug(`🐛 [DEBUG] ${msg}`, dados || '');
        }
    },
};

export {
    formatarData,
    formatarTamanhoArquivo,
    truncarTexto,
    validarEmail,
    validarURL,
    validarTelefone,
    buscarNoArray,
    filtrarPorCategoria,
    ordenarArray,
    detectarHtml,
    detectarMarkdown,
    detectarJSON,
    htmlParaTexto,
    markdownParaHtml,
    textoParaHtml,
    debounce,
    throttle,
    gerarId,
    gerarUUID,
    mostrarNotificacao,
    clonarProfundo,
    compararObjetos,
    adicionarAnimacao,
    salvarLocalStorage,
    carregarLocalStorage,
    removerLocalStorage,
    Logger,
};
