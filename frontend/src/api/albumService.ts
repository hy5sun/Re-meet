import { apiClient } from "./instance";

type FetchMyAlbumParams = {
  page?: number;
  size?: number;
};

export const fetchMyAlbum = async ({ page = 1, size = 10 }: FetchMyAlbumParams) => {
  const response = await apiClient.get("/me/album", {
    params: { page, size },
  });
  return response.data;
};
