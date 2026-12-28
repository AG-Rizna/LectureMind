export const MAX_SINGLE_AUDIO_BYTES = 2.5 * 1024 * 1024;
export const DEFAULT_AUDIO_CHUNK_SECONDS = 110;
export const TARGET_AUDIO_SAMPLE_RATE = 12000;

/**
 * Downmix multi-channel PCM samples to mono and linearly resample to the target sample rate.
 * Pure TypeScript so it runs safely in both browsers and Node unit tests.
 */
export function mixAndResampleToMono16k(
  channels: Float32Array[],
  sourceSampleRate: number,
  targetSampleRate = TARGET_AUDIO_SAMPLE_RATE,
): Float32Array {
  if (!channels.length || channels[0].length === 0) {
    return new Float32Array(0);
  }
  const safeSourceRate = sourceSampleRate > 0 ? sourceSampleRate : targetSampleRate;
  const safeTargetRate = targetSampleRate > 0 ? targetSampleRate : TARGET_AUDIO_SAMPLE_RATE;
  const sourceLength = channels[0].length;
  const channelCount = channels.length;

  const mono = new Float32Array(sourceLength);
  for (let c = 0; c < channelCount; c++) {
    const ch = channels[c];
    for (let i = 0; i < sourceLength; i++) {
      mono[i] += (ch[i] ?? 0) / channelCount;
    }
  }

  if (safeSourceRate === safeTargetRate) {
    return mono;
  }

  const ratio = safeSourceRate / safeTargetRate;
  const outputLength = Math.max(1, Math.round(sourceLength / ratio));
  const resampled = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcPos = i * ratio;
    const idx = Math.floor(srcPos);
    const nextIdx = Math.min(idx + 1, sourceLength - 1);
    const frac = srcPos - idx;
    resampled[i] = mono[idx] + (mono[nextIdx] - mono[idx]) * frac;
  }

  return resampled;
}

/**
 * Encode mono Float32 PCM samples into a standalone 16-bit PCM WAV byte array.
 */
export function encodeWavMono16Bit(
  samples: Float32Array,
  sampleRate = TARGET_AUDIO_SAMPLE_RATE,
): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM audio format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Split a mono PCM buffer into standalone WAV chunk byte arrays sized safely under Vercel's 4.5 MB limit.
 */
export function sliceMonoPcmIntoWavChunks(
  monoSamples: Float32Array,
  sampleRate = TARGET_AUDIO_SAMPLE_RATE,
  chunkSeconds = DEFAULT_AUDIO_CHUNK_SECONDS,
): Uint8Array[] {
  if (monoSamples.length === 0) return [];
  const samplesPerChunk = Math.max(sampleRate, Math.floor(sampleRate * chunkSeconds));
  const chunks: Uint8Array[] = [];

  for (let start = 0; start < monoSamples.length; start += samplesPerChunk) {
    const end = Math.min(start + samplesPerChunk, monoSamples.length);
    const slice = monoSamples.subarray(start, end);
    chunks.push(encodeWavMono16Bit(slice, sampleRate));
  }

  return chunks;
}

export interface SplitAudioOptions {
  maxSingleBytes?: number;
  chunkSeconds?: number;
  onStatus?: (message: string) => void;
}

/**
 * Keep small audio files intact; decode and split larger recordings (e.g. 12 MB–50 MB)
 * in the browser into <= 2.64 MB 12 kHz mono WAV clips (~3.52 MB base64) so uploads stay under Vercel limits with fewer API calls.
 */
export async function splitAudioFileForUpload(
  file: File,
  options: SplitAudioOptions = {},
): Promise<File[]> {
  const maxSingleBytes = options.maxSingleBytes ?? MAX_SINGLE_AUDIO_BYTES;
  const chunkSeconds = options.chunkSeconds ?? DEFAULT_AUDIO_CHUNK_SECONDS;
  const onStatus = options.onStatus;

  if (file.size <= maxSingleBytes) {
    return [file];
  }

  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (!AudioCtx) {
    throw new Error(
      'Your browser does not support splitting large audio files. Please upload an audio clip under 4 MB or use a modern browser.',
    );
  }

  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  onStatus?.(`Preparing ${sizeMb} MB audio...`);

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(arrayBuffer);
    } catch {
      throw new Error(
        `Could not decode "${file.name}" in the browser. Try converting it to MP3, M4A, or WAV and uploading again.`,
      );
    }

    const channels: Float32Array[] = [];
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      channels.push(decoded.getChannelData(c));
    }

    const mono16k = mixAndResampleToMono16k(
      channels,
      decoded.sampleRate,
      TARGET_AUDIO_SAMPLE_RATE,
    );
    const wavChunks = sliceMonoPcmIntoWavChunks(
      mono16k,
      TARGET_AUDIO_SAMPLE_RATE,
      chunkSeconds,
    );

    if (wavChunks.length === 0) {
      throw new Error('The selected audio file contains no readable audio samples.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'lecture-audio';
    return wavChunks.map((bytes, idx) => {
      const partName =
        wavChunks.length === 1
          ? `${baseName}.wav`
          : `${baseName}-part-${idx + 1}.wav`;
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      return new File([copy.buffer], partName, { type: 'audio/wav' });
    });
  } finally {
    await ctx.close().catch(() => undefined);
  }
}
