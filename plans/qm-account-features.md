# 账号功能改走 QM

全局登录只保留一份，改成 QM。NCM 降成设置页里的音源凭据，继续给听歌上报和动态封面用 `MUSIC_U`。搜索、歌单详情、歌词、评论、播放直链不改。

页面不吃 QM 原始字段。新接口在 `electron/main/apis/qqmusic/modules/` 实现，注册进 `modules/index.ts`，返回值归一成现有 `Track` / `Playlist`。写入类接口加入 `NON_CACHEABLE`。

凭证和请求留在主进程。渲染进程只读 `useDataStore.platformProfiles.qqmusic`，不新建第二份账号 store。

## 状态

- [x] 侧边栏登录改成 QM
- [x] 我喜欢读取与红心状态
- [x] 红心写入
- [x] 自建歌单与收藏歌单
- [x] 收藏专辑与关注歌手（只读）
- [x] 每日 30 首
- [x] 私人 FM 改成猜你喜欢
- [x] 移除云盘和心动模式

## 已完成

`NavUser.vue` 不再读 `useUserStore`。扫码、微信、cookie 都走 QM，资料和设置页共用 `platformProfiles.qqmusic`。`QrLoginDialog.vue` 增加可选的扫码方式切换，设置页不传就不显示。

这一步之后，日推、红心、云盘、收藏、私人 FM、心动模式仍认 NCM 登录。侧边栏收藏计数已拿掉，等 QM 歌单接上再恢复。

## 1. 我喜欢读取与红心状态

- [x] 新增模块，读 `music.srfDissInfo.DissInfo` / `CgiGetDiss`，`dirid: 201`，映射成 `Track[]`
- [x] 新增红心状态模块，读 `music.musicasset.SongFavRead` / `IsSongFanByMid`
- [x] 两个模块注册进 `modules/index.ts`，状态查询不缓存
- [x] `Liked.vue` 在线页改读 QM 登录态和这份歌单
- [x] `useFavorite.isLiked` / `isSupported` 对 `source === "qqmusic"` 改为查这份状态

未登录时页面仍显示需要登录，不要用空列表冒充已登录。

## 2. 红心写入

- [x] 单独做带 zzc 签名和 ag-1 加密的写入通道，不扩展现有 `qmRequest`
- [x] 调 `music.musicasset.PlaylistDetailWrite` 的 `AddSonglist` / `DelSonglist`，参数 `{ dirId: 201, v_songInfo: [{ songId, songType }] }`
- [x] `songId` 用数字 ID，不用 MID
- [x] 明文返回或 80105 直接失败，不回退到 `qmRequest`
- [x] `useFavorite.toggle` 对 `qqmusic` 走这条通道，失败 toast，不改本地状态

现有 `qmRequest({ signed: true })` 只有 zzc，包不住 ag-1。

## 3. 自建歌单与收藏歌单

- [x] 自建歌单读 `music.musicasset.PlaylistBaseRead` / `GetPlaylistByUin`
- [x] 自建歌单写 `PlaylistBaseWrite` 的 Add / Del。参考实现没有 Edit，改名不做
- [x] 创建和删除拒绝 `dirid` 201–206，系统目录不能当普通歌单处理
- [x] 收藏歌单读 `PlaylistFavRead` / `CgiGetPlaylistFavInfo`，按页读完，每页 100 条
- [x] 收藏歌单写 `PlaylistFavWrite` 的 `FavPlaylist` / `CancelFavPlaylist`
- [x] `SideBar.vue` 在线「我的歌单」和「收藏的歌单」改读 QM
- [x] 新建、加入歌单的在线分支改走 QM：`usePlaylistPicker`、`PlaylistCreateDialog`、`PlaylistPickerDialog`
- [x] 侧边栏收藏计数不恢复。`NavUser.vue` 已无计数位，不再跳 NCM 收藏页

详情页删除只对自建且 `dirid > 206` 开放，编辑菜单仍关闭。移出歌曲同样只对这类自建歌单开放，走 `DelSonglist`，系统目录不发请求。自建歌单不显示收藏按钮；他人歌单显示，已收藏时可取消。列表至少刷新过一次才判断，避免深链时空列表把自建歌单当成可收藏。`dirid` 留在归一后的歌单上，给删除、加歌和移出用，页面不读 QM 原始字段。创建由服务端分配目录，不在创建时拒绝 201–206；删除、加歌和移出会拒绝。收藏歌单按 `offset` 每页 100 条读完，最多 50 页。

## 4. 收藏专辑与关注歌手（只读）

- [x] 收藏专辑读 `AlbumFavRead` / `CgiGetAlbumFavInfo`，接到 `Favorites.vue`
- [x] 关注歌手读 `music.concern.RelationList` / `GetFollowSingerList`，接到收藏页对应分区
- [x] 两个写入接口参数未核对，不接按钮，不接取消收藏

收藏页三个分区都认 QM 登录。歌单读已有的收藏歌单，专辑和关注歌手按页读完，每页 100 条，最多 50 页。专辑用 MID 打开详情，歌手用 MID 打开歌手页，歌单用数字 ID 打开详情。没有 MID 的专辑和歌手丢掉。不接收藏和取消按钮。

## 5. 每日 30 首

- [x] 新增模块，读 `music.recommend.RecommendFeed` / `get_recommend_feed`
- [x] 只收 `subtype: 510` 且日期是上海当天的条目，再按返回歌单走 `CgiGetDiss`
- [x] `Daily.vue` 和 `useDailyRecommend` 改读这份数据，门禁改成 QM 登录态
- [x] 空结果按未登录或无推荐处理，不回退 NCM

推荐流只收唯一一张 `subtype: 510`，卡片时间必须是上海当天。歌单用数字 ID 走 `CgiGetDiss`，最多 30 首。没有卡片、卡片不唯一、或不是当天，都返回空列表，不回退猜你喜欢。日推页和首页 hero 认 QM 登录，列表来源是 `qqmusic`。缓存按 QM 用户分键。

## 6. 私人 FM 改成猜你喜欢

- [x] 新增模块，读 `music.radioProxy.MbTrackRadioSvr` / `get_radio_track`
- [x] 空结果当未登录
- [x] `useFmMode` 改拉这份列表，去掉 NCM 场景和模式参数
- [x] 入口文案从「私人 FM」改成「猜你喜欢」，`zh-CN.json` 和 `en-US.json` 一起改
- [x] 不把猜你喜欢标成私人 FM，也不迁移 NCM 的场景选项

猜你喜欢按固定电台参数取最多 5 首，续推时再取。没有加密 UIN 当未登录；已登录但没有歌曲返回空列表，不回退私人 FM。入口认 QM 登录，不再打开场景和模式选择。减少推荐没有对等接口，切歌只在本地跳过。

## 7. 移除云盘和心动模式

- [x] 去掉 `/cloud` 路由、侧边栏入口和 `Cloud.vue` 的导航
- [x] 去掉心动模式按钮：`SideBar.vue` 的「我喜欢」行尾、`useQuickActions` 的入口
- [x] `useHeartMode` 不再从这些入口调用
- [x] 云盘上传、匹配如果只服务这个页面，随入口一起下线；被本地库复用的部分先留着

QM 没有云盘接口，也没有和心动模式对等的接口。不要用猜你喜欢顶上。`/cloud` 路由、侧边栏入口、云盘页、上传和匹配都已去掉，旧侧边栏配置里的 `/cloud` 在对账时丢弃。曲目上的 `cloud` 标记仍由本地库显示。心动模式入口和播放器里的互斥状态都已去掉，没有用猜你喜欢顶上。

## 不改

- 设置页 NCM 登录、`LoginDialog.vue`、`MUSIC_U`
- 搜索、歌词、评论、`song_url`、歌单详情页的播放链路
- 本地库收藏和 streaming 收藏
- KG 登录

## 8. 还走 NCM 的入口改走 QM

上面的「不改」只约束账号这一批。这一节改的是还能换成 QM 的入口。按歌曲来源取歌词、评论、播放直链和动态封面的 NCM 通道留着，因为 QM 歌曲和 NCM 歌曲不是同一首歌。

- [x] 试试手气的在线一半改读 QM 我喜欢。本地库仍参与，两边都空才提示没有歌曲
- [x] 首页 hero 的「我喜欢」改读同一份 QM 列表，不再读 `useUserStore.likedPlaylistTracks`
- [x] 首页推荐歌单、歌手推荐、新碟上架改走 QM。打开详情时来源改成 `qqmusic`。QM 没有对等的雷达歌单，雷达区块拿掉，不拿刷歌顶上
- [x] 顶部导航搜索的在线建议改走 QM，点开资源也用 `qqmusic`。建议读已有搜索，歌曲、专辑、歌手、歌单各 5 条。联想接口没有 MID，不用
- [x] 搜索页默认平台从 `netease` 改成 `qqmusic`。已保存的选择不动，NCM、KG 和插件仍可切换
- [ ] NCM 歌曲的红心、加歌单、收藏专辑和关注歌手先留着。QM 收藏专辑和关注歌手的写入参数还没核对，不在这一节接

设置页 NCM 登录和 `MUSIC_U` 继续给听歌上报、动态封面用，不删。

## 每项做完

- 中文 JSDoc，带 `@param` / `@returns`
- 新 UI 文案同时改 `src/i18n/locales/zh-CN.json` 和 `en-US.json`，中文文案不句号
- 平台简称用 `PLATFORM_SHORT_NAME`，平台 ID 仍是 `qqmusic`
- 跑 `pnpm typecheck`、`pnpm lint` 和受影响测试
- 一项一项做。红心写入必须等第 1 项的读取和状态查询接上
