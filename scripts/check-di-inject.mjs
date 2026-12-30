/*
 * Copyright © 2026 Xuanhong Zhou (Anyilanxin, anyilanxin@aliyun.com)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * 构建门禁：diagram-js / dmn-js 依赖注入强制显式 $inject 检查。
 *
 * 背景：diagram-js 的 Injector 在无 $inject 时靠解析函数参数名装配依赖；
 * 生产构建压缩后参数名变为单字母（如 e），运行时直接报 No provider for "e" 白屏。
 * 本脚本扫描 src 下所有自定义模块定义，凡 `['factory', fn]` / `['type', Class]`
 * 未显式声明 $inject 的，直接以非零码退出，阻断构建与打包。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const SRC_DIR = new URL('../src', import.meta.url).pathname;

/** 递归收集 ts/tsx 源码文件 */
function collectFiles(dir) {
  const result = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      result.push(...collectFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry)) {
      result.push(full);
    }
  }
  return result;
}

const violations = [];

for (const file of collectFiles(SRC_DIR)) {
  const content = readFileSync(file, 'utf-8');
  const rel = relative(process.cwd(), file);

  // 匹配 `xxxModule = { ... }` 或 `export default { ... }` 模块对象（允许含 __depends__ / __init__）
  const modulePattern = /(?:export\s+(?:const\s+\w+\s*=\s*|default\s*))(\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})/g;
  let match;
  while ((match = modulePattern.exec(content)) !== null) {
    const block = match[1];
    if (!block.includes('factory') && !block.includes('type')) continue;

    const entryPattern = /(\w+)\s*:\s*\[\s*['"](?:factory|type)['"]\s*,\s*([\w$]+)\s*\]/g;
    let entry;
    while ((entry = entryPattern.exec(block)) !== null) {
      const [, token, target] = entry;
      // 支持 `fn.$inject = [...]` 或类内 `static $inject = [...]`
      const hasStaticProp =
        new RegExp(`${target.replace('$', '\\$')}\\s*\\.\\s*\\$inject\\s*=`).test(content) ||
        new RegExp(`class\\s+${target.replace('$', '\\$')}\\b[\\s\\S]*?static\\s+\\$inject\\s*=`).test(content);
      if (!hasStaticProp) {
        violations.push(`${rel}: 服务 "${token}" 的目标 "${target}" 缺少显式 $inject 声明`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error('\n[DI 检查失败] 以下 diagram-js/dmn-js 模块未显式声明 $inject，生产压缩后会导致依赖注入崩溃：');
  for (const v of violations) console.error(`  ✗ ${v}`);
  console.error('请为对应工厂函数添加 `fn.$inject = [...]`，或为类添加 `static $inject = [...]`。\n');
  process.exit(1);
}

console.log('[DI 检查通过] 所有自定义模块均已显式声明 $inject。');
