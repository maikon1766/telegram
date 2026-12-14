/**
 * Módulo OCR com Tesseract.js
 */

async function processarImagemOCR(file) {
    try {
        // Mostrar loading
        const loadingEl = document.getElementById('loadingSpinner');
        if (loadingEl) loadingEl.style.display = 'inline';
        
        const { createWorker } = Tesseract;
        const worker = await createWorker('por');
        
        // Processar imagem
        const result = await worker.recognize(file);
        const conteudo = result.data.text;
        
        await worker.terminate();
        
        // Adicionar ao input
        const inputText = document.getElementById('inputText');
        inputText.value = inputText.value 
            ? `${inputText.value}\n\n[OCR - ${file.name}]\n${conteudo}`
            : conteudo;
        inputText.dispatchEvent(new Event('input'));
        
        if (loadingEl) loadingEl.style.display = 'none';
        
        return {
            sucesso: true,
            conteudo: conteudo,
            arquivo: file.name,
        };
    } catch (erro) {
        console.error('Erro OCR:', erro);
        alert(`Erro ao processar OCR: ${erro.message}`);
        return {
            sucesso: false,
            erro: erro.message,
        };
    }
}

export { processarImagemOCR };
