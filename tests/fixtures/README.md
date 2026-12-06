# 测试素材

这里的文件不随仓库发布（`.gitignore` 已排除），缺少时对应的测试会自动跳过。需要完整测试时，放入以下文件，或用环境变量指定路径：

| 文件 | 环境变量 | 来源 |
| --- | --- | --- |
| `default_Seraphina.png` | `HEARTH_FIXTURE_SERAPHINA` | SillyTavern `default/content/` |
| `Eldoria.json` | `HEARTH_FIXTURE_ELDORIA` | SillyTavern `default/content/` |
| `spreset-preset.json` | `HEARTH_FIXTURE_SPRESET` | 任意带请求脚本和控制台菜单的 SPreset 预设 |
| `mvu-card.png` | `HEARTH_FIXTURE_MVU_CARD` | 任意使用 MVU、状态栏和 EJS 章节控制器的角色卡 |
| `frontend-card.png` | `HEARTH_FIXTURE_FRONTEND_CARD` | 任意带开局界面、MVU 变量结构脚本和 `@@preprocessing` EJS 条目的前端角色卡 |
| `page-card.png` | `HEARTH_FIXTURE_PAGE_CARD` | 任意界面全在酒馆助手脚本里（挂在酒馆页面上）、变量结构脚本用 `import * as` 引用的角色卡 |
