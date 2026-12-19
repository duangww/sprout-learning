#!/usr/bin/env node
/**
 * 一条命令导入一张题目照片：
 *   node scripts/import-photo.mjs --file "数学题目照片/微信图片_xxx.jpg" \
 *     --subject math --grade g6 --topic circle-area --source 家长拍照
 *
 * 流程：校验词表 → 算哈希 → 按 math_g6_circle-area_0001.jpg 规则改名（不覆盖已有文件）
 *      → 写清单 data/photo-manifest.csv → 建/更新数据库题目记录
 */
import { createHash } from 'node:crypto'
import { access, appendFile, readdir, readFile, rename, stat } from 'node:fs/promises'
import { basename, extname, isAbsolute, join, resolve } from 'node:path'
import { db, dataDir, projectRoot, seedProblems } from '../server/db.mjs'

const taxonomy = JSON.parse(await readFile(join(projectRoot, 'scripts', 'taxonomy.json'), 'utf8'))
const manifestPath = join(dataDir, 'photo-manifest.csv')
const defaultPhotoDir = resolve(projectRoot, '..', '数学题目照片')

function args() {
  const out = {}
  const list = process.argv.slice(2)
  for (let i = 0; i < list.length; i += 1) {
    const key = list[i]
    if (!key.startsWith('--')) continue
    const name = key.slice(2)
    const next = list[i + 1]
    if (next && !next.startsWith('--')) {
      out[name] = next
      i += 1
    } else {
      out[name] = 'true'
    }
  }
  return out
}

const opts = args()
if (!opts.file) {
  console.error('用法：node scripts/import-photo.mjs --file <照片路径> --subject math --grade g6 --topic circle-area [--title 标题] [--answer 8] [--unit 平方分米] [--source 来源] [--date 2026-12-19]')
  process.exit(1)
}

const subject = String(opts.subject || 'math').trim()
const grade = String(opts.grade || '').trim()
const topic = String(opts.topic || '').trim()

/* ---------- 1. 词表校验 ---------- */
if (!taxonomy.subjects[subject]) {
  console.error(`科目「${subject}」不在词表里，可选：${Object.keys(taxonomy.subjects).join(' / ')}`)
  process.exit(2)
}
if (!taxonomy.grades[grade]) {
  console.error(`年级「${grade}」不在词表里，可选：${Object.keys(taxonomy.grades).join(' / ')}`)
  process.exit(2)
}
if (!taxonomy.topics[subject]) {
  console.error(`科目「${subject}」还没有知识点词表，可选：${Object.keys(taxonomy.topics).join(' / ')}`)
  process.exit(2)
}
if (!taxonomy.topics[subject][topic]) {
  console.error(
    `科目 ${subject} 里没有知识点「${topic}」，可选：\n  ${Object.entries(taxonomy.topics[subject])
      .map(([k, v]) => `${k}（${v}）`)
      .join('\n  ')}`
  )
  process.exit(2)
}

const photoDir = opts['photo-dir'] ? resolve(opts['photo-dir']) : defaultPhotoDir
const inputPath = isAbsolute(opts.file) ? opts.file : resolve(process.cwd(), opts.file)

try {
  await access(inputPath)
} catch {
  console.error('找不到照片：' + inputPath)
  process.exit(3)
}

const extension = extname(inputPath).toLowerCase()
if (!['.jpg', '.jpeg', '.png'].includes(extension)) {
  console.error('只支持 .jpg / .jpeg / .png')
  process.exit(3)
}
const ext = extension === '.jpeg' ? '.jpg' : extension

/* ---------- 2. 哈希（改名之前先记下来） ---------- */
const buffer = await readFile(inputPath)
const sha256 = createHash('sha256').update(buffer).digest('hex')
const bytes = buffer.length

/* ---------- 3. 决定新文件名 ---------- */
seedProblems()

const existing = db.prepare('SELECT id FROM problems').all().map((row) => row.id)
let maxSeq = 0
for (const id of existing) {
  const match = /_(\d{4})$/.exec(id)
  if (match) maxSeq = Math.max(maxSeq, Number(match[1]))
}
try {
  for (const name of await readdir(photoDir)) {
    const match = /_(\d{4})\.[a-z]+$/i.exec(name)
    if (match) maxSeq = Math.max(maxSeq, Number(match[1]))
  }
} catch {
  // 目录不存在就按数据库算
}

const conforming = /^(math|chn|eng)_g[1-9]_[a-z0-9-]+_(\d{4})\.(jpg|png)$/.exec(basename(inputPath))
let fileName
let sequence
if (conforming) {
  fileName = basename(inputPath)
  sequence = Number(conforming[2])
  if (conforming[1] !== subject || conforming[3] === undefined) {
    console.error('文件名里的科目与 --subject 不一致：' + fileName)
    process.exit(2)
  }
} else {
  sequence = maxSeq + 1
  fileName = `${subject}_${grade}_${topic}_${String(sequence).padStart(4, '0')}${ext}`
}

const problemId = fileName.replace(/\.[a-z]+$/i, '')
const targetPath = join(photoDir, fileName)

if (resolve(targetPath) !== resolve(inputPath)) {
  try {
    await access(targetPath)
    console.error('目标文件已存在，为避免覆盖已停止：' + targetPath)
    process.exit(4)
  } catch {
    await rename(inputPath, targetPath)
  }
}

const info = await stat(targetPath)
const shotDate = String(opts.date || info.mtime.toISOString().slice(0, 10))
const source = String(opts.source || '家长拍照')

/* ---------- 4. 清单 ---------- */
let header = ''
try {
  await access(manifestPath)
} catch {
  header = 'ID,新文件名,原文件名,拍摄日期,来源,文件哈希(SHA-256),字节数\n'
}
const cell = (value) => `"${String(value).replace(/"/g, '""')}"`
const row = [problemId, fileName, basename(inputPath), shotDate, source, sha256, bytes].map(cell).join(',')
await appendFile(manifestPath, header + row + '\n', 'utf8')

/* ---------- 5. 数据库题目记录 ---------- */
const title = String(opts.title || `待补标题（${taxonomy.topics[subject][topic]}）`)
const answer = opts.answer != null && opts.answer !== 'true' ? String(opts.answer) : null
const unit = String(opts.unit || '')
const type = String(opts.type || taxonomy.topics[subject][topic])
const status = answer ? 'ready' : 'needs-review'

db.prepare(
  `INSERT INTO problems (id, title, subject, grade, topic, type, unit, answer, photo_path, status, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
   ON CONFLICT(id) DO UPDATE SET
     title = excluded.title, topic = excluded.topic, type = excluded.type, unit = excluded.unit,
     answer = excluded.answer, photo_path = excluded.photo_path, status = excluded.status`
).run(
  problemId,
  title,
  subject,
  grade,
  taxonomy.topics[subject][topic],
  type,
  unit,
  answer,
  `数学题目照片/${fileName}`,
  status,
  Date.now()
)

console.log('导入完成')
console.log('  题目 ID : ' + problemId)
console.log('  文件名  : ' + fileName)
console.log('  科目    : ' + taxonomy.subjects[subject])
console.log('  知识点  : ' + taxonomy.topics[subject][topic])
console.log('  状态    : ' + (status === 'ready' ? '可直接判题' : '待补答案（problems.answer 为空）'))
console.log('  清单    : ' + manifestPath)
console.log('  SHA-256 : ' + sha256)
