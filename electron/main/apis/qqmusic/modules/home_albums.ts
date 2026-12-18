/**
 * QM 首页新碟上架
 *
 * 读内地新碟，专辑页认 MID，没有 MID 的丢掉
 */

import type { QMAlbumItem } from "@shared/types/platform/qqmusic";
import { qmRequest } from "../core/request";
import type { QMModule } from "../core/types";

interface NewAlbumSinger {
  name?: string;
}

interface NewAlbumItem {
  mid?: string;
  name?: string;
  singers?: NewAlbumSinger[];
  song_count?: number;
  photo?: { pic_mid?: string };
}

interface NewAlbumData {
  albums?: NewAlbumItem[];
}

/** 首页展示数 */
const LIMIT = 12;
/** 内地 */
const AREA_MAINLAND = 1;

/**
 * 按专辑图 MID 拼封面
 * @param picMid - 上游图片 MID
 * @returns 300 边长封面；没有 MID 时返回空
 */
const coverOf = (picMid: string | undefined): string | undefined =>
  picMid ? `https://y.gtimg.cn/music/photo_new/T002R300x300M000${picMid}.jpg` : undefined;

/**
 * 把新碟收成共享专辑
 * @param item - 上游专辑
 * @returns 带 MID 的专辑；没有 MID 时返回空
 */
const toAlbum = (item: NewAlbumItem): QMAlbumItem[] => {
  const id = item.mid || "";
  if (!id) return [];
  const artist = (item.singers ?? [])
    .map((singer) => singer.name)
    .filter((name): name is string => Boolean(name))
    .join(" / ");
  return [
    {
      id,
      name: item.name ?? "",
      cover: coverOf(item.photo?.pic_mid),
      artist,
      trackCount: item.song_count ?? 0,
    },
  ];
};

/**
 * 读取首页新碟上架
 * @returns 内地新碟，最多 12 张
 */
const homeAlbums: QMModule = async () => {
  const data = await qmRequest<NewAlbumData>(
    "newalbum.NewAlbumServer",
    "get_new_album_info",
    { area: AREA_MAINLAND, start: 0, sin: 0, num: LIMIT },
    { auth: false, session: false },
  );
  return { code: 200, albums: (data.albums ?? []).flatMap(toAlbum) };
};

export default homeAlbums;
