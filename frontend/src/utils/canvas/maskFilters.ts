/**
 * Connected Components 분석으로 가장 큰 영역만 남기기
 */
export function filterLargestComponent(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): void {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const visited = new Uint8Array(width * height);
    const components: Array<{ area: number; x: number; y: number }> = [];
  
    // 1. 모든 영역 찾기
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const pixelIdx = idx * 4;
  
        if (visited[idx] || data[pixelIdx] < 128) continue;
  
        const area = floodFill(data, visited, width, height, x, y);
        components.push({ area, x, y });
      }
    }
  
    // 2. 가장 큰 영역만 남기기
    if (components.length > 1) {
      components.sort((a, b) => b.area - a.area);
      visited.fill(0);
  
      for (let i = 1; i < components.length; i++) {
        floodFillRemove(data, visited, width, height, components[i].x, components[i].y);
      }
    }
  
    ctx.putImageData(imageData, 0, 0);
  }
  
  function floodFill(
    data: Uint8ClampedArray,
    visited: Uint8Array,
    width: number,
    height: number,
    startX: number,
    startY: number
  ): number {
    const stack: [number, number][] = [[startX, startY]];
    let area = 0;
  
    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      const idx = y * width + x;
  
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      if (visited[idx]) continue;
      if (data[idx * 4] < 128) continue;
  
      visited[idx] = 1;
      area++;
  
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  
    return area;
  }
  
  function floodFillRemove(
    data: Uint8ClampedArray,
    visited: Uint8Array,
    width: number,
    height: number,
    startX: number,
    startY: number
  ): void {
    const stack: [number, number][] = [[startX, startY]];
  
    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      const idx = y * width + x;
  
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      if (visited[idx]) continue;
      if (data[idx * 4] < 128) continue;
  
      visited[idx] = 1;
      data[idx * 4] = 0;
  
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  
  /**
   * 마스크에 blur 적용
   */
  export function applyBlur(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    radius: number
  ): void {
    ctx.filter = `blur(${radius}px)`;
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = 'none';
  }

  /**
   * 알파 채널에 임계값 적용(이진화)
   */
  export function applyThreshold(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    threshold: number
  ): void {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
  
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3]; 
      data[i + 3] = alpha >= threshold ? 255 : 0;
    }
  
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Edge Color Blending (다층 경계 버전)
   * 이진화된 마스크(0 or 255)에서 경계를 검출하여 배경색과 블렌딩
   * blendDepth만큼 안쪽 레이어까지 점진적으로 블렌딩
   */
  export function applyEdgeBlending(
    foregroundCtx: CanvasRenderingContext2D,
    backgroundCtx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sampleRadius: number = 5,
    blendDepth: number = 2
  ): void {
    const fgImageData = foregroundCtx.getImageData(0, 0, width, height);
    const fgData = fgImageData.data;
    
    const bgImageData = backgroundCtx.getImageData(0, 0, width, height);
    const bgData = bgImageData.data;
    
    // 다층 경계 검출 및 블렌딩
    const edgeMap = new Uint8Array(width * height); // 경계 거리 저장
    
    // 1단계: 경계 거리 계산 (0 = 배경, 1+ = 경계로부터 거리)
    for (let layer = 1; layer <= blendDepth; layer++) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const mapIdx = y * width + x;
          const alpha = fgData[idx + 3];
          
          // 이미 처리됐거나 배경이면 스킵
          if (edgeMap[mapIdx] > 0 || alpha === 0) continue;
          
          // 주변 검사 (layer 거리)
          let hasBackgroundNearby = false;
          for (let dy = -layer; dy <= layer; dy++) {
            for (let dx = -layer; dx <= layer; dx++) {
              if (dx === 0 && dy === 0) continue;
              
              const nx = x + dx;
              const ny = y + dy;
              
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const nIdx = (ny * width + nx) * 4;
                if (fgData[nIdx + 3] === 0) {
                  hasBackgroundNearby = true;
                  break;
                }
              }
            }
            if (hasBackgroundNearby) break;
          }
          
          if (hasBackgroundNearby) {
            edgeMap[mapIdx] = layer;
          }
        }
      }
    }
    
    // 2단계: 경계별 블렌딩 적용
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const mapIdx = y * width + x;
        const edgeLayer = edgeMap[mapIdx];
        
        if (edgeLayer > 0) {
          // 배경색 샘플링
          let bgR = 0, bgG = 0, bgB = 0, count = 0;
          
          for (let dy = -sampleRadius; dy <= sampleRadius; dy++) {
            for (let dx = -sampleRadius; dx <= sampleRadius; dx++) {
              const ny = y + dy;
              const nx = x + dx;
              
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const nIdx = (ny * width + nx) * 4;
                
                if (fgData[nIdx + 3] === 0) {
                  bgR += bgData[nIdx];
                  bgG += bgData[nIdx + 1];
                  bgB += bgData[nIdx + 2];
                  count++;
                }
              }
            }
          }
          
          if (count > 0) {
            const avgBgR = bgR / count;
            const avgBgG = bgG / count;
            const avgBgB = bgB / count;
            
            // 레이어별 블렌딩 강도 (1=50%, 2=30%, 3=15%)
            const blendRatio = Math.max(0.15, 0.5 / edgeLayer);
            
            fgData[idx] = fgData[idx] * (1 - blendRatio) + avgBgR * blendRatio;
            fgData[idx + 1] = fgData[idx + 1] * (1 - blendRatio) + avgBgG * blendRatio;
            fgData[idx + 2] = fgData[idx + 2] * (1 - blendRatio) + avgBgB * blendRatio;
          }
        }
      }
    }
    
    foregroundCtx.putImageData(fgImageData, 0, 0);
  }

  /**
   * Morphological Erosion (침식)
   * 마스크를 안쪽으로 수축 → 뒤 사람의 얇은 영역 제거
   */
  export function applyErosion(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    radius: number
  ): void {
    if (radius === 0) return;
    
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const output = new Uint8ClampedArray(data.length);
    
    // 알파 채널만 처리 (RGB는 복사)
    for (let i = 0; i < data.length; i += 4) {
      output[i] = data[i];
      output[i + 1] = data[i + 1];
      output[i + 2] = data[i + 2];
    }
    
    // Erosion: 주변 픽셀 중 최소값 선택
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let minAlpha = 255;
        
        // 커널 영역에서 최소값 찾기
        for (let ky = -radius; ky <= radius; ky++) {
          for (let kx = -radius; kx <= radius; kx++) {
            const ny = y + ky;
            const nx = x + kx;
            
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const idx = (ny * width + nx) * 4 + 3;
              minAlpha = Math.min(minAlpha, data[idx]);
            }
          }
        }
        
        const outIdx = (y * width + x) * 4 + 3;
        output[outIdx] = minAlpha;
      }
    }
    
    ctx.putImageData(new ImageData(output, width, height), 0, 0);
  }

  /**
   * Morphological Dilation (팽창)
   * 마스크를 바깥으로 확장 → 앞 사람 손가락/디테일 복원
   */
  export function applyDilation(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    radius: number
  ): void {
    if (radius === 0) return;
    
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const output = new Uint8ClampedArray(data.length);
    
    // 알파 채널만 처리 (RGB는 복사)
    for (let i = 0; i < data.length; i += 4) {
      output[i] = data[i];
      output[i + 1] = data[i + 1];
      output[i + 2] = data[i + 2];
    }
    
    // Dilation: 주변 픽셀 중 최대값 선택
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let maxAlpha = 0;
        
        // 커널 영역에서 최대값 찾기
        for (let ky = -radius; ky <= radius; ky++) {
          for (let kx = -radius; kx <= radius; kx++) {
            const ny = y + ky;
            const nx = x + kx;
            
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const idx = (ny * width + nx) * 4 + 3;
              maxAlpha = Math.max(maxAlpha, data[idx]);
            }
          }
        }
        
        const outIdx = (y * width + x) * 4 + 3;
        output[outIdx] = maxAlpha;
      }
    }
    
    ctx.putImageData(new ImageData(output, width, height), 0, 0);
  }
  