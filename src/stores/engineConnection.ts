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

import { create } from 'zustand';

import type { ClusterTopologyInfo } from '@/services/engineGrpc';

const STORAGE_KEY = 'orcheng-engine-connection';

export type EngineConnectionStatus = 'offline' | 'checking' | 'connected' | 'error';

export interface EngineConnectionConfig {
  /** 在线（true）/ 离线（false） */
  online: boolean;
  /** 引擎 gRPC 地址（host:port 或完整 URL） */
  address: string;
  /** 是否加密传输（TLS） */
  tls: boolean;
  /** 访问密钥（Authorization: Bearer <secret>） */
  secret: string;
  /** 租户 ID（可选） */
  tenantId: string;
}

export const DEFAULT_ENGINE_CONNECTION: EngineConnectionConfig = {
  online: false,
  address: '127.0.0.1:24108',
  tls: false,
  secret: '',
  tenantId: '',
};

function loadStored(): EngineConnectionConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ENGINE_CONNECTION;
    const parsed = JSON.parse(raw) as Partial<EngineConnectionConfig>;
    return {
      online: Boolean(parsed.online),
      address: typeof parsed.address === 'string' && parsed.address.trim() ? parsed.address : DEFAULT_ENGINE_CONNECTION.address,
      tls: Boolean(parsed.tls),
      secret: typeof parsed.secret === 'string' ? parsed.secret : '',
      tenantId: typeof parsed.tenantId === 'string' ? parsed.tenantId : '',
    };
  } catch {
    return DEFAULT_ENGINE_CONNECTION;
  }
}

interface EngineConnectionState extends EngineConnectionConfig {
  drawerOpen: boolean;
  status: EngineConnectionStatus;
  statusMessage: string;
  topology: ClusterTopologyInfo | null;
  setDrawerOpen: (open: boolean) => void;
  update: (patch: Partial<EngineConnectionConfig>) => void;
  setConnectionResult: (status: EngineConnectionStatus, message: string, topology?: ClusterTopologyInfo | null) => void;
}

export const useEngineConnectionStore = create<EngineConnectionState>()((set) => ({
  ...loadStored(),
  drawerOpen: false,
  status: loadStored().online ? 'checking' : 'offline',
  statusMessage: '',
  topology: null,
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  setConnectionResult: (status, statusMessage, topology = null) =>
    set({ status, statusMessage, topology }),
  update: (patch) =>
    set((state) => {
      const next = {
        online: patch.online ?? state.online,
        address: patch.address ?? state.address,
        tls: patch.tls ?? state.tls,
        secret: patch.secret ?? state.secret,
        tenantId: patch.tenantId ?? state.tenantId,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // 忽略持久化失败
      }
      return {
        ...next,
        status: next.online ? state.status : 'offline',
        statusMessage: next.online ? state.statusMessage : '',
        topology: next.online ? state.topology : null,
      };
    }),
}));

/** 是否处于 Tauri 桌面运行时（浏览器纯前端模式无原生 gRPC 能力） */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** 导出给 Rust 命令的连接参数（密钥留空则不发送鉴权头） */
export function selectEnginePayload(state: EngineConnectionConfig) {
  return {
    address: state.address.trim(),
    tls: state.tls,
    secret: state.secret.trim() || undefined,
    tenantId: state.tenantId.trim() || undefined,
  };
}
