# 아바타 음성 재생 증폭 및 클리핑 방지

> 날짜: 2026-02-11
> 관련 파일: `frontend/src/utils/voice.ts`

---

## 1. Web Audio API GainNode를 이용한 음량 증폭

### 배경
아바타 음성(인사말 등) 재생 시 기본 볼륨이 너무 작아서 사용자가 잘 듣지 못하는 문제가 있었음. `HTMLAudioElement`의 `volume` 속성은 최대 1.0까지만 지원하므로 1.0 이상으로 증폭하려면 Web Audio API가 필요함.

### 구현
`playAudioUrl` 함수에서 Web Audio API 파이프라인을 구성:

```
source → gain(1.5) → compressor → destination
```

```typescript
const GAIN_VALUE = 1.5;

const ctx = getAudioContext();
let source = sourceCache.get(audio);
if (!source) {
  source = ctx.createMediaElementSource(audio);
  sourceCache.set(audio, source);
}
const gainNode = ctx.createGain();
gainNode.gain.value = GAIN_VALUE;
source.connect(gainNode).connect(compressor).connect(ctx.destination);
```

### 주요 포인트
- `audio.crossOrigin = "anonymous"` 설정 필요 (CORS 오디오 소스에 Web Audio API 적용 시)
- `MediaElementAudioSourceNode`는 하나의 `HTMLAudioElement`에 한 번만 생성 가능하므로 `WeakMap`으로 캐싱
- `AudioContext`는 싱글톤으로 관리 (closed 상태면 재생성)
- `onended`에서 `gainNode.disconnect()` 호출하여 정리

---

## 2. DynamicsCompressor를 이용한 클리핑 방지

### 문제
GainNode로 볼륨을 증폭하면 원본 오디오에서 이미 큰 부분(피크)이 0dBFS를 초과하여 클리핑(찢어지는 소리)이 발생함.

### 원인
디지털 오디오는 0dBFS(full scale)가 최대치임. gain 증폭 시 피크 구간이 0dBFS를 초과하면 파형이 잘림.

### 시도한 방안
Web Audio API 내장 `DynamicsCompressorNode`를 GainNode 뒤에 추가. 별도 외부 라이브러리 없이 해결.

### 결과
증폭된 오디오에서 피크 부분이 압축되어 찢어지는 소리 없이 전체적으로 큰 볼륨 유지.

### 수정 내용

```typescript
const compressor = ctx.createDynamicsCompressor();
compressor.threshold.value = -24; // 이 dB 이상이면 압축 시작
compressor.knee.value = 12;       // 압축 곡선 부드러움 정도
compressor.ratio.value = 8;       // 압축 비율 (8:1)
compressor.attack.value = 0.003;  // 압축 시작 반응 속도 (초)
compressor.release.value = 0.15;  // 압축 해제 속도 (초)

source.connect(gainNode).connect(compressor).connect(ctx.destination);
```

### 파라미터 설명

| 파라미터 | 값 | 의미 |
|---------|-----|------|
| `threshold` | -24 dB | 이 레벨을 초과하는 신호에 압축 적용 |
| `knee` | 12 dB | threshold 전후로 12dB 구간에 걸쳐 점진적으로 압축 적용. 값이 클수록 자연스러운 전환 |
| `ratio` | 8:1 | threshold 초과분을 1/8로 줄임. 예: 8dB 초과 → 1dB만 통과 |
| `attack` | 0.003초 (3ms) | 피크에 빠르게 반응하여 클리핑 방지 |
| `release` | 0.15초 (150ms) | 피크 이후 적당히 빠르게 원래 레벨로 복귀하여 자연스러운 청취감 유지 |

### 정리 (cleanup)

재생 종료 시 노드를 disconnect하여 메모리 누수 방지:

```typescript
audio.onended = () => {
  if (activeAudio === audio) {
    activeAudio = null;
  }
  gainNode.disconnect();
  compressor.disconnect();
};
```
