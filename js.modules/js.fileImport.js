/**
 * Módulo de importação de arquivos com suporte a OCR
 */

async function importarArquivo(file, geminiKey = null) {
    const nome = file.name;
    const tipo = file.type;
    
    // Detectar tipo de arquivo
    if (tipo.includes('image')) {
        return await processarImagem(file, geminiKey);
    } else if (tipo.includes('pdf')) {
        return await processarPDF(file, geminiKey);
    } else if (tipo.includes('word') || tipo.includes('document')) {
        return await processarWord(file);
    } else if (tipo.includes('text')) {
        return await processarTexto(file);
    } else {
        throw new Error(`Tipo de arquivo não suportado: ${tipo}`);
    }
}

async function processarImagem(file, geminiKey) {
    try {
        // Usar Tesseract para OCR
        const { createWorker } = Tesseract;
        const worker = await createWorker('por');
        
        const result = await worker.recognize(file);
        const conteudo = result.data.text;
        
        await worker.terminate();
        
        return {
            nome: file.name,
            conteudo: conteudo.trim(),
            metodo: 'OCR (Tesseract)',
        };
    } catch (erro) {
        throw new Error(`Erro ao processar imagem: ${erro.message}`);
    }
}

async function processarPDF(file, geminiKey) {
    try {
        // Usar pdf.js ou similar
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        
        let conteudo = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            conteudo += textContent.items.map(item => item.str).join(' ') + '\n';
        }
        
        return {
            nome: file.name,
            conteudo: conteudo.trim(),
            metodo: 'PDF Text Extraction',
        };
    } catch (erro) {
        throw new Error(`Erro ao processar PDF: ${erro.message}`);
    }
}

async function processarWord(file) {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const doc = new docx.Document(arrayBuffer);
        
        let conteudo = '';
        doc.body.forEach(paragraph => {
            conteudo += paragraph.text + '\n';
        });
        
        return {
            nome: file.name,
            conteudo: conteudo.trim(),
            metodo: 'Word Document',
        };
    } catch (erro) {
        throw new Error(`Erro ao processar Word: ${erro.message}`);
    }
}

async function processarTexto(file) {
    try {
        const conteudo = await file.text();
        return {
            nome: file.name,
            conteudo: conteudo.trim(),
            metodo: 'Text File',
        };
    } catch (erro) {
        throw new Error(`Erro ao processar arquivo de texto: ${erro.message}`);
    }
}

export { importarArquivo };
