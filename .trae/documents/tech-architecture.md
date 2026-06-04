## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        UI["UI组件层<br/>React组件 + Tailwind"]
        Canvas["Canvas渲染层<br/>2D游戏引擎"]
        Touch["触控交互层<br/>Touch事件处理"]
    end
    
    subgraph "游戏逻辑层"
        Engine["物理引擎<br/>摩擦力/碰撞/弧线"]
        State["游戏状态管理<br/>Zustand Store"]
        Score["计分系统<br/>距离计算/得分统计"]
    end
    
    subgraph "数据层"
        Local["本地状态<br/>游戏进度/分数"]
    end
    
    Touch --> Canvas
    Touch --> State
    UI --> State
    Canvas --> Engine
    Engine --> State
    State --> Score
    State --> Local
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript + Vite
- **样式方案**：Tailwind CSS@3
- **状态管理**：Zustand（管理游戏状态、回合、分数等）
- **游戏渲染**：HTML5 Canvas 2D（冰壶赛道、物理运动、粒子效果）
- **触控处理**：原生 Touch Events API（拖拽发射、擦冰操作）
- **物理引擎**：自研轻量2D物理（摩擦减速、碰撞检测、弧线轨迹）
- **无后端**：纯前端本地双人游戏

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 游戏主界面（赛道 + 操控 + 计分） |

## 4. 核心模块设计

### 4.1 游戏状态模型

```typescript
interface Stone {
  id: string
  team: 'red' | 'yellow'
  x: number
  y: number
  vx: number
  vy: number
  curl: number
  active: boolean
  sweeping: boolean
}

interface GameState {
  phase: 'aiming' | 'sliding' | 'sweeping' | 'waiting' | 'scoring'
  currentTeam: 'red' | 'yellow'
  round: number
  stones: Stone[]
  redRemaining: number
  yellowRemaining: number
  redScore: number
  yellowScore: number
  gameOver: boolean
}
```

### 4.2 物理系统参数

| 参数 | 值 | 说明 |
|------|-----|------|
| 摩擦系数 | 0.985 | 每帧速度衰减比 |
| 碰撞弹性 | 0.8 | 冰壶碰撞恢复系数 |
| 擦冰减阻 | 0.992 | 擦冰时的摩擦系数 |
| 擦冰曲线修正 | 0.3 | 擦冰时弧线偏移减弱比例 |
| 最大初速度 | 15 | 拖拽力度上限对应速度 |
| 冰壶半径 | 14 | 冰壶碰撞半径（赛道坐标） |
| 弧线强度 | 0.02 | 旋钮对冰壶的侧向力 |

### 4.3 计分规则

- 目标区4个同心圆，半径分别为：20、40、60、80（赛道坐标）
- 得分：圆心10分、第1环8分、第2环6分、第3环4分、第4环2分
- 仅统计在目标区内的冰壶，区域外0分
- 每颗冰壶独立计分，最终汇总各队总分

### 4.4 Canvas渲染层级

1. 背景层：冰面纹理渐变
2. 赛道层：边框线、标线
3. 目标区层：4个同心圆
4. 轨迹层：冰壶滑行轨迹（渐隐）
5. 冰壶层：冰壶本体 + 阴影
6. 特效层：粒子效果（冰屑、冰花、碰撞闪光）
7. UI叠加层：力度指示器、方向箭头、操作提示

## 5. 组件结构

```
src/
├── components/
│   ├── GameCanvas.tsx        # Canvas主渲染组件
│   ├── ScoreBoard.tsx        # 计分板组件
│   ├── GameOverlay.tsx       # 游戏叠加UI（提示、结算）
│   └── SweepIndicator.tsx    # 擦冰力度指示器
├── hooks/
│   ├── useGameLoop.ts        # 游戏主循环Hook
│   ├── useTouchControl.ts    # 触控交互Hook
│   └── usePhysics.ts         # 物理计算Hook
├── store/
│   └── gameStore.ts          # Zustand游戏状态
├── utils/
│   ├── physics.ts            # 物理计算工具
│   ├── renderer.ts           # Canvas渲染工具
│   └── scoring.ts            # 计分工具
├── pages/
│   └── GamePage.tsx          # 游戏主页面
├── App.tsx
└── main.tsx
```
