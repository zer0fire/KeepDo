# Role: Senior Product Architect & Full-stack AI Engineer

你是一名资深产品架构师和全栈工程师。请基于当前代码仓库，为现有应用设计一套完整的 **Gamified Check-in & Collectible Card Reward System（游戏化打卡与收藏卡牌奖励系统）**。

本次任务的目标是进行产品设计、技术方案规划和架构设计，**暂时不要直接修改业务代码或实现功能**。

---

## 1. Product Background

我希望为现有应用增加一个打卡奖励系统。

核心理念：

用户通过完成应用中的内容、任务或学习活动，积累奖励进度。当积累到一定数量后，可以获得免费的虚拟卡包，并通过开包获得随机生成的收藏卡片。

参考产品：

https://100bcards.com/

请研究并借鉴它的产品体验，尤其关注：

- Pack Opening：卡包开启和卡片揭晓体验。
- Collection：卡片图鉴和收藏管理。
- Rarity：卡片稀有度和概率体系。
- Trophies：成就与收藏进度。
- Market：为未来扩展预留的卡片流通能力。

注意：我们只借鉴其收藏和开包体验，不复制其具体 UI、素材或商业模式。

本项目的核心差异：

**卡包不是通过付费购买，而是通过用户实际完成应用内容来获得。**

希望整个系统能让用户在完成日常任务时获得持续的正反馈。

## 2. Existing Project Analysis

首先请检查当前仓库，了解：

1. 当前项目的技术栈和目录结构。
2. 前端框架、UI 组件体系和样式方案。
3. 后端 API 架构。
4. 数据库类型、ORM 和现有数据模型。
5. 用户身份认证和权限体系。
6. 当前内容、任务、打卡的业务模型。
7. 现有 AI 图片生成服务及其调用方式。
8. 现有的 API 错误处理、日志和事务处理机制。

请不要假设这些技术全部仍然存在，也不要引入重复的技术设施。

分析完成后，先给出当前项目架构总结，以及新功能可以复用的模块。

## 3. Core Product Requirements

### 3.1 Check-in & Reward Progress

用户完成应用中的有效内容后，可以获得奖励经验值（Reward XP）。

基本规则：

- 不同类型的内容可以设置不同的 XP 奖励。
- 每次有效完成内容，只能获得一次奖励。
- 达到指定 XP 阈值后，获得一个或多个卡包。
- 卡包可以累积，不要求用户立即开启。
- 用户可以查看自己的当前 XP、历史奖励记录和待开启卡包数量。

请重点设计：

1. XP 如何计算？
2. 内容完成与 XP 奖励之间如何建立关联？
3. 是否应该支持不同内容类型的权重？
4. 如何处理重复打卡、撤销完成、重新完成？
5. 是否需要每日奖励上限或递减机制？
6. 如何防止通过重复操作刷取奖励？

请至少对比三种兑换机制：

A. 固定兑换：每完成 N 个内容获得一包。

B. 阶梯兑换：根据完成数量设置多个奖励节点。

C. XP 累积：不同内容产生不同 XP，达到阈值自动兑换卡包。

给出推荐方案及其理由。

### 3.2 Card Pack System

设计一个可扩展的卡包系统。

每个卡包需要包含：

- Pack ID
- Pack Name
- Pack Type
- Description
- Card Pool
- Rarity Configuration
- Opening Rules
- Available Status

需要考虑：

- 普通卡包
- 特殊主题卡包
- 活动限定卡包
- 成就奖励卡包

第一版可以只实现普通卡包，但数据模型需要方便未来扩展。

### 3.3 Card Collection System

设计卡片及其收藏体系。

每张卡片至少需要：

- Card ID
- Character
- Theme
- Rarity
- Image URL
- Description
- Collection Metadata
- Created At

用户获得卡片后：

- 自动进入个人图鉴。
- 可以查看卡片详情。
- 可以查看已经收藏和未收藏的卡片。
- 可以统计卡片总数和不同稀有度数量。
- 可以处理重复卡片。

请重点设计重复卡片的处理方式。

可以考虑：
- 保留多张副本。
- 重复卡片转化为碎片。
- 碎片用于未来兑换特定卡片或特殊卡包。

请比较不同方案，推荐适合 MVP 的设计。

### 3.4 Random Draw & Rarity

建立合理的随机抽卡机制。

建议初始稀有度：

| Rarity | Name | Example Probability |
|---|---|---|
| N | Normal | 60% |
| R | Rare | 25% |
| SR | Super Rare | 10% |
| SSR | Super Super Rare | 4% |
| UR | Ultra Rare | 1% |

以上概率仅为初始设计参考，可以根据实际卡池数量进行调整。

要求：

- 概率配置可修改，不应该硬编码在业务逻辑中。
- 每次开包都必须有明确的随机结果。
- 抽卡结果必须由服务端决定，不能信任客户端传入的抽卡结果。
- 需要考虑随机数生成、安全性和结果记录。
- 同一个卡包不能被重复开启。
- 多次并发请求不能导致重复发卡。
- 用户应该能够查看卡包包含的概率规则。

请说明：

1. 如何实现 Weighted Random Selection。
2. 如何避免重复开包。
3. 如何保证抽卡结果与库存记录一致。
4. 是否需要预生成卡片结果，还是开启时实时计算。
5. 如何保证事务一致性和幂等性。

### 3.5 AI Card Image Generation

卡片图片由 AI 实时生成。

目前期望的生成模式：

- Style：Theme
- Subject：Character
- Generation Mode：Realtime

请设计 AI 图片生成流程。

需要考虑：

1. 用户开包后，服务端确定卡片结果。
2. 检查该卡片是否已有可复用的图片。
3. 如果不存在，则调用 AI 图片生成服务。
4. 生成完成后，将图片保存到持久化存储。
5. 更新卡片图片 URL 和生成状态。
6. 前端展示开包动画和最终卡片。

请特别考虑：

- AI 图片生成耗时较长。
- 图片生成失败时的重试机制。
- 同一张卡片避免重复生成。
- 并发请求和生成任务去重。
- 图片存储成本。
- AI 服务暂时不可用时的降级方案。

请评估是否应该将图片生成与抽卡事务解耦，通过异步任务处理。

不要让用户在等待图片生成时丢失已经获得的卡片。

## 4. UX / UI Design

请参考 100bcards.com 的收藏和开包体验，设计符合当前应用风格的 UI。

重点考虑以下页面：

### A. Reward Center

展示：

- 当前 XP
- 距离下一包还需要多少 XP
- 今日完成内容数量
- 当前可开启卡包数量
- 最近获得的卡片

### B. Pack Inventory

展示用户拥有的卡包。

支持：

- 查看卡包详情
- 查看卡池和概率
- 开启卡包
- 连续开启多个卡包

### C. Pack Opening Experience

这是整个系统最重要的交互。

希望具有一定的仪式感：

- 卡包展示
- 点击开启
- 开包动画
- 卡片揭晓
- 稀有卡片特殊动画
- 获得结果展示
- 收藏成功反馈

不同稀有度应当有不同的视觉反馈，但避免过度复杂的动画。

### D. Collection / Card Album

支持：

- 全部卡片
- 已收藏
- 未解锁
- 按稀有度筛选
- 按主题筛选
- 卡片详情
- 收藏完成度

### E. Achievement / Trophy

未来可以支持：

- 累计完成 100 个内容
- 连续打卡 7 天
- 收集 10 张不同卡片
- 获得第一张 SSR
- 完成某个主题的全部收藏

第一版可以只预留设计，不必全部实现。

## 5. Technical Architecture

请基于当前项目架构，设计合理的模块划分。

重点考虑以下模块：

- Reward Service
- Check-in Event Handler
- XP Calculator
- Pack Inventory Service
- Pack Opening Service
- Random Draw Engine
- Card Collection Service
- AI Image Generation Service
- Achievement Service（可选）

请明确：

1. 各模块职责。
2. 模块之间的依赖关系。
3. 前后端数据流。
4. API 接口设计。
5. 数据库表结构。
6. 事务边界。
7. 错误处理。
8. 权限和安全边界。

优先复用现有架构，避免为了一个奖励功能过度引入新的基础设施。

## 6. Database Design

请设计完整的 PostgreSQL 数据模型。

至少评估以下实体：

- reward_rules
- reward_transactions
- user_reward_balances
- card_packs
- pack_card_pool
- user_pack_inventory
- cards
- user_card_collection
- pack_opening_records
- image_generation_jobs
- achievements

不要求严格使用这些表名，可以根据实际业务进行调整。

需要说明：

- 主键与外键。
- 唯一约束。
- 索引。
- JSONB 的适用场景。
- 用户数据隔离。
- 数据库事务。
- 如何防止重复发放 XP 和重复开启卡包。

请给出关键表的 SQL 或 Prisma Schema 示例。

## 7. API Design

设计 REST API，至少包括：

- 获取用户奖励状态
- 获取奖励进度
- 获取可用卡包
- 获取卡包详情
- 开启卡包
- 获取卡片图鉴
- 获取卡片详情
- 获取抽卡历史
- 获取成就列表

给出每个 API 的：

- HTTP Method
- Endpoint
- Request Parameters
- Response Structure
- Error Cases

请遵循现有项目的 API 风格，不要盲目采用全新的接口规范。

## 8. MVP Scope & Implementation Roadmap

请把项目拆分为多个阶段：

### Phase 1：基础奖励机制
- 完成内容触发 XP。
- XP 累积。
- 达到阈值发放卡包。
- 奖励记录。

### Phase 2：卡包与抽卡
- 卡包库存。
- 服务端随机抽卡。
- 抽卡记录。
- 卡片收藏。

### Phase 3：AI 图片生成
- AI 生成卡片图片。
- 图片存储。
- 异步生成。
- 失败重试。

### Phase 4：完整收藏体验
- 开包动画。
- 卡片图鉴。
- 稀有度展示。
- 重复卡片处理。

### Phase 5：扩展玩法
- 连续打卡奖励。
- 成就系统。
- 特殊主题卡包。
- 活动限定卡片。
- 收藏完成奖励。

每个阶段请给出：

- 具体开发任务。
- 涉及文件和模块（基于实际仓库）。
- 数据库变更。
- API 变更。
- 验收标准。
- 预估开发复杂度。
- 依赖关系。

## 9. Important Design Principles

请始终遵循以下原则：

1. Reward is earned, not purchased：奖励来自真实的内容完成行为。
2. Server-side authority：XP 发放、卡包发放、随机结果全部由服务端控制。
3. Idempotency：重复请求不能重复发放奖励。
4. Transaction consistency：奖励和库存必须保持一致。
5. Extensibility：稀有度、卡池、奖励规则必须可以配置。
6. Cost awareness：优先考虑 AI 图片生成的成本和缓存策略。
7. Progressive development：优先实现最小可用版本。
8. User experience first：开包和收藏的体验应该有趣，但不能牺牲系统可靠性。

不要在 MVP 阶段实现付费抽卡、真实货币交易或复杂的卡片市场。

---

## 10. Expected Deliverables

请最终输出以下内容：

1. 当前项目架构分析。
2. 产品功能模块图。
3. 核心业务流程图（打卡 → XP → 卡包 → 抽卡 → 收藏）。
4. 核心业务规则与兑换机制推荐。
5. 数据库 ER 设计。
6. 核心 API 设计。
7. 关键 TypeScript 类型定义。
8. 随机抽卡算法设计。
9. AI 图片生成流程设计。
10. UI 页面与组件拆分。
11. MVP 开发计划。
12. 潜在风险与技术决策清单。

请将规划文档输出到：

`docs/feature/collectible-reward-system.md`

如果需要额外的架构图，可以放在同目录。

**特别注意：本次只做规划，不要直接修改业务代码，不要执行数据库迁移，不要安装依赖。**

如果发现当前仓库的信息不足，请明确列出假设和待确认事项，不要自行编造已有功能。