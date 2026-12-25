---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: da6f95d0d4047478e1aa3cc13f6af97a_835b1a60ff6611f19b6352540072b1e8
    ReservedCode1: 1PKDI8NgAxmMKm37zeNWWRlel4I1TxK1Djxbe2PiUBrek32P0nEzi/1NEBlKfKKrNjQ2/XpaM9p7z5YmIC0tKEYEWgMCnn8aSFuvvxSBW4OQBYZ9/8fELqlA4RYIlHlEDqA9tAvDBExO5Q8jJB4wlY115xOR5nqXXQy4g1IgR9ONTh0eVhY0/kT7bdQ=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: da6f95d0d4047478e1aa3cc13f6af97a_835b1a60ff6611f19b6352540072b1e8
    ReservedCode2: 1PKDI8NgAxmMKm37zeNWWRlel4I1TxK1Djxbe2PiUBrek32P0nEzi/1NEBlKfKKrNjQ2/XpaM9p7z5YmIC0tKEYEWgMCnn8aSFuvvxSBW4OQBYZ9/8fELqlA4RYIlHlEDqA9tAvDBExO5Q8jJB4wlY115xOR5nqXXQy4g1IgR9ONTh0eVhY0/kT7bdQ=
---

# 好逑 · 喂，好球！

> **好逑** 是一个业余乒乓动作纠错手册站，slogan 为「喂，好球！」。
> 标语取双关：既指「喂，好球」这一声叫好，也指把动作喂成好球。

把「好逑」单页手册升级成带内容管理后台的完整工程：**手册站（React）+ 管理后台（React + Ant Design）+ API（NestJS + Prisma + SQLite）**。

- 手册站：品牌主名「好逑」，副标即标语「喂，好球！」，品类说明为「业余乒乓动作纠错手册」；功能完全复刻原单页（分类导航、八段式详情、多字段搜索高亮、快速自查推荐、复制练习计划、深浅色切换、PC / 移动自适应），数据全部来自 API。
- 管理后台：页面标题为「好逑 · 内容管理」，登录页与侧栏品牌区均展示「好逑」；登录后增删改查错误动作、分类、症状，配置症状权重、上下架与排序。
- 后端：NestJS 10 + Prisma 5 + SQLite（可切 PostgreSQL），JWT 鉴权，class-validator 校验，种子脚本一键写入 8 个错误动作全部内容。

---

## 1. 技术栈

| 层 | 选型 |
| --- | --- |
| 后端 | NestJS 10、Prisma 5.22、SQLite（默认）/ PostgreSQL（可切）、@nestjs/jwt + passport 风格 Guard、bcryptjs、class-validator |
| 手册站 | React 18、Vite 5、TypeScript、手写 CSS（无 UI 框架，保持原单页视觉） |
| 管理后台 | React 18、Vite 5、TypeScript、Ant Design 5、react-router-dom 6 |
| 工程结构 | npm workspaces（server / web / admin 三个子包） |

## 2. 目录结构

```
pingpong-cms/
├── package.json               # workspaces + 统一脚本（setup / seed / dev:* / build）
├── README.md
├── server/                    # NestJS API
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma      # 数据模型 + SQLite/PostgreSQL 切换说明
│   │   ├── seed.ts            # 种子脚本：分类 / 症状 / 8 个错误动作 / 练习项 / 权重 / 管理员
│   │   └── seed-data.json     # 从原单页手册抽出的原始内容
│   └── src/
│       ├── main.ts            # 全局前缀 /api、CORS、ValidationPipe
│       ├── env.ts             # 环境变量读取与默认值
│       ├── prisma/            # PrismaModule / PrismaService
│       ├── auth/              # POST /api/auth/login、GET /api/auth/profile、JwtAuthGuard
│       ├── categories/        # 公开分类接口
│       ├── symptoms/          # 公开症状接口
│       ├── faults/            # 公开：列表 / 详情 / 搜索 / 自查
│       ├── admin/             # 管理侧：登录、错误动作、分类、症状、权重、排序
│       └── common/            # 列表字段序列化、Fault 序列化器
├── web/                       # 手册站（React 18）
│   ├── .env.example
│   ├── vite.config.ts         # 5173 端口，/api 代理到 3000
│   └── src/
│       ├── App.tsx            # hash 路由：#/ #/fault/:slug #/tech/:slug #/sym/:id #/check #/search
│       ├── api.ts             # 全部公开 API 封装
│       ├── components/        # Sidebar（导航）、Common（卡片 / 加载 / 错误 / 空态 / 段落）
│       ├── hooks/useTheme.ts  # 深浅色 + localStorage 记忆 + 跟随系统
│       ├── lib/format.ts      # 练习文本渲染、复制用纯文本计划
│       ├── pages/             # Home / FaultDetail / TechPage / SymptomPage / SelfCheck / Search
│       └── styles.css         # PC 双栏 + 移动抽屉、深浅色变量
└── admin/                     # 管理后台（React 18 + Ant Design 5）
    ├── .env.example
    ├── vite.config.ts         # 5174 端口，/api 代理到 3000
    └── src/
        ├── App.tsx            # 登录守卫 + 路由
        ├── api.ts             # 带 Bearer Token 的请求封装、表单 payload 转换
        └── pages/             # Login / Layout / FaultList / FaultEdit / Categories / Symptoms
```

## 3. 快速开始

前置：Node.js >= 18.18（实测 v22.12.0）、npm >= 9。

```bash
# 0) 进入项目
cd pingpong-cms

# 1) 一键安装依赖 + 建表 + 写入种子数据
npm run setup

# 2) 分别启动（建议开三个终端）
npm run dev:server    # API      http://localhost:3000/api
npm run dev:web       # 手册站   http://localhost:5173
npm run dev:admin     # 管理后台 http://localhost:5174
```

默认管理员账号（可在 `server/.env` 里用 `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` 改，改完重跑 `npm run seed`）：

```
账号：admin
密码：pingpong123
```

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run setup` | 安装依赖 + `prisma generate` + `prisma db push` + `seed` |
| `npm run db:setup` | 只做 Prisma Client 生成与建表 |
| `npm run seed` | 重跑种子（会清空业务表后重建，管理员同步重置） |
| `npm run db:reset` | 强制重置数据库结构（`--force-reset`）后重新 seed |
| `npm run build` | 依次编译后端（tsc）+ 打包手册站 + 打包管理后台 |
| `npm run dev:server` / `dev:web` / `dev:admin` | 开发模式启动三个服务 |
| `npm run preview:web` / `preview:admin` | 本地预览打包产物（4173 / 4174，同样带 `/api` 代理） |
| `npm run start` | 以编译产物启动后端（需先 `npm run build -w @pingpong/server`） |

## 4. 环境变量

### server/.env（从 `.env.example` 复制）

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | API 端口 |
| `CORS_ORIGIN` | `http://localhost:5173,http://localhost:5174` | 允许跨域的前端地址，逗号分隔 |
| `DATABASE_URL` | `file:./dev.db` | SQLite 文件路径（相对 `server/prisma/`）；切 PG 时换成 `postgresql://...` |
| `JWT_SECRET` | 示例值 | 生产务必替换 |
| `JWT_EXPIRES_IN` | `7d` | Token 有效期 |
| `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` | `admin` / `pingpong123` | seed 写入的管理员账号 |

### web/.env（可选，从 `.env.example` 复制）

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_API_BASE` | `/api` | 开发期走 Vite 代理；前后端分离部署时填完整地址如 `https://api.example.com/api` |

### admin/.env（可选）

同 `web`，使用 `VITE_API_BASE`。

## 5. REST API 契约

统一前缀 `/api`。管理侧全部接口需 `Authorization: Bearer <token>`，未带 token 返回 401。

### 公开接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/categories?type=TECH\|SYMPTOM` | 分类列表，可按类型过滤，含 `faultCount` |
| GET | `/api/symptoms` | 自查症状项列表（含 `isCore`、口语别名） |
| GET | `/api/faults?categoryId=&symptomId=` | 已上架错误动作列表（轻量字段） |
| GET | `/api/faults/:idOrSlug` | 错误动作详情：八段式字段 + `practices.bare/ball/all` + `relatedFaults` + `symptomWeights` |
| GET | `/api/search?q=翻腕` | 多字段搜索，返回 `score` 与 `matched[{field,text}]` 命中依据 |
| POST | `/api/self-check` | body `{"symptomIds":[1,3,5]}`，返回按加权分（0-100）降序的推荐错误及命中症状 |

### 管理接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/admin/login` | body `{"username","password"}`，返回 `{token,user}` |
| GET | `/api/admin/profile` | 当前登录管理员 |
| GET | `/api/admin/faults?status=&categoryId=` | 全部错误动作（含草稿） |
| GET | `/api/admin/faults/:id` | 单条完整内容 |
| POST | `/api/admin/faults` | 新建 |
| PATCH | `/api/admin/faults/:id` | 更新（字段可选） |
| DELETE | `/api/admin/faults/:id` | 删除 |
| PATCH | `/api/admin/faults/:id/status` | 上下架，body `{"status":"PUBLISHED"\|"DRAFT"}` |
| PATCH | `/api/admin/faults/reorder` | 批量排序，body `{"items":[{"id":1,"sortOrder":10}]}` |
| PUT | `/api/admin/faults/:id/weights` | 症状权重，body `{"items":[{"symptomId":1,"weight":0.9}]}` |
| GET/POST/PATCH/DELETE | `/api/admin/categories[/:id]` | 分类增删改查（`?type=` 过滤） |
| GET/POST/PATCH/DELETE | `/api/admin/symptoms[/:id]` | 症状增删改查 |

`POST/PATCH /api/admin/faults` 的 body 结构：

```json
{
  "name": "正手攻球翻手腕",
  "slug": "e1",
  "summary": "一句话总结",
  "status": "PUBLISHED",
  "sortOrder": 10,
  "symptoms": ["常见表现 1"],
  "causes": ["原因 1"],
  "harms": ["危害 1"],
  "keyPoints": ["要领 1"],
  "practiceNotes": ["注意事项 1"],
  "categoryIds": [1, 2],
  "relatedFaultIds": [2, 3],
  "practices": [
    { "type": "BARE", "content": "徒手挥拍，注意 {sets}", "setsReps": "30 次 × 3 组", "sortOrder": 0 },
    { "type": "BALL", "content": "多球定点练习，{sets}", "setsReps": "50 个 × 3 组", "sortOrder": 1 }
  ]
}
```

字段校验由 class-validator 完成：名称必填且不超过 50 字、`status` 只能是 `PUBLISHED/DRAFT`、练习 `type` 只能是 `BARE/BALL`、权重 0~1；不合法返回 400 与中文提示。

## 6. 数据模型

| 模型 | 关键字段 | 说明 |
| --- | --- | --- |
| `AdminUser` | `username` 唯一、`passwordHash`、`role`、`lastLoginAt` | 后台账号，密码 bcrypt 存储 |
| `Category` | `name`、`slug`、`type`（`TECH`/`SYMPTOM`）、`sortOrder`、`published` | 技术分类与症状分类共用一张表，用 `type` 区分 |
| `Fault` | `name`、`slug`、`summary`、`symptoms`、`causes`、`harms`、`keyPoints`、`practiceNotes`（JSON 字符串数组）、`aliases`、`relatedFaultIds`、`status`、`sortOrder` | 错误动作，八段式内容 |
| `FaultCategory` | `faultId` + `categoryId` | 错误与分类多对多 |
| `Practice` | `faultId`、`type`（`BARE`/`BALL`）、`content`、`setsReps`、`sortOrder` | 徒手 / 有球练习项，`content` 中 `{sets}` 由前端替换为组次 |
| `Symptom` | `name`、`slug`、`description`、`aliases`、`isCore`、`categoryId`、`sortOrder` | 自查症状项 |
| `FaultSymptom` | `faultId` + `symptomId`、`weight` | 症状与错误的权重关联（自查打分来源） |

SQLite 不支持数组类型，数组字段以 JSON 字符串存储，由 `server/src/common/list.ts` 统一 `parseList / stringifyList` 序列化，接口对外始终是数组。

## 7. 从 SQLite 切到 PostgreSQL

1. 改 `server/prisma/schema.prisma` 的数据源：

```prisma
datasource db {
  // provider = "sqlite"
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

2. 改 `server/.env`：

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pingpong?schema=public"
```

3. 重新生成与建表（生产环境建议把 `db push` 换成 `prisma migrate dev --name init` 生成迁移文件）：

```bash
npm run prisma:generate -w @pingpong/server
npm run prisma:push -w @pingpong/server
npm run seed
```

4. 可选清理：`server/prisma/seed.ts` 中有一句 `DELETE FROM sqlite_sequence`（重置 SQLite 自增，保证 e1~e8 的 id 固定为 1~8），在 PostgreSQL 下会抛错但已被 `catch` 忽略；也可直接删掉该语句。

> 说明：`schema.prisma` 的 generator 里写了 `engineType = "binary"`，这是为规避 macOS 上 Prisma 查询引擎 `.dylib` 代码签名不兼容（见常见问题 2）。切 PostgreSQL 后如果希望回到默认的库模式，可删掉该行并重新 `prisma generate`。

## 8. 常见问题

**1) `npm run build` 报 rollup `ERR_DLOPEN_FAILED`（macOS）**

某些环境下 Node 本身带硬化签名（hardened runtime），加载 rollup 的 `rollup.darwin-arm64.node` 原生模块时会因签名 Team ID 不一致被系统拒绝。本项目已在根 `package.json` 用 npm alias 固定为 WebAssembly 版 rollup：

```json
"devDependencies": { "rollup": "npm:@rollup/wasm-node@^4.71.1" }
```

`npm install` 后 `node_modules/rollup` 即为 wasm 实现，构建正常（速度略慢，产物一致）。若你的环境无此限制，可改回官方 `rollup` 以提速。

**2) `npm run seed` 报 Prisma 引擎 `.dylib` 签名错误**

现象：`libquery_engine-darwin-arm64.dylib.node` 加载失败（different Team IDs）。已通过 `generator client { engineType = "binary" }` 改用独立查询引擎二进制规避。若仍失败，可尝试：

```bash
codesign --force --sign - node_modules/@prisma/engines/query-engine-darwin-arm64
```

**3) 端口 3000 被占用**

API 端口由 `server/.env` 的 `PORT` 控制；改端口后记得同步改 `web/vite.config.ts` 与 `admin/vite.config.ts` 里的代理目标（`/api` → `http://127.0.0.1:<PORT>`）。

代理目标特意写成 `127.0.0.1` 而不是 `localhost`：macOS 上 `localhost` 可能先解析到 IPv6 的 `[::1]`，若该端口被另一个只监听 IPv6 的服务占用，请求会被错误地转给别的程序（现象是接口返回非本工程的响应或 404）。

**4) 提示 CORS 被拒**

把前端地址加进 `server/.env` 的 `CORS_ORIGIN`（逗号分隔），重启后端。

**5) 重复 `npm run seed` 后自查示例 `[1,3,5]` 查不到结果**

早期版本会出现 id 递增到 9 以后的问题。现在 seed 前会清空 `sqlite_sequence`，重跑后症状 id 固定 1~10、错误 id 固定 1~8。

**6) 手册站显示「加载失败」**

确认后端已启动且 5173 的 `/api` 代理指向正确端口；生产部署时给 `web/.env` 的 `VITE_API_BASE` 填完整 API 地址，并在后端 `CORS_ORIGIN` 中加入手册站域名。

## 9. 生产部署提示

```bash
npm run build                                  # 后端 dist + web/dist + admin/dist
npm run start                                  # 后端（默认 3000）
# web/dist、admin/dist 交给 Nginx/静态托管，并把 /api 反代到后端
```

- 上线前务必修改 `JWT_SECRET`，并用 `SEED_ADMIN_PASSWORD` 换掉默认管理员密码后重跑 seed。
- 手册站部署在子路径时，`VITE_API_BASE` 建议写完整 URL，避免相对路径解析问题。
*（内容由AI生成，仅供参考）*
