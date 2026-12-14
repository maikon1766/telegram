// modules/app.js
// Lógica principal

const App = {
  inicializar() {
    DiagramRenderer.inicializar();
    this.configurarEventos();
    this.atualizarComandosDisponiveis();
    console.log('✓ App inicializado');
  },

  configurarEventos() {
    const canvas = document.getElementById('canvas');

    canvas.addEventListener('dragover', (e) => {
      e.preventDefault();
      canvas.style.opacity = '0.8';
    });

    canvas.addEventListener('dragleave', () => {
      canvas.style.opacity = '1';
    });

    canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      canvas.style.opacity = '1';
      const tipo = e.dataTransfer.getData('tipo');
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - 60;
      const y = e.clientY - rect.top - 40;

      const comp = ArchitectureBuilder.adicionarComponente(tipo);
      comp.x = Math.max(0, Math.min(x, canvas.width - 120));
      comp.y = Math.max(0, Math.min(y, canvas.height - 80));
      DiagramRenderer.desenhar();
    });
  },

  iniciarDrag(event, tipo) {
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('tipo', tipo);
  },

  carregarTemplate(templateName) {
    const sucesso = ArchitectureBuilder.carregarTemplate(templateName);
    if (sucesso) {
      UI.mostrarNotificacao(`✓ Template "${TEMPLATES[templateName].nome}" carregado!`, 'success');
    }
  },

  mudarAba(aba) {
    document.querySelectorAll('.tab-content').forEach(el => {
      el.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(el => {
      el.classList.remove('active');
    });

    document.getElementById(`aba-${aba}`).classList.add('active');
    event.target.classList.add('active');

    if (aba === 'codigo') {
      this.atualizarPreview();
    } else if (aba === 'comandos') {
      this.atualizarComandosDisponiveis();
    }
  },

  executarComando(event) {
    if (event.key !== 'Enter') return;

    const input = document.getElementById('comandoInput');
    const comando = input.value.trim();

    if (!comando) return;

    const resultado = CommandExecutor.executar(comando);
    UI.mostrarNotificacao(resultado, resultado.includes('❌') ? 'error' : 'success');

    input.value = '';
    DiagramRenderer.desenhar();
  },

  gerarCodigo() {
    const opcoes = {
      frontend: document.getElementById('gerarFrontend').checked,
      backend: document.getElementById('gerarBackend').checked,
      docker: document.getElementById('gerarDocker').checked
    };

    const codigo = CodeGenerator.gerarCodigo(opcoes);
    document.getElementById('codigoPreview').textContent = codigo;
    UI.mostrarNotificacao('✓ Código gerado!', 'success');
  },

  atualizarPreview() {
    this.gerarCodigo();
  },

  atualizarComandosDisponiveis() {
    const grid = document.getElementById('comandosGrid');
    grid.innerHTML = COMANDOS_DISPONIVEIS.map(cmd => `
      <div class="comando-card">
        <div class="comando-titulo">${cmd.comando}</div>
        <div class="comando-desc">${cmd.descricao}</div>
        <div class="comando-exemplo">Ex: ${cmd.exemplo}</div>
      </div>
    `).join('');
  },

  exportarArquitetura() {
    const dados = ArchitectureBuilder.exportar();
    const blob = new Blob([dados], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'arquitetura.json';
    link.click();
    URL.revokeObjectURL(url);
    UI.mostrarNotificacao('✓ Arquitetura exportada!', 'success');
  },

  limpar() {
    if (confirm('Limpar toda a arquitetura?')) {
      ArchitectureBuilder.limpar();
      UI.mostrarNotificacao('✓ Arquitetura limpa', 'success');
    }
  }
};

// UI Helper
const UI = {
  mostrarNotificacao(mensagem, tipo = 'success') {
    const notif = document.getElementById('notification');
    notif.textContent = mensagem;
    notif.className = `notification show ${tipo}`;
    setTimeout(() => notif.classList.remove('show'), 3000);
  }
};

// Inicializar
window.addEventListener('load', () => {
  App.inicializar();
});
