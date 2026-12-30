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
 * Orcheng 品牌单形（方弧 O + 事件圆 + 并行三竖线）
 * 单色 currentColor：随文字色适配明暗主题；尺寸随 font-size（1em）
 */
export default function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      width="1em"
      height="1em"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        <path d="M150 19 C140 16 130 15 120 15 H80 C42 15 20 42 20 75 V125 C20 158 42 185 80 185 H120 C158 185 180 158 180 125 V45 C180 39 177 34 172 30" />
        <circle cx="100" cy="100" r="40" strokeWidth="8" />
      </g>
      <g fill="currentColor">
        <rect x="76" y="84" width="12" height="32" rx="2" />
        <rect x="94" y="72" width="12" height="56" rx="2" />
        <rect x="118" y="84" width="12" height="32" rx="2" />
      </g>
    </svg>
  );
}
