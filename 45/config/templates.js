// config/templates.js
// Templates de arquitetura

const TEMPLATES = {
  'web-app': {
    nome: 'Web App',
    descricao: 'Aplicação web com frontend e backend',
    componentes: [
      {
        id: 'frontend-1',
        tipo: 'frontend',
        nome: 'React/Vue',
        x: 100,
        y: 100,
        conexoes: ['backend-1']
      },
      {
        id: 'backend-1',
        tipo: 'backend',
        nome: 'Node.js/Express',
        x: 350,
        y: 100,
        conexoes: ['database-1']
      },
      {
        id: 'database-1',
        tipo: 'database',
        nome: 'PostgreSQL',
        x: 600,
        y: 100,
        conexoes: []
      }
    ]
  },

  'mobile-app': {
    nome: 'Mobile App',
    descricao: 'Aplicação mobile com backend',
    componentes: [
      {
        id: 'mobile-1',
        tipo: 'frontend',
        nome: 'React Native',
        x: 100,
        y: 100,
        conexoes: ['api-1']
      },
      {
        id: 'api-1',
        tipo: 'api',
        nome: 'REST API',
        x: 350,
        y: 100,
        conexoes: ['backend-1']
      },
      {
        id: 'backend-1',
        tipo: 'backend',
        nome: 'Python/Django',
        x: 600,
        y: 100,
        conexoes: ['database-1', 'cache-1']
      },
      {
        id: 'database-1',
        tipo: 'database',
        nome: 'MongoDB',
        x: 600,
        y: 250,
        conexoes: []
      },
      {
        id: 'cache-1',
        tipo: 'cache',
        nome: 'Redis',
        x: 600,
        y: 400,
        conexoes: []
      }
    ]
  },

  'full-stack': {
    nome: 'Full Stack',
    descricao: 'Arquitetura completa com múltiplos serviços',
    componentes: [
      {
        id: 'frontend-1',
        tipo: 'frontend',
        nome: 'Next.js',
        x: 50,
        y: 100,
        conexoes: ['api-1']
      },
      {
        id: 'mobile-1',
        tipo: 'frontend',
        nome: 'Flutter',
        x: 50,
        y: 250,
        conexoes: ['api-1']
      },
      {
        id: 'api-1',
        tipo: 'api',
        nome: 'GraphQL',
        x: 300,
        y: 150,
        conexoes: ['backend-1', 'backend-2']
      },
      {
        id: 'backend-1',
        tipo: 'backend',
        nome: 'Node.js',
        x: 550,
        y: 50,
        conexoes: ['database-1', 'cache-1']
      },
      {
        id: 'backend-2',
        tipo: 'backend',
        nome: 'Python',
        x: 550,
        y: 250,
        conexoes: ['database-2']
      },
      {
        id: 'database-1',
        tipo: 'database',
        nome: 'PostgreSQL',
        x: 800,
        y: 50,
        conexoes: []
      },
      {
        id: 'database-2',
        tipo: 'database',
        nome: 'MongoDB',
        x: 800,
        y: 250,
        conexoes: []
      },
      {
        id: 'cache-1',
        tipo: 'cache',
        nome: 'Redis',
        x: 800,
        y: 150,
        conexoes: []
      }
    ]
  }
};

const COMANDOS_DISPONIVEIS = [
  {
    comando: 'add <tipo>',
    descricao: 'Adicionar componente (frontend, backend, database, cache, api)',
    exemplo: 'add backend'
  },
  {
    comando: 'connect <id1> <id2>',
    descricao: 'Conectar dois componentes',
    exemplo: 'connect frontend-1 backend-1'
  },
  {
    comando: 'remove <id>',
    descricao: 'Remover componente',
    exemplo: 'remove backend-1'
  },
  {
    comando: 'rename <id> <novo-nome>',
    descricao: 'Renomear componente',
    exemplo: 'rename backend-1 Express Server'
  },
  {
    comando: 'list',
    descricao: 'Listar todos os componentes',
    exemplo: 'list'
  },
  {
    comando: 'clear',
    descricao: 'Limpar toda a arquitetura',
    exemplo: 'clear'
  }
];

console.log('✓ Templates carregados');