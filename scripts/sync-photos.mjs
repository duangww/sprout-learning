#!/usr/bin/env node
/**
 * 把 数学题目照片/ 里符合命名规则的题目原图同步到 public/photos/，
 * 这样打出来的静态站和本地服务都能按 ./photos/<文件名> 取到原图。
 * 构建前自动跑（package.json 的 prebuild），也可以单独 npm run photos。
 */
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = resolve(root, '..', '数学题目照片')
const outDir = join(root, 'public', 'photos')

const NAME = /^(math|eng|chn)_g[1-9]_[a-z0-9-]+_\d{4}\.(jpg|jpeg|png)$/i

/**
 * 手机拍照常常带一个「旋转 180°」的 EXIF 标记，浏览器会照着转，
 * 结果原题在网页上是倒的。这里只改副本（public/photos），把方向标记归位成 1，
 * 原图一个字节都不动。返回是否改动过。
 */
function normalizeOrientation(buf) {
  if (buf.length < 32 || buf[0] !== 0xff || buf[1] !== 0xd8) return false
  let offset = 2
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) return false
    const marker = buf[offset + 1]
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    if (marker === 0xda || marker === 0xd9) return false
    const size = buf.readUInt16BE(offset + 2)
    if (size < 2) return false
    const segStart = offset + 4
    const isExif =
      marker === 0xe1 &&
      segStart + 6 <= buf.length &&
      buf.toString('latin1', segStart, segStart + 4) === 'Exif'
    if (isExif) {
      const tiff = segStart + 6
      const little = buf.toString('latin1', tiff, tiff + 2) === 'II'
      const read16 = (p) => (little ? buf.readUInt16LE(p) : buf.readUInt16BE(p))
      const read32 = (p) => (little ? buf.readUInt32LE(p) : buf.readUInt32BE(p))
      const ifd0 = tiff + read32(tiff + 4)
      if (ifd0 + 2 > buf.length) return false
      const entries = read16(ifd0)
      for (let i = 0; i < entries; i++) {
        const entry = ifd0 + 2 + i * 12
        if (entry + 12 > buf.length) return false
        if (read16(entry) === 0x0112) {
          if (read16(entry + 8) === 1) return false
          if (little) buf.writeUInt16LE(1, entry + 8)
          else buf.writeUInt16BE(1, entry + 8)
          return true
        }
      }
      return false
    }
    offset = segStart + size - 2
  }
  return false
}

await mkdir(outDir, { recursive: true })

let count = 0
let bytes = 0
let fixed = 0
try {
  for (const name of await readdir(srcDir)) {
    if (!NAME.test(name)) continue
    const from = join(srcDir, name)
    const to = join(outDir, name)
    const info = await stat(from)
    if (!info.isFile()) continue
    if (/\.(jpe?g)$/i.test(name)) {
      const buf = await readFile(from)
      if (normalizeOrientation(buf)) {
        await writeFile(to, buf)
        fixed += 1
      } else {
        await copyFile(from, to)
      }
    } else {
      await copyFile(from, to)
    }
    count += 1
    bytes += info.size
  }
} catch (error) {
  console.warn('原题照片同步跳过：' + error.message)
}

console.log(
  `原题照片同步：${count} 张，${(bytes / 1024).toFixed(0)} KB → public/photos/` +
    (fixed ? `（${fixed} 张修正了 EXIF 旋转）` : '')
)

