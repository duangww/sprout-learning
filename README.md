# 小学数学 · 错题练习

Vue 3 + Vite 前端，Express + SQLite（Node 内置 `node:sqlite`）后端。做题记录存在本机 `data/math.db`，不入库。

## 环境要求

- Node.js ≥ 24（用的是内置 `node:sqlite`；22.5 ~ 23.3 需要加 `--experimental-sqlite`）
- npm
- Windows（可选：`npm run task:install` 注册开机自启的计划任务）

## 安装与运行

```powershell
npm install

npm run dev      # 前端开发（Vite 热更新；没有后端时自动回退到浏览器本机存储）
npm start        # 先 build，再起 Node 服务（默认 http://0.0.0.0:5178）
npm run serve    # 只起 Node 服务（需先 npm run build）
npm run status   # 体检：端口、/api/health、局域网地址、数据库条数
```

换端口：`$env:PORT=5180; npm run serve`。换数据目录：设置环境变量 `DATA_DIR`。

## 加题

命名规则：`科目_年级_知识点_四位序号.jpg`，例如 `math_g6_circle-area_0002.jpg`。

- 科目：`math` / `chn` / `eng`
- 年级：`g1` ~ `g9`
- 知识点：必须是 [scripts/taxonomy.json](scripts/taxonomy.json) 里的 key（如 `circle-area`、`shadow-area`、`fraction`）；不在词表里导入会直接报错

照片放在项目外的 `../数学题目照片/`，一条命令导入（自动改名、写清单、写数据库）：

```powershell
npm run photo:import -- --file "数学题目照片/微信图片_xxx.jpg" --subject math --grade g6 --topic circle-area --title "求阴影部分的面积" --answer 8 --unit 平方分米 --source 家长拍照
```

可选参数：`--title` `--answer` `--unit` `--type` `--source` `--date` `--photo-dir`。
不传 `--answer` 时题目状态为 `needs-review`，补上答案后才能判题。

## 备份与恢复

```powershell
npm run db:backup   # 在线备份到 data/backups/math-YYYY-MM-DD-HH-mm-ss.db，不用停服务
```

恢复：停掉服务 → 把备份文件复制成 `data/math.db`，删掉 `data/math.db-wal`、`data/math.db-shm` → 重新启动。

## 不入库的内容

`node_modules/`、`dist/`、`data/*.db*`、`data/backups/`、`logs/`、`.env*`、编辑器与系统临时文件，见 [.gitignore](.gitignore)。仓库里只有源码。
