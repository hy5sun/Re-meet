import { Canvas, Image, filters } from "fabric";

export type FilterType =
  | "none"
  | "grayscale"
  | "sepia"
  | "brightness"
  | "vintage"
  | "polaroid"
  | "kodachrome"
  | "technicolor"
  | "contrast"
  | "saturation"
  | "blur"
  | "sharpen"
  | "invert"
  | "pixelate"
  | "blackwhite"
  | "brownie";

export interface FilterConfig {
  id: FilterType;
  name: string;
  apply: (image: Image) => void;
  cssFilter?: string;
}

export const filterPresets: FilterConfig[] = [
  {
    id: "none",
    name: "원본",
    apply: (image: Image) => {
      image.filters = [];
    },
  },
  {
    id: "brightness",
    name: "밝게",
    apply: (image: Image) => {
      image.filters = [new filters.Brightness({ brightness: 0.2 })];
    },
  },
  {
    id: "sharpen",
    name: "선명",
    apply: (image: Image) => {
      image.filters = [
        new filters.Convolute({
          matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0],
        }),
      ];
    },
  },
  {
    id: "contrast",
    name: "대비",
    apply: (image: Image) => {
      image.filters = [new filters.Contrast({ contrast: 0.3 })];
    },
  },
  {
    id: "saturation",
    name: "채도",
    apply: (image: Image) => {
      image.filters = [new filters.Saturation({ saturation: 0.5 })];
    },
  },
  {
    id: "kodachrome",
    name: "코다크롬",
    apply: (image: Image) => {
      image.filters = [new filters.Kodachrome()];
    },
  },
  {
    id: "polaroid",
    name: "폴라로이드",
    apply: (image: Image) => {
      image.filters = [new filters.Polaroid()];
    },
  },
  {
    id: "technicolor",
    name: "테크니컬러",
    apply: (image: Image) => {
      image.filters = [new filters.Technicolor()];
    },
  },
  {
    id: "grayscale",
    name: "흑백",
    apply: (image: Image) => {
      image.filters = [new filters.Grayscale()];
    },
  },
  {
    id: "blackwhite",
    name: "흑백강조",
    apply: (image: Image) => {
      image.filters = [new filters.BlackWhite()];
    },
  },
  {
    id: "vintage",
    name: "빈티지",
    apply: (image: Image) => {
      image.filters = [
        new filters.Sepia(),
        new filters.Contrast({ contrast: -0.1 }),
      ];
    },
  },
  {
    id: "sepia",
    name: "세피아",
    apply: (image: Image) => {
      image.filters = [new filters.Sepia()];
    },
  },
  {
    id: "brownie",
    name: "브라운",
    apply: (image: Image) => {
      image.filters = [new filters.Brownie()];
    },
  },
];

export const applyFilter = (
  canvas: Canvas,
  backgroundImage: Image | null,
  filterType: FilterType,
): void => {
  if (!backgroundImage) {
    console.warn("No background image found");
    return;
  }

  const filter = filterPresets.find((f) => f.id === filterType);
  if (filter) {
    filter.apply(backgroundImage);
    canvas.renderAll();
  }
};
