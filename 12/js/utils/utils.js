// ═══════════════════════════════════════
// HELPERS DE VISUALIZAÇÃO
// ═══════════════════════════════════════
function mostrarNaVisualizacao(titulo, conteudo) {
  document.getElementById("tituloVisualizacao").textContent = titulo;
  document.getElementById("areaVisualizacao").textContent = conteudo;
}

function setStatus(html, cor) {
  var el = document.getElementById("statusCarga");
  el.innerHTML = html;
  el.style.color = cor || "#4ade80";
}

function limparVisualizacao() {
  document.getElementById("areaVisualizacao").textContent = "Visualização limpa.";
  document.getElementById("tituloVisualizacao").textContent = "👁️ Visualização / Resultado";
}

function limparTudo() {
  codigoOriginal = "";
  nomArquivo = "";
  arquivosZip = [];
  blocosTodos = [];
  document.getElementById("arquivo").value = "";
  document.getElementById("cardStats").style.display = "none";
  document.getElementById("cardAcoes").style.display = "none";
  document.getElementById("cardBusca").style.display = "none";
  document.getElementById("cardBlocos").style.display = "none";
  document.getElementById("cardEndpoints").style.display = "none";
  document.getElementById("cardExplorador").style.display = "none";
  document.getElementById("resultadoBusca").innerHTML = "";
  document.getElementById("iaResposta").style.display = "none";
  document.getElementById("iaAcoes").style.display = "none";
  setStatus("Nenhum arquivo carregado", "#64748b");
  limparVisualizacao();
  localStorage.removeItem("cirurgiao_sessao");
}

// ═══════════════════════════════════════
// COPIAR / BAIXAR VISUALIZAÇÃO
// ═══════════════════════════════════════
function copiarVisualizacao() {
  var texto = document.getElementById("areaVisualizacao").textContent;
  navigator.clipboard.writeText(texto).then(function() {
    var btn = event.target;
    btn.textContent = "✅ Copiado!";
    btn.classList.add("copiado");
    setTimeout(function(){ btn.textContent = "📋 Copiar"; btn.classList.remove("copiado"); }, 2000);
  });
}

function baixarVisualizacao() {
  var texto = document.getElementById("areaVisualizacao").textContent;
  var titulo = document.getElementById("tituloVisualizacao").textContent
    .replace(/[^a-zA-Z0-9\-_]/g, "_").substring(0, 40);
  baixarTexto(texto, titulo + ".txt");
}

function copiarTudoOrganizado() {
  if (!codigoOriginal) { alert("Nenhum código carregado!"); return; }
  navigator.clipboard.writeText(codigoOriginal).then(function() {
    alert("✅ Código original copiado! (" + (codigoOriginal.length/1024).toFixed(1) + " KB)");
  });
}

function copiarListaBlocos() {
  if (!blocosTodos || !blocosTodos.length) { alert("Nenhum bloco para copiar!"); return; }
  var texto = blocosTodos.map(function(b) {
    return "[Linha " + b.linha + "] " + (b.nome || b.tipo) + ": " + (b.conteudo || b.preview || "");
  }).join("\n");
  navigator.clipboard.writeText(texto).then(function() {
    alert("✅ Lista copiada! (" + blocosTodos.length + " itens)");
  });
}

// ═══════════════════════════════════════
// MODAL ARQUIVO COMPLETO
// ═══════════════════════════════════════
function verArquivoCompleto() {
  if (!codigoOriginal) { alert("Nenhum código carregado!"); return; }
  arquivoModalAtual = nomArquivo;
  document.getElementById("tituloArquivo").textContent = "📄 " + nomArquivo;
  document.getElementById("infoArquivo").textContent =
    (codigoOriginal.length/1024).toFixed(1) + " KB · " +
    codigoOriginal.split("\n").length.toLocaleString() + " linhas · sem cortes";
  document.getElementById("conteudoArquivo").value = codigoOriginal;
  abrirModal("modalArquivo");
}

function copiarArquivoModal() {
  var texto = document.getElementById("conteudoArquivo").value;
  navigator.clipboard.writeText(texto).then(function() {
    alert("✅ Copiado! (" + (texto.length/1024).toFixed(1) + " KB)");
  });
}

function baixarArquivoModal() {
  var texto = document.getElementById("conteudoArquivo").value;
  baixarTexto(texto, arquivoModalAtual || "arquivo.txt");
}

async function analisarArquivoModalIA() {
  var texto = document.getElementById("conteudoArquivo").value;
  if (!texto) return;
  fecharModal("modalArquivo");
  codigoOriginal = texto;
  document.getElementById("iaPergunta").value =
    "Analise este código completo. O que ele faz? Tem dependências da Replit? Tem bugs?";
  await consultarIA();
}

// ═══════════════════════════════════════
// CONSULTAR IA
// ═══════════════════════════════════════
async function consultarIA() {
  var pergunta = document.getElementById("iaPergunta").value.trim();
  if (!pergunta) { alert("Digite uma pergunta!"); return; }
  var limite = getLimiteTokens();
  var trecho = codigoOriginal
    ? "\n\nCÓDIGO ANALISADO (" + (codigoOriginal.length/1024).toFixed(1) + " KB — mostrando " + Math.min(limite, codigoOriginal.length) + " chars):\n```\n" +
      codigoOriginal.substring(0, limite) +
      (codigoOriginal.length > limite ? "\n\n... [+" + (codigoOriginal.length - limite).toLocaleString() + " chars restantes]" : "") +
      "\n```"
    : "";
  var mensagens = [
    { role:"system", content:"Você é um especialista em análise de código. Responda em português brasileiro. Seja direto e prático. Se encontrar vínculos com Replit, explique como substituir. Se encontrar bugs, mostre a correção." },
    { role:"user", content: pergunta + trecho }
  ];
  mostrarProgressoIA(true, "⏳ Consultando IA...");
  document.getElementById("btnConsultarIA").disabled = true;
  document.getElementById("iaResposta").style.display = "none";
  document.getElementById("iaAcoes").style.display = "none";
  try {
    var resultado = await chamarIACascata(mensagens, 3000);
    ultimaRespostaIA = resultado.resposta;
    ultimaPerguntaIA = pergunta;
    ultimoProvedorIA = resultado.provedor;
    mostrarProgressoIA(false);
    document.getElementById("iaResposta").textContent = resultado.resposta;
    document.getElementById("iaResposta").style.display = "block";
    document.getElementById("iaAcoes").style.display = "block";
    document.getElementById("statusChaves").textContent = "✅ Respondido por: " + resultado.provedor;
    salvarNoHistorico(pergunta, resultado.resposta, resultado.provedor);
  } catch(e) {
    mostrarProgressoIA(false);
    document.getElementById("iaResposta").textContent = "❌ ERRO: " + e.message +
      "\n\nVerifique:\n1. Chave de API válida?\n2. Tem créditos?\n3. Conexão com internet?";
    document.getElementById("iaResposta").style.display = "block";
  }
  document.getElementById("btnConsultarIA").disabled = false;
}

function mostrarProgressoIA(mostrar, texto) {
  var el = document.getElementById("iaProgresso");
  el.style.display = mostrar ? "block" : "none";
  if (texto) document.getElementById("iaProgressoTexto").textContent = texto;
}

async function analisarReplitComIA() {
  document.getElementById("iaPergunta").value =
    "Identifique TODOS os vínculos com a Replit neste código e mostre o código corrigido para funcionar de forma independente, usando chamadas diretas às APIs de IA com chave do usuário.";
  await consultarIA();
}

async function pedirCorrecaoIA() {
  document.getElementById("iaPergunta").value =
    "Encontre e corrija todos os bugs neste código. Para cada bug: mostre a linha com problema, explique o erro e mostre o código corrigido.";
  await consultarIA();
}

async function pedirJuridicoIA() {
  document.getElementById("iaPergunta").value =
    "Analise este projeto jurídico. Identifique: 1) Funcionalidades implementadas, 2) O que ainda falta para funcionar como PWA independente, 3) Dependências problemáticas, 4) Sugestões para advogados que usam o app no celular sem internet.";
  await consultarIA();
}

async function analisarAtualComIA() {
  var conteudo = document.getElementById("areaVisualizacao").textContent;
  if (!conteudo || conteudo.length < 10) { alert("Nada para analisar!"); return; }
  var pergunta = "Analise este resultado e explique o que foi encontrado e como resolver:";
  document.getElementById("iaPergunta").value = pergunta + "\n\n" + conteudo.substring(0, 3000);
  await consultarIA();
}

async function analisarBlocosComIA() {
  if (!blocosTodos || !blocosTodos.length) { alert("Nenhum bloco para analisar!"); return; }
  var lista = blocosTodos.slice(0, 50).map(function(b) {
    return "[Linha " + b.linha + "] " + (b.nome || b.tipo) + ": " + (b.conteudo || b.preview || "");
  }).join("\n");
  document.getElementById("iaPergunta").value =
    "Analise estes blocos encontrados no código e diga o que cada um faz e se há problemas:\n\n" + lista;
  await consultarIA();
}

async function analisarNotasComIA() {
  if (!notasTriagem.length) { alert("Nenhuma anotação para analisar!"); return; }
  var notas = notasTriagem.map(function(n, i) {
    return (i+1) + ". " + n.texto;
  }).join("\n\n");
  document.getElementById("iaPergunta").value =
    "Analise estas anotações de triagem de código e sugira soluções para cada item:\n\n" + notas;
  await consultarIA();
}

async function perguntarIARapido(tipo, conteudo, linha) {
  document.getElementById("iaPergunta").value =
    "Na linha " + linha + " encontrei: " + tipo + "\nCódigo: " + conteudo +
    "\n\nExplique o problema e mostre como corrigir de forma independente da Replit.";
  await consultarIA();
  document.getElementById("iaResposta").scrollIntoView({ behavior:"smooth" });
}

// ═══════════════════════════════════════
// MODAL RESPOSTA IA COMPLETA
// ═══════════════════════════════════════
function verRespostaCompleta() {
  if (!ultimaRespostaIA) { alert("Nenhuma resposta ainda!"); return; }
  document.getElementById("tituloRespostaIA").textContent = "🤖 Resposta — " + ultimoProvedorIA;
  document.getElementById("metaRespostaIA").textContent =
    "Pergunta: " + ultimaPerguntaIA.substring(0, 100) + " · " +
    ultimaRespostaIA.length.toLocaleString() + " caracteres";
  document.getElementById("conteudoRespostaIA").value = ultimaRespostaIA;
  abrirModal("modalRespostaIA");
}

function copiarRespostaModal() {
  var texto = document.getElementById("conteudoRespostaIA").value;
  navigator.clipboard.writeText(texto).then(function() {
    alert("✅ Copiado! (" + (texto.length/1024).toFixed(1) + " KB)");
  });
}

function copiarResposta() {
  if (!ultimaRespostaIA) return;
  navigator.clipboard.writeText(ultimaRespostaIA).then(function() {
    alert("✅ Resposta copiada!");
  });
}

function baixarRespostaModal() {
  var texto = document.getElementById("conteudoRespostaIA").value;
  baixarTexto(texto, "resposta-ia-" + Date.now() + ".txt");
}

function salvarRespostaComoNota() {
  var texto = document.getElementById("conteudoRespostaIA").value || ultimaRespostaIA;
  if (!texto) return;
  notasTriagem.push({
    id: Date.now(),
    texto: "🤖 RESPOSTA IA (" + ultimoProvedorIA + "):\n" + texto,
    data: new Date().toLocaleString("pt-BR")
  });
  localStorage.setItem("cirurgiao_notas", JSON.stringify(notasTriagem));
  renderizarNotas();
  fecharModal("modalRespostaIA");
  alert("✅ Resposta salva como anotação!");
}

// ═══════════════════════════════════════
// MEMÓRIA
// ═══════════════════════════════════════
function salvarNaMemoria() {
  if (!codigoOriginal) { alert("Nenhum código carregado!"); return; }
  var nome = nomArquivo || "arquivo-" + Date.now();
  var existente = memoriaArquivos.findIndex(function(m){ return m.nome === nome; });
  var item = {
    id: Date.now(),
    nome: nome,
    codigo: codigoOriginal.substring(0, 200000),
    tamanho: (codigoOriginal.length/1024).toFixed(1),
    data: new Date().toLocaleString("pt-BR")
  };
  if (existente >= 0) {
    memoriaArquivos[existente] = item;
    alert("✅ Arquivo atualizado na memória!");
  } else {
    memoriaArquivos.push(item);
    alert("✅ Arquivo salvo na memória!");
  }
  localStorage.setItem("cirurgiao_memoria", JSON.stringify(memoriaArquivos));
  renderizarMemoria();
}

function renderizarMemoria() {
  var container = document.getElementById("listaMemoria");
  if (!memoriaArquivos.length) {
    container.innerHTML = '<div style="color:#64748b;font-size:12px;text-align:center;padding:10px;">Nenhum arquivo salvo ainda.</div>';
    return;
  }
  container.innerHTML = memoriaArquivos.map(function(m, i) {
    return '<div class="memoria-item">' +
      '<div class="memoria-nome">📄 ' + m.nome + '</div>' +
      '<div class="memoria-valor">' + m.tamanho + ' KB · ' + m.data + '</div>' +
      '<div class="acoes-item" style="margin-top:6px;">' +
        '<button class="verde p" onclick="carregarDaMemoria(' + i + ')">📂 Carregar</button>' +
        '<button class="ciano p" onclick="analisarDaMemoriaComIA(' + i + ')">🤖 IA</button>' +
        '<button class="vermelho p" onclick="removerDaMemoria(' + i + ')">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

function carregarDaMemoria(idx) {
  var m = memoriaArquivos[idx];
  if (!m) return;
  codigoOriginal = m.codigo;
  nomArquivo = m.nome;
  processarCodigo(m.nome + " (da memória)");
}

async function analisarDaMemoriaComIA(idx) {
  var m = memoriaArquivos[idx];
  if (!m) return;
  codigoOriginal = m.codigo;
  nomArquivo = m.nome;
  document.getElementById("iaPergunta").value =
    "Analise este código salvo na memória. O que ele faz? Tem vínculos com Replit? Tem bugs?";
  await consultarIA();
}

function removerDaMemoria(idx) {
  if (!confirm("Remover este arquivo da memória?")) return;
  memoriaArquivos.splice(idx, 1);
  localStorage.setItem("cirurgiao_memoria", JSON.stringify(memoriaArquivos));
  renderizarMemoria();
}

function limparMemoria() {
  if (!confirm("Limpar TODA a memória?")) return;
  memoriaArquivos = [];
  localStorage.removeItem("cirurgiao_memoria");
  renderizarMemoria();
}

function baixarMemoriaCompleta() {
  if (!memoriaArquivos.length) { alert("Memória vazia!"); return; }
  var texto = memoriaArquivos.map(function(m) {
    return "═".repeat(60) + "\nARQUIVO: " + m.nome + "\nDATA: " + m.data +
      "\nTAMANHO: " + m.tamanho + " KB\n" + "═".repeat(60) + "\n" + m.codigo;
  }).join("\n\n");
  baixarTexto(texto, "memoria-cirurgiao-" + Date.now() + ".txt");
}

// ═══════════════════════════════════════
// HISTÓRICO IA
// ═══════════════════════════════════════
function salvarNoHistorico(pergunta, resposta, provedor) {
  historicoIA.unshift({
    id: Date.now(),
    pergunta: pergunta,
    resposta: resposta,
    provedor: provedor || "IA",
    data: new Date().toLocaleString("pt-BR"),
    arquivo: nomArquivo
  });
  if (historicoIA.length > 100) historicoIA = historicoIA.slice(0, 100);
  localStorage.setItem("cirurgiao_historico", JSON.stringify(historicoIA));
  renderizarHistorico();
}

function renderizarHistorico() {
  var container = document.getElementById("listaHistorico");
  if (!historicoIA.length) {
    container.innerHTML = '<div style="color:#64748b;font-size:12px;text-align:center;padding:10px;">Nenhuma consulta ainda.</div>';
    return;
  }
  container.innerHTML = historicoIA.map(function(h, i) {
    return '<div class="hist-item">' +
      '<div class="hist-pergunta">❓ ' + h.pergunta.substring(0, 80) + '</div>' +
      '<div class="hist-resposta">' + h.resposta.substring(0, 120) + '...</div>' +
      '<div class="hist-meta">🤖 ' + h.provedor + ' · 📄 ' + (h.arquivo || "sem arquivo") + ' · ' + h.data + '</div>' +
      '<div class="acoes-item" style="margin-top:6px;">' +
        '<button class="verde p" onclick="verHistoricoCompleto(' + i + ')">⛶ Ver completo</button>' +
        '<button class="ciano p" onclick="reusarPergunta(' + i + ')">🔄 Reusar</button>' +
        '<button class="vermelho p" onclick="removerHistorico(' + i + ')">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

function verHistoricoCompleto(idx) {
  var h = historicoIA[idx];
  if (!h) return;
  ultimaRespostaIA = h.resposta;
  ultimaPerguntaIA = h.pergunta;
  ultimoProvedorIA = h.provedor;
  verRespostaCompleta();
}

function reusarPergunta(idx) {
  var h = historicoIA[idx];
  if (!h) return;
  document.getElementById("iaPergunta").value = h.pergunta;
  document.getElementById("iaPergunta").scrollIntoView({ behavior:"smooth" });
}

function removerHistorico(idx) {
  historicoIA.splice(idx, 1);
  localStorage.setItem("cirurgiao_historico", JSON.stringify(historicoIA));
  renderizarHistorico();
}

function limparHistorico() {
  if (!confirm("Limpar todo o histórico de respostas?")) return;
  historicoIA = [];
  localStorage.removeItem("cirurgiao_historico");
  renderizarHistorico();
}

function baixarHistorico() {
  if (!historicoIA.length) { alert("Histórico vazio!"); return; }
  var texto = historicoIA.map(function(h) {
    return "═".repeat(60) +
      "\nDATA: " + h.data +
      "\nARQUIVO: " + (h.arquivo || "sem arquivo") +
      "\nPROVEDOR: " + h.provedor +
      "\nPERGUNTA: " + h.pergunta +
      "\nRESPOSTA:\n" + h.resposta;
  }).join("\n\n");
  baixarTexto(texto, "historico-ia-" + Date.now() + ".txt");
}

// ═══════════════════════════════════════
// NOTAS DE TRIAGEM
// ═══════════════════════════════════════
function confirmarNota() {
  var texto = document.getElementById("textoNota").value.trim();
  if (!texto) { alert("Digite alguma anotação!"); return; }
  notasTriagem.push({
    id: Date.now(),
    texto: texto,
    arquivo: nomArquivo,
    data: new Date().toLocaleString("pt-BR")
  });
  localStorage.setItem("cirurgiao_notas", JSON.stringify(notasTriagem));
  renderizarNotas();
  fecharModal("modalNota");
  document.getElementById("textoNota").value = "";
}

function salvarComoNota() {
  var conteudo = document.getElementById("areaVisualizacao").textContent;
  if (!conteudo || conteudo.length < 10) { alert("Nada para salvar!"); return; }
  document.getElementById("textoNota").value =
    document.getElementById("tituloVisualizacao").textContent + ":\n\n" +
    conteudo.substring(0, 2000);
  abrirModal("modalNota");
}

function renderizarNotas() {
  var container = document.getElementById("listaNotas");
  if (!notasTriagem.length) {
    container.innerHTML = '<div style="color:#64748b;font-size:12px;text-align:center;padding:10px;">Nenhuma anotação ainda.</div>';
    return;
  }
  container.innerHTML = notasTriagem.map(function(n, i) {
    return '<div class="nota-item">' +
      '<div class="nota-texto">' + n.texto.substring(0, 200) +
        (n.texto.length > 200 ? "..." : "") + '</div>' +
      '<div class="nota-meta">📄 ' + (n.arquivo || "sem arquivo") + ' · ' + n.data + '</div>' +
      '<div class="acoes-item" style="margin-top:6px;">' +
        '<button class="verde p" onclick="verNotaCompleta(' + i + ')">⛶ Ver</button>' +
        '<button class="ciano p" onclick="copiarNota(' + i + ')">📋 Copiar</button>' +
        '<button class="vermelho p" onclick="removerNota(' + i + ')">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

function verNotaCompleta(idx) {
  var n = notasTriagem[idx];
  if (!n) return;
  ultimaRespostaIA = n.texto;
  ultimaPerguntaIA = "Anotação de triagem";
  ultimoProvedorIA = "Anotação manual";
  document.getElementById("tituloRespostaIA").textContent = "📌 Anotação de Triagem";
  document.getElementById("metaRespostaIA").textContent = n.data + " · " + (n.arquivo || "sem arquivo");
  document.getElementById("conteudoRespostaIA").value = n.texto;
  abrirModal("modalRespostaIA");
}

function copiarNota(idx) {
  var n = notasTriagem[idx];
  if (!n) return;
  navigator.clipboard.writeText(n.texto).then(function() {
    alert("✅ Anotação copiada!");
  });
}

function removerNota(idx) {
  notasTriagem.splice(idx, 1);
  localStorage.setItem("cirurgiao_notas", JSON.stringify(notasTriagem));
  renderizarNotas();
}

function limparNotas() {
  if (!confirm("Limpar todas as anotações?")) return;
  notasTriagem = [];
  localStorage.removeItem("cirurgiao_notas");
  renderizarNotas();
}

function baixarNotas() {
  if (!notasTriagem.length) { alert("Nenhuma anotação!"); return; }
  var texto = notasTriagem.map(function(n, i) {
    return (i+1) + ". [" + n.data + "] " + (n.arquivo || "") + "\n" + n.texto;
  }).join("\n\n" + "─".repeat(60) + "\n\n");
  baixarTexto(texto, "notas-triagem-" + Date.now() + ".txt");
}

// ═══════════════════════════════════════
// UTILITÁRIOS GERAIS
// ═══════════════════════════════════════
function baixarTexto(texto, nomeArq) {
  var blob = new Blob([texto], { type:"text/plain;charset=utf-8" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = nomeArq;
  a.click();
  URL.revokeObjectURL(url);
}

function gerarManual() {
  if (!codigoOriginal) { alert("Carregue o arquivo primeiro!"); return; }
  var tem = function(s){ return new RegExp(s,"i").test(codigoOriginal); };
  var manual = "📖 MANUAL DO SEU CÓDIGO\n" + "═".repeat(60) + "\n\n";
  manual += "🔍 O QUE ESTE CÓDIGO FAZ:\n" + "─".repeat(40) + "\n";
  if (tem("localStorage"))              manual += "✅ Salva dados no navegador (localStorage)\n";
  if (tem("fetch\\("))                  manual += "✅ Faz chamadas para a internet (fetch/API)\n";
  if (tem("gemini"))                    manual += "✅ Usa a IA do Google Gemini\n";
  if (tem("openai|gpt-"))               manual += "✅ Usa OpenAI / ChatGPT\n";
  if (tem("groq"))                      manual += "✅ Usa Groq (IA rápida)\n";
  if (tem("capacitor"))                 manual += "📱 Pode virar APK (Capacitor)\n";
  if (tem("electron"))                  manual += "🖥️ Pode virar app de computador (Electron)\n";
  if (tem("processo|advogad|juridic"))  manual += "⚖️ Tem funcionalidades jurídicas\n";
  if (tem("replit\\.com|REPL_ID"))      manual += "\n⚠️ TEM VÍNCULOS COM A REPLIT!\n";
  var linhas = codigoOriginal.split("\n");
  var secoes = [];
  linhas.forEach(function(linha, i) {
    var trim = linha.trim();
    if (trim.match(/^function\s+\w+/))  secoes.push("[" + (i+1) + "] FUNÇÃO: " + trim.substring(0,60));
    if (trim.match(/^class\s+\w+/))     secoes.push("[" + (i+1) + "] CLASSE: " + trim.substring(0,60));
    if (trim.match(/^\/\/\s*.{5,}/))    secoes.push("[" + (i+1) + "] COMENTÁRIO: " + trim.substring(0,60));
  });
  manual += "\n📋 ESTRUTURA (" + secoes.length + " itens):\n" + "─".repeat(40) + "\n";
  secoes.slice(0, 80).forEach(function(s){ manual += s + "\n"; });
  if (secoes.length > 80) manual += "... e mais " + (secoes.length - 80) + " itens.\n";
  manual += "\n💡 RECOMENDAÇÃO:\n" + "─".repeat(40) + "\n";
  manual += "1. Clique em 🚨 Detectar Vínculos Replit\n";
  manual += "2. Clique em 🐛 Detectar Bugs\n";
  manual += "3. Use 🤖 Consultar IA para análise profunda\n";
  manual += "4. Salve as respostas com 📌 Anotar Triagem\n";
  mostrarNaVisualizacao("📖 MANUAL DO CÓDIGO", manual);
}

