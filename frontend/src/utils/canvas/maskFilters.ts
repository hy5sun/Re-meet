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
  