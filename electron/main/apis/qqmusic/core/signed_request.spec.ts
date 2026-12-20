import { createDecipheriv } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@main/database/sessions", () => ({
  getSessionCookies: () => ({ uin: "123456", qm_keyst: "saved-key" }),
  saveSessionCookies: vi.fn(),
  clearSessionCookies: vi.fn(),
}));
vi.mock("@main/utils/logger", () => ({ coreLog: { info: vi.fn(), warn: vi.fn() } }));

import { clearQQMusicCookies, mergeQQMusicCookies, qmSignedRequest } from "./request";

const fetchMock = vi.fn();
const REQUEST_KEY = Buffer.from("bd305f10d0ff74b6ef54dab835b5e1cf", "hex");

/**
 * 解开测试里发出的 ag-1 正文
 * @param body - 请求体
 * @returns 加密前的 JSON
 */
const decryptAg1 = (body: Buffer): string => {
  const nonce = body.subarray(0, 12);
  const tag = body.subarray(body.length - 16);
  const cipher = createDecipheriv("aes-128-gcm", REQUEST_KEY, nonce);
  cipher.setAuthTag(tag);
  return Buffer.concat([
    cipher.update(body.subarray(12, body.length - 16)),
    cipher.final(),
  ]).toString("utf8");
};

describe("QM 签名加密写入", () => {
  beforeEach(() => {
    clearQQMusicCookies();
    mergeQQMusicCookies({ uin: "123456", qm_keyst: "saved-key" });
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("正文走 ag-1，签名仍对加密前的 JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: 0, request: { code: 0, data: { retCode: 0 } } })),
    );

    await expect(
      qmSignedRequest("music.musicasset.PlaylistDetailWrite", "AddSonglist", {
        dirId: 201,
        v_songInfo: [{ songId: 42, songType: 1 }],
      }),
    ).resolves.toEqual({ retCode: 0 });

    const [url, init] = fetchMock.mock.calls[0] as [
      string,
      { body: string; headers: Record<string, string> },
    ];
    const parsed = new URL(url);
    expect(parsed.hostname).toBe("u6.y.qq.com");
    expect(parsed.pathname).toBe("/cgi-bin/musics.fcg");
    expect(parsed.searchParams.get("encoding")).toBe("ag-1");
    expect(parsed.searchParams.get("sign")).toMatch(/^zzc/);
    expect(init.headers["Content-Type"]).toBe("text/plain");
    expect(typeof init.body).toBe("string");
    expect(JSON.parse(decryptAg1(Buffer.from(init.body, "base64")))).toMatchObject({
      comm: { ct: 19, cv: 2191 },
      request: {
        method: "AddSonglist",
        param: { dirId: 201, v_songInfo: [{ songId: 42, songType: 1 }] },
      },
    });
  });

  it("80105 直接失败，不改用明文重试", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: 0, request: { code: 80105, data: {} } })),
    );
    await expect(
      qmSignedRequest("music.musicasset.PlaylistDetailWrite", "DelSonglist", {}),
    ).rejects.toThrow("80105");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(typeof fetchMock.mock.calls[0][1].body).toBe("string");
  });

  it("ag-1 返回按循环异或解开后再读业务码", async () => {
    const RESPONSE_KEY = Buffer.from("7a3f8c1d5e9b2f0a6c4d7e8b1f3a5c9d0e2b6f4a81", "hex");
    const plain = Buffer.from(
      JSON.stringify({ code: 0, request: { code: 0, data: { retCode: 0 } } }),
    );
    const encoded = Buffer.from(
      plain.map((byte, index) => byte ^ RESPONSE_KEY[index % RESPONSE_KEY.length]),
    );
    fetchMock.mockResolvedValue(new Response(encoded));

    await expect(
      qmSignedRequest("music.musicasset.PlaylistDetailWrite", "AddSonglist", { dirId: 201 }),
    ).resolves.toEqual({ retCode: 0 });
  });
});
