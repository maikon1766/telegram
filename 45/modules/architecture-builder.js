// modules/architecture-builder.js
// Construtor de arquitetura

const ArchitectureBuilder = {
  arquitetura: {
    nome: 'Minha Arquitetura',
    componentes: [],
    conexoes: []
  },

  contador: 0,

  adicionarComponente(tipo, nome = null) {
    this.contador++;
    const id = `${tipo}-${this.contador}`;
    
    const novoComp = {
      id: id,
      tipo: tipo,
      nome: nome || this.obterNomePadrao(tipo),
      x: Math.random() * 600,
      y: Math.random() * 400,
      conexoes: []
    };

    this.arquitetura.componentes.push(novoComp);
    DiagramRenderer.adicionarComponente(novoComp);
    
    return novoComp;
  },

  obterNomePadrao(tipo) {
    const nomes = {
      frontend: 'Frontend',
      backend: 'Backend',
      database: 'Database',
      cache: 'Cache',
      api: 'API'
    };
    return nomes[tipo] || 'Componente';
  },

  conectar(id1, id2) {
    const comp1 = this.arquitetura.componentes.find(c => c.id === id1);
    const comp2 = this.arquitetura.componentes.find(c => c.id === id2);

    if (comp1 && comp2) {
      DiagramRenderer.adicionarConexao(id1, id2);
      comp1.conexoes.push(id2);
      return true;
    }
    return false;
  },

  remover(id) {
    this.arquitetura.componentes = this.arquitetura.componentes.filter(c => c.id !== id);
    this.arquitetura.conexoes = this.arquitetura.conexoes.filter(
      con => con.de !== id && con.para !== id
    );
    DiagramRenderer.removerComponente(id);
  },

  renomear(id, novoNome) {
    const comp = this.arquitetura.componentes.find(c => c.id === id);
    if (comp) {
      comp.nome = novoNome;
      DiagramRenderer.desenhar();
      return true;
    }
    return false;
  },

  listar() {
    return this.arquitetura.componentes.map(comp => 
      `${comp.id}: ${comp.nome} (${comp.tipo})`
    ).join('\n');
  },

  carregarTemplate(templateName) {
    const template = TEMPLATES[templateName];
    if (template) {
      this.arquitetura.componentes = JSON.parse(JSON.stringify(template.componentes));
      this.arquitetura.conexoes = [];

      DiagramRenderer.componentes = this.arquitetura.componentes;
      DiagramRenderer.conexoes = [];

      this.arquitetura.componentes.forEach(comp => {
        comp.conexoes.forEach(conexao => {
          DiagramRenderer.adicionarConexao(comp.id, conexao);
        });
      });

      DiagramRenderer.desenhar();
      return true;
    }
    return false;
  },

  exportar() {
    return JSON.stringify(this.arquitetura, null, 2);
  },

  limpar() {
    this.arquitetura = {
      nome: 'Minha Arquitetura',
      componentes: [],
      conexoes: []
    };
    this.contador = 0;
    DiagramRenderer.componentes = [];
    DiagramRenderer.conexoes = [];
    DiagramRenderer.desenhar();
  }
};

console.log('✓ ArchitectureBuilder carregado');