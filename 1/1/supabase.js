/* ============================================
   SK EDITOR PRO — SUPABASE.JS
   Toda a comunicação com o banco de dados
============================================ */

// ─── Requisição base para o Supabase ────────
async function sbFetch(path, method = 'GET', body = null) {
  if (!CFG.supabaseUrl || !CFG.supabaseKey) {
    throw new Error('Supabase não configurado');
  }

  const opts = {
    method,
    headers: {
      'apikey': CFG.supabaseKey,
      'Authorization': `Bearer ${CFG.supabaseKey}`,
      'Content-Type': 'application/json',
      'Prefer': method === 'POST' ? 'return=representation' : ''
    }
  };

  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${CFG.supabaseUrl}/rest/v1/${path}`, opts);

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ─── Testar conexão ──────────────────────────
async function testarConexao() {
  try {
    await sbFetch('projetos?limit=1');
    return { ok: true };
  } catch (e) {
    // Tabela pode não existir ainda
    if (e.message.includes('relation') || e.message.includes('does not exist')) {
      return { ok: false, semTabela: true };
    }
    return { ok: false, erro: e.message };
  }
}

// ─── Criar tabela projetos ───────────────────
async function criarTabelasProjetos() {
  const el = document.getElementById('bancoResult');
  if (el) el.innerHTML = '<span style="color:#ffb300">⏳ Criando tabelas...</span>';

  // O Supabase REST não executa SQL direto
  // Precisamos usar o endpoint de RPC ou orientar o usuário
  // Vamos tentar inserir e ver se a tabela existe

  try {
    await sbFetch('projetos?limit=1');
    if (el) el.innerHTML = '<span style="color:#4caf50">✅ Tabela já existe!</span>';
    toast('Tabela projetos já existe!', 'success');
    return true;
  } catch (e) {
    if (el) el.innerHTML = `
            <div style="color:#f44336;font-size:12px;margin-top:8px">
                ⚠️ Tabela não encontrada.<br><br>
                Execute no SQL Editor do Supabase:<br><br>
                <code style="background:#111;padding:8px;display:block;border-radius:4px;font-size:11px;margin-top:4px">
CREATE TABLE IF NOT EXISTS projetos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL,
  arquivos jsonb DEFAULT '{}',
  linguagem text DEFAULT 'html',
  criado_em timestamptz DEFAULT now(),
  atualizado_em timestamptz DEFAULT now()
);
ALTER TABLE projetos DISABLE ROW LEVEL SECURITY;
                </code>
            </div>`;
    return false;
  }
}

// ─── Listar projetos ─────────────────────────
async function listarProjetos() {
  try {
    const data = await sbFetch('projetos?select=id,nome,linguagem,atualizado_em&order=atualizado_em.desc');
    return data || [];
  } catch (e) {
    logConsole('Erro ao listar projetos: ' + e.message, 'error');
    return [];
  }
}

// ─── Buscar projeto por ID ───────────────────
async function buscarProjeto(id) {
  try {
    const data = await sbFetch(`projetos?id=eq.${id}&select=*`);
    return data && data[0] ? data[0] : null;
  } catch (e) {
    logConsole('Erro ao buscar projeto: ' + e.message, 'error');
    return null;
  }
}

// ─── Criar projeto ───────────────────────────
async function criarProjeto(nome, linguagem = 'html') {
  const arquivoInicial = gerarArquivoInicial(linguagem);
  try {
    const data = await sbFetch('projetos', 'POST', {
      nome,
      linguagem,
      arquivos: arquivoInicial,
      atualizado_em: new Date().toISOString()
    });
    return data && data[0] ? data[0] : null;
  } catch (e) {
    logConsole('Erro ao criar projeto: ' + e.message, 'error');
    return null;
  }
}

// ─── Salvar projeto ──────────────────────────
async function salvarProjeto(id, arquivos) {
  try {
    await sbFetch(`projetos?id=eq.${id}`, 'PATCH', {
      arquivos,
      atualizado_em: new Date().toISOString()
    });
    return true;
  } catch (e) {
    logConsole('Erro ao salvar projeto: ' + e.message, 'error');
    return false;
  }
}

// ─── Deletar projeto ─────────────────────────
async function deletarProjeto(id) {
  try {
    await sbFetch(`projetos?id=eq.${id}`, 'DELETE');
    return true;
  } catch (e) {
    logConsole('Erro ao deletar projeto: ' + e.message, 'error');
    return false;
  }
}

// ─── Sincronizar (forçar reload) ─────────────
async function sincronizarProjetos() {
  toast('Sincronizando...', 'info');
  await renderizarListaProjetos();
  toast('Sincronizado!', 'success');
}

// ─── Exportar backup ─────────────────────────
async function exportarBackup() {
  try {
    const data = await sbFetch('projetos?select=*');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sk_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast('Backup exportado!', 'success');
  } catch (e) {
    toast('Erro no backup: ' + e.message, 'error');
  }
}

// ─── Gerar arquivo inicial por linguagem ────
function gerarArquivoInicial(linguagem) {
  const templates = {
    html: {
      'index.html': `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Meu Projeto</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <h1>Olá, Mundo!</h1>
    <script src="script.js"><\/script>
</body>
</html>`,
      'style.css': `body {
    font-family: sans-serif;
    margin: 40px;
    background: #f5f5f5;
}

h1 {
    color: #333;
}`,
      'script.js': `console.log('Projeto iniciado!');`
    },
    js: {
      'index.js': `// Projeto JavaScript
console.log('Olá, Mundo!');

function main() {
    // Seu código aqui
}

main();`
    },
    python: {
      'main.py': `# Projeto Python
print("Olá, Mundo!")

def main():
    # Seu código aqui
    pass

if __name__ == "__main__":
    main()`
    },
    css: {
      'style.css': `/* Projeto CSS */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: sans-serif;
}`
    }
  };

  return templates[linguagem] || templates.html;
}