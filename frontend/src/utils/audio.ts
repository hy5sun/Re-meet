/**
 * window 객체에 webkitAudioContext 타입을 확장합니다.
 */
interface Window {
  webkitAudioContext?: typeof AudioContext;
}

/**
 * 오디오 파일을 주어진 구간만큼 잘라서 새로운 Blob(WAV)으로 반환하는 함수
 */
export async function cropAudio(file: File, start: number, end: number): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  
  // window를 Window 타입으로 캐스팅하여 webkitAudioContext 접근 허용
  const AudioContextClass = window.AudioContext || (window as unknown as Window).webkitAudioContext;
  
  if (!AudioContextClass) {
    throw new Error("AudioContext is not supported in this browser");
  }

  const audioContext = new AudioContextClass();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  const sampleRate = audioBuffer.sampleRate;
  const startFrame = Math.floor(start * sampleRate);
  const endFrame = Math.floor(end * sampleRate);
  const frameCount = endFrame - startFrame;

  if (frameCount <= 0) {
    throw new Error("Invalid trim range");
  }

  const newBuffer = audioContext.createBuffer(
    audioBuffer.numberOfChannels,
    frameCount,
    sampleRate
  );

  for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
    const channelData = audioBuffer.getChannelData(i);
    const newChannelData = newBuffer.getChannelData(i);
    for (let j = 0; j < frameCount; j++) {
      newChannelData[j] = channelData[startFrame + j];
    }
  }

  return bufferToWav(newBuffer);
}

function bufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const bufferArray = new ArrayBuffer(length);
  const view = new DataView(bufferArray);
  const channels = [];
  let i;
  let sample;
  let offset = 0;
  let pos = 0;

  // [수정] data 타입을 number로 명시하여 any를 제거합니다.
  function setUint16(data: number) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    view.setUint32(pos, data, true);
    pos += 4;
  }

  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); 
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); 
  setUint32(16); 
  setUint16(1); 
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan); 
  setUint16(numOfChan * 2); 
  setUint16(16); 

  setUint32(0x61746164); 
  setUint32(length - pos - 4); 

  for (i = 0; i < buffer.numberOfChannels; i++)
    channels.push(buffer.getChannelData(i));

  while (pos < buffer.length) {
    for (i = 0; i < numOfChan; i++) {
      sample = Math.max(-1, Math.min(1, channels[i][pos]));
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; 
      view.setInt16(44 + offset, sample, true);
      offset += 2;
    }
    pos++;
  }

  return new Blob([bufferArray], { type: "audio/wav" });
}