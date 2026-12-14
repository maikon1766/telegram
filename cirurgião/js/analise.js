// ═══════════════════════════════════════
// ESTADO GLOBAL
// ═══════════════════════════════════════
var codigoOriginal = "";
var nomArquivo = "";
var arquivosZip = [];
var memoriaArquivos = JSON.parse(localStorage.getItem("cirurgiao_memoria") || "[]");
var historicoIA = JSON.parse(localStorage.getItem("cirurgiao_historico") || "[]");
var notasTriagem = JSON.parse(localStorage.getItem("cirurgiao_notas") || "[]");
var chavesCadastradas = JSON.parse(localStorage.getItem("cirurgiao_chaves") || "[]");
var ultimaRespostaIA = "";
var ultimaPerguntaIA = "";
var ultimoProvedorIA = "";
var blocosTodos = [];
var arquivoModalAtual = "";

// ═══════════════════════════════════════
// PROVEDORES DE IA
// ═══════════════════════════════════════
var PROVEDORES = [
  { prefix:"gsk_",   url:"https://api.groq.com/openai/v1",                         model:"llama-3.3-70b-versatile",   nome:"Groq" },
  { prefix:"sk-or-", url:"https://openrouter.ai/api/v1",                            model:"openai/gpt-4o-mini",        nome:"OpenRouter" },
  { prefix:"pplx-",  url:"https://api.perplexity.ai",                               model:"sonar-pro",                 nome:"Perplexity" },
  { prefix:"AIza",   url:"https://generativelanguage.googleapis.com/v1beta/openai", model:"gemini-2.0-flash",          nome:"Gemini" },
  { prefix:"xai-",   url:"https://api.x.ai/v1",                                    model:"grok-2-latest",             nome:"xAI/Grok" },
  { prefix:"sk-ant", url:"https://api.anthropic.com/v1",                            model:"claude-3-5-haiku-20241022", nome:"Anthropic" },
  { prefix:"sk-",    url:"https://api.openai.com/v1",                               model:"gpt-4o-mini",               nome:"OpenAI" },
];

function detectarProvedor(chave) {
  var k = (chave || "").trim();
  for (var i = 0; i < PROVEDORES.length; i++) {
    if (k.startsWith(PROVEDORES[i].prefix)) return PROVEDORES[i];
  }
  return null;
}

// ═══════════════════════════════════════
// CASCATA DE CHAVES
// ═══════════════════════════════════════
function inicializarChaves() {
  if (!chavesCadastradas.length) {
    var antiga = localStorage.getItem("cirurgiao_apikey");
    chavesCadastradas = [{ id: Date.now(), valor: antiga || "", status: "aguard" }];
  }
  renderizarChaves();
}

function renderizarChaves() {
  var c = document.getElementById("listaChaves");
  c.innerHTML = chavesCadastradas.map(function(ch, i) {
    var p = detectarProvedor(ch.valor);
    var nomeProv = p ? p.nome : (ch.valor ? "?" : "vazia");
    var cls = ch.status === "ok" ? "chave-ok" : ch.status === "erro" ? "chave-erro" : "chave-aguard";
    var ico = ch.status === "ok" ? "✅" : ch.status === "erro" ? "❌" : "⏳";
    return '<div class="chave-item">' +
      '<input type="password" value="' + ch.valor.replace(/"/g,'') + '" ' +
        'placeholder="Cole sua chave aqui..." ' +
        'onchange="atualizarChave(' + i + ',this.value)" ' +
        'oninput="atualizarChave(' + i + ',this.value)">' +
      '<button onclick="toggleVerChaveItem(' + i + ')" style="width:32px;padding:6px;margin:0;font-size:12px;">👁️</button>' +
      '<button onclick="removerChave(' + i + ')" class="vermelho" style="width:32px;padding:6px;margin:0;">✕</button>' +
      '<span class="chave-status ' + cls + '">' + ico + ' ' + nomeProv + '</span>' +
    '</div>';
  }).join("");
  salvarChaves();
}

function adicionarChave() {
  chavesCadastradas.push({ id: Date.now(), valor: "", status: "aguard" });
  renderizarChaves();
}

function removerChave(idx) {
  if (chavesCadastradas.length <= 1) {
    chavesCadastradas[0].valor = "";
    renderizarChaves();
    return;
  }
  chavesCadastradas.splice(idx, 1);
  renderizarChaves();
}

function atualizarChave(idx, valor) {
  chavesCadastradas[idx].valor = valor.trim();
  chavesCadastradas[idx].status = "aguard";
  renderizarChaves();
}

function toggleVerChaveItem(idx) {
  var inputs = document.querySelectorAll(".chave-item input");
  if (inputs[idx]) {
    inputs[idx].type = inputs[idx].type === "password" ? "text" : "password";
  }
}

function salvarChaves() {
  localStorage.setItem("cirurgiao_chaves", JSON.stringify(chavesCadastradas));
}

async function testarTodasChaves() {
  document.getElementById("statusChaves").textContent = "⏳ Testando chaves...";
  var okCount = 0;
  for (var i = 0; i < chavesCadastradas.length; i++) {
    var ch = chavesCadastradas[i];
    if (!ch.valor) { ch.status = "aguard"; continue; }
    var p = detectarProvedor(ch.valor);
    if (!p) { ch.status = "erro"; continue; }
    try {
      var resp = await fetch(p.url + "/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + ch.valor },
        body: JSON.stringify({ model: p.model, messages: [{ role: "user", content: "oi" }], max_tokens: 5 })
      });
      ch.status = resp.ok ? "ok" : "erro";
      if (resp.ok) okCount++;
    } catch(e) { ch.status = "erro"; }
    renderizarChaves();
  }
  document.getElementById("statusChaves").textContent =
    okCount > 0
      ? "✅ " + okCount + " chave(s) funcionando!"
      : "❌ Nenhuma chave funcionou. Verifique os créditos.";
}

async function chamarIACascata(mensagens, maxTokens) {
  var validas = chavesCadastradas.filter(function(ch) {
    return ch.valor && detectarProvedor(ch.valor);
  });
  if (!validas.length) throw new Error("Nenhuma chave de API cadastrada!");
  var ultimoErro = "";
  for (var i = 0; i < validas.length; i++) {
    var ch = validas[i];
    var p = detectarProvedor(ch.valor);
    try {
      var resp = await fetch(p.url + "/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + ch.valor },
        body: JSON.stringify({
          model: p.model,
          messages: mensagens,
          max_tokens: maxTokens || 2000,
          temperature: 0.3
        })
      });
      if (!resp.ok) {
        var err = await resp.json().catch(function(){ return {}; });
        ch.status = "erro";
        ultimoErro = (err.error && err.error.message) || ("Erro " + resp.status);
        renderizarChaves();
        continue;
      }
      ch.status = "ok";
      renderizarChaves();
      var data = await resp.json();
      return {
        resposta: (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "Sem resposta.",
        provedor: p.nome
      };
    } catch(e) {
      ch.status = "erro";
      ultimoErro = e.message;
      renderizarChaves();
    }
  }
  throw new Error("Todas as chaves falharam. Último erro: " + ultimoErro);
}

// ═══════════════════════════════════════
// CONTROLE DE TOKENS
// ═══════════════════════════════════════
function atualizarTokenLabel() {
  var val = parseInt(document.getElementById("tokenSlider").value);
  var isMax = val >= 99999;
  document.getElementById("tokenValor").textContent =
    isMax ? "TUDO" : val.toLocaleString("pt-BR") + " chars";
  var tokens = Math.round(val / 4);
  document.getElementById("tokenDica").textContent = isMax
    ? "⚠️ Envia o código inteiro — pode ser caro em arquivos grandes"
    : tokens < 2000 ? "~" + tokens.toLocaleString() + " tokens — muito econômico"
    : tokens < 8000 ? "~" + tokens.toLocaleString() + " tokens — econômico"
    : "~" + tokens.toLocaleString() + " tokens — análise profunda";
}

function getLimiteTokens() {
  var val = parseInt(document.getElementById("tokenSlider").value);
  return val >= 99999 ? codigoOriginal.length : val;
}

// ═══════════════════════════════════════
// MODAIS
// ═══════════════════════════════════════
function abrirModal(id) { document.getElementById(id).classList.add("aberto"); }
function fecharModal(id) { document.getElementById(id).classList.remove("aberto"); }

// ═══════════════════════════════════════
// TELA CHEIA
// ═══════════════════════════════════════
var _telaCheia = false;
function toggleTelaCheia() {
  _telaCheia = !_telaCheia;
  var area = document.getElementById("areaVisualizacao");
  var btn  = document.getElementById("btnTelaCheia");
  area.classList.toggle("tela-cheia", _telaCheia);
  btn.textContent = _telaCheia ? "✕ Sair" : "⛶ Tela Cheia";
}

// ═══════════════════════════════════════
// AUTO-SAVE DE SESSÃO
// ═══════════════════════════════════════
function salvarSessao() {
  if (!codigoOriginal) return;
  localStorage.setItem("cirurgiao_sessao", JSON.stringify({
    codigo: codigoOriginal.substring(0, 500000),
    nome: nomArquivo,
    data: new Date().toISOString()
  }));
}

function verificarSessaoAnterior() {
  var s = localStorage.getItem("cirurgiao_sessao");
  if (!s) return;
  try {
    var sessao = JSON.parse(s);
    if (!sessao.codigo) return;
    var banner = document.getElementById("sessaoBanner");
    banner.style.display = "flex";
    document.getElementById("sessaoTexto").innerHTML =
      '💾 <strong>Sessão anterior:</strong> "' + sessao.nome +
      '" (' + (sessao.codigo.length / 1024).toFixed(1) + ' KB) — ' +
      new Date(sessao.data).toLocaleString("pt-BR");
  } catch(e) {}
}

function restaurarSessao() {
  var s = localStorage.getItem("cirurgiao_sessao");
  if (!s) return;
  try {
    var sessao = JSON.parse(s);
    codigoOriginal = sessao.codigo;
    nomArquivo = sessao.nome;
    document.getElementById("sessaoBanner").style.display = "none";
    processarCodigo(sessao.nome + " (sessão restaurada)");
  } catch(e) {}
}

function descartarSessao() {
  localStorage.removeItem("cirurgiao_sessao");
  document.getElementById("sessaoBanner").style.display = "none";
}

// ═══════════════════════════════════════
// COLAR CÓDIGO
// ═══════════════════════════════════════
function confirmarColagem() {
  var texto = document.getElementById("textoColar").value.trim();
  if (!texto) { alert("Cole algum código primeiro!"); return; }
  codigoOriginal = texto;
  nomArquivo = "codigo-colado.txt";
  arquivosZip = [];
  document.getElementById("cardExplorador").style.display = "none";
  fecharModal("modalColar");
  document.getElementById("textoColar").value = "";
  document.getElementById("contadorColar").textContent = "0 caracteres";
  processarCodigo("Código Colado (" + (texto.length / 1024).toFixed(1) + " KB)");
  salvarSessao();
}

// ═══════════════════════════════════════
// CARREGAR ARQUIVO
// ═══════════════════════════════════════
function carregarArquivo() {
  var input = document.getElementById("arquivo");
  var file = input.files[0];
  if (!file) { alert("Selecione um arquivo primeiro!"); return; }
  nomArquivo = file.name;
  var ext = file.name.split(".").pop().toLowerCase();
  if (ext === "zip" || ext === "apk") { carregarZIP(file); return; }
  var reader = new FileReader();
  reader.onload = function(e) {
    codigoOriginal = e.target.result;
    document.getElementById("cardExplorador").style.display = "none";
    arquivosZip = [];
    processarCodigo(file.name);
    salvarSessao();
  };
  reader.readAsText(file, "UTF-8");
}

async function carregarZIP(file) {
  setStatus("⏳ Abrindo " + file.name + "...", "#38bdf8");
  try {
    var zip = await JSZip.loadAsync(file);
    arquivosZip = [];
    var promessas = [];
    zip.forEach(function(caminho, entrada) {
      if (!entrada.dir) {
        var ext = caminho.split(".").pop().toLowerCase();
        var legivel = ["js","ts","tsx","jsx","html","htm","css","json","txt","md",
          "xml","yaml","yml","env","config","gradle","properties","kt","java",
          "swift","py","php","cs"].includes(ext);
        arquivosZip.push({ caminho:caminho, entrada:entrada, ext:ext, legivel:legivel, tamanho:0 });
      }
    });
    for (var i = 0; i < arquivosZip.length; i++) {
      (function(arq) {
        promessas.push(arq.entrada.async("uint8array").then(function(d){ arq.tamanho = d.length; }));
      })(arquivosZip[i]);
    }
    await Promise.all(promessas);
    arquivosZip.sort(function(a,b){
      if (a.legivel && !b.legivel) return -1;
      if (!a.legivel && b.legivel) return 1;
      return a.caminho.localeCompare(b.caminho);
    });
    renderizarListaArquivos(arquivosZip);
    document.getElementById("cardExplorador").style.display = "block";
    var conteudoTotal = "";
    var count = 0;
    for (var j = 0; j < arquivosZip.length; j++) {
      var arq = arquivosZip[j];
      if (arq.legivel) {
        try {
          var t = await arq.entrada.async("text");
          conteudoTotal += "\n\n" + "═".repeat(60) +
            "\n📄 ARQUIVO: " + arq.caminho +
            "\n" + "═".repeat(60) + "\n" + t;
          count++;
        } catch(e) {}
      }
    }
    codigoOriginal = conteudoTotal;
    processarCodigo(file.name + " (" + count + " arquivos de " + arquivosZip.length + " total)");
    salvarSessao();
  } catch(e) {
    setStatus("❌ Erro ao abrir ZIP/APK: " + e.message, "#ef4444");
  }
}

function renderizarListaArquivos(lista) {
  var container = document.getElementById("listaArquivos");
  document.getElementById("contadorArquivos").textContent = lista.length + " arquivos";
  if (!lista.length) {
    container.innerHTML = '<div style="color:#64748b;font-size:12px;text-align:center;padding:10px;">Nenhum arquivo</div>';
    return;
  }
  container.innerHTML = lista.map(function(arq, i) {
    var icone = arq.legivel ? "📄" : "🔒";
    var ec = ["js","ts","tsx","jsx"].includes(arq.ext) ? "ext-js"
           : ["html","htm"].includes(arq.ext) ? "ext-html"
           : arq.ext === "json" ? "ext-json"
           : ["txt","md"].includes(arq.ext) ? "ext-txt"
           : "ext-outro";
    return '<div class="arquivo-item" onclick="abrirArquivoDoZip(' + i + ')" title="' + arq.caminho + '">' +
      '<span>' + icone + '</span>' +
      '<span class="ext ' + ec + '">.' + arq.ext + '</span>' +
      '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + arq.caminho + '</span>' +
      '<span style="color:#475569;font-size:10px;white-space:nowrap;">' + (arq.tamanho/1024).toFixed(1) + 'KB</span>' +
      '<button onclick="event.stopPropagation();abrirArquivoCompletoZip(' + i + ')" class="ciano p" style="white-space:nowrap;">⛶ Ver</button>' +
    '</div>';
  }).join("");
}

function filtrarArquivos() {
  var t = document.getElementById("campoBuscaArquivo").value.toLowerCase();
  renderizarListaArquivos(arquivosZip.filter(function(a){ return a.caminho.toLowerCase().includes(t); }));
}

async function abrirArquivoDoZip(idx) {
  var arq = arquivosZip[idx];
  if (!arq) return;
  if (!arq.legivel) {
    mostrarNaVisualizacao("🔒 " + arq.caminho,
      "Arquivo binário — não pode ser lido como texto.\nExtensão: ." + arq.ext +
      "\nTamanho: " + (arq.tamanho/1024).toFixed(1) + " KB");
    return;
  }
  try {
    var texto = await arq.entrada.async("text");
    codigoOriginal = texto;
    nomArquivo = arq.caminho;
    mostrarNaVisualizacao("📄 " + arq.caminho, texto);
    processarCodigo(arq.caminho);
    salvarSessao();
  } catch(e) {
    mostrarNaVisualizacao("❌ Erro", "Não foi possível ler: " + e.message);
  }
}

async function abrirArquivoCompletoZip(idx) {
  var arq = arquivosZip[idx];
  if (!arq || !arq.legivel) return;
  try {
    var texto = await arq.entrada.async("text");
    arquivoModalAtual = arq.caminho;
    document.getElementById("tituloArquivo").textContent = "📄 " + arq.caminho;
    document.getElementById("infoArquivo").textContent =
      (arq.tamanho/1024).toFixed(1) + " KB · " + texto.split("\n").length + " linhas · sem cortes";
    document.getElementById("conteudoArquivo").value = texto;
    abrirModal("modalArquivo");
  } catch(e) { alert("Erro ao abrir: " + e.message); }
}

// ═══════════════════════════════════════
// PROCESSAR CÓDIGO
// ═══════════════════════════════════════
function processarCodigo(nome) {
  var linhas = codigoOriginal.split("\n").length;
  var kb = (codigoOriginal.length / 1024).toFixed(1);
  var funcs = (codigoOriginal.match(/function\s+\w+\s*\(/g) || []).length;
  var arrows = (codigoOriginal.match(/const\s+\w+\s*=\s*(?:async\s*)?\(/g) || []).length;
  var totalFuncs = funcs + arrows;
  var jsonMatches = (codigoOriginal.match(/\{[^{}]{10,}\}/g) || []).length;

  document.getElementById("statLinhas").textContent = linhas.toLocaleString();
  document.getElementById("statKB").textContent = kb;
  document.getElementById("statFunctions").textContent = totalFuncs;
  document.getElementById("statJsons").textContent = jsonMatches;

  var tags = "";
  if (codigoOriginal.includes("localStorage"))                    tags += '<span class="tag tag-verde">🧠 localStorage</span>';
  if (/replit\.com|replit\.dev|REPL_ID|REPLIT/i.test(codigoOriginal)) tags += '<span class="tag tag-vermelho">🚨 Replit</span>';
  if (/gemini|generativelanguage/i.test(codigoOriginal))          tags += '<span class="tag tag-azul">🤖 Gemini</span>';
  if (/openai|gpt-/i.test(codigoOriginal))                        tags += '<span class="tag tag-azul">🤖 OpenAI</span>';
  if (/groq\.com/i.test(codigoOriginal))                          tags += '<span class="tag tag-azul">🤖 Groq</span>';
  if (codigoOriginal.includes("fetch("))                          tags += '<span class="tag tag-amarelo">🌐 fetch/API</span>';
  if (/<html|<!DOCTYPE/i.test(codigoOriginal))                    tags += '<span class="tag tag-azul">🖼️ HTML</span>';
  if (/import |require\(/i.test(codigoOriginal))                  tags += '<span class="tag tag-amarelo">📦 Módulos</span>';
  if (/class /i.test(codigoOriginal))                             tags += '<span class="tag tag-roxo">🏗️ Classes</span>';
  if (/capacitor|ionic/i.test(codigoOriginal))                    tags += '<span class="tag tag-laranja">📱 Capacitor</span>';
  if (/electron/i.test(codigoOriginal))                           tags += '<span class="tag tag-roxo">🖥️ Electron</span>';
  if (/processo|advogad|juridic|vara|tribunal/i.test(codigoOriginal)) tags += '<span class="tag tag-verde">⚖️ Jurídico</span>';

  document.getElementById("tagDetectadas").innerHTML = tags;
  document.getElementById("cardStats").style.display = "block";
  document.getElementById("cardAcoes").style.display = "block";
  document.getElementById("cardBusca").style.display = "block";

  var temReplit = /replit\.com|replit\.dev|REPL_ID|REPLIT/i.test(codigoOriginal);
  setStatus("✅ <strong>" + nome + "</strong> carregado", "#4ade80");

  mostrarNaVisualizacao("📊 ANÁLISE: " + nome,
    "ARQUIVO: " + nome +
    "\nTAMANHO: " + kb + " KB" +
    "\nLINHAS: " + linhas.toLocaleString() +
    "\nFUNCTIONS: " + totalFuncs +
    "\nBLOCOS JSON: " + jsonMatches +
    "\n\nTECNOLOGIAS DETECTADAS:\n" + (tags.replace(/<[^>]+>/g,"").trim() || "Nenhuma detectada") +
    "\n\n" + "━".repeat(50) +
    "\nPRÓXIMOS PASSOS:" +
    (temReplit ? "\n⚠️  REPLIT DETECTADO!\n   → Clique em 🚨 Detectar Vínculos Replit\n" : "") +
    "\n1. 🐛 Detectar Bugs" +
    "\n2. 🚨 Detectar Replit" +
    "\n3. 📋 Ver Functions" +
    "\n4. 🧠 Extrair localStorage" +
    "\n5. 🤖 Consultar IA" +
    "\n" + "━".repeat(50)
  );
}

// ═══════════════════════════════════════
// BUSCA AVANÇADA
// ═══════════════════════════════════════
function buscarNoCodigo() {
  var campo = document.getElementById("campoBusca").value.trim();
  if (!campo) return;
  if (!codigoOriginal) { alert("Carregue um arquivo primeiro!"); return; }
  var termos = campo.split(",").map(function(t){ return t.trim(); }).filter(Boolean);
  var linhas = codigoOriginal.split("\n");
  var resultados = [];
  var cores = ["busca-destaque","busca-destaque-2","busca-destaque-3"];
  linhas.forEach(function(linha, i) {
    var ll = linha.toLowerCase();
    var encontrados = termos.filter(function(t){ return ll.includes(t.toLowerCase()); });
    if (encontrados.length) resultados.push({ linha:i+1, conteudo:linha.trim(), termos:encontrados });
  });
  var container = document.getElementById("resultadoBusca");
  if (!resultados.length) {
    container.innerHTML = '<div class="aviso">Nenhum resultado para: ' +
      termos.map(function(t){ return '"'+t+'"'; }).join(", ") + '</div>';
    return;
  }
  var html = '<div class="aviso-verde" style="margin-bottom:6px;">✅ ' + resultados.length +
    ' linha(s) para: ' + termos.map(function(t){ return '"'+t+'"'; }).join(", ") + '</div>' +
    '<div style="max-height:300px;overflow-y:auto;">';
  resultados.forEach(function(r) {
    var conteudo = r.conteudo;
    r.termos.forEach(function(t, idx) {
      var cls = cores[idx % cores.length];
      conteudo = conteudo.replace(
        new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"),
        function(m){ return '<span class="' + cls + '">' + m + '</span>'; }
      );
    });
    html += '<div class="busca-resultado" onclick="irParaLinha(' + r.linha + ')">' +
      '<div class="busca-linha">Linha ' + r.linha + ' · ' + r.termos.join(", ") + '</div>' +
      '<div class="busca-conteudo">' + conteudo + '</div>' +
    '</div>';
  });
  html += '</div>';
  container.innerHTML = html;
}

function buscarReplit() {
  document.getElementById("campoBusca").value =
    "replit.com, replit.dev, REPL_ID, REPLIT_DB, /api/code-assistant, /api/tts";
  buscarNoCodigo();
}

function buscarBugsRapido() {
  document.getElementById("campoBusca").value =
    "undefined is not, cannot read, is not a function, syntax error, unexpected token";
  buscarNoCodigo();
}

function irParaLinha(numLinha) {
  var linhas = codigoOriginal.split("\n");
  var inicio = Math.max(0, numLinha - 5);
  var fim = Math.min(linhas.length, numLinha + 10);
  var contexto = linhas.slice(inicio, fim).map(function(l, i) {
    var n = inicio + i + 1;
    return (n === numLinha ? ">>> " : "    ") + "[" + n + "] " + l;
  }).join("\n");
  mostrarNaVisualizacao("🔍 Contexto da Linha " + numLinha, contexto);
}

// ═══════════════════════════════════════
// DETECTAR REPLIT — SEM LIMITE
// ═══════════════════════════════════════
function detectarReplit() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var linhas = codigoOriginal.split("\n");
  var padroes = [
    { regex:/replit\.com/gi,          tipo:"🌐 URL replit.com",           solucao:"Substituir pela URL do seu servidor ou GitHub Pages" },
    { regex:/replit\.dev/gi,          tipo:"🌐 URL replit.dev",           solucao:"Substituir pela URL do seu servidor" },
    { regex:/REPL_ID/g,               tipo:"🔑 Variável REPL_ID",         solucao:"Remover ou substituir por variável própria" },
    { regex:/REPLIT_DB_URL/g,         tipo:"🗄️ Banco Replit DB",          solucao:"Substituir por localStorage ou Neon (gratuito)" },
    { regex:/\.replit/g,              tipo:"⚙️ Arquivo .replit",          solucao:"Pode remover — configuração interna da Replit" },
    { regex:/\/api\/code-assistant/g, tipo:"🔗 Rota /api/code-assistant", solucao:"Substituir por chamada direta à API de IA com sua chave" },
    { regex:/\/api\/tts/g,            tipo:"🔗 Rota /api/tts",            solucao:"Substituir por Web Speech API (gratuita, funciona no navegador)" },
    { regex:/\/api\//g,               tipo:"🔗 Rota /api/ genérica",      solucao:"Verificar se é rota da Replit ou do seu próprio backend" },
    { regex:/process\.env\./g,        tipo:"🔑 Variável de ambiente",     solucao:"Substituir por campo de input para o usuário colar a chave" },
    { regex:/@replit\//g,             tipo:"📦 Pacote @replit/",          solucao:"Remover ou substituir por alternativa sem Replit" },
  ];
  var encontrados = [];
  padroes.forEach(function(p) {
    linhas.forEach(function(linha, i) {
      if (p.regex.test(linha)) {
        p.regex.lastIndex = 0;
        encontrados.push({ linha:i+1, tipo:p.tipo, conteudo:linha.trim(), solucao:p.solucao });
      }
    });
    p.regex.lastIndex = 0;
  });
  if (!encontrados.length) {
    mostrarNaVisualizacao("✅ VERIFICAÇÃO REPLIT",
      "Nenhum vínculo com a Replit encontrado!\n\nSeu código parece limpo de dependências da Replit.");
    return;
  }
  var porTipo = {};
  encontrados.forEach(function(e) {
    if (!porTipo[e.tipo]) porTipo[e.tipo] = [];
    porTipo[e.tipo].push(e);
  });
  var resultado = "🚨 VÍNCULOS COM REPLIT: " + encontrados.length + " ocorrências\n" +
    "═".repeat(60) + "\n\n⚠️ Estas partes param quando você para de pagar!\n\n" +
    "═".repeat(60) + "\n\n";
  Object.keys(porTipo).forEach(function(tipo) {
    var itens = porTipo[tipo];
    resultado += tipo + " (" + itens.length + "x)\n";
    resultado += "💡 Solução: " + itens[0].solucao + "\n" + "─".repeat(40) + "\n";
    itens.forEach(function(item) {
      resultado += "  Linha " + item.linha + ": " + item.conteudo.substring(0,80) + "\n";
    });
    resultado += "\n";
  });
  resultado += "═".repeat(60) + "\n💡 Use '🚨 Pedir IA: Limpar Replit' para corrigir automaticamente.";
  mostrarNaVisualizacao("🚨 " + encontrados.length + " VÍNCULOS REPLIT", resultado);

  // Lista completa SEM LIMITE
  blocosTodos = encontrados;
  document.getElementById("tituloBlocos").textContent = "🚨 " + encontrados.length + " Vínculos Replit";
  document.getElementById("infoBlocos").textContent = "Clique em qualquer item para ver no contexto · Todos os " + encontrados.length + " itens listados";
  document.getElementById("cardBlocos").style.display = "block";
  document.getElementById("listaBlocos").innerHTML = encontrados.map(function(e, i) {
    return '<div class="item-funcao replit" onclick="irParaLinha(' + e.linha + ')">' +
      '<div class="nome-funcao">' + e.tipo + '</div>' +
      '<div class="desc-funcao">' + e.conteudo.substring(0,80) + '</div>' +
      '<div class="linha-funcao">Linha ' + e.linha + ' · ' + e.solucao + '</div>' +
      '<div class="acoes-item">' +
        '<button class="ciano p" onclick="event.stopPropagation();perguntarIARapido(\'' +
          e.tipo.replace(/'/g,"") + '\',\'' + e.conteudo.substring(0,60).replace(/'/g,"").replace(/\n/g," ") +
          '\',' + e.linha + ')">🤖 Perguntar IA</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

// ═══════════════════════════════════════
// DETECTAR BUGS — SEM LIMITE
// ═══════════════════════════════════════
function detectarBugs() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var linhas = codigoOriginal.split("\n");
  var bugs = [];
  var padroesBug = [
    { regex:/=\s*undefined\b/,          tipo:"⚠️ Atribuição para undefined",    solucao:"Variável recebe 'undefined' diretamente — provavelmente um erro" },
    { regex:/[^=!<>]==[^=]/,            tipo:"⚠️ Comparação fraca (==)",        solucao:"Use === em vez de == para comparação segura" },
    { regex:/http:\/\/localhost/,        tipo:"🌐 URL localhost no código",      solucao:"URL localhost não funciona em produção — use URL relativa" },
    { regex:/http:\/\/127\.0\.0\.1/,    tipo:"🌐 URL 127.0.0.1 no código",      solucao:"URL local não funciona em produção" },
    { regex:/throw\s+['"]/,             tipo:"⚠️ throw com string simples",     solucao:"Use 'throw new Error(...)' em vez de 'throw \"...\"'" },
    { regex:/catch\s*\(\s*\)\s*\{/,     tipo:"🐛 catch vazio sem variável",     solucao:"Use catch(e) para capturar o erro" },
    { regex:/\bvar\s+\w+/,              tipo:"⚠️ Uso de 'var' (obsoleto)",      solucao:"Prefira 'const' ou 'let' em vez de 'var'" },
    { regex:/XMLHttpRequest/,           tipo:"🌐 XMLHttpRequest (obsoleto)",    solucao:"Substitua por fetch() que é mais moderno" },
    { regex:/innerHTML\s*\+=/,          tipo:"⚠️ innerHTML += (lento/inseguro)",solucao:"Pode causar problemas de performance" },
    { regex:/\beval\s*\(/,              tipo:"🔴 EVAL detectado (perigoso)",    solucao:"eval() é perigoso — evite usar" },
    { regex:/document\.write\s*\(/,     tipo:"⚠️ document.write (obsoleto)",   solucao:"Substituir por getElementById + innerHTML" },
    { regex:/setTimeout\s*\([^,]+,\s*0\s*\)/, tipo:"⚠️ setTimeout com 0ms",   solucao:"setTimeout com 0ms é hack — verifique se há forma melhor" },
  ];
  linhas.forEach(function(linha, i) {
    var trim = linha.trim();
    if (!trim || trim.startsWith("//") || trim.startsWith("*")) return;
    padroesBug.forEach(function(p) {
      if (p.regex.test(linha)) {
        bugs.push({ linha:i+1, tipo:p.tipo, conteudo:trim.substring(0,80), solucao:p.solucao });
      }
    });
  });
  // Balanço de chaves
  var abertas = 0, fechadas = 0, primeiraDesbal = -1;
  for (var i = 0; i < linhas.length; i++) {
    for (var j = 0; j < linhas[i].length; j++) {
      var c = linhas[i][j];
      if (c==="{") abertas++;
      if (c==="}") { fechadas++; if (fechadas > abertas && primeiraDesbal===-1) primeiraDesbal=i+1; }
    }
  }
  if (abertas !== fechadas) {
    bugs.push({
      linha: primeiraDesbal > 0 ? primeiraDesbal : linhas.length,
      tipo: "🔴 CHAVES DESBALANCEADAS: " + abertas + " abertas × " + fechadas + " fechadas",
      conteudo: "Diferença de " + Math.abs(abertas-fechadas) + " chave(s)",
      solucao: abertas > fechadas ? "Falta(m) " + (abertas-fechadas) + " chave(s) de fechamento }" : "Sobra(m) " + (fechadas-abertas) + " chave(s) }"
    });
  }
  // Balanço de parênteses
  var parenA = 0, parenF = 0;
  for (var i = 0; i < linhas.length; i++) {
    for (var j = 0; j < linhas[i].length; j++) {
      if (linhas[i][j]==="(") parenA++;
      if (linhas[i][j]===")") parenF++;
    }
  }
  if (parenA !== parenF) {
    bugs.push({
      linha: linhas.length,
      tipo: "🔴 PARÊNTESES DESBALANCEADOS: " + parenA + " abertos × " + parenF + " fechados",
      conteudo: "Diferença de " + Math.abs(parenA-parenF) + " parêntese(s)",
      solucao: parenA > parenF ? "Falta(m) " + (parenA-parenF) + " parêntese(s) )" : "Sobra(m) " + (parenF-parenA) + " parêntese(s) )"
    });
  }
  if (!bugs.length) {
    mostrarNaVisualizacao("✅ VERIFICAÇÃO DE BUGS",
      "Nenhum bug óbvio detectado!\n\nUse '🔧 Pedir IA: Corrigir Bugs' para análise mais profunda.");
    return;
  }
  var resultado = "🐛 " + bugs.length + " PROBLEMA(S) ENCONTRADO(S)\n" + "═".repeat(60) + "\n\n";
  bugs.forEach(function(b, i) {
    resultado += (i+1) + ". " + b.tipo + "\n   Linha " + b.linha + ": " + b.conteudo + "\n   💡 " + b.solucao + "\n\n";
  });
  resultado += "═".repeat(60) + "\n💡 Use '🔧 Pedir IA: Corrigir Bugs' para corrigir automaticamente.";
  mostrarNaVisualizacao("🐛 " + bugs.length + " PROBLEMAS DETECTADOS", resultado);

  // Lista completa SEM LIMITE
  blocosTodos = bugs;
  document.getElementById("tituloBlocos").textContent = "🐛 " + bugs.length + " Bugs Encontrados";
  document.getElementById("infoBlocos").textContent = "Todos os " + bugs.length + " bugs listados — clique para ver contexto";
  document.getElementById("cardBlocos").style.display = "block";
  document.getElementById("listaBlocos").innerHTML = bugs.map(function(b) {
    return '<div class="bug-item" onclick="irParaLinha(' + b.linha + ')">' +
      '<div class="bug-tipo">' + b.tipo + '</div>' +
      '<div class="bug-linha">Linha ' + b.linha + '</div>' +
      '<div class="bug-desc">' + b.conteudo + '</div>' +
      '<div class="bug-solucao">💡 ' + b.solucao + '</div>' +
      '<div class="acoes-item">' +
        '<button class="ciano p" onclick="event.stopPropagation();perguntarIARapido(\'' +
          b.tipo.replace(/'/g,"") + '\',\'' + b.conteudo.replace(/'/g,"").replace(/\n/g," ") +
          '\',' + b.linha + ')">🤖 Perguntar IA</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

// ═══════════════════════════════════════
// DETECTAR CONFLITOS
// ═══════════════════════════════════════
function detectarConflitos() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var conflitos = [];
  var conflitosConhecidos = [
    { libs:["react","react-dom"],      descricao:"React detectado",        nota:"Verifique se as versões de react e react-dom são iguais" },
    { libs:["jquery","react"],         descricao:"jQuery + React",         nota:"Mistura de jQuery com React pode causar conflitos de DOM" },
    { libs:["moment","date-fns"],      descricao:"Duas libs de data",      nota:"Moment.js e date-fns fazem a mesma coisa — use apenas uma" },
    { libs:["lodash","underscore"],    descricao:"Duas libs de utilitários",nota:"Lodash e Underscore se sobrepõem — use apenas uma" },
    { libs:["bootstrap","tailwind"],   descricao:"Bootstrap + Tailwind",   nota:"Duas libs CSS pode causar conflito de estilos" },
    { libs:["webpack","vite"],         descricao:"Webpack + Vite",         nota:"Dois bundlers — use apenas um" },
  ];
  conflitosConhecidos.forEach(function(c) {
    var encontradas = c.libs.filter(function(lib) {
      return codigoOriginal.toLowerCase().includes('"'+lib+'"') ||
             codigoOriginal.toLowerCase().includes("'"+lib+"'");
    });
    if (encontradas.length >= 2) {
      conflitos.push({ tipo:"⚡ " + c.descricao, libs:encontradas, nota:c.nota });
    }
  });
  if (!conflitos.length) {
    mostrarNaVisualizacao("✅ VERIFICAÇÃO DE CONFLITOS",
      "Nenhum conflito óbvio detectado!\n\nUse '🤖 Consultar IA' para análise mais profunda.");
    return;
  }
  var resultado = "⚡ " + conflitos.length + " CONFLITO(S)\n" + "═".repeat(60) + "\n\n";
  conflitos.forEach(function(c, i) {
    resultado += (i+1) + ". " + c.tipo + "\n   Envolvidos: " + c.libs.join(", ") + "\n   ⚠️ " + c.nota + "\n\n";
  });
  mostrarNaVisualizacao("⚡ " + conflitos.length + " CONFLITOS", resultado);
}

// ═══════════════════════════════════════
// VER FUNCTIONS — SEM LIMITE
// ═══════════════════════════════════════
function mostrarFunctions() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var linhas = codigoOriginal.split("\n");
  var blocos = [];
  linhas.forEach(function(linha, i) {
    var trim = linha.trim();
    var mFunc = trim.match(/^(?:async\s+)?function\s+(\w+)\s*\(/);
    if (mFunc) blocos.push({ tipo:"function", nome:mFunc[1], linha:i+1, preview:trim.substring(0,80) });
    var mArrow = trim.match(/^(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?\(/);
    if (mArrow) blocos.push({ tipo:"arrow", nome:mArrow[1], linha:i+1, preview:trim.substring(0,80) });
    var mClasse = trim.match(/^class\s+(\w+)/);
    if (mClasse) blocos.push({ tipo:"classe", nome:mClasse[1], linha:i+1, preview:trim.substring(0,80) });
    if (trim.includes("localStorage")) blocos.push({ tipo:"local", nome:"localStorage", linha:i+1, preview:trim.substring(0,80) });
    if (trim.includes("fetch(") || trim.includes("apiKey")) blocos.push({ tipo:"api", nome:"API/fetch", linha:i+1, preview:trim.substring(0,80) });
  });
  blocosTodos = blocos;
  window._blocos = blocos;
  document.getElementById("tituloBlocos").textContent = "📋 " + blocos.length + " Blocos Encontrados";
  document.getElementById("infoBlocos").textContent = "Todos os " + blocos.length + " blocos — clique para extrair";
  document.getElementById("cardBlocos").style.display = "block";
  if (!blocos.length) {
    document.getElementById("listaBlocos").innerHTML = '<div class="aviso">Nenhuma function encontrada. O código pode estar minificado.</div>';
    return;
  }
  document.getElementById("listaBlocos").innerHTML = blocos.map(function(b, idx) {
    var cor = b.tipo==="local" ? "local" : b.tipo==="api" ? "api" : b.tipo==="classe" ? "classe" : "item-funcao";
    return '<div class="item-funcao ' + cor + '" onclick="extrairFuncaoEspecifica(' + idx + ')">' +
      '<div class="nome-funcao">' + b.nome + '</div>' +
      '<div class="desc-funcao">' + b.preview + '</div>' +
      '<div class="linha-funcao">Linha ' + b.linha + ' · ' + b.tipo + '</div>' +
    '</div>';
  }).join("");
  mostrarNaVisualizacao("⚡ " + blocos.length + " FUNÇÕES",
    blocos.map(function(b){ return "[Linha " + b.linha + "] " + b.tipo.toUpperCase() + ": " + b.nome + "\n  " + b.preview; }).join("\n\n")
  );
}

function extrairFuncaoEspecifica(idx) {
  var bloco = window._blocos && window._blocos[idx];
  if (!bloco) return;
  var linhas = codigoOriginal.split("\n");
  var codigo = "";
  var abertas = 0;
  var comecou = false;
  for (var i = bloco.linha - 1; i < Math.min(bloco.linha + 200, linhas.length); i++) {
    var linha = linhas[i];
    codigo += linha + "\n";
    for (var j = 0; j < linha.length; j++) {
      if (linha[j]==="{") { abertas++; comecou=true; }
      if (linha[j]==="}") abertas--;
    }
    if (comecou && abertas <= 0) break;
  }
  mostrarNaVisualizacao("📋 BLOCO: " + bloco.nome + " (Linha " + bloco.linha + ")", codigo);
}

// ═══════════════════════════════════════
// EXTRAÇÕES
// ═══════════════════════════════════════
function extrairLocalStorage() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var linhas = codigoOriginal.split("\n");
  var encontrados = [];
  linhas.forEach(function(linha, i) {
    if (linha.includes("localStorage")) {
      var inicio = Math.max(0, i-2);
      var fim = Math.min(linhas.length, i+3);
      encontrados.push("[Linha " + (i+1) + "]:\n" + linhas.slice(inicio,fim).join("\n"));
    }
  });
  if (!encontrados.length) { mostrarNaVisualizacao("🧠 localStorage","❌ localStorage não encontrado."); return; }
  mostrarNaVisualizacao("🧠 " + encontrados.length + " usos de localStorage", encontrados.join("\n\n" + "─".repeat(60) + "\n\n"));
}

function extrairJSON() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var matches = codigoOriginal.match(/\{(?:[^{}]|\{[^{}]*\})*\}/g) || [];
  var validos = [];
  matches.forEach(function(m, i) {
    if (m.length < 20) return;
    try { validos.push({ index:i, parsed:JSON.stringify(JSON.parse(m),null,2) }); }
    catch(e) { if (m.length > 50) validos.push({ index:i, parsed:m }); }
  });
  if (!validos.length) { mostrarNaVisualizacao("📦 JSONs","Nenhum JSON válido encontrado."); return; }
  mostrarNaVisualizacao("📦 " + validos.length + " BLOCOS JSON",
    validos.map(function(j,i){ return "═══ JSON #"+(i+1)+" ═══\n"+j.parsed; }).join("\n\n")
  );
}

function extrairAPI() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var linhas = codigoOriginal.split("\n");
  var encontrados = [];
  var palavras = ["fetch(","apiKey","api_key","Authorization","Bearer","gemini","openai",
    "gpt-","claude","anthropic","generativelanguage","googleapis","groq","openrouter"];
  linhas.forEach(function(linha, i) {
    var lb = linha.toLowerCase();
    if (palavras.some(function(p){ return lb.includes(p.toLowerCase()); })) {
      var inicio = Math.max(0,i-1);
      var fim = Math.min(linhas.length,i+4);
      encontrados.push("[Linha "+(i+1)+"]:\n"+linhas.slice(inicio,fim).join("\n"));
    }
  });
  if (!encontrados.length) { mostrarNaVisualizacao("🌐 API/IA","Nenhuma chamada de API encontrada."); return; }
  mostrarNaVisualizacao("🌐 " + encontrados.length + " CHAMADAS DE API/IA",
    encontrados.join("\n\n" + "─".repeat(60) + "\n\n")
  );
}

// ═══════════════════════════════════════
// TESTAR ENDPOINTS
// ═══════════════════════════════════════
async function testarEndpoints() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var urls = [];
  var regex = /https?:\/\/[^\s'"`,)>]+/g;
  var match;
  while ((match = regex.exec(codigoOriginal)) !== null) {
    var url = match[0].replace(/[.,;)}\]'"]+$/, "");
    if (!urls.includes(url)) urls.push(url);
  }
  if (!urls.length) {
    mostrarNaVisualizacao("🧪 ENDPOINTS","Nenhuma URL encontrada no código.");
    return;
  }
  document.getElementById("cardEndpoints").style.display = "block";
  var lista = document.getElementById("listaEndpoints");
  lista.innerHTML = urls.map(function(url, i) {
    return '<div class="endpoint-item endpoint-aguard" id="ep'+i+'">' +
      '<div class="endpoint-url">' + url + '</div>' +
      '<div class="endpoint-status" id="epStatus'+i+'"><span class="spinner"></span>Testando...</div>' +
    '</div>';
  }).join("");
  mostrarNaVisualizacao("🧪 TESTANDO " + urls.length + " ENDPOINTS...",
    "Testando " + urls.length + " URLs encontradas no código...\n\nVeja os resultados no card abaixo.");
  for (var i = 0; i < urls.length; i++) {
    (function(url, idx) {
      fetch(url, { method:"HEAD", mode:"no-cors", signal: AbortSignal.timeout(5000) })
        .then(function() {
          var el = document.getElementById("ep"+idx);
          if (el) {
            el.className = "endpoint-item endpoint-ok";
            document.getElementById("epStatus"+idx).textContent = "✅ Responde (status OK)";
          }
        })
        .catch(function(e) {
          var el = document.getElementById("ep"+idx);
          if (el) {
            var bloqueado = e.message && e.message.includes("abort") ? "⏱️ Timeout (5s)" : "❌ Sem resposta / CORS bloqueado";
            el.className = "endpoint-item endpoint-erro";
            document.getElementById("epStatus"+idx).textContent = bloqueado;
          }
        });
    })(urls[i], i);
  }
}

// ═══════════════════════════════════════
// ORGANIZAR / BEAUTIFY
// ═══════════════════════════════════════
function organizarCodigo() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var organizado = codigoOriginal
    .replace(/;(?!\n)/g,";\n")
    .replace(/\{(?!\n)/g,"{\n")
    .replace(/\}(?!\n)/g,"}\n")
    .replace(/,(?!\n)(?!\s)/g,",\n")
    .replace(/\n{3,}/g,"\n\n");
  var linhas = organizado.split("\n");
  var nivel = 0;
  var indentado = linhas.map(function(linha) {
    var trim = linha.trim();
    if (!trim) return "";
    if (trim.startsWith("}") || trim.startsWith("]")) nivel = Math.max(0, nivel-1);
    var resultado = "  ".repeat(nivel) + trim;
    if (trim.endsWith("{") || trim.endsWith("[")) nivel++;
    return resultado;
  });
  mostrarNaVisualizacao("✨ CÓDIGO ORGANIZADO", indentado.join("\n"));
}

function extrairHTMLPuro() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var idx = codigoOriginal.indexOf("<script");
  mostrarNaVisualizacao("🖼️ HTML PURO (sem scripts)",
    idx === -1 ? codigoOriginal : codigoOriginal.substring(0, idx));
}

function gerarManual() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var linhas = codigoOriginal.split("\n");
  var manual = "📖 MANUAL DO SEU CÓDIGO\n" + "═".repeat(60) + "\n\n";
  var tem = function(s){ return new RegExp(s,"i").test(codigoOriginal); };
  manual += "🔍 O QUE ESTE CÓDIGO FAZ:\n" + "─".repeat(40) + "\n";
  if (tem("localStorage"))  manual += "✅ Salva dados no navegador (localStorage)\n";
  if (tem("fetch\\("))      manual += "✅ Faz chamadas para a internet (fetch/API)\n";
  if (tem("gemini"))        manual += "✅ Usa a IA do Google Gemini\n";
  if (tem("openai|gpt-"))   manual += "✅ Usa OpenAI / ChatGPT\n";
  if (tem("groq"))          manual += "✅ Usa Groq (IA rápida)\n";
  if (tem("capacitor"))     manual += "📱 Pode virar APK (Capacitor)\n";
  if (tem("electron"))      manual += "🖥️ Pode virar app de computador (Electron)\n";
  if (tem("processo|advogad|juridic")) manual += "⚖️ Tem funcionalidades jurídicas\n";
  if (tem("replit\\.com|REPL_ID")) manual += "\n⚠️ TEM VÍNCULOS COM A REPLIT!\n";
  var secoes = [];
  linhas.forEach(function(linha, i) {
    var trim = linha.trim();
    if (trim.match(/^\/\/\s*.{3,}/)) secoes.push("Linha "+(i+1)+": COMENTÁRIO → "+trim);
    if (trim.match(/^function\s+\w+/)) secoes.push("Linha "+(i+1)+": FUNÇÃO → "+trim.substring(0,60));
    if (trim.match(/^class\s+\w+/)) secoes.push("Linha "+(i+1)+": CLASSE → "+trim.substring(0,60));
  });
  manual += "\n📋 ESTRUTURA:\n" + "─".repeat(40) + "\n";
  if (secoes.length) secoes.slice(0,100).forEach(function(s){ manual += s+"\n"; });
  else manual += "⚠️ Código muito minificado — use 'Organizar Código' primeiro.\n";
  manual += "\n💡 RECOMENDAÇÃO:\n" + "─".repeat(40) + "\

