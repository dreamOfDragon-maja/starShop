# Star Shop 商城系统

一个前后端分离的 B2C 商城项目。后端基于 **Spring Boot 3**，覆盖商品、购物车、订单、优惠券、评价、客服聊天等完整电商链路，并综合实践了 Redis 缓存、RocketMQ 消息队列、Elasticsearch 搜索、Netty 实时通信、Redisson 延迟队列等中间件技术；前端基于 **Vue 3 + Vite + TypeScript**，采用极简编辑风设计，完成用户端商城的完整购物闭环。

> 说明：支付模块目前为**模拟支付**（`/api/pay/**`），用于前后端联调，尚未接入真实微信支付。

## 功能特性

### 用户端

- **账号体系**：注册、账号登录、微信登录、JWT 刷新、登出、修改密码、忘记密码
- **个人中心**：用户资料查询/修改、收货地址增删改查、商品收藏
- **商品浏览**：热门商品、分类商品、商品详情、简要列表、相关推荐、规格价格、滚动分页
- **商品搜索**：基于 Elasticsearch 的关键词搜索，记录并统计用户搜索关键词
- **购物车**：加购、修改数量、删除、清空；购物车数据优先写入 Redis，延迟批量落库 MySQL
- **订单全流程**：创建订单（运费计算、优惠券抵扣）、订单列表/分页/滚动分页/条件搜索、订单详情、取消订单、支付、确认收货、逻辑删除、物流信息查询
- **优惠券**：优惠券列表、领取优惠券、可用优惠券查询、下单抵扣；支持固定时间生效/过期与领取后 N 天生效/过期两种模式
- **商品评价**：一级/二级评价、追评、评价列表与数量统计、评价点赞（Redis 计数 + 定时批量落库）
- **客服聊天**：基于 Netty WebSocket 的实时消息、会话列表、历史消息、未读数清除
- **其他**：Banner、公告、意见反馈、关于我们、图片上传（阿里云 OSS）

### 管理端

- 商品分类管理（新增、修改、删除、启停、分类树）
- 优惠券发放管理
- 公告管理、Banner 管理（增删改查、排序、状态）
- 商品搜索关键词管理
- 订单相关管理接口

### 前端（用户端商城）

- **首页**：Banner 轮播、分类索引、热门商品、品牌故事、公告、领券入口
- **商品浏览**：全部商品、分类筛选、关键词搜索、排序、游标加载更多
- **商品详情**：图集、规格与库存、收藏、评价列表与点赞、相关推荐
- **购物链路**：购物袋、结算（收货地址、优惠券、运费、备注）、模拟支付
- **订单中心**：订单列表与状态分页、搜索、详情、物流、取消/确认收货/删除
- **会员中心**：个人资料、收货地址、收藏、修改密码、登录注册与找回密码
- **领券中心**：优惠券列表、领取、领取状态与有效期展示

前端完整说明见 [`frontend/README.md`](frontend/README.md)。

## 技术栈

| 分类 | 技术 | 版本 |
| --- | --- | --- |
| 运行环境 | Java | 17 |
| 基础框架 | Spring Boot | 3.2.7 |
| Web | Spring MVC / Bean Validation | - |
| 持久层 | MyBatis-Plus | 3.5.7 |
| 数据库 | MySQL | 8.x |
| 缓存 | Redis / Redisson / Caffeine | Redisson 3.31.0 |
| 认证鉴权 | Apache Shiro（jakarta）+ JWT（jjwt） | Shiro 2.0.6 / jjwt 0.12.3 |
| 消息队列 | RocketMQ（rocketmq-spring-boot-starter） | 2.3.0 |
| 搜索引擎 | Elasticsearch Java Client | 9.3.0 |
| 实时通信 | Netty | 4.1.101.Final |
| 对象存储 | 阿里云 OSS | 3.17.4 |
| 工具库 | Lombok / MapStruct / Hutool / BCrypt | - |
| 构建工具 | Maven | 3.6+ |
| 前端框架 | Vue 3 + TypeScript | Vue 3.5 / TS 5.7 |
| 前端构建 | Vite | 6.x |
| 前端状态/路由 | Pinia / Vue Router | Pinia 2 / Router 4 |
| 前端请求 | Axios | 1.x |

## 系统架构

```mermaid
flowchart LR
    Web[Vue 3 商城前端 :8081] -->|/api Vite 代理| App[Star Shop 应用 /api]
    Client[小程序 / 其他客户端] -->|HTTP REST :8080| App
    Chat[聊天客户端] <-->|WebSocket :8888| Netty[Netty Server]
    Netty --> App

    App --> MySQL[(MySQL)]
    App --> Redis[(Redis / Redisson)]
    App <-->|生产 / 消费| MQ[RocketMQ]
    App --> ES[(Elasticsearch)]
    App --> OSS[阿里云 OSS]
```

## 项目结构

```text
frontend/                # Vue 3 用户端商城
├── src/api              # Axios 封装、接口与类型定义
├── src/components       # 布局、商品、优惠券、通用组件
├── src/stores           # 登录态、购物袋、结算、提示
├── src/views            # 首页 / 商品 / 购物袋 / 订单 / 账户等页面
├── src/styles           # 设计令牌与全局样式
├── public/mock          # 演示数据与占位图
└── vite.config.ts       # 开发端口 8081 与 /api 代理

src/main/java/com/starshop
├── application          # 启动配置、ES 索引初始化、商品数据同步工具
├── common               # 统一响应 Result、全局异常、AOP 注解/切面、MapStruct、工具类
├── config               # CORS、Caffeine、MyBatis-Plus 字段自动填充等配置
├── constant             # 业务常量、Redis Key、消息文案
├── context              # 用户上下文（ThreadLocal）
├── controller
│   ├── admin            # 管理端接口：分类、优惠券、公告、Banner、订单等
│   ├── common           # 公共接口：图片上传
│   └── user             # 用户端接口：登录、商品、购物车、订单、优惠券、聊天等
├── exception            # 业务异常
├── infrastructure
│   ├── es               # ES 客户端、文档、索引、Repository、同步服务
│   ├── netty            # WebSocket 聊天服务、JWT 鉴权、在线 Channel 管理
│   ├── redis            # Redis 连接、Key 生成、消息生成
│   ├── rocketmq         # 订单/优惠券/商品文档 Topic 与消费者
│   └── thread           # 各类业务线程池配置
├── job
│   ├── delay            # Redisson 延迟队列任务（超时订单取消、购物车落库、优惠券状态）
│   ├── schedule         # 定时任务（点赞落库、热门商品缓存刷新等）
│   ├── init / sync      # 启动初始化与数据同步
├── mapper               # MyBatis-Plus Mapper
├── pojo                 # DTO / Entity / VO / Enum
├── properties           # JWT、缓存 TTL 等配置属性
├── security             # Shiro 配置、JWT Filter、Realm、Token
└── service              # 业务接口与实现
```

## 核心设计

- **统一响应与异常处理**：所有接口返回 `Result<T>`；通过全局异常处理器统一处理业务异常与参数校验异常。
- **多级缓存**：Caffeine 本地缓存 + Redis 分布式缓存，缓存商品详情、订单详情、购物车、分类树、Banner、收藏列表等；通过自定义 AOP 注解在写操作后自动失效对应缓存。
- **Redisson 延迟队列**：订单创建后投递延迟任务，超时未支付自动取消；购物车缓存延时同步 MySQL；优惠券生效/过期状态自动流转。
- **RocketMQ 异步解耦**：订单状态变更、优惠券状态批量更新、商品 ES 文档同步均通过消息队列异步处理，并提供消费失败消息记录。
- **Elasticsearch 搜索**：商品文档批量索引与增量同步，支持关键词搜索与搜索词统计。
- **Netty 实时聊天**：独立 WebSocket 服务（端口 `8888`），握手阶段进行 JWT 鉴权，维护在线用户 Channel 映射，支持会话与未读消息管理。
- **定时任务与线程池**：评论点赞批量落库、热门商品缓存刷新、最大商品 ID 维护等由定时任务配合自定义线程池执行。
- **认证鉴权**：Shiro + JWT，区分管理端与用户端 Token；登录信息与刷新 Token 存入 Redis，支持无感刷新。
- **逻辑删除**：基于 MyBatis-Plus 全局逻辑删除（`is_deleted`）。

## 快速开始

### 1. 环境要求

- JDK 17
- Maven 3.6+
- MySQL 8.x
- Redis 6.x+
- RocketMQ 4.9+ / 5.x
- Elasticsearch 9.x

### 2. 准备配置文件

`src/main/resources/application-dev.yml` 已被 `.gitignore` 忽略（包含本地密码等敏感信息），需要自行创建。示例：

```yaml
starShop:
  datasource:
    driver-class-name: com.mysql.cj.jdbc.Driver
    host: localhost
    port: 3306
    database: star_shop
    username: root
    password: your_password

spring:
  data:
    redis:
      host: localhost
      port: 6379
      password:
      database: 0
      timeout: 10000ms

app:
  jwt:
    admin-secret-key: your_admin_secret_key_at_least_32_chars
    admin-ttl: 7200000
    admin-token-name: token
    user-secret-key: your_user_secret_key_at_least_32_chars
    user-ttl: 7200000
    user-token-name: Authorization
    login-user-info-in-redis-ttl: 1
    login-refresh-token-ttl: 15
  wechat:
    appid: your_wechat_appid
    secret: your_wechat_secret

aliyun:
  oss:
    endpoint: https://oss-cn-beijing.aliyuncs.com
    bucketName: your_bucket_name
    region: cn-beijing
```

同时修改 `src/main/resources/application.yml` 中的 Elasticsearch、RocketMQ 地址，使其指向本地或你的服务器：

```yaml
spring:
  elasticsearch:
    uris: http://localhost:9200

rocketmq:
  name-server: localhost:9876
```

### 3. 初始化数据库

创建数据库并导入表结构（仓库暂未附带建表 SQL），按需准备商品、分类、用户等基础数据。

### 4. 启动项目

```bash
# 方式一：Maven 直接运行
mvn spring-boot:run

# 方式二：打包运行
mvn clean package -DskipTests
java -jar target/star-shop-1.0.0-SNAPSHOT.jar
```

启动后：

- HTTP 接口：`http://localhost:8080/api`
- WebSocket 聊天：`ws://localhost:8888`

> 未启动 Elasticsearch / RocketMQ / Redis 时，相关功能不可用；基础接口需保证 MySQL 与 Redis 正常。

### 5. 启动前端

```bash
cd frontend
npm install
npm run dev
```

打开 `http://localhost:8081`。Vite 已将 `/api`、`/images` 代理到 `http://localhost:8080`；`/static` 下的本地占位素材由前端直接提供。后端先启动即可联调。

生产构建：

```bash
cd frontend
npm run build
```

构建产物位于 `frontend/dist`。如前后端分开部署，可复制 `frontend/.env.example` 为 `.env.production`，按需配置：

```bash
VITE_API_BASE=/api
VITE_ASSET_BASE=
```

> 后端未启动时，首页、商品列表、商品详情、关于页会自动使用内置演示数据，并在页面上标注「演示数据」；登录、购物袋、订单等依赖账号的页面仍需真实后端。

## 前端设计说明

- **视觉语言**：奶油纸感底色、近黑文字、衬线大标题、细线分隔与大量留白，强调安静、克制的生活感。
- **设计系统**：颜色、字体、间距、按钮、表单、栅格均通过 CSS 变量与全局类统一管理（`frontend/src/styles/base.css`），组件内使用 scoped CSS 扩展。
- **响应式**：桌面、平板与移动端三档布局；移动端使用双列商品网格与商品详情底部购买栏。
- **动效**：路由过渡、滚动显现、图片缓慢缩放；遵循 `prefers-reduced-motion`。
- **接口层**：Axios 统一处理 `Result` 解包、JWT 携带、401 静默刷新 Token、业务错误提示与友好文案。
- **演示兜底**：公共页面在接口不可用时自动使用本地 mock 数据，方便单独预览 UI。

## 接口约定

- 统一前缀：`/api`
- 统一响应结构：

```json
{
  "success": true,
  "code": 1,
  "msg": null,
  "data": {}
}
```

`success` 为 `true` / `code = 1` 表示成功，`false` / `code = 0` 表示失败。

- 认证方式：用户端通过请求头 `Authorization: Bearer <JWT>` 携带 JWT，管理端通过请求头 `token` 携带 JWT。

### 模拟支付接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/pay/wechat/start?orderNo=xxx` | 发起支付，校验订单状态并返回模拟 `prepay_id` |
| POST | `/api/pay/wechat/confirm?orderNo=xxx` | 确认支付（模拟微信回调），订单状态更新为已支付 |
| POST | `/api/pay/mock/cancel?orderNo=xxx&reason=xxx` | 模拟支付取消 |

## 提交规范

项目采用 [Conventional Commits](https://www.conventionalcommits.org/) 风格，提交信息使用中文描述：

```text
<type>: <描述>

type:
  feat     新增功能
  fix      修复缺陷
  docs     文档变更
  refactor 重构（不改变功能）
  perf     性能优化
  test     测试相关
  chore    构建/依赖/配置等杂项

示例:
  feat: 新增模拟支付接口，支持发起支付与确认支付
  fix: 修复不使用优惠券时无法提交订单的问题
  docs: 添加项目 README 文档
```

## 说明

- 本项目为个人学习实践项目，部分实现（如支付、物流）为模拟数据，便于联调。
- 项目持续迭代中，欢迎交流与指正。
