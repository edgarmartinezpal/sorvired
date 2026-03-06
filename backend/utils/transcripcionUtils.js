import { pipeline, env } from '@huggingface/transformers';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import pkg from 'wavefile';
const { WaveFile } = pkg;

// Configurar ffmpeg para usar el binario estático
ffmpeg.setFfmpegPath(ffmpegStatic);
import fs from 'fs';
import path from 'path';
import Publicacion from '../bd/modelos/Publicacion.js';
import Notificacion from '../bd/modelos/Notificacion.js';

// Optimización de Transformers.js: Deshabilitar modelos remotos (si están en local) y definir caché
env.allowLocalModels = true;
env.useBrowserCache = false;
env.cacheDir = path.join(process.cwd(), '.cache', 'transformers');

/**
 * SERVICIO DE TRANSCRIPCIÓN (WHISPER)
 * Implementa un patrón Singleton para no recargar el modelo IA en cada publicación.
 */
class TranscriptionService {
    static instance = null;

    static async getInstance() {
        if (!this.instance) {
            // Se usa Whisper Tiny por su equilibrio entre velocidad y precisión en CPU
            this.instance = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
                quantized: true
            });
        }
        return this.instance;
    }
}

/**
 * PROCESO DE TRANSCRIPCIÓN ASÍNCRONO
 * Convierte el contenido multimedia a audio puro y lo procesa mediante IA para generar texto.
 * @param {string} publicacionId - Identificador del post.
 * @param {string} archivoRuta - Ubicación física del vídeo o audio.
 * @param {string} idioma - Idioma objetivo (por defecto español).
 */
export const procesarTranscripcionSegundoPlano = async (publicacionId, archivoRuta, idioma = 'spanish') => {
    const tempWav = `${archivoRuta}_temp.wav`;

    try {
        console.log(`[Transcripción] Iniciando procesamiento IA para: ${publicacionId}`);

        // 1. EXTRACCIÓN Y CONVERSIÓN (FFMPEG)
        // Whisper requiere un formato específico: WAV, 1 canal (mono), 16kHz
        await new Promise((resolve, reject) => {
            ffmpeg(archivoRuta)
                .toFormat('wav')
                .audioChannels(1)
                .audioFrequency(16000)
                .on('error', (err) => reject(err))
                .on('end', () => resolve())
                .save(tempWav);
        });

        // 2. PREPARACIÓN DE BUFFER PARA IA
        const buffer = fs.readFileSync(tempWav);
        const wav = new WaveFile(buffer);
        wav.toBitDepth('32f'); // Transformers.js requiere Float32
        const audioData = wav.getSamples();

        // Mezcla de canales si FFmpeg generó estéreo por error
        let float32Data;
        if (Array.isArray(audioData)) {
            float32Data = new Float32Array(audioData[0].length);
            for (let i = 0; i < audioData[0].length; i++) {
                let sum = 0;
                for (let ch = 0; ch < audioData.length; ch++) sum += audioData[ch][i];
                float32Data[i] = sum / audioData.length;
            }
        } else {
            float32Data = audioData;
        }

        // 3. INFERENCIA MEDIANTE WHISPER
        const transcriber = await TranscriptionService.getInstance();
        const output = await transcriber(float32Data, {
            language: idioma,
            task: 'transcribe',
            chunk_length_s: 30, // Procesa en fragmentos de 30s
            stride_length_s: 5,  // Solapamiento para mejorar precisión en cortes
        });

        const textoTranscrito = output.text.trim();

        // 4. ACTUALIZACIÓN DE BASE DE DATOS
        const publicacion = await Publicacion.findByIdAndUpdate(
            publicacionId,
            { transcripcion: textoTranscrito },
            { new: true }
        );

        if (publicacion) {
            // 5. NOTIFICACIÓN DE SISTEMA AL AUTOR
            await Notificacion.create({
                tipo: 'transcripcion',
                emisor: publicacion.autor,
                receptor: publicacion.autor,
                referencia: publicacion._id,
            });
            console.log(`✅ [Transcripción] Texto generado con éxito para ${publicacionId}`);
        }

    } catch (error) {
        console.error(`❌ [Transcripción] Fallo crítico en publicación ${publicacionId}:`, error);
    } finally {
        // Limpieza de archivos de trabajo temporales
        if (fs.existsSync(tempWav)) fs.unlinkSync(tempWav);
    }
};
