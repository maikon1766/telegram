// modules/diagram-renderer.js
// Renderização do diagrama

const DiagramRenderer = {
  canvas: null,
  ctx: null,
  componentes: [],
  conexoes: [],

  inicializar() {
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.redimensionar();
    window.addEventListener('resize', () => this.redimensionar());
  },

  redimensionar() {
    const container = this.canvas.parentElement;
    this.canvas.width = container.clientWidth;
    this.canvas.height = container.clientHeight;
    this.desenhar();
  },

  desenhar() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Desenhar conexões
    this.desenharConexoes();
    
    // Desenhar componentes
    this.desenharComponentes();
  },

  desenharConexoes() {
    this.conexoes.forEach(conexao => {
      const comp1 = this.componentes.find(c => c.id === conexao.de);
      const comp2 = this.componentes.find(c => c.id === conexao.para);

      if (comp1 && comp2) {
        this.ctx.strokeStyle = '#667eea';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(comp1.x + 60, comp1.y + 40);
        this.ctx.lineTo(comp2.x, comp2.y + 40);
        this.ctx.stroke();

        // Seta
        const angle = Math.atan2(comp2.y - comp1.y, comp2.x - comp1.x);
        this.ctx.fillStyle = '#667eea';
        this.ctx.beginPath();
        this.ctx.moveTo(comp2.x, comp2.y + 40);
        this.ctx.lineTo(comp2.x - 10 * Math.cos(angle - Math.PI / 6), comp2.y + 40 - 10 * Math.sin(angle - Math.PI / 6));
        this.ctx.lineTo(comp2.x - 10 * Math.cos(angle + Math.PI / 6), comp2.y + 40 - 10 * Math.sin(angle + Math.PI / 6));
        this.ctx.fill();
      }
    });
  },

  desenharComponentes() {
    this.componentes.forEach(comp => {
      this.desenharComponente(comp);
    });
  },

  desenharComponente(comp) {
    const cores = {
      frontend: '#4299e1',
      backend: '#48bb78',
      database: '#ed8936',
      cache: '#9f7aea',
      api: '#f56565'
    };

    const cor = cores[comp.tipo] || '#a0aec0';

    // Retângulo
    this.ctx.fillStyle = cor;
    this.ctx.fillRect(comp.x, comp.y, 120, 80);

    // Borda
    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(comp.x, comp.y, 120, 80);

    // Ícone
    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 24px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(this.obterIcone(comp.tipo), comp.x + 60, comp.y + 25);

    // Texto
    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 12px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(comp.nome, comp.x + 60, comp.y + 55);
  },

  obterIcone(tipo) {
    const ícones = {
      frontend: '💻',
      backend: '⚙️',
      database: '🗄️',
      cache: '⚡',
      api: '🔌'
    };
    return ícones[tipo] || '📦';
  },

  adicionarComponente(comp) {
    this.componentes.push(comp);
    this.desenhar();
  },

  removerComponente(id) {
    this.componentes = this.componentes.filter(c => c.id !== id);
    this.conexoes = this.conexoes.filter(con => con.de !== id && con.para !== id);
    this.desenhar();
  },

  adicionarConexao(de, para) {
    if (!this.conexoes.find(c => c.de === de && c.para === para)) {
      this.conexoes.push({ de, para });
      this.desenhar();
    }
  },

  obterComponenteEm(x, y) {
    return this.componentes.find(comp => 
      x >= comp.x && x <= comp.x + 120 &&
      y >= comp.y && y <= comp.y + 80
    );
  }
};

console.log('✓ DiagramRenderer carregado');