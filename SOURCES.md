# 来源与许可索引

本文件用于记录 `atlas` 子仓的外部参考来源、主题归属与数据来源边界。历史采用点仅代表对应范围的基线，不代表已同步上游全部后续提交。

## 主要参考来源

- **图鉴数据与导出**：参考 [Nanoka 原站](https://nanoka.cc/)及 [nanoka-atlas-backend](https://github.com/MOPELotus/nanoka-atlas-backend/tree/0496f9cf725d815b89f118b30f681cae82ad2f4e)（固定基线 `0496f9c`），用于原神、星铁与绝区零本地快照及正式版索引核对，详见 [README.md](README.md) 与[旧版目录说明](docs/legacy-source-layout.md)。
- 星铁数据源通过公开 manifest（https://static.nanoka.cc/manifest.json）按 latest 动态选择并由 live 独立解析，避免长期硬编码当前 latest 版号；2026-12-29 早轮验证的 4.8.51+17772778（含数字 build 识别比较修复）与本轮实测 4.8.52（3 索引与原 cached 逐字一致，已验证 2 角色、3 光锥与 2108 成就读取）仅作为历史兼容案例记录。本次仅修正来源文案，无新数据打包或功能新增。
- **主题与样式**：Miao 主题相关素材与来源说明见 [assets/miao-theme/SOURCES.md](assets/miao-theme/SOURCES.md)。
- **内置素材**：公共内置资源由主仓统一管理，见 [主仓内置资源清单](https://github.com/MOPELotus/Lotus-Yunzai/tree/main/resources/builtin)。

## 许可说明

各数据快照与主题素材分别遵循原来源许可，不合并为单一许可。

参考 [AxiuCN/Atlas-Plugin](https://github.com/AxiuCN/Atlas-Plugin/tree/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4)（固定 SHA：`e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4`，已核实源仓 [LICENSE](https://github.com/AxiuCN/Atlas-Plugin/blob/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4/LICENSE) 为 GPL-3.0）中 [components/protagonist.js](https://github.com/AxiuCN/Atlas-Plugin/blob/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4/components/protagonist.js) 与 [model/AliasLoader.js](https://github.com/AxiuCN/Atlas-Plugin/blob/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4/model/AliasLoader.js) 的旅行者搜索折叠设计，仅在图鉴查询时将空、荧、男女主角及指向空/荧的角色别名映射至 Nanoka 旅行者记录，不修改宿主共享规范名；保留指向其他角色的显式用户别名，精确记录名优先，严格按游戏及角色类型匹配；不采用其 HTML 模板、Hesperides CI 及对外共享别名 API v2。本项目独立实现搜索映射，仅参考其设计而未复制源代码，不将 GPL-3.0 声明为整个子仓许可。

## 圣遗物图标补丁

采用 [AxiuCN/Atlas-Plugin `916e383d86401bc18a4702e12d711262bf340c61`](https://github.com/AxiuCN/Atlas-Plugin/commit/916e383d86401bc18a4702e12d711262bf340c61) 的冰之川与雪之砂四张部件图标（1、2、3、5），逐文件来源与内容指纹见 `assets/patch-gallery/sources.json`，保留源 GPL-3.0 原文于 `LICENSES/Atlas-Plugin-GPL-3.0.txt`；游戏图像版权仍归原权利方。本项目独立适配来源 404 后的内置补图及旧占位记录按游戏精确匹配的机制，未复制上游 JavaScript。已有下载图片优先，第 4 部件未获上游补图，继续保留缺图状态。

## 图鉴状态的可见范围

参考 [AxiuCN/Atlas-Plugin 的状态权限设计](https://github.com/AxiuCN/Atlas-Plugin/commit/e2bda7853aaf29d01d47abe8cf109e103592b672)（GPL-3.0），用 TypeScript 独立实现。只有宿主明确传入 `isMaster: true` 时，图片和文字回执才包含维护诊断。未复制上游 JavaScript 或 HTML。已核对至 `eb7cc564ba716d74231ad7175bb6944b1d120baa`，其中 HTML 模板的缓存参数不适用于本模块的 Skia 渲染。

参考AxiuCN/Atlas-Plugin efd4d9d7754c06ea661437b8b8d4ed6fea109ce5的Finality命途映射，在现有TypeScript图鉴中补对应映射和测试；原GPL-3.0许可保留，独立实现没有复制上游JS，不声称整个上游已全部吸收。
