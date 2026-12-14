/* ============================================
   SK EDITOR PRO — APP.JS
   Inicialização e utilitários globais
============================================ */

// ─── Inicializar aplicação ───────────────────
async function inicializarApp() {
  // Fecha modal de config
  document.getElementById('modalConfig').classList.remove('active');
  document.getElementById('app').style.display = 'flex';

  // Inicializa editor
  inicializarEditor();

  // Verifica conexão Supabase
  const badge = document.getElementById('statusBadge');
  badge.className = 'badge syncing';

  const conexao = await testarConexao();

  if (conexao.ok) {
    badge.className = 'badge online';
    logConsole('✅ Supabase conectado!', 'success');
    toast('Conectado ao banco!', 'success');
  } else if (conexao.semTabela) {
    badge.className = 'badge offline';
    logConsole('⚠️ Tabela não encontrada. Vá em 🗄️ → Criar Tabelas', 'warn');
    toast('Crie as tabelas primeiro!', 'warn');
    // Abre sidebar banco automaticamente
    switchSidebar('banco', document.querySelectorAll('.stab')[2]);
    await criarTabelasProjetos();
  } else {
    badge.className = 'badge offline';
    logConsole('❌ Erro Supabase: ' + conexao.erro, 'error');
    toast('Erro na conexão', 'error');
  }

  // Verifica GitHub
  if (CFG.githubToken) {
    await verificarGitHub();
  } else {
    const el = document.getElementById('githubStatus');
    if (el) el.innerHTML = '⚠️ Token não configurado';
  }

  // Verifica banco
  const bancoEl = document.getElementById('bancoStatus');
  if (bancoEl) {
    bancoEl.innerHTML = conexao.ok
      ? '✅ Supabase conectado'
      : '❌ Verificar configuração';
  }

  // Carrega lista de projetos
  await renderizarListaProjetos();

  logConsole('SK Editor Pro iniciado!', 'info');
}

// ─── Extrai código de resposta da IA ─────────
function extrairCodigo(texto) {
  // Tenta extrair bloco de código markdown
  const match = texto.match(/```(?:\w+)?\n?([\s\S]*?)```/);
  if (match) return match[1].trim();

  // Se não tem markdown, verifica se parece código
  if (
    texto.includes('<html') ||
    texto.includes('function ') ||
    texto.includes('const ') ||
    texto.includes('def ') ||
    texto.includes('{') ||
    texto.includes('body {')
  ) {
    return texto.trim();
  }

  return null;
}

// ─── Toast notifications ─────────────────────
function toast(msg, tipo = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const div = document.createElement('div');
  div.className = `toast ${tipo}`;
  div.textContent = msg;
  container.appendChild(div);

  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transform = 'translateX(100%)';
    div.style.transition = 'all 0.3s';
    setTimeout(() => div.remove(), 300);
  }, 3000);
}

// ─── Inicialização ao carregar página ────────
window.addEventListener('DOMContentLoaded', () => {
  const configurado = carregarConfig();

  if (configurado && estaConfigurado()) {
    // Já tem config salva, inicia direto
    inicializarApp();
  } else {
    // Mostra modal de configuração
    document.getElementById('modalConfig').classList.add('active');
  }
});

// ─── Atalhos de teclado globais ──────────────
document.addEventListener('keydown', e => {
  // Ctrl+Shift+P = novo projeto
  if (e.ctrlKey && e.shiftKey && e.key === 'P') {
    e.preventDefault();
    novoProjeto();
  }

  // Ctrl+Shift+I = toggle IA
  if (e.ctrlKey && e.shiftKey && e.key === 'I') {
    e.preventDefault();
    toggleIA();
  }

  // F5 = executar
  if (e.key === 'F5') {
    e.preventDefault();
    executarCodigo();
  }

  // Escape = fechar modal
  if (e.key === 'Escape') {
    document.getElementById('modalConfig').classList.remove('active');
  }
});
