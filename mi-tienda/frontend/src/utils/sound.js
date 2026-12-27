// Un único tono breve. Antes del primer clic en la página el navegador no permite sonidos: se omite
export const playDing = () => {
  const audio = new AudioContext();
  if (audio.state !== 'running') {
    audio.close();
    return;
  }
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.frequency.value = 880;
  volume.gain.setValueAtTime(0.25, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
  tone.connect(volume).connect(audio.destination);
  tone.onended = () => audio.close();
  tone.start();
  tone.stop(audio.currentTime + 0.6);
};
