const PROMPTS = {
    corrigir: "Corrija o seguinte texto jurídico, melhorando a gramática, pontuação e clareza:\n\n{texto}",
    redacao: "Elabore uma redação jurídica profissional baseada no seguinte conteúdo:\n\n{texto}",
    lacunas: "Identifique lacunas, inconsistências e pontos que precisam de melhor fundamentação no texto:\n\n{texto}",
    resumir: "Resuma o seguinte texto jurídico de forma concisa, mantendo os pontos principais:\n\n{texto}",
    revisar: "Revise o seguinte texto jurídico, verificando conformidade com normas ABNT e linguagem jurídica:\n\n{texto}",
    refinar: "Refine o seguinte texto jurídico, melhorando a estrutura e argumentação:\n\n{texto}",
    simplificar: "Simplifique o seguinte texto jurídico, tornando-o mais acessível sem perder precisão:\n\n{texto}",
    minuta: "Gere uma minuta jurídica profissional baseada no seguinte conteúdo:\n\n{texto}",
    analisar: "Analise o seguinte texto jurídico, identificando questões legais, riscos e recomendações:\n\n{texto}",
};

const MODOS = [
    { id: "corrigir", label: "Corrigir Texto", icon: "✓" },
    { id: "redacao", label: "Redação Jurídica", icon: "✨" },
    { id: "lacunas", label: "Verificar Lacunas", icon: "🔍" },
];

const OUTRAS = [
    { id: "resumir", label: "Resumir", icon: "📄" },
    { id: "revisar", label: "Revisar", icon: "✓✓" },
    { id: "refinar", label: "Refinar", icon: "✨" },
    { id: "simplificar", label: "Linguagem Simples", icon: "💬" },
    { id: "minuta", label: "Gerar Minuta", icon: "✏️" },
    { id: "analisar", label: "Analisar", icon: "🔬" },
];

const SYSTEM_JURIDICO = `Você é um assistente jurídico especializado em direito brasileiro. 
Sua função é ajudar advogados com análise, redação e revisão de documentos jurídicos.
Sempre cite legislação relevante e jurisprudência quando apropriado.
Mantenha tom profissional e formal.`;

const FONTES = ["Times New Roman", "Arial", "Calibri", "Helvetica", "Georgia"];

const DEFAULT_WORD_FORMAT = {
    fonte: "Times New Roman",
    tamanho: 12,
    espacamento: 1.5,
    recuoParagrafo: 1.25,
    margemSuperior: 3,
    margemInferior: 2,
    margemEsquerda: 3,
    margemDireita: 2,
};

export { PROMPTS, MODOS, OUTRAS, SYSTEM_JURIDICO, FONTES, DEFAULT_WORD_FORMAT };
