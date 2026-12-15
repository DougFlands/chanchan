# 星岛棋旅 · 失落的第十三响

原创魔法学院题材的网页自走棋。八位见习生投票决定本局钟声，招募十个学社的 60 名棋子，在星钟学院的四章故事里找回消失的同学。支持桌面及手机浏览器。

## Three.js 战场与试演

在大厅选择「棋子试演」，也可以在「棋子图鉴」中按费用、学社或职业筛选，再点击卡片的「试演」。用箭头换人，点星星切换星级。单靶能看清单次动作和命中点，多靶可以观察连锁、扩散和追击。试演放慢了时间，使用与对局相同的攻击判定，目标每次重置。

棋盘、角色、陪伴玩家的小小英雄和飞行中的魔法均由 Three.js 绘制。拖动空白区域旋转，滚轮缩放。备战时左键或触摸拖动棋子，右键拖动调整镜头，点顶部罗盘复位。战斗中可点模型查看技能，底部显示累计伤害，点「战斗统计」看详细数据。浏览器需支持 WebGL 2 并允许图形加速。无法创建三维上下文时会退回二维棋盘，无法使用模型试演。

60 名棋子各有自己的普攻与技能。普攻组合了 16 种攻击规则和 10 种学社第三击加成。例如，赤炉的「斑斑」会扫击身旁另一名敌人，每第三次普攻还会追击主目标。不同星级会改变属性和模型装饰。三星释放技能时还会按招募费用追加下列效果。

| 费用 | 觉醒 | 战斗效果 |
| --- | --- | --- |
| 1 | 技能回响 | 对主目标追加 65% 攻击力伤害 |
| 2 | 施法护盾 | 获得自身最大生命 9% 的护盾 |
| 3 | 星火追击 | 追击另一名敌人，造成 125% 攻击力伤害，只剩一名时追击主目标 |
| 4 | 群星扩散 | 最多追击三名敌人，分别造成 90% 攻击力伤害 |
| 5 | 全场星陨 | 追击所有敌人，分别造成 165% 攻击力伤害 |

## 快速开始

在项目根目录使用 Node.js 22.19+ 和 npm，推荐使用 `.node-version` 中的版本。

```sh
npm ci
npm test
npm start
```

启动时自动打包三维场景。也可以用 `npm run build` 单独生成 `public/realm.js`。修改代码后重新启动 Node 服务。客户端从同一站点加载 Three.js 和素材。

`npm run offline` 会在根目录生成独立的 `Star-Isles-3D.html`。下载后用桌面浏览器打开，能试演全部棋子或与七名电脑学员对局。离线文件不提供联机，刷新或关闭即结束对局。

联机版默认侦听 3000 端口。打开本机 3000 端口上的首页，用单人练习熟悉玩法。邀请好友时由房主创建房间，再点击六位房间码复制邀请链接。也可以在同一台服务器的另一个浏览器中直接输入房间码。匹配队列满八人开局，35 秒后电脑补位。自定义房允许 2 至 8 人直接开局，或由房主补电脑。

## 发布到 Cloudflare Workers 免费版

仓库已包含 [wrangler.jsonc](wrangler.jsonc)。静态资源由 Workers Static Assets 提供，`/ws` 通过一个全局命名的 Durable Object 管理房间和匹配。使用免费版支持的 SQLite 类型。游戏在内存中运行，无需额外购买数据库、域名或其他服务。

### 直接发布此仓库

1. 登录 [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)，在 Workers Free 账号中选择 **Create application → GitHub**。授权访问 `DougFlands/chanchan`。
2. 选用 `main` 分支、仓库根目录，Worker 名称填 `chanchan`。构建命令可留空，部署命令为 `npx wrangler deploy`。Wrangler 会根据项目配置自动打包 Three.js。选择 **Save and Deploy**。首次使用需要按提示设置免费的 `workers.dev` 子域名。
3. 打开部署结果中的 `https://…workers.dev` 地址。检查 `/healthz` 返回 `ok`，再用两个浏览器分别创建房间、通过邀请链接加入并开局。分享游戏首页就能让朋友匹配或开房。

如果希望把代码复制到自己的新仓库并发布，也可以用下方按钮。两种网页方式都无需手动提供 API 令牌。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/DougFlands/chanchan)

保持 Workers Free 即可。若看到付费或绑卡提示，请停止并核对套餐。达到[免费额度](https://developers.cloudflare.com/durable-objects/platform/pricing/)后，新的联机请求可能失败。房间中的玩家共用一个大厅，发布更新或实例重启会中断正在进行的对局。

### 本地模拟和命令行发布

完成 `npm ci` 后，使用 `npm run dev:cloudflare` 运行本地 Workers 服务。用 `npm run test:cloudflare` 运行联机测试，使用 `npm run deploy -- --dry-run` 仅检查打包。这些步骤无需登录。

发布时可在自己的终端运行 `npx wrangler login` 授权，或在部署环境中设置 `CLOUDFLARE_ACCOUNT_ID` 和仅限目标账号的 `CLOUDFLARE_API_TOKEN`。随后运行 `npm run deploy`。不要把部署凭据提交到仓库、写入网页或配置为游戏运行时变量。

### 自行托管 Node.js

`npm start` 同时提供 HTTP 和 WebSocket，端口取自 `PORT`。请只运行一个实例。反向代理需保留原始 Host 并允许 `/ws` 的同源 WebSocket 升级。公开访问时启用 HTTPS。

## 对局

- 40 点生命，3 级起步。商店的五张牌取自共享卡池。每个 1 至 5 费棋子分别有 26、21、17、12、10 张。三张同星同名卡自动合成，最高三星。九个备战位，最多九人上场。
- 备战时点击或拖动棋子换位。点击物品再点击棋子即可装备。两份材料自动合成一件成装，出售棋子返还装备和招募金币。图鉴可按费用、学社和职业筛选。
- 第一轮投票选择全局增益，第 13 轮起效果翻倍。第 1、5、9 轮为学院试炼，第 2、6、10 轮选择课程，第 4、8、12、16 轮按生命值从低到高选取成装。
- 其余轮次分组自动对战，优先匹配较久未遇到的对手。奇数存活时最后一位迎战镜像，镜像不会使原玩家重复扣血。淘汰后可点选其他玩家观战。多人同时出局时按本轮扣血后的生命值、开战前生命值、座位依次确定名次。
- 小小英雄和特效不影响数值。大厅可以选择 8 位小小英雄、预览 4 套特效，或查看本浏览器最近 20 场记录。

## 运行边界

昵称是临时显示名，不作为账号。房间、队列和对局仅存在服务端内存中，重启或重新部署会中断对局。比赛中断线后同一标签页可在 60 秒内重连，超时视为退出。主动退出直接认输。未开局的房间保留 30 分钟。没有跨设备账号、付费内容或持久排位。服务端限制每条消息 1 KiB、每连接每秒处理 24 条、最多 128 个房间和 512 个连接。这些是保护上限，未作相应规模的负载承诺。

## 代码与验证

- `public/units.js` 定义赛季棋子、技能、羁绊、课程、装备和章节。
- `game.js` 管理经济、商店、选秀、配对和淘汰，`combat.js` 在六边形网格上计算寻路、攻击和技能。
- `server.js` 是 Node.js 入口，`worker.js` 是 Cloudflare Workers 和 Durable Objects 入口。`lobby.js` 处理双方共用的房间、会话、重连与输入校验。正常游戏每 500 毫秒推进一次。测试进程单独设置 GAME_TICK_MS 来加速验证。
- `scene/island.js` 绘制花园棋盘，`scene/mesh.js` 合并网格，`scene/cast.js` 创建人物与关节动画，`scene/magic.js` 处理技能和传送，`scene/realm.js` 负责相机、交互和战斗回放。渲染端按战斗事件的攻击者和受击者编号播放特效。
- `public/scene.css` 提供三维界面布局。`public/client.js`、`public/art.js` 和 `public/style.css` 实现交互、音效、特效及响应式界面。插画和头像均为本项目生成。
- `test/scene.test.js` 验证所有人物三个星级的模型、普攻触发和三星结算，检查全部魔法图形与小小英雄。
- `npm test` 会运行本地引擎模拟，并分别在 Node.js 和本地 Workers 中通过真实 WebSocket 客户端验证 8 人匹配、好友房、重连和结算，无需先启动服务。

## 玩法调研

查看了《金铲铲之战》[实机截图样本](https://github.com/lipanlp/jcc-brain/tree/main/tests/fixtures/frames)，研究斜俯视战场、备战席、血条、施法反馈和传送时的场面变化。站内使用独立设计的星钟学院、学员与技能，截图仅作调研。

[非官方赛季资料库](https://github.com/webzxzs/JinChanChan-Season-Archive) 和[赛季机制索引](https://github.com/webzxzs/JinChanChan-Season-Archive/blob/HEAD/data/season_signatures.json)用于核对全局环境、强化选择和站位决策等类型。项目的钟声投票、棋子、平衡数值和故事为独立设计。未使用其他游戏的程序或游戏美术资源。
