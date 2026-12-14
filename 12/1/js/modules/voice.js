/**
 * Módulo de síntese e reconhecimento de voz
 */

let mediaRecorder = null;
let audioChunks = [];

async function iniciarDitado() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];
        
        mediaRecorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
        };
        
        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            await transcreverAudio(audioBlob);
        };
        
        mediaRecorder.start();
        return true;
    } catch (erro) {
        console.error('Erro ao iniciar ditado:', erro);
        alert('Erro ao acessar o microfone: ' + erro.message);
        return false;
    }
}

function pararDitado() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
}

async function transcreverAudio(audioBlob) {
    try {
        const config = await getConfig();
        const groqKey = [config.chave1, config.chave2, config.chave3, config.chave4, config.chaveDemo]
            .find(k => k && k.startsWith('gsk_'));
        
        if (!groqKey) {
            alert('Chave Groq necessária para transcrever áudio. Configure em Configurações.');
            return;
        }
        
        const formData = new FormData();
        formData.append('file', audioBlob, 'audio.webm');
        formData.append('model', 'whisper-large-v3');
        formData.append('language', 'pt');
        formData.append('response_format', 'json');
        
        const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${groqKey}`,
            },
            body: formData,
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.text) {
                const inputText = document.getElementById('inputText');
                inputText.value = inputText.value ? `${inputText.value}\n${data.text}` : data.text;
                inputText.dispatchEvent(new Event('input'));
            }
        } else {
            const error = await response.text();
            alert(`Erro na transcrição: ${error.slice(0, 200)}`);
        }
    } catch (erro) {
        console.error('Erro ao transcrever:', erro);
        alert('Erro ao transcrever áudio: ' + erro.message);
    }
}

async function falarResultado(texto, velocidade = 1) {
    try {
        const utterance = new SpeechSynthesisUtterance(texto);
        utterance.lang = 'pt-BR';
        utterance.rate = velocidade;
        window.speechSynthesis.speak(utterance);
    } catch (erro) {
        console.error('Erro ao falar:', erro);
    }
}

function pararVoz() {
    window.speechSynthesis.cancel();
}

export {
    iniciarDitado,
    pararDitado,
    transcreverAudio,
    falarResultado,
    pararVoz,
};
