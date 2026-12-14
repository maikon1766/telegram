/* ============================================
   SK EDITOR PRO — GITHUB.JS
   Integração com GitHub API
============================================ */

let ghUser = null;

// ─── Verificar autenticação GitHub ──────────
async function verificarGitHub() {
  const el = document.getElementById('githubStatus');
  if (!CFG.githubToken) {
    if (el) el.innerHTML = '⚠️ Token não configurado';
    return false;
  }

  try {
    const res = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `token ${CFG.githubToken}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    if (!res.ok) throw new Error('Token inválido');

    ghUser = await res.json();
    if (el) el.innerHTML = `✅ ${ghUser.login}`;
    return true;
  } catch (e) {
    if (el) el.innerHTML = `❌ ${e.message}`;
    return false;
  }
}

// ─── Listar repositórios ─────────────────────
async function githubListRepos() {
  if (!CFG.githubToken) { toast('Configure o GitHub Token', 'warn'); return; }
  const el = document.getElementById('githubResult');

  try {
    const res = await fetch('https://api.github.com/user/repos?sort=updated&per_page=20', {
      headers: { 'Authorization': `token ${CFG.githubToken}` }
    });
    const repos = await res.json();

    if (el) {
      el.innerHTML = repos.map(r => `
                <div style="padding:6px 0;border-bottom:1px solid #222;font-size:12px">
                    <div style="color:#4f8ef7">${r.name}</div>
                    <div style="color:#666;font-size:11px">${r.description || 'Sem descrição'}</div>
                </div>
            `).join('');
    }
  } catch (e) {
    toast('Erro ao listar repos: ' + e.message, 'error');
  }
}

// ─── Push para GitHub ────────────────────────
async function githubPush() {
  if (!CFG.githubToken) { toast('Configure o GitHub Token', 'warn'); return; }
  if (!projetoAtivo) { toast('Selecione um projeto', 'warn'); return; }

  const repoName = projetoAtivo.nome
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

  try {
    // 1. Criar repo se não existir
    await criarOuVerificarRepo(repoName);

    // 2. Fazer push de cada arquivo
    const arquivos = projetoAtivo.arquivos || {};
    for (const [nome, conteudo] of Object.entries(arquivos)) {
      await pushArquivo(repoName, nome, conteudo);
    }

    toast(`Push para ${repoName} concluído!`, 'success');
    logConsole(`GitHub: push para ${repoName} OK`, 'success');
  } catch (e) {
    toast('Erro no push: ' + e.message, 'error');
    logConsole('GitHub push erro: ' + e.message, 'error');
  }
}

// ─── Criar ou verificar repositório ─────────
async function criarOuVerificarRepo(nome) {
  // Verifica se existe
  const check = await fetch(`https://api.github.com/repos/${ghUser.login}/${nome}`, {
    headers: { 'Authorization': `token ${CFG.githubToken}` }
  });

  if (check.ok) return; // já existe

  // Cria
  const res = await fetch('https://api.github.com/user/repos', {
    method: 'POST',
    headers: {
      'Authorization': `token ${CFG.githubToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: nome,
      description: `Projeto criado pelo SK Editor Pro`,
      private: false,
      auto_init: true
    })
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message);
  }

  // Aguarda criação
  await new Promise(r => setTimeout(r, 1500));
}

// ─── Push de arquivo individual ─────────────
async function pushArquivo(repo, caminho, conteudo) {
  const url = `https://api.github.com/repos/${ghUser.login}/${repo}/contents/${caminho}`;

  // Busca SHA atual (para update)
  let sha = null;
  const get = await fetch(url, {
    headers: { 'Authorization': `token ${CFG.githubToken}` }
  });
  if (get.ok) {
    const data = await get.json();
    sha = data.sha;
  }

  const body = {
    message: `SK Editor: atualiza ${caminho}`,
    content: btoa(unescape(encodeURIComponent(conteudo))),
    ...(sha ? { sha } : {})
  };

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      'Authorization': `token ${CFG.githubToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message);
  }
}

// ─── Pull do GitHub ──────────────────────────
async function githubPull() {
  if (!CFG.githubToken) { toast('Configure o GitHub Token', 'warn'); return; }
  if (!projetoAtivo) { toast('Selecione um projeto', 'warn'); return; }

  const repoName = projetoAtivo.nome
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

  try {
    const res = await fetch(
      `https://api.github.com/repos/${ghUser.login}/${repoName}/contents`,
      { headers: { 'Authorization': `token ${CFG.githubToken}` } }
    );

    if (!res.ok) throw new Error('Repositório não encontrado');

    const arquivos = await res.json();
    const novosArquivos = {};

    for (const arq of arquivos) {
      if (arq.type === 'file') {
        const fileRes = await fetch(arq.download_url);
        novosArquivos[arq.name] = await fileRes.text();
      }
    }

    projetoAtivo.arquivos = novosArquivos;
    await salvarProjeto(projetoAtivo.id, novosArquivos);
    renderizarTabs();
    toast('Pull concluído!', 'success');
  } catch (e) {
    toast('Erro no pull: ' + e.message, 'error');
  }
}
