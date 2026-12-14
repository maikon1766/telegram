/* ============================================
   SK EDITOR PRO — CONFIG.JS
   Gerencia configurações e credenciais
   Salvo no IndexedDB (local, seguro)
============================================ */

const CONFIG_KEY = 'sk_editor_config';

// Configuração em memória
let CFG = {
  supabaseUrl: '',
  supabaseKey: '',
  githubToken: '',
  iaKey: '',
  iaProvider: 'groq' // groq | gemini | openai
};

// ─── Salvar configuração ─────────────────────
function salvarConfig() {
  const url = document.getElementById('cfgSupabaseUrl').value.trim();
  const key = document.getElementById('cfgSupabaseKey').value.trim();
  const gh = document.getElementById('cfgGithubToken').value.trim();
  const ia = document.getElementById('cfgIaKey').value.trim();
  const res = document.getElementById('configResult');

  if (!url || !key) {
    res.innerHTML = '<span style="color:#f44336">⚠️ URL e Key do Supabase são obrigatórios</span>';
    return;
  }

  CFG.supabaseUrl = url;
  CFG.supabaseKey = key;
  CFG.githubToken = gh;
  CFG.iaKey = ia;

  // Detecta provider da IA pela chave
  if (ia.startsWith('gsk_')) CFG.iaProvider = 'groq';
  else if (ia.startsWith('AIza')) CFG.iaProvider = 'gemini';
  else if (ia.startsWith('sk-')) CFG.iaProvider = 'openai';

  localStorage.setItem(CONFIG_KEY, JSON.stringify(CFG));

  res.innerHTML = '<span style="color:#4caf50">✅ Salvando e conectando...</span>';

  // Inicializa o app
  setTimeout(() => inicializarApp(), 800);
}

// ─── Carregar configuração ───────────────────
function carregarConfig() {
  const saved = localStorage.getItem(CONFIG_KEY);
  if (saved) {
    try {
      CFG = { ...CFG, ...JSON.parse(saved) };
      return true;
    } catch (e) {
      return false;
    }
  }
  return false;
}

// ─── Abrir modal de configurações ───────────
function abrirConfiguracoes() {
  // Preenche os campos com valores atuais
  document.getElementById('cfgSupabaseUrl').value = CFG.supabaseUrl || '';
  document.getElementById('cfgSupabaseKey').value = CFG.supabaseKey || '';
  document.getElementById('cfgGithubToken').value = CFG.githubToken || '';
  document.getElementById('cfgIaKey').value = CFG.iaKey || '';
  document.getElementById('configResult').innerHTML = '';
  document.getElementById('modalConfig').classList.add('active');
}

// ─── Verificar se está configurado ──────────
function estaConfigurado() {
  return !!(CFG.supabaseUrl && CFG.supabaseKey);
}

// ─── Limpar configuração ─────────────────────
function limparConfig() {
  localStorage.removeItem(CONFIG_KEY);
  CFG = { supabaseUrl: '', supabaseKey: '', githubToken: '', iaKey: '', iaProvider: 'groq' };
}
