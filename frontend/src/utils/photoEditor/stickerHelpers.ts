import {
  Canvas,
  Image as FabricImage,
  Text,
  Object as FabricObject,
} from "fabric";

export const addImageSticker = async (
  canvas: Canvas,
  stickerUrl: string,
): Promise<void> => {
  try {
    const img = await FabricImage.fromURL(stickerUrl, {
      crossOrigin: "anonymous",
    });

    img.set({
      left: canvas.width! / 2 - 50,
      top: canvas.height! / 2 - 50,
      scaleX: 0.3,
      scaleY: 0.3,
    });
    // robustly assign delete control and enable controls
    img.hasControls = true;
    img.controls = {
      ...img.controls,
      deleteControl: (FabricObject.prototype as any).controls.deleteControl,
    };
    // 커스텀 컨트롤에서 참조할 수 있도록 canvas 연결
    img.canvas = canvas;
    canvas.add(img);
    canvas.setActiveObject(img);
    canvas.renderAll();
  } catch (error) {
    console.error("Failed to add image sticker:", error);
  }
};

export const addTextSticker = (
  canvas: Canvas,
  text: string,
  options?: {
    fontSize?: number;
    fill?: string;
    fontFamily?: string;
  },
): void => {
  const textObj = new Text(text, {
    left: canvas.width! / 2,
    top: canvas.height! / 2,
    fontSize: options?.fontSize || 40,
    fill: options?.fill || "#000000",
    fontFamily: options?.fontFamily || "Arial",
    originX: "center",
    originY: "center",
    selectable: true,
    evented: true,
  });
  // robustly assign delete control and enable controls
  textObj.hasControls = true;
  textObj.controls = {
    ...textObj.controls,
    deleteControl: (FabricObject.prototype as any).controls.deleteControl,
  };
  // 커스텀 컨트롤에서 참조할 수 있도록 canvas 연결
  textObj.canvas = canvas;
  canvas.add(textObj);
  canvas.setActiveObject(textObj);
  canvas.renderAll();
};

export const deleteSelectedObject = (canvas: Canvas): void => {
  const activeObject = canvas.getActiveObject();
  if (activeObject) {
    canvas.remove(activeObject);
    canvas.renderAll();
  }
};

export const clearAllObjects = (canvas: Canvas): void => {
  const objects = canvas.getObjects();
  objects.forEach((obj: FabricObject) => {
    if (obj !== canvas.backgroundImage) {
      canvas.remove(obj);
    }
  });
  canvas.renderAll();
};
