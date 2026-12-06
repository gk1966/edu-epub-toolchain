// GENERATED COPY — edit app/shared/ and run npm run sync-shared
export function chunkSentences(text, max = 200) {
  const sentences = String(text).match(/[^.!?。！？]+(?:[.!?。！？]+\s*|$)|[.!?。！？]+/gu) || [];
  const chunks = [];
  for (let sentence of sentences) {
    while (sentence.length > max) {
      let end = sentence.lastIndexOf(' ', max);
      if (end < max / 2) end = max;
      chunks.push(sentence.slice(0, end)); sentence = sentence.slice(end);
    }
    if (sentence) chunks.push(sentence);
  }
  return chunks;
}
export class TTS {
  constructor({ synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance, onHighlight = () => {}, onEnd = () => {} } = {}) {
    Object.assign(this, { synth, Utterance, onHighlight, onEnd }); this.run = 0;
  }
  voices() { return this.synth?.getVoices() || []; }
  speak(text, { voice, rate = 1, lang = 'en' } = {}) {
    this.stop();
    if (!this.synth || !this.Utterance) throw new Error('Web Speech is unavailable');
    const run = this.run; const chunks = chunkSentences(text); let index = 0; let offset = 0;
    const next = () => {
      if (run !== this.run) return;
      if (index >= chunks.length) { this.onHighlight(null); this.onEnd(); return; }
      const chunk = chunks[index++];
      const utterance = new this.Utterance(chunk);
      utterance.rate = Math.min(2, Math.max(0.5, Number(rate) || 1)); utterance.lang = lang;
      if (voice) utterance.voice = voice;
      utterance.onstart = () => this.onHighlight({ text: chunk, start: offset, end: offset + chunk.length });
      utterance.onend = () => { offset += chunk.length; next(); };
      utterance.onerror = () => { if (run === this.run) { this.stop(); this.onEnd({ error: true }); } };
      this.synth.speak(utterance);
    };
    next();
  }
  pause() { this.synth?.pause(); }
  resume() { this.synth?.resume(); }
  stop() { this.run++; this.synth?.cancel(); this.onHighlight(null); }
}
