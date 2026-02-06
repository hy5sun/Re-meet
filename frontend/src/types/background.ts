export type BackgroundType = "COLOR" | "UPLOAD";

export interface RoomBackground {
  id: string;
  roomId: string;
  backgroundType: BackgroundType;
  detail: {
    colorCode?: string;
    imageUrl?: string;
  };
  createdAt: string;
}
