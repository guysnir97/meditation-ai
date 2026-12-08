/** Voice recording with live transcription where the browser supports it. */
type SR = {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};

export const speechRecognitionSupported = () =>
  "SpeechRecognition" in window || "webkitSpeechRecognition" in window;

export class VoiceRecorder {
  private media: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private recog: SR | null = null;
  private finalText = "";
  analyser: AnalyserNode | null = null;
  private ctx: AudioContext | null = null;
  onTranscript?: (text: string) => void;

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((m) => MediaRecorder.isTypeSupported(m));
    this.media = new MediaRecorder(this.stream, mime ? { mimeType: mime } : undefined);
    this.chunks = [];
    this.media.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.media.start(250);

    this.ctx = new AudioContext();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.ctx.createMediaStreamSource(this.stream).connect(this.analyser);

    const Ctor = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition;
    if (Ctor) {
      this.recog = new Ctor();
      this.recog.continuous = true;
      this.recog.interimResults = true;
      this.recog.lang = navigator.language || "en-US";
      this.recog.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) this.finalText += r[0].transcript + " ";
          else interim += r[0].transcript;
        }
        this.onTranscript?.((this.finalText + interim).trim());
      };
      this.recog.onerror = () => {};
      try { this.recog.start(); } catch { this.recog = null; }
    }
  }

  stop(): Promise<{ blob: Blob; transcript: string; mime: string }> {
    return new Promise((resolve) => {
      const media = this.media!;
      media.onstop = () => {
        const mime = media.mimeType || "audio/webm";
        resolve({ blob: new Blob(this.chunks, { type: mime }), transcript: this.finalText.trim(), mime });
        this.stream?.getTracks().forEach((t) => t.stop());
        this.ctx?.close();
      };
      this.recog?.stop();
      media.stop();
    });
  }
}
