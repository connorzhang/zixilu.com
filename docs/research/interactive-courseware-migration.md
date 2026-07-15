# GitHub 互动课件项目迁移评估

> 调研日期：2026-07-13。本文是工程与开源许可证初筛，不构成法律意见；在公开发布、商业化或引入 copyleft 代码前，应由具备资质的法务按实际集成方式复核。

## 结论

CoolLearn 最适合继续以原生 HTML/CSS/JS 独立课件为主体，并按目标分两条增量路线：

1. **讲解型、分页型课件：优先试点 [reveal.js](https://github.com/hakimel/reveal.js)。**它是 MIT 许可、可本地静态引入的 HTML 演示框架，和当前每课件独立目录的运行模型最接近。
2. **导入成熟互动题、互动视频或演示包：优先试点 [H5P Standalone](https://github.com/tunapanda/h5p-standalone)。**它是 MIT 许可，且官方 README 明确其可在不部署 H5P 服务端的情况下播放内容；但每个导入的 H5P 库与媒体素材必须单独清权。

不要将 [Adapt Framework](https://github.com/adaptlearning/adapt_framework)（GPL-3.0）或 [eXeLearning](https://github.com/exelearning/exelearning)（AGPL-3.0）的代码并入当前静态站。二者可作为功能和内容生产流程的参考，但直接复制、修改或紧耦合集成会引入与当前宽松许可目标不匹配的 copyleft 义务。

## CoolLearn 的迁移边界

当前平台是 GitHub Pages 托管的纯静态 K12 课件站；每个课件在 `src/<id>/` 中独立运行，使用相对路径与本地 vendor 文件，禁止 CDN，并要求中英双语和深浅主题适配。[`AGENT.md`](../../AGENT.md) 与[课件模板说明](../courseware-template/README.md)明确了这些约束；[`scripts/build.mjs`](../../scripts/build.mjs)会把 `src/` 中的课件资源复制、压缩到 `courseware/`。

因此，候选项目的优先级为：

| 优先 | 适配特征 | 不适配特征 |
| --- | --- | --- |
| 高 | 可在浏览器静态运行；可将资源随单个课件本地打包；能保留原生 JS 交互、双语、主题和可选埋点。 | 依赖长期后端、数据库、登录、在线协作或运行时 CDN。 |
| 中 | 可作为**构建期**内容工具，最终导出独立静态文件。 | 需要把整个主站替换为 Vue/React/Node 应用。 |
| 低 | 只能作为功能设计、内容模型或导出格式参考。 | 代码许可证需要将结合后的公开交付物改为 GPL/AGPL，或其架构是完整 LMS/创作平台。 |

### 先处理本仓库的许可证声明

CoolLearn 的根 [`LICENSE`](../../LICENSE) 是 **CC0-1.0** 文本，但 [`package.json`](../../package.json) 和 [`README.md`](../../README.md#license) 都声明 **MIT**。这不是可忽略的文档小问题：引入第三方代码前，应由权利人明确项目自身源码的对外许可证，并统一根 `LICENSE`、README、package metadata 和发布产物中的表述。

即使决定保留 CC0 或 MIT，复制 MIT 组件也不能把其代码重新标成 CC0；MIT 许可证要求在副本或实质部分中保留版权和许可文本。下文的“可用”均指在保留 notices、核验依赖和清理内容资产权利的前提下可用。

## 候选项目

“最近推送”来自各仓库的 GitHub REST metadata，于调研日读取；它是维护活跃度信号，不是安全或质量保证。

| 候选 | 用途与活跃度 | 许可证初筛 | 对 CoolLearn 的判断 |
| --- | --- | --- | --- |
| [H5P Standalone](https://github.com/tunapanda/h5p-standalone) | 浏览器端 H5P 播放器；README 说明可“不需要 H5P server”播放内容；[metadata](https://api.github.com/repos/tunapanda/h5p-standalone) 显示最近推送为 2026-03-24。 | [MIT](https://github.com/tunapanda/h5p-standalone/blob/master/LICENSE)。许可证文本允许使用、复制、修改、发布、分发、再许可和销售，前提是保留版权和许可声明。 | **首选，适合 H5P 导入通道。**不要用它替换原生小游戏；先用一个经过清权的 `.h5p` 内容包做播放试点。 |
| [H5P Course Presentation](https://github.com/h5p/h5p-course-presentation) | 面向多媒体、文字与题目的串联演示内容类型；[metadata](https://api.github.com/repos/h5p/h5p-course-presentation) 显示最近推送为 2026-07-10。 | [MIT](https://github.com/h5p/h5p-course-presentation/blob/master/LICENCE.md)。 | **通过 H5P Standalone 采用。**它是 H5P 内容类型，不应直接当作一个可独立放入 `src/<id>/` 的框架。 |
| [H5P Interactive Video](https://github.com/h5p/h5p-interactive-video) | 在视频上叠加题目和互动元素的内容类型；[metadata](https://api.github.com/repos/h5p/h5p-interactive-video) 显示最近推送为 2026-06-21。 | [MIT](https://github.com/h5p/h5p-interactive-video/blob/master/LICENCE.md)。 | **通过 H5P Standalone 采用。**适合实验演示、科普视频或编程讲解；视频、字幕、题目和配图的权利与代码许可分开核验。 |
| [reveal.js](https://github.com/hakimel/reveal.js) | HTML 演示框架；[README](https://github.com/hakimel/reveal.js/blob/master/README.md)说明其提供嵌套幻灯片、Markdown、动画、数学公式和代码高亮等能力；[metadata](https://api.github.com/repos/hakimel/reveal.js) 显示最近推送为 2026-05-21。 | [MIT](https://github.com/hakimel/reveal.js/blob/master/LICENSE)。 | **首选，适合课件骨架。**将 JS/CSS 和实际使用的插件放到单个课件的 `vendor/`，原生小游戏、双语和主题逻辑仍由 CoolLearn 自己维护。 |
| [Slidev](https://github.com/slidevjs/slidev) | Markdown/Vue 讲解型幻灯片工具；[README](https://github.com/slidevjs/slidev/blob/main/README.md)说明其面向交互式开发者演示；[metadata](https://api.github.com/repos/slidevjs/slidev) 显示最近推送为 2026-07-13。 | [MIT](https://github.com/slidevjs/slidev/blob/main/LICENSE)。 | **中等，限构建期试点。**可评估教师用 Markdown 制作、再静态导出的流程；不建议把运行时主架构迁成 Vue/Vite，也不应让一个课件依赖开发服务器或远端 chunk。 |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | 可嵌入的手绘风格白板；[README](https://github.com/excalidraw/excalidraw/blob/master/README.md)将其定位为虚拟白板；[metadata](https://api.github.com/repos/excalidraw/excalidraw) 显示最近推送为 2026-07-12。 | [MIT](https://github.com/excalidraw/excalidraw/blob/master/LICENSE)。 | **低到中等，仅教师创作端。**React 与依赖体积不适合作为学生课件的通用运行时；先把其导出 SVG/PNG/JSON 当作课件资产，验证站内编辑需求后再评估嵌入。 |
| [Adapt Framework](https://github.com/adaptlearning/adapt_framework) | 成熟的响应式 e-learning 框架；[README](https://github.com/adaptlearning/adapt_framework/blob/master/README.md)列出 assessment、SCORM/xAPI、无障碍等能力；[metadata](https://api.github.com/repos/adaptlearning/adapt_framework) 显示最近推送为 2026-07-11。 | [GPL-3.0](https://github.com/adaptlearning/adapt_framework/blob/master/LICENSE)。 | **不迁入代码。**若向访客交付基于其代码的结合/衍生作品，GPL-3.0 的对应源码和整体许可义务需要专门判断；它也比当前静态、单课件架构重得多。可参考公开功能模型，但不可复制实现或资源。 |
| [eXeLearning](https://github.com/exelearning/exelearning) | 完整内容创作系统；[README](https://github.com/exelearning/exelearning/blob/main/README.md)显示其包含服务端、认证及创作相关能力；[metadata](https://api.github.com/repos/exelearning/exelearning) 显示最近推送为 2026-07-13。 | [AGPL-3.0](https://github.com/exelearning/exelearning/blob/main/LICENSE)。 | **不迁入代码。**除 GPL 类公开交付义务外，AGPL-3.0 第 13 节还涉及经网络与修改版本交互时提供对应源码；它的服务端架构也不匹配 GitHub Pages。可单独评估为外部内容生产工具。 |

## 许可证边界与风险

### 可以试点的 MIT 路线

`h5p-standalone`、本表的两个 H5P 内容类型、reveal.js、Slidev 和 Excalidraw 的**各自仓库代码**均以各自 LICENSE 文件中的 MIT 条款发布。因此可以商业使用、修改和分发，但应做到：

1. 在源码和 `courseware/` 发布产物中保留所用组件的版权、LICENSE 和必要 notice；
2. 锁定实际引入的版本或 commit，并核验其直接及传递依赖，而非只看 GitHub 的许可证标签；
3. 将视频、图片、音频、字体、试题、教材文本与代码分开登记来源、作者、允许的用途、署名和改动情况；
4. 不把上游名称、logo 或品牌当作 CoolLearn 自有标识。代码许可通常不授予商标权；例如根 CC0 文本也明确不放弃或授权商标权。

### H5P 的特殊注意事项

H5P 的“播放器 MIT”不等于“任何 `.h5p` 包都可自由再发布”。一个包至少可能包含：

- 播放器和内容类型代码；
- 被该内容类型依赖的其他 H5P library；
- 题目文本、视频、图片、音频、字体和作者数据。

本报告只核验了 `h5p-standalone`、Course Presentation 与 Interactive Video 的仓库许可证。每一个实际引入的 `.h5p` 都应形成一条准入记录：包来源、库名/版本/commit、各库许可证、所有媒体资产来源、署名要求和最终 notice 位置。不要因为两个内容类型是 MIT，就推定所有 H5P library 或内容资产同样可用。

### 不应直接混入的 copyleft 路线

Adapt 的 GPL-3.0 与 eXeLearning 的 AGPL-3.0 并不禁止商业使用，但它们对分发或网络交互场景下的修改、结合与对应源码有条件。对于本项目这种会把 JavaScript 静态发布给访客的模式，直接复制或紧耦合其代码会使许可证边界难以维持。

结论不是“永远不能使用 GPL/AGPL 工具”，而是：

- 可以学习公开文档、功能列表与非受保护的思想；
- 可以把它们作为独立的内容生产工具评估，并将导出物按第三方内容处理；
- 在没有专门法律审查与明确发布策略前，不复制、修改或捆绑其实现、翻译文本、模板、图标和媒体资源。

## 推荐迁移顺序

### Phase 0：许可治理（实现前置条件）

1. 统一 CoolLearn 自身源码的 CC0/MIT 声明。
2. 建立第三方准入表，字段至少包括组件、版本或 commit、上游 URL、许可证 URL、依赖许可证、使用课件、是否修改、notice 位置、资产来源。
3. 为新课件建立资产清单，明确代码与内容素材的许可证边界。

### Phase 1：reveal.js 低风险课件骨架

选择一个讲解型主题，做“概念引导 → 探索操作 → 小挑战 → 总结”四段式试点：

1. 将 reveal.js 的最小 JS/CSS/插件集合复制到 `src/<course-id>/vendor/`，只使用相对路径；
2. 保留 CoolLearn 的 `course.json`、双语字典、主题 token、Pointer Events 与可选 `window.cool` 埋点；
3. 在桌面、375px 手机、离线模式、深浅主题和中英切换下验证；
4. 将上游 LICENSE 和版权信息随源文件及构建产物一同分发。

### Phase 2：H5P 静态播放器试点

选择一个完全自制或已获明确授权的 Course Presentation 或 Interactive Video 内容包：

1. 使用 H5P Standalone 在独立课件目录中播放，所有资源使用相对路径并本地打包；
2. 在外层 adapter 处理高度、自适应、语言、主题、完成事件和可选埋点，不修改第三方库来注入平台逻辑；
3. 记录 H5P library 和全部媒体资产的许可证；
4. 测试无网络、移动端、浏览器禁止视频自动播放、加载失败和内容高度变化等情况。

### Phase 3：内容生产能力评估

只有在前两阶段验证了教学和维护价值后，再评估：

- **Slidev**：教师 Markdown 到静态课件的构建流水线；
- **Excalidraw**：教师侧草图和标注能力，优先采用导出资产；
- **Adapt / eXeLearning**：仅作为独立工具或产品能力参考，不作为 CoolLearn 的内嵌代码依赖。

## 最终建议

短期不要做“整体迁移”。当前的原生独立课件模式已经与 GitHub Pages、离线资源、K12 交互和双语主题要求高度匹配。应以 **reveal.js 提升叙事型课件组织能力**、以 **H5P Standalone 增加经审计的互动内容导入能力**，在两门示范课中验证价值后再扩展。

这样既能复用成熟开源生态，又不会把 CoolLearn 迁入重型后端或 GPL/AGPL 许可边界不清的架构。
