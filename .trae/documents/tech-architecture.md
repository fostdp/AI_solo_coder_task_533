# 蛋白质折叠可视化游戏 - 技术架构文档

## 1. 技术栈选型

### 1.1 前端技术栈
| 技术 | 选型 | 说明 |
|------|------|------|
| 核心语言 | 原生 JavaScript (ES6+) | 轻量、无框架依赖 |
| 渲染引擎 | HTML5 Canvas API | 高性能2D/3D图形渲染 |
| 样式 | CSS3 + CSS Variables | 主题化、动态样式 |
| 构建工具 | 无 | 纯静态文件，无需构建 |

### 1.2 后端技术栈
| 技术 | 选型 | 说明 |
|------|------|------|
| 运行时 | Node.js | JavaScript 全栈 |
| Web框架 | Express.js | 轻量级、成熟稳定 |
| 数据库 | SQLite3 | 文件型数据库，无需额外服务 |
| ORM | better-sqlite3 | 高性能SQLite驱动 |
| CORS | cors 中间件 | 跨域资源共享 |

## 2. 系统架构

### 2.1 整体架构图
```
┌─────────────────────────────────────────────────────────────┐
│                        前端浏览器                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Canvas     │  │   UI控件     │  │   动画引擎   │     │
│  │   渲染层     │  │   (参数调节)  │  │   (帧循环)   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│         │                 │                  │             │
│         └─────────────────┼──────────────────┘             │
│                           │                                │
│                  ┌──────────────────┐                      │
│                  │   HP模型算法层   │                      │
│                  │   (折叠逻辑)     │                      │
│                  └──────────────────┘                      │
│                           │                                │
└───────────────────────────┼────────────────────────────────┘
                            │ HTTP/WebSocket
└───────────────────────────┼────────────────────────────────┘
                            │
┌───────────────────────────┼────────────────────────────────┐
│                       Node.js 后端                          │
│  ┌──────────────────┐  ┌──────────────────┐               │
│  │   Express API    │  │   SQLite 数据库   │               │
│  │   路由层         │  │   (数据持久化)    │               │
│  └──────────────────┘  └──────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

## 3. 项目目录结构

```
protein-folding-game/
├── .trae/
│   └── documents/          # 项目文档
├── public/                 # 前端静态文件
│   ├── index.html          # 主页面
│   ├── css/
│   │   └── style.css       # 样式文件
│   └── js/
│       ├── app.js          # 主应用逻辑
│       ├── hp-model.js     # HP模型算法
│       ├── renderer.js     # Canvas渲染器
│       └── animation.js    # 动画引擎
├── server/                 # 后端代码
│   ├── server.js           # 服务器入口
│   ├── db.js               # 数据库操作
│   └── routes.js           # API路由
├── package.json            # 项目依赖
└── README.md               # 项目说明
```

## 4. 核心模块设计

### 4.1 HP模型算法模块 (hp-model.js)
- **ProteinFolding 类**：主控制器
- **属性**：
  - `sequence`: 氨基酸序列数组 (H/P)
  - `positions`: 氨基酸坐标数组
  - `pH`: 当前pH值
  - `temperature`: 当前温度
  - `energy`: 当前能量值
- **方法**：
  - `initializeChain()`: 初始化线性肽链
  - `calculateEnergy()`: 计算系统能量
  - `monteCarloStep()`: 执行蒙特卡洛步
  - `fold()`: 执行一次折叠迭代
  - `isStable()`: 判断是否达到稳定构象

### 4.2 渲染模块 (renderer.js)
- **Renderer 类**：Canvas渲染器
- **方法**：
  - `drawChain()`: 绘制肽链
  - `drawAminoAcid()`: 绘制单个氨基酸
  - `drawBonds()`: 绘制肽键
  - `drawGrid()`: 绘制背景网格

### 4.3 动画模块 (animation.js)
- **AnimationEngine 类**：动画控制器
- **方法**：
  - `start()`: 开始动画
  - `pause()`: 暂停动画
  - `reset()`: 重置动画
  - `loop()`: 帧循环

### 4.4 后端API设计

#### RESTful API 端点

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | `/api/simulations` | 创建模拟记录 | `{ pH, temperature, sequence }` | `{ id, createdAt }` |
| PUT | `/api/simulations/:id` | 更新模拟结果 | `{ score, finalEnergy, steps }` | `{ success }` |
| GET | `/api/simulations` | 获取历史记录 | - | 模拟记录数组 |
| GET | `/api/simulations/:id` | 获取单条记录 | - | 模拟详情 |

### 4.5 数据库设计

#### simulations 表
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PRIMARY KEY | 主键 |
| sequence | TEXT | NOT NULL | 氨基酸序列 |
| ph | REAL | NOT NULL | pH值 |
| temperature | REAL | NOT NULL | 温度 |
| score | INTEGER | | 最终得分 |
| energy | REAL | | 最终能量 |
| steps | INTEGER | | 折叠步数 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| completed_at | DATETIME | | 完成时间 |

## 5. 算法说明

### 5.1 HP模型能量函数
```
E = Σ (疏水接触对) * (-1) + 温度影响因子 + pH影响因子
```

### 5.2 蒙特卡洛接受准则
```
ΔE = E_new - E_old
如果 ΔE < 0: 接受新构象
否则: 以概率 exp(-ΔE / kT) 接受
```

### 5.3 得分计算
```
分数 = (稳定性分数 * 0.6) + (速度分数 * 0.4)
稳定性分数 = 能量函数映射值
速度分数 = 1 / 折叠步数
```

## 6. 性能优化策略

1. **Canvas批量绘制**：减少drawCall次数
2. **requestAnimationFrame**：使用浏览器原生动画循环
3. **空间索引**：优化相邻氨基酸查找
4. **Web Worker**：算法计算与渲染分离
5. **数据库索引**：created_at字段加索引
