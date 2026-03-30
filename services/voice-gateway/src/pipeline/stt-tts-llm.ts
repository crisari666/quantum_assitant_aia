/**
 * Skeleton streaming pipeline (Deepgram STT, LLM HTTP, ElevenLabs TTS).
 * Env keys are read when wiring real clients; this module only exposes span hooks.
 */

export type LatencySpanName =
  | 'stt_first_partial'
  | 'stt_final'
  | 'llm_first_token'
  | 'tts_first_audio';

export function logLatencySpan(name: LatencySpanName, meta: Record<string, unknown> = {}): void {
  const t = performance.now();
  console.log(JSON.stringify({ span: name, at_ms: t, ...meta }));
}

export type PipelineEnv = {
  deepgramApiKey?: string;
  elevenLabsApiKey?: string;
  llmBaseUrl?: string;
};

/** Placeholder: wire HTTP/streaming clients here. */
export function createPipelineSkeleton(_env: PipelineEnv) {
  return {
    async onAudioChunk(_pcm: Buffer): Promise<void> {
      logLatencySpan('stt_first_partial', { stub: true });
    },
    async finalizeUtterance(): Promise<void> {
      logLatencySpan('stt_final', { stub: true });
      logLatencySpan('llm_first_token', { stub: true });
      logLatencySpan('tts_first_audio', { stub: true });
    },
  };
}
