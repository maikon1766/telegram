/**
 * Módulo de exportação em múltiplos formatos
 * Suporta: TXT, DOCX (Word), Markdown, RTF
 */

async function exportarTXT(conteudo, nomeArquivo = 'documento') {
    const blob = new Blob([conteudo], { type: 'text/plain;charset=utf-8' });
    downloadFile(blob, `${nomeArquivo}.txt`);
}

async function exportarMarkdown(conteudo, nomeArquivo = 'documento') {
    const blob = new Blob([conteudo], { type: 'text/markdown;charset=utf-8' });
    downloadFile(blob, `${nomeArquivo}.md`);
}

async function exportarWord(conteudo, nomeArquivo = 'documento', formato = null) {
    try {
        const wordFormat = formato || await getWordFormat();
        
        // Usar docx library
        const { Document, Packer, Paragraph, TextRun, AlignmentType, convertInchesToTwip } = docx;
        
        const paragraphs = conteudo.split('\n').map(linha => {
            return new Paragraph({
                text: linha.trim() || '',
                alignment: AlignmentType.JUSTIFIED,
                spacing: {
                    line: wordFormat.espacamento * 240,
                    lineRule: 'auto',
                },
                indent: {
                    firstLine: convertInchesToTwip(wordFormat.recuoParagrafo / 2.54),
                },
                run: new TextRun({
                    font: wordFormat.fonte,
                    size: wordFormat.tamanho * 2,
                }),
            });
        });
        
        const doc = new Document({
            sections: [{
                properties: {
                    page: {
                        margins: {
                            top: convertInchesToTwip(wordFormat.margemSuperior / 2.54),
                            bottom: convertInchesToTwip(wordFormat.margemInferior / 2.54),
                            left: convertInchesToTwip(wordFormat.margemEsquerda / 2.54),
                            right: convertInchesToTwip(wordFormat.margemDireita / 2.54),
                        },
                    },
                },
                children: paragraphs,
            }],
        });
        
        const blob = await Packer.toBlob(doc);
        downloadFile(blob, `${nomeArquivo}.docx`);
    } catch (erro) {
        console.error('Erro ao exportar Word:', erro);
        alert(`Erro ao exportar Word: ${erro.message}`);
    }
}

async function exportarRTF(conteudo, nomeArquivo = 'documento', formato = null) {
    const wordFormat = formato || await getWordFormat();
    const rtf = textoParaRtf(conteudo, wordFormat);
    const blob = new Blob([rtf], { type: 'application/rtf' });
    downloadFile(blob, `${nomeArquivo}.rtf`);
}

function textoParaRtf(texto, fmt) {
    const CM_TO_TWIPS = 567;
    const ptHalfPts = fmt.tamanho * 2;
    const lineSpacingTwips = Math.round(fmt.espacamento * 240);
    const indentTwips = Math.round(fmt.recuoParagrafo * CM_TO_TWIPS);
    const mSup = Math.round(fmt.margemSuperior * CM_TO_TWIPS);
    const mInf = Math.round(fmt.margemInferior * CM_TO_TWIPS);
    const mEsq = Math.round(fmt.margemEsquerda * CM_TO_TWIPS);
    const mDir = Math.round(fmt.margemDireita * CM_TO_TWIPS);

    const escapado = texto
        .replace(/\\/g, '\\\\')
        .replace(/\{/g, '\\{')
        .replace(/\}/g, '\\}')
        .split('\n')
        .map(linha => 
            linha.trim() === '' 
                ? '\\par' 
                : `\\fi${indentTwips}\\sl${lineSpacingTwips}\\slmult1 ${linha}\\par`
        )
        .join('\n');

    return (
        `{\\rtf1\\ansi\\ansicpg1252\\deff0\\deflang1046\n` +
        `{\\fonttbl{\\f0\\froman\\fprq2\\fcharset0 ${fmt.fonte};}}\n` +
        `{\\colortbl;\\red0\\green0\\blue0;}\n` +
        `\\viewkind4\\uc1\n` +
        `\\margt${mSup}\\margb${mInf}\\margl${mEsq}\\margr${mDir}\n` +
        `\\pard\\f0\\fs${ptHalfPts}\\lang1046 ${escapado}\n}`
    );
}

function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

async function copiarParaClipboard(texto) {
    try {
        await navigator.clipboard.writeText(texto);
        return true;
    } catch (erro) {
        console.error('Erro ao copiar:', erro);
        return false;
    }
}

export {
    exportarTXT,
    exportarMarkdown,
    exportarWord,
    exportarRTF,
    copiarParaClipboard,
};
