# STAR SHOP · Web

Star Shop 用户端商城前端。基于 **Vue 3 + Vite + TypeScript + Pinia**，采用极简编辑风设计，对接仓库内 Spring Boot 后端，完成从浏览、加购、结算、支付到订单管理的完整购物闭环。

## 设计语言

- **底色**：奶油纸感 `#F2EEE6`，近黑文字 `#171613`，细线分隔 `rgba(23,22,19,.14)`
- **强调色**：陶土棕 `#8A5A3B`，少量用于星标、价格与折扣
- **字体**：标题使用 Palatino / Songti 等衬线字体，正文使用系统无衬线字体
- **布局**：大留白、无圆角卡片、纸张质感；桌面端 12 列栅格，移动端双列商品网格
- **动效**：路由淡入、滚动显现、图片缓慢缩放；支持 `prefers-reduced-motion`

设计令牌集中在 [`src/styles/base.css`](src/styles/base.css)，组件使用 scoped CSS 扩展。

## 技术栈

| 分类 | 技术 |
| --- | --- |
| 框架 | Vue 3.5（Composition API + `<script setup>`） |
| 构建 | Vite 6 |
| 语言 | TypeScript 5.7 |
| 状态 | Pinia 2 |
| 路由 | Vue Router 4 |
| 请求 | Axios 1.x |
| 样式 | 原生 CSS + CSS Variables，无 UI 组件库 |

## 页面

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/` | 首页 | Banner 轮播、分类索引、热门商品、品牌故事、公告、领券入口 |
| `/shop` | 全部商品 | 分类筛选、关键词搜索、排序、游标加载更多 |
| `/product/:id` | 商品详情 | 图集、规格、库存、收藏、评价列表与点赞、相关推荐 |
| `/cart` | 购物袋 | 选择、改数量、删除、清空、结算 |
| `/checkout` | 结算 | 收货地址、优惠券、运费、备注、提交订单 |
| `/payment/:orderNo` | 支付 | 模拟支付、倒计时、取消订单、支付结果 |
| `/orders` | 我的订单 | 状态分页、搜索、支付/取消/收货/删除 |
| `/orders/:orderNo` | 订单详情 | 状态时间线、金额明细、地址、物流 |
| `/coupons` | 领券中心 | 优惠券领取与状态 |
| `/account` | 我的账户 | 资料、地址、收藏、账户安全 |
| `/login` | 登录 / 注册 / 找回密码 | 登录态管理 |
| `/about` | 关于我们 | 品牌故事、配送退换、隐私、意见反馈 |

> 本期聚焦用户端购物闭环；客服聊天与「发表评价」暂未实现前端页面，评价支持浏览与点赞。

## 目录结构

```text
frontend
├── public/mock            # 演示数据占位图（后端不可用时展示）
├── src
│   ├── api                # Axios 实例、Result 解包、接口与 TS 类型
│   ├── components
│   │   ├── account        # 地址弹窗
│   │   ├── common         # 图标、弹窗、Toast、空状态、数量步进器
│   │   ├── coupon         # 优惠券票券
│   │   ├── layout         # 公告条、页头、页脚、搜索层
│   │   └── product        # 商品卡片
│   ├── directives         # 滚动显现指令 v-reveal
│   ├── mocks              # 演示数据
│   ├── router             # 路由与登录守卫
│   ├── stores             # auth / cart / checkout / toast
│   ├── styles             # 设计令牌与全局样式
│   ├── utils              # 金额、日期、优惠券、图片处理
│   ├── views              # 页面
│   ├── App.vue
│   └── main.ts
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 快速开始

环境要求：

- Node.js 18+（推荐 20 或更高）
- 已启动的后端服务：`http://localhost:8080`

```bash
cd frontend
npm install
npm run dev
```

访问 `http://localhost:8081`。

Vite 开发服务器已将以下路径代理到后端：

- `/api` → `http://localhost:8080/api`
- `/images` → `http://localhost:8080/images`
- `/static` 由前端 `public/static` 直接提供，不走后端代理

### 常用命令

```bash
npm run dev          # 启动开发服务器（8081）
npm run build        # 类型检查 + 生产构建
npm run preview      # 预览构建产物
npm run type-check   # 仅执行 vue-tsc 类型检查
```

### 环境变量

复制 `.env.example` 为对应环境文件：

```bash
VITE_API_BASE=/api        # 接口前缀，默认走代理
VITE_ASSET_BASE=          # 后端返回相对图片路径时的资源前缀
```

## 接口对接约定

- 所有响应遵循后端 `Result<T>`：

```json
{ "success": true, "code": 1, "msg": null, "data": {} }
```

- 请求头自动携带登录令牌 `Authorization: Bearer <JWT>`，同时携带 `X-User-Id`。
- Access Token 过期时，Axios 拦截器会调用 `/api/user/refresh/token` 静默续期并重试原请求；续期失败才清理登录态并跳转登录页。
- 页面路由守卫拦截购物袋、结算、支付、订单、优惠券、账户等需要登录的页面。
- 下单金额说明：后端会在 `totalAmount` 基础上再扣减优惠券金额，因此结算页提交的是「商品小计 + 运费」的原价，页面展示的应付金额已减去优惠。
- 支付为后端提供的**模拟支付**（`/api/pay/**`），不会产生真实扣款。

### 演示数据

后端不可用时：

- 首页、商品列表、商品详情、关于页会自动使用 `src/mocks` 中的演示数据，并在页面上标注「演示数据」；
- 登录、购物袋、订单、优惠券等依赖账号的页面不做 mock，需要真实后端；
- 商品图片加载失败时使用 `public/mock/placeholder.svg` 兜底。

### 静态素材

后端种子数据里的 `/static/images/**` 路径由前端 `public/static/images` 提供：

- `products/*.jpg`：跑鞋、图书、咖啡、软件四类商品的占位图
- `category/*.png`：分类图标
- `default-avatar.png` / `default-category.png`：默认头像与分类兜底图标

这些目前是与整体视觉一致的占位素材，替换同名文件即可更新。若改为由后端托管静态资源，可恢复 `/static` 代理；后端 Shiro 已放行 `/static/**`。

## 生产部署

```bash
npm run build
```

将 `dist/` 部署到静态服务器，并将 `/api`、`/images`、`/static` 反向代理到 Spring Boot。Nginx 示例：

```nginx
server {
    listen 80;
    server_name shop.example.com;

    root /var/www/starshop/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8080/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /images/ {
        proxy_pass http://127.0.0.1:8080/images/;
    }

    # /static 由 dist/static 直接提供，无需反向代理
}
```

若前后端部署在不同域名，需将 `VITE_API_BASE` 配置为完整接口地址，并在后端 CORS 与 Shiro 白名单中放行对应来源。

## 说明

- 界面文案与品牌叙事为 STAR SHOP 的展示设定；商品、分类、Banner、公告、关于我们等内容均来自后端接口。
- 后端返回的部分商品/Banner 图片可能是占位图或测试素材，替换为正式素材后视觉效果会更完整。
