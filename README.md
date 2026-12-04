# 少女拼豆物语

通过 HTTP 静态服务器打开 `index.html` 即可体验单人模式。

## 社群双人 PK

在 WHack App 中使用房间链接打开此页，例如 `index.html?group_id=0&game_id=31&chat_room_id=G_123456`。`game_id` 使用后台实际分配的游戏 ID，房间参数也支持 `id`。

后台为此游戏配置一项 `TIME` 成绩规则，`result_direction` 设为 `1`（用时越短越优）。SDK 在房间开局后自动抽取关卡，使用 `chat_room_id` 作为确定性种子。计时从画板开放开始，到修边完成为止，自动提交整数毫秒。等待对手和胜负结算由 SDK 处理。

静态部署需包含 `index.html`、`sdk.config.json`、`assets/`、`css/`、`js/` 和 `vendor/`。房间接口默认走同源地址。跨域部署时，在 `sdk.config.json` 中设置对应环境的 `roomApiBaseUrl` 和 `roomWsUrl`。项目内置 WhackGameSDK 0.1.46 的浏览器源码及资源。

## 打包发布

双击 `打包游戏.cmd`，或在命令行执行 `.\打包游戏.cmd --no-pause`，一次生成两个部署包。

- `release/Game-test.zip` 使用测试服的 API 和 WIM 地址，开启大厅调试入口。
- `release/Game.zip` 使用正式服的 API 和 WIM 地址，关闭大厅调试入口。

发布版本在项目根目录的 `sdk.config.json` 中维护。将对应环境的 ZIP 解压到静态站点目录即可部署。
