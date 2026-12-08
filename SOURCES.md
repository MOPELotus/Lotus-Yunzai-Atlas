# 来源与许可索引

本文件用于记录 `atlas` 子仓的外部参考来源、主题归属与数据来源边界。历史采用点仅代表对应范围的基线，不代表已同步上游全部后续提交。

## 主要参考来源

- **图鉴数据与导出**：参考 [Nanoka 原站](https://nanoka.cc/)及 [nanoka-atlas-backend](https://github.com/MOPELotus/nanoka-atlas-backend/tree/0496f9cf725d815b89f118b30f681cae82ad2f4e)（固定基线 `0496f9c`），用于原神、星铁与绝区零本地快照及正式版索引核对，详见 [README.md](README.md) 与[旧版目录说明](docs/legacy-source-layout.md)。
- **主题与样式**：Miao 主题相关素材与来源说明见 [assets/miao-theme/SOURCES.md](assets/miao-theme/SOURCES.md)。
- **内置素材**：公共内置资源由主仓统一管理，见 [主仓内置资源清单](https://github.com/MOPELotus/Lotus-Yunzai/tree/main/resources/builtin)。

## 许可说明

各数据快照与主题素材分别遵循原来源许可，不合并为单一许可。

参考 [AxiuCN/Atlas-Plugin](https://github.com/AxiuCN/Atlas-Plugin/tree/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4)（固定 SHA：`e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4`，已核实源仓 [LICENSE](https://github.com/AxiuCN/Atlas-Plugin/blob/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4/LICENSE) 为 GPL-3.0）中 [components/protagonist.js](https://github.com/AxiuCN/Atlas-Plugin/blob/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4/components/protagonist.js) 与 [model/AliasLoader.js](https://github.com/AxiuCN/Atlas-Plugin/blob/e0a5d7e4e0e5420ad3727bbb849ecf6b112c47b4/model/AliasLoader.js) 的旅行者搜索折叠设计，仅在图鉴查询时将空、荧、男女主角及指向空/荧的角色别名映射至 Nanoka 旅行者记录，不修改宿主共享规范名；保留指向其他角色的显式用户别名，精确记录名优先，严格按游戏及角色类型匹配；不采用其 HTML 模板、Hesperides CI 及对外共享别名 API v2。本项目独立实现搜索映射，仅参考其设计而未复制源代码，不将 GPL-3.0 声明为整个子仓许可。
