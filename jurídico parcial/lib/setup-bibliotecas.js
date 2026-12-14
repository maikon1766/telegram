/**
 * Script de inicialização e configuração das bibliotecas externas
 * Executar após carregar todas as bibliotecas
 */

// ─── CONFIGURAÇÃO MARKED (Markdown) ───
if (typeof marked !== 'undefined') {
    marked.setOptions({
        breaks: true,
        gfm: true,
        pedantic: false,
        sanitize: false,
        smartLists: true,
        smartypants: true,
    });
}

// ─── CONFIGURAÇÃO MOMENT.JS ───
if (typeof moment !== 'undefined') {
    moment.locale('pt-br');
}

// ─── CONFIGURAÇÃO PDF.JS ───
if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// ─── CONFIGURAÇÃO TOASTR ───
if (typeof toastr !== 'undefined') {
    toastr.options = {
        closeButton: true,
        debug: false,
        newestOnTop: true,
        progressBar: true,
        positionClass: 'toast-bottom-right',
        preventDuplicates: false,
        onclick: null,
        showDuration: '300',
        hideDuration: '1000',
        timeOut: '5000',
        extendedTimeOut: '1000',
        showEasing: 'swing',
        hideEasing: 'linear',
        showMethod: 'fadeIn',
        hideMethod: 'fadeOut',
    };
}

// ─── CONFIGURAÇÃO SWEETALERT2 ───
if (typeof Swal !== 'undefined') {
    Swal.mixin({
        toast: false,
        position: 'center',
        showConfirmButton: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        },
    });
}

// ─── CONFIGURAÇÃO HIGHLIGHT.JS ───
if (typeof hljs !== 'undefined') {
    hljs.highlightAll();
}

// ─── HELPER: CONVERTER MARKDOWN PARA HTML ───
function renderizarMarkdown(markdown) {
    if (typeof marked !== 'undefined') {
        return marked.parse(markdown);
    }
    return markdown;
}

// ─── HELPER: FORMATAR DATA COM MOMENT ───
function formatarDataComMoment(data, formato = 'DD/MM/YYYY HH:mm') {
    if (typeof moment !== 'undefined') {
        return moment(data).format(formato);
    }
    return new Date(data).toLocaleString('pt-BR');
}

// ─── HELPER: SANITIZAR HTML ───
function sanitizarHtml(html) {
    if (typeof DOMPurify !== 'undefined') {
        return DOMPurify.sanitize(html);
    }
    return html;
}

// ─── HELPER: BUSCA FUZZY ───
function buscarFuzzy(lista, termo, opcoes = {}) {
    if (typeof Fuse !== 'undefined') {
        const fuse = new Fuse(lista, {
            keys: opcoes.keys || ['titulo', 'texto'],
            threshold: opcoes.threshold || 0.3,
            ...opcoes,
        });
        return fuse.search(termo).map(resultado => resultado.item);
    }
    return lista;
}

// ─── HELPER: NOTIFICAÇÃO TOAST ───
function notificacaoToast(mensagem, tipo = 'info') {
    if (typeof toastr !== 'undefined') {
        toastr[tipo](mensagem);
    } else {
        console.log(`[${tipo.toUpperCase()}] ${mensagem}`);
    }
}

// ─── HELPER: DIÁLOGO SWEETALERT ───
async function dialogoConfirmacao(titulo, mensagem, textoBotao = 'Confirmar') {
    if (typeof Swal !== 'undefined') {
        const resultado = await Swal.fire({
            title: titulo,
            text: mensagem,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#3a9a5a',
            cancelButtonColor: '#d94a4a',
            confirmButtonText: textoBotao,
            cancelButtonText: 'Cancelar',
        });
        return resultado.isConfirmed;
    }
    return confirm(`${titulo}\n\n${mensagem}`);
}

// ─── HELPER: EXPORTAR PARA EXCEL ───
function exportarParaExcel(dados, nomeArquivo = 'dados') {
    if (typeof XLSX !== 'undefined') {
        const ws = XLSX.utils.json_to_sheet(dados);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Dados');
        XLSX.writeFile(wb, `${nomeArquivo}.xlsx`);
    } else {
        console.error('XLSX não carregado');
    }
}

// ─── HELPER: CONVERTER HTML PARA PDF ───
async function converterHtmlParaPdf(elemento, nomeArquivo = 'documento') {
    if (typeof html2pdf !== 'undefined') {
        const opt = {
            margin: 10,
            filename: `${nomeArquivo}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' },
        };
        html2pdf().set(opt).from(elemento).save();
    } else {
        console.error('html2pdf não carregado');
    }
}

// ─── HELPER: CRIPTOGRAFAR TEXTO ───
function criptografarTexto(texto, chave) {
    if (typeof CryptoJS !== 'undefined') {
        return CryptoJS.AES.encrypt(texto, chave).toString();
    }
    return texto;
}

// ─── HELPER: DESCRIPTOGRAFAR TEXTO ───
function descriptografarTexto(textoCriptografado, chave) {
    if (typeof CryptoJS !== 'undefined') {
        const bytes = CryptoJS.AES.decrypt(textoCriptografado, chave);
        return bytes.toString(CryptoJS.enc.Utf8);
    }
    return textoCriptografado;
}

// ─── HELPER: CRIAR GRÁFICO ───
function criarGrafico(canvasId, tipo, dados, opcoes = {}) {
    if (typeof Chart !== 'undefined') {
        const ctx = document.getElementById(canvasId).getContext('2d');
        return new Chart(ctx, {
            type: tipo,
            data: dados,
            options: opcoes,
        });
    }
}

// ─── HELPER: DRAG AND DROP ───
function ativarDragDrop(seletor, callback) {
    if (typeof Sortable !== 'undefined') {
        Sortable.create(document.querySelector(seletor), {
            animation: 150,
            onEnd: callback,
        });
    }
}

export {
    renderizarMarkdown,
    formatarDataComMoment,
    sanitizarHtml,
    buscarFuzzy,
    notificacaoToast,
    dialogoConfirmacao,
    exportarParaExcel,
    converterHtmlParaPdf,
    criptografarTexto,
    descriptografarTexto,
    criarGrafico,
    ativarDragDrop,
};
