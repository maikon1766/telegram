// modules/command-executor.js
// Executor de comandos

const CommandExecutor = {
  historico: [],

  executar(comando) {
    const partes = comando.trim().toLowerCase().split(/\s+/);
    const cmd = partes[0];

    let resultado = '';

    switch (cmd) {
      case 'add':
        resultado = this.cmdAdd(partes);
        break;
      case 'connect':
        resultado = this.cmdConnect(partes);
        break;
      case 'remove':
        resultado = this.cmdRemove(partes);
        break;
      case 'rename':
        resultado = this.cmdRename(partes);
        break;
      case 'list':
        resultado = this.cmdList();
        break;
      case 'clear':
        resultado = this.cmdClear();
        break;
      case 'help':
        resultado = this.cmdHelp();
        break;
      default:
        resultado = '❌ Comando não reconhecido. Digite "help" para ajuda.';
    }

    this.historico.push({ comando, resultado });
    return resultado;
  },

  cmdAdd(partes) {
    const tipo = partes[1];
    if (!tipo) return '❌ Tipo não especificado. Use: add <tipo>';

    const comp = ArchitectureBuilder.adicionarComponente(tipo);
    return `✓ ${comp.tipo} adicionado: ${comp.id}`;
  },

  cmdConnect(partes) {
    const id1 = partes[1];
    const id2 = partes[2];

    if (!id1 || !id2) return '❌ IDs não especificados. Use: connect <id1> <id2>';

    const sucesso = ArchitectureBuilder.conectar(id1, id2);
    return sucesso ? `✓ Conectado: ${id1} → ${id2}` : '❌ Componentes não encontrados';
  },

  cmdRemove(partes) {
    const id = partes[1];
    if (!id) return '❌ ID não especificado. Use: remove <id>';

    ArchitectureBuilder.remover(id);
    return `✓ ${id} removido`;
  },

  cmdRename(partes) {
    const id = partes[1];
    const novoNome = partes.slice(2).join(' ');

    if (!id || !novoNome) return '❌ Sintaxe: rename <id> <novo-nome>';

    const sucesso = ArchitectureBuilder.renomear(id, novoNome);
    return sucesso ? `✓ ${id} renomeado para: ${novoNome}` : '❌ Componente não encontrado';
  },

  cmdList() {
    const lista = ArchitectureBuilder.listar();
    return lista || '❌ Nenhum componente adicionado';
  },

  cmdClear() {
    ArchitectureBuilder.limpar();
    return '✓ Arquitetura limpa';
  },

  cmdHelp() {
    return COMANDOS_DISPONIVEIS.map(c => 
      `${c.comando}\n  ${c.descricao}\n  Ex: ${c.exemplo}`
    ).join('\n\n');
  }
};

console.log('✓ CommandExecutor carregado');
