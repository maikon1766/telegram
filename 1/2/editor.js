/* ============================================
   SK EDITOR PRO — EDITOR.JS
   Lógica do editor de código
============================================ */

let projetoAtivo = null;
let arquivoAtivo = null;
let abas = [];
let autoSaveTimer = null;
let previewAberto = false;

// ─── Inicializar editor ──────────────────────
function inicializarEditor() {
  const editor = document.getElementById('codeEditor');

  // Tab = 2 espaços
  editor.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 2;
    }

    // Ctrl+S = salvar
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      salvarArquivo();
    }
  });

  // Atualiza números de linha
  editor.addEventListener('input', () => {
    atualizarLinhas();
    sincronizarScroll();
    agendarAutoSave();
  });

  editor.addEventListener('scroll', sincronizarScroll);
}

// ─── Atualizar números de linha ──────────────
function atualizarLinhas() {
  const editor = document.getElementById('codeEditor');
  const linhas = document.getElementById('lineNumbers');
  const total = editor.value.split('\n').length;
  linhas.textContent = Array.from({ length: total }, (_, i) => i + 1).join('\n');
}

// ─── Sincronizar scroll ──────────────────────
function sincronizarScroll() {
  const editor = document.getElementById('codeEditor');
  const linhas = document.getElementById('lineNumbers');
  linhas.scrollTop = editor.scrollTop;
}

// ─── Abrir projeto ───────────────────────────
async function abrirProjeto(id) {
  const proj = await buscarProjeto(id);
  if (!proj) { toast('Projeto não encontrado', 'error'); return; }

  projetoAtivo = proj;
  abas = Object.keys(proj.arquivos || {});

  if (abas.length > 0) {
    abrirArquivo(abas[0]);
  }

  renderizarTabs();
  renderizarListaProjetos();
  logConsole(`Projeto "${proj.nome}" aberto`, 'info');
}

// ─── Abrir arquivo ───────────────────────────
function abrirArquivo(nome) {
  if (!projetoAtivo) return;

  // Salva o arquivo atual antes de trocar
  if (arquivoAtivo) {
    projetoAtivo.arquivos[arquivoAtivo] = document.getElementById('codeEditor').value;
  }

  arquivoAtivo = nome;
  const conteudo = projetoAtivo.arquivos[nome] || '';
  document.getElementById('codeEditor').value = conteudo;
  atualizarLinhas();
  renderizarTabs();
}

// ─── Renderizar abas ─────────────────────────
function renderizarTabs() {
  const container = document.getElementById('editorTabs');
  if (!projetoAtivo) { container.innerHTML = ''; return; }

  container.innerHTML = Object.keys(projetoAtivo.arquivos || {}).map(nome => `
        <button
            class="editor-tab ${nome === arquivoAtivo ? 'active' : ''}"
            onclick="abrirArquivo('${nome}')"
        >
            ${getIconeArquivo(nome)} ${nome}
            <span class="tab-close" onclick="fecharArquivo(event, '${nome}')">✕</span>
        </button>
    `).join('');
}

// ─── Ícone por extensão ──────────────────────
function getIconeArquivo(nome) {
  const ext = nome.split('.').pop().toLowerCase();
  const icons = {
    html: '🌐', css: '🎨', js: '⚡', jsx: '⚛️',
    ts: '🔷', tsx: '🔷', py: '🐍', json: '📋',
    md: '📝', txt: '📄', sql: '🗄️'
  };
  return icons[ext] || '📄';
}

// ─── Fechar arquivo (aba) ────────────────────
function fecharArquivo(e, nome) {
  e.stopPropagation();
  if (!projetoAtivo) return;

  delete projetoAtivo.arquivos[nome];

  if (arquivoAtivo === nome) {
    const restantes = Object.keys(projetoAtivo.arquivos);
    arquivoAtivo = restantes.length > 0 ? restantes[0] : null;
    if (arquivoAtivo) {
      document.getElementById('codeEditor').value = projetoAtivo.arquivos[arquivoAtivo];
    } else {
      document.getElementById('codeEditor').value = '';
    }
    atualizarLinhas();
  }

  renderizarTabs();
}

// ─── Novo arquivo ────────────────────────────
function novoArquivo() {
  if (!projetoAtivo) {
    toast('Crie ou selecione um projeto primeiro', 'warn');
    return;
  }

  const nome = prompt('Nome do arquivo (ex: index.html, style.css, app.js):');
  if (!nome || !nome.trim()) return;

  const nomeLimpo = nome.trim();
  projetoAtivo.arquivos[nomeLimpo] = '';
  abrirArquivo(nomeLimpo);
  renderizarTabs();
}

// ─── Salvar arquivo ──────────────────────────
async function salvarArquivo() {
  if (!projetoAtivo || !arquivoAtivo) {
    toast('Nenhum arquivo aberto', 'warn');
    return;
  }

  // Atualiza conteúdo atual
  projetoAtivo.arquivos[arquivoAtivo] = document.getElementById('codeEditor').value;

  // Atualiza badge
  const badge = document.getElementById('statusBadge');
  badge.className = 'badge syncing';

  const ok = await salvarProjeto(projetoAtivo.id, projetoAtivo.arquivos);

  if (ok) {
    badge.className = 'badge online';
    toast('Salvo!', 'success');
    logConsole(`${arquivoAtivo} salvo no banco`, 'success');
  } else {
    badge.className = 'badge offline';
    toast('Erro ao salvar', 'error');
  }
}

// ─── Auto save ───────────────────────────────
function agendarAutoSave() {
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    if (projetoAtivo && arquivoAtivo) {
      projetoAtivo.arquivos[arquivoAtivo] = document.getElementById('codeEditor').value;
      salvarProjeto(projetoAtivo.id, projetoAtivo.arquivos);
    }
  }, 3000); // salva 3s após parar de digitar
}

// ─── Novo projeto ────────────────────────────
async function novoProjeto() {
  const nome = prompt('Nome do projeto:');
  if (!nome || !nome.trim()) return;

  const linguagem = prompt('Linguagem (html/js/python/css):', 'html') || 'html';

  toast('Criando projeto...', 'info');
  const proj = await criarProjeto(nome.trim(), linguagem.toLowerCase());

  if (proj) {
    toast(`Projeto "${proj.nome}" criado!`, 'success');
    await abrirProjeto(proj.id);
    await renderizarListaProjetos();
  } else {
    toast('Erro ao criar projeto', 'error');
  }
}

// ─── Renderizar lista de projetos ────────────
async function renderizarListaProjetos() {
  const lista = document.getElementById('listaProjetos');
  if (!lista) return;

  lista.innerHTML = '<div style="padding:12px;color:#666;font-size:12px">Carregando...</div>';

  const projetos = await listarProjetos();

  if (!projetos.length) {
    lista.innerHTML = '<div style="padding:12px;color:#666;font-size:12px">Nenhum projeto ainda.<br>Clique em + para criar.</div>';
    return;
  }

  lista.innerHTML = projetos.map(p => `
        <div
            class="projeto-item ${projetoAtivo && projetoAtivo.id === p.id ? 'active' : ''}"
            onclick="abrirProjeto('${p.id}')"
        >
            <span class="proj-name">${getIconeArquivo(p.linguagem + '.x')} ${p.nome}</span>
            <button class="proj-del" onclick="confirmarDeletar(event, '${p.id}', '${p.nome}')">🗑</button>
        </div>
    `).join('');
}

// ─── Confirmar deletar ───────────────────────
async function confirmarDeletar(e, id, nome) {
  e.stopPropagation();
  if (!confirm(`Deletar "${nome}"? Esta ação não pode ser desfeita.`)) return;

  const ok = await deletarProjeto(id);
  if (ok) {
    if (projetoAtivo && projetoAtivo.id === id) {
      projetoAtivo = null;
      arquivoAtivo = null;
      document.getElementById('codeEditor').value = '';
      document.getElementById('editorTabs').innerHTML = '';
      atualizarLinhas();
    }
    toast(`Projeto "${nome}" deletado`, 'info');
    await renderizarListaProjetos();
  }
}

// ─── Executar código ─────────────────────────
function executarCodigo() {
  if (!projetoAtivo) { toast('Nenhum projeto aberto', 'warn'); return; }

  const arquivos = projetoAtivo.arquivos || {};
  const html = arquivos['index.html'] || arquivos[Object.keys(arquivos).find(k => k.endsWith('.html'))] || '';
  const css = arquivos['style.css'] || arquivos[Object.keys(arquivos).find(k => k.endsWith('.css'))] || '';
  const js = arquivos['script.js'] || arquivos['app.js'] || arquivos[Object.keys(arquivos).find(k => k.endsWith('.js'))] || '';

  let conteudo = html;

  // Injeta CSS se não está no HTML
  if (css && !html.includes('<link')) {
    conteudo = conteudo.replace('</head>', `<style>${css}</style></head>`);
  }

  // Injeta JS se não está no HTML
  if (js && !html.includes('<script')) {
    conteudo = conteudo.replace('</body>', `<script>${js}<\/script></body>`);
  }

  // Se não tem HTML, cria um wrapper
  if (!html && (css || js)) {
    conteudo = `<!DOCTYPE html><html><head><style>${css}</style></head><body><script>${js}<\/script></body></html>`;
  }

  const frame = document.getElementById('previewFrame');
  const wrap = document.getElementById('previewWrap');

  wrap.classList.add('active');
  previewAberto = true;

  frame.srcdoc = conteudo;
  logConsole('Preview executado', 'info');
}

// ─── Toggle preview ──────────────────────────
function togglePreview() {
  const wrap = document.getElementById('previewWrap');
  previewAberto = !previewAberto;
  wrap.classList.toggle('active', previewAberto);
}

// ─── Switch sidebar ──────────────────────────
function switchSidebar(panel, btn) {
  document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.stab').forEach(b => b.classList.remove('active'));
  document.getElementById(`sidebar-${panel}`).classList.add('active');
  btn.classList.add('active');
}

// ─── Switch console ──────────────────────────
function switchConsole(panel, btn) {
  document.querySelectorAll('.console-content').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.ctab').forEach(b => b.classList.remove('active'));
  document.getElementById(panel).classList.add('active');
  btn.classList.add('active');
}

// ─── Log no console ──────────────────────────
function logConsole(msg, tipo = 'log') {
  const el = document.getElementById('console');
  if (!el) return;
  const div = document.createElement('div');
  div.className = `console-line console-${tipo}`;
  div.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}
