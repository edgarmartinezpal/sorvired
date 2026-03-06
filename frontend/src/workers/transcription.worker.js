import { pipeline, env } from '@huggingface/transformers';

/**
 * CONFIGURACIÓN DEL ENTORNO TRANSFORMERS.JS
 * Forzamos el uso de modelos locales o remotos según la configuración y habilitamos
 * el caché del navegador para no descargar el modelo (77MB aprox) en cada uso.
 */
env.allowLocalModels = false;
env.useBrowserCache = true;

/**
 * CLASE SINGLETON PARA EL PIPELINE DE TRANSCRIPCIÓN
 * Asegura que el modelo Whisper se cargue una sola vez en memoria dentro del Worker.
 */
class TranscriptionPipeline {
    static task = 'automatic-speech-recognition';
    static model = 'Xenova/whisper-tiny'; // Versión optimizada y ligera del modelo original de OpenAI
    static instance = null;

    static async getInstance(progress_callback = null) {
        if (this.instance === null) {
            this.instance = await pipeline(this.task, this.model, {
                progress_callback,
                quantized: true // Versión cuantizada para menor uso de RAM y CPU
            });
        }
        return this.instance;
    }
}

/**
 * ESCUCHADOR DE MENSAJES DEL HILO PRINCIPAL
 * Este worker recibe el audio pre-procesado y devuelve el texto transcrito.
 */
self.onmessage = async (event) => {
    const { audio, language } = event.data;

    try {
        // Obtener instancia del modelo y reportar progreso de carga
        const transcriber = await TranscriptionPipeline.getInstance((x) => {
            self.postMessage({ status: 'progress', progress: x });
        });

        // Ejecutar la inferencia (transcripción)
        const output = await transcriber(audio, {
            language: language || 'spanish', // Idioma de destino
            task: 'transcribe',
            chunk_length_s: 30, // Ventana de audio procesada
            stride_length_s: 5,  // Solapamiento para evitar cortes entre piezas de audio
        });

        // Enviar resultado final al hilo principal
        self.postMessage({ status: 'complete', output: output.text });
    } catch (error) {
        // Notificar errores durante la transcripción
        self.postMessage({ status: 'error', error: error.message });
    }
};
