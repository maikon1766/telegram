/**
 * Módulo de armazenamento local (IndexedDB + LocalStorage)
 */

const DB_NAME = 'ConsultaJuridica';
const DB_VERSION = 1;

let db = null;

async function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            
            // Stores
            if (!database.objectStoreNames.contains('config')) {
                database.createObjectStore('config', { keyPath: 'id' });
            }
            if (!database.objectStoreNames.contains('historico')) {
                database.createObjectStore('historico', { keyPath: 'id', autoIncrement: true });
            }
            if (!database.objectStoreNames.contains('ementas')) {
                database.createObjectStore('ementas', { keyPath: 'id' });
            }
            if (!database.objectStoreNames.contains('templates')) {
                database.createObjectStore('templates', { keyPath: 'id' });
            }
            if (!database.objectStoreNames.contains('prompts')) {
                database.createObjectStore('prompts', { keyPath: 'id' });
            }
            if (!database.objectStoreNames.contains('wordFormat')) {
                database.createObjectStore('wordFormat', { keyPath: 'id' });
            }
        };
    });
}

async function getConfig() {
    if (!db) await initDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(['config'], 'readonly');
        const store = transaction.objectStore('config');
        const request = store.get('main');
        request.onsuccess = () => {
            resolve(request.result || {
                vozAtiva: false,
                vozVelocidade: 1,
                modeloAtivo: 'demo',
                chave1: '',
                chave2: '',
                chave3: '',
                chave4: '',
                chaveDemo: '',
            });
        };
    });
}

async function saveConfig(cfg) {
    if (!db) await initDB();
    const current = await getConfig();
    const updated = { ...current, ...cfg, id: 'main' };
    
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['config'], 'readwrite');
        const store = transaction.objectStore('config');
        const request = store.put(updated);
        request.onsuccess = () => resolve(updated);
        request.onerror = () => reject(request.error);
    });
}

async function addHistorico(item) {
    if (!db) await initDB();
    const data = new Date().toISOString();
    
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['historico'], 'readwrite');
        const store = transaction.objectStore('historico');
        const request = store.add({ ...item, data });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function getHistorico() {
    if (!db) await initDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(['historico'], 'readonly');
        const store = transaction.objectStore('historico');
        const request = store.getAll();
        request.onsuccess = () => {
            resolve((request.result || []).reverse());
        };
    });
}

async function saveEmenta(titulo, categoria, texto) {
    if (!db) await initDB();
    const id = `ementa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['ementas'], 'readwrite');
        const store = transaction.objectStore('ementas');
        const request = store.put({ id, titulo, categoria, texto });
        request.onsuccess = () => resolve({ id, titulo, categoria, texto });
        request.onerror = () => reject(request.error);
    });
}

async function getEmentas() {
    if (!db) await initDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(['ementas'], 'readonly');
        const store = transaction.objectStore('ementas');
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
    });
}

async function deleteEmenta(id) {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['ementas'], 'readwrite');
        const store = transaction.objectStore('ementas');
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

async function saveTemplate(nome, conteudo) {
    if (!db) await initDB();
    const id = `tpl_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['templates'], 'readwrite');
        const store = transaction.objectStore('templates');
        const request = store.put({ id, nome, conteudo });
        request.onsuccess = () => resolve({ id, nome, conteudo });
        request.onerror = () => reject(request.error);
    });
}

async function getTemplates() {
    if (!db) await initDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(['templates'], 'readonly');
        const store = transaction.objectStore('templates');
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
    });
}

async function deleteTemplate(id) {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['templates'], 'readwrite');
        const store = transaction.objectStore('templates');
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

async function savePromptLib(nome, texto) {
    if (!db) await initDB();
    const id = `prompt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['prompts'], 'readwrite');
        const store = transaction.objectStore('prompts');
        const request = store.put({ id, nome, texto });
        request.onsuccess = () => resolve({ id, nome, texto });
        request.onerror = () => reject(request.error);
    });
}

async function getPromptsLib() {
    if (!db) await initDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(['prompts'], 'readonly');
        const store = transaction.objectStore('prompts');
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
    });
}

async function deletePromptLib(id) {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['prompts'], 'readwrite');
        const store = transaction.objectStore('prompts');
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

async function saveWordFormat(fmt) {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['wordFormat'], 'readwrite');
        const store = transaction.objectStore('wordFormat');
        const request = store.put({ id: 'main', ...fmt });
        request.onsuccess = () => resolve(fmt);
        request.onerror = () => reject(request.error);
    });
}

async function getWordFormat() {
    if (!db) await initDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(['wordFormat'], 'readonly');
        const store = transaction.objectStore('wordFormat');
        const request = store.get('main');
        request.onsuccess = () => {
            const result = request.result;
            resolve(result || {
                fonte: "Times New Roman",
                tamanho: 12,
                espacamento: 1.5,
                recuoParagrafo: 1.25,
                margemSuperior: 3,
                margemInferior: 2,
                margemEsquerda: 3,
                margemDireita: 2,
            });
        };
    });
}

export {
    initDB,
    getConfig,
    saveConfig,
    addHistorico,
    getHistorico,
    saveEmenta,
    getEmentas,
    deleteEmenta,
    saveTemplate,
    getTemplates,
    deleteTemplate,
    savePromptLib,
    getPromptsLib,
    deletePromptLib,
    saveWordFormat,
    getWordFormat,
};
