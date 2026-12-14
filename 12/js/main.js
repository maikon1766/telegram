/**
 * Script principal - Orquestração da aplicação
 */

// ─── ESTADO GLOBAL ───
let estadoApp = {
    texto: '',
    resultado: '',
    textoEditado: '',
    acaoAtiva: 'resumir',
    vozAtiva: false,
    falando: false,
    gravando: false,
    selectedTemplate: null,
    selectedEmentaIds: new Set(),
    promptExtra: '',
    painelAtivo: 'entrada',
};

// ─── INICIALIZAÇÃO ───
document.addEventListener('DOMContentLoaded', async () => {
    await initDB();
    await carregarConfig();
    renderizarModos();
    setupEventListeners();
    
    console.log('✅ Aplicação iniciada');
});

// ─── CARREGAR CONFIGURAÇÃO ───
async function carregarConfig() {
    const config = await getConfig();
    estadoApp.vozAtiva = config.vozAtiva || false;
    atualizarBotoesVoz();
}

// ─── RENDERIZAR MODOS ───
function renderizarModos() {
    const modosRow = document.getElementById('modosRow');
    const outrasGrid = document.getElementById('outrasGrid');
    
    modosRow.innerHTML = MODOS.map(m => `
        <button class="modo-btn ${estadoApp.acaoAtiva === m.id ? 'active' : ''}" 
                data-acao="${m.id}" title="${m.label}">
            <span>${m.icon}</span>
            <span>${m.label}</span>
        </button>
    `).join('');
    
    outrasGrid.innerHTML = OUTRAS.map(a => `
        <button class="outra-btn ${estadoApp.acaoAtiva === a.id ? 'active' : ''}" 
                data-acao="${a.id}" title="${a.label}">
            <span>${a.icon}</span>
            <span>${a.label}</span>
        </button>
    `).join('');
    
    // Event listeners
    document.querySelectorAll('[data-acao]').forEach(btn => {
        btn.addEventListener('click', () => {
            estadoApp.acaoAtiva = btn.dataset.acao;
            renderizarModos();
            processar(btn.dataset.acao);
        });
    });
}

// ─── SETUP EVENT LISTENERS ───
function setupEventListeners() {
    // Input
    document.getElementById('inputText').addEventListener('input', (e) => {
        estadoApp.texto = e.target.value;
        atualizarCharCount();
    });
    
    document.getElementById('promptExtra').addEventListener('input', (e) => {
        estadoApp.promptExtra = e.target.value;
    });
    
    // Abas
    document.querySelectorAll('.panel-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const panel = tab.dataset.panel;
            estadoApp.painelAtivo = panel;
            mudarPainel(panel);
        });
    });
    
    // Botões principais
    document.getElementById('clearBtn').addEventListener('click', () => {
        if (confirm('Limpar todo o texto?')) {
            estadoApp.texto = '';
            document.getElementById('inputText').value = '';
            atualizarCharCount();
        }
    });
    
    document.getElementById('importBtn').addEventListener('click', abrirSeletorArquivo);
    document.getElementById('ocrBtn').addEventListener('click', abrirSeletorOCR);
    document.getElementById('audioBtn').addEventListener('click', abrirSeletorAudio);
    
    // Ditar
    document.getElementById('dictateBtn').addEventListener('mousedown', iniciarDitado);
    document.getElementById('dictateBtn').addEventListener('mouseup', pararDitado);
    document.getElementById('bottomDictateBtn').addEventListener('mousedown', iniciarDitado);
    document.getElementById('bottomDictateBtn').addEventListener('mouseup', pararDitado);
    
    // Voz
    document.getElementById('vozToggle').addEventListener('click', toggleVoz);
    document.getElementById('vozResultBtn').addEventListener('click', toggleVoz);
    document.getElementById('bottomVozBtn').addEventListener('click', toggleVoz);
    document.getElementById('playVozBtn').addEventListener('click', falarResultado);
    
    // Resultado
    document.getElementById('copyBtn').addEventListener('click', copiarResultado);
    document.getElementById('exportTxtBtn').addEventListener('click', () => 
        exportarTXT(estadoApp.textoEditado || estadoApp.resultado, 'resultado')
    );
    document.getElementById('exportWordBtn').addEventListener('click', () => 
        exportarWord(estadoApp.textoEditado || estadoApp.resultado, 'resultado')
    );
    document.getElementById('exportMarkdownBtn').addEventListener('click', () => 
        exportarMarkdown(estadoApp.textoEditado || estadoApp.resultado, 'resultado')
    );
    
    // Chat refinamento
    document.getElementById('chatSendBtn').addEventListener('click', enviarComandoChat);
    
    // Voltar
    document.getElementById('voltarBtn').addEventListener('click', () => mudarPainel('entrada'));
    document.getElementById('irEntradaBtn').addEventListener('click', () => mudarPainel('entrada'));
}

// ─── MUDAR PAINEL ───
function mudarPainel(panel) {
    document.querySelectorAll('.panel-content').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
    
    document.querySelector(`[data-panel="${panel}"]`).classList.add('active');
    document.querySelector(`.panel-tab[data-panel="${panel}"]`).classList.add('active');
    
    estadoApp.painelAtivo = panel;
}

// ─── ATUALIZAR CHAR COUNT ───
function atualizarCharCount() {
    const count = estadoApp.texto.length;
    const el = document.getElementById('charCount');
    el.textContent = count > 0 ? `${count.toLocaleString('pt-BR')} caracteres` : '';
}

// ─── PROCESSAR ───
async function processar(acao) {
    if (!estadoApp.texto.trim() && !estadoApp.promptExtra.trim()) {
        alert('Cole ou dicte algum texto primeiro.');
        return;
    }
    
    const loadingEl = document.getElementById('loadingSpinner');
    loadingEl.style.display = 'inline';
    
    try {
        const prompt = buildPrompt(acao);
        const result = await enviarParaIA(SYSTEM_JURIDICO, prompt);
        
        if (result.erro) {
            alert(`Erro: ${result.erro}`);
        } else {
            estadoApp.resultado = result.texto;
            estadoApp.textoEditado = result.texto;
            mostrarResultado();
            
            // Adicionar ao histórico
            await addHistorico({
                tipo: acao,
                entrada: estadoApp.texto.slice(0, 200),
                saida: result.texto,
                provedor: result.provedor,
            });
            
            // Falar se ativado
            if (estadoApp.vozAtiva) {
                await falarResultado(result.texto);
            }
        }
    } catch (erro) {
        alert(`Erro: ${erro.message}`);
    } finally {
        loadingEl.style.display = 'none';
    }
}

// ─── BUILD PROMPT ───
function buildPrompt(acao) {
    let base = estadoApp.promptExtra.trim()
        ? `${estadoApp.promptExtra.trim()}\n\nTexto a processar:\n${estadoApp.texto}`
        : PROMPTS[acao].replace('{texto}', estadoApp.texto);
    
    return base;
}

// ─── MOSTRAR RESULTADO ───
function mostrarResultado() {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
        <div class="result-text">${estadoApp.resultado}</div>
        <div class="chat-area" id="chatArea">
            <label class="chat-label">Refinar resultado:</label>
            <div class="chat-row">
                <textarea id="chatInput" class="chat-input" placeholder='Ex: "Encurte", "Adicione fundamentação"...' rows="2"></textarea>
                <button class="chat-send" id="chatSendBtn">📤</button>
            </div>
        </div>
        <button class="editar-btn" id="editarBtn">⛶ Editar em tela cheia</button>
    `;
    
    document.getElementById('chatSendBtn').addEventListener('click', enviarComandoChat);
    document.getElementById('editarBtn').addEventListener('click', abrirEditorTelaCheiaModal);
    
    mudarPainel('resultado');
}

// ─── COPIAR RESULTADO ───
async function copiarResultado() {
    const sucesso = await copiarParaClipboard(estadoApp.textoEditado || estadoApp.resultado);
    if (sucesso) {
        const btn = document.getElementById('copyBtn');
        const original = btn.textContent;
        btn.textContent = '✓';
        setTimeout(() => { btn.textContent = original; }, 2000);
    }
}

// ─── FALAR RESULTADO ───
async function falarResultado() {
    if (estadoApp.falando) {
        pararVoz();
        estadoApp.falando = false;
    } else {
        estadoApp.falando = true;
        await falarResultado(estadoApp.resultado || estadoApp.textoEditado);
    }
}

// ─── TOGGLE VOZ ───
async function toggleVoz() {
    estadoApp.vozAtiva = !estadoApp.vozAtiva;
    await saveConfig({ vozAtiva: estadoApp.vozAtiva });
    atualizarBotoesVoz();
}

function atualizarBotoesVoz() {
    const btns = document.querySelectorAll('[id*="Voz"]');
    btns.forEach(btn => {
        if (estadoApp.vozAtiva) {
            btn.classList.add('active');
            btn.textContent = btn.id.includes('Toggle') ? '🔊' : (btn.id.includes('Result') ? '🔊 ON' : '🔊 ON');
        } else {
            btn.classList.remove('active');
            btn.textContent = btn.id.includes('Toggle') ? '🔊' : (btn.id.includes('Result') ? '🔊 OFF' : '🔊 OFF');
        }
    });
}

// ─── SELETORES DE ARQUIVO ───
async function abrirSeletorArquivo() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.docx,.doc,.txt,.rtf';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const result = await importarArquivo(file);
                estadoApp.texto = result.conteudo;
                document.getElementById('inputText').value = estadoApp.texto;
                atualizarCharCount();
                alert(`✅ ${result.nome} importado!\n${result.metodo}\n${(result.conteudo.length / 1024).toFixed(0)} KB`);
            } catch (erro) {
                alert(`Erro: ${erro.message}`);
            }
        }
    };
    input.click();
}

async function abrirSeletorOCR() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            const result = await processarImagemOCR(file);
            if (result.sucesso) {
                alert(`✅ OCR concluído!\n${result.conteudo.length} caracteres extraídos`);
            }
        }
    };
    input.click();
}

async function abrirSeletorAudio() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*,video/*';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            await transcreverAudio(file);
        }
    };
    input.click();
}

// ─── CHAT REFINAMENTO ───
async function enviarComandoChat() {
    const chatInput = document.getElementById('chatInput');
    const comando = chatInput.value.trim();
    
    if (!comando || !estadoApp.resultado) return;
    
    const loadingEl = document.getElementById('loadingSpinner');
    loadingEl.style.display = 'inline';
    
    try {
        const prompt = `Texto jurídico:\n\n${estadoApp.textoEditado || estadoApp.resultado}\n\n─────────\n\nComando: "${comando}"\n\nApresente o resultado completo.`;
        const result = await enviarParaIA(SYSTEM_JURIDICO, prompt);
        
        if (result.erro) {
            alert(`Erro: ${result.erro}`);
        } else {
            estadoApp.resultado = result.texto;
            estadoApp.textoEditado = result.texto;
            mostrarResultado();
            chatInput.value = '';
        }
    } catch (erro) {
        alert(`Erro: ${erro.message}`);
    } finally {
        loadingEl.style.display = 'none';
    }
}

// ─── EDITOR TELA CHEIA ───
function abrirEditorTelaCheiaModal() {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h2 class="modal-title">Editar Resultado</h2>
                <button class="close-btn">✕</button>
            </div>
            <textarea id="editorFullscreenText" class="editorInput" style="flex: 1; margin: 12px; border-radius: 10px; border: 1px solid var(--color-border); padding: 14px; color: var(--color-text); font-size: 14px; line-height: 22px; font-family: var(--font-primary); resize: none;">${estadoApp.textoEditado || estadoApp.resultado}</textarea>
            <div class="modal-footer">
                <button class="cancelBtn" style="flex: 1; padding: 13px; border-radius: 10px; border: 1px solid var(--color-border); background-color: transparent; color: var(--color-text-muted); font-size: 14px; font-weight: 600; cursor: pointer;">Fechar</button>
                <button class="saveBtn" style="flex: 2; padding: 13px; border-radius: 10px; background-color: var(--color-primary); color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; border: none; margin-left: 10px;">✓ Salvar edição</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    const textarea = modal.querySelector('#editorFullscreenText');
    modal.querySelector('.close-btn').addEventListener('click', () => modal.remove());
    modal.querySelector('.cancelBtn').addEventListener('click', () => modal.remove());
    modal.querySelector('.saveBtn').addEventListener('click', () => {
        estadoApp.textoEditado = textarea.value;
        estadoApp.resultado = textarea.value;
        mostrarResultado();
        modal.remove();
    });
}

// ─── INICIAR DITADO ───
async function iniciarDitado() {
    const sucesso = await iniciarDitado();
    if (sucesso) {
        document.getElementById('dictateBtn').classList.add('recording');
        document.getElementById('bottomDictateBtn').classList.add('recording');
    }
}

function pararDitado() {
    pararDitado();
    document.getElementById('dictateBtn').classList.remove('recording');
    document.getElementById('bottomDictateBtn').classList.remove('recording');
}

