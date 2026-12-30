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

import type { EngineConnectionConfig } from '@/stores/engineConnection';
import { isTauriRuntime, selectEnginePayload } from '@/stores/engineConnection';

/** 部署返回的定义信息（流程定义 / 表单定义；ID 为字符串，避免 JS 精度丢失） */
export interface DefinitionInfo {
  key: string;
  version: number;
  id: string;
  resourceName: string;
  tenantId: string;
}

export interface DeployResult {
  deploymentId: string;
  tenantId: string;
  processDefinitions: DefinitionInfo[];
  formDefinitions: DefinitionInfo[];
}

export interface DeployAndStartResult {
  deploymentId: string;
  tenantId: string;
  processDefinitionKey: string;
  processDefinitionVersion: number;
  processDefinitionId: string;
  processInstanceId: string;
}

export interface EngineTemplate {
  resourceName: string;
  version: number;
  template: Record<string, unknown>;
}

export interface BrokerNodeInfo {
  nodeId: number;
  host: string;
  port: number;
  version: string;
  healthyPartitions: number;
  totalPartitions: number;
}

export interface ClusterTopologyInfo {
  clusterSize: number;
  partitionsCount: number;
  replicationFactor: number;
  gatewayVersion: string;
  brokers: BrokerNodeInfo[];
}

async function invokeCommand<T>(cmd: string, args: Record<string, unknown>): Promise<T> {
  if (!isTauriRuntime()) {
    throw new Error('直连引擎 gRPC 需要在 Orcheng Modeler 桌面端（Tauri）中运行');
  }
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

export function engineTestConnection(config: EngineConnectionConfig, lang: string) {
  return invokeCommand<ClusterTopologyInfo>('engine_test_connection', {
    connection: selectEnginePayload(config),
    lang,
  });
}

export function engineClusterTopology(config: EngineConnectionConfig, lang: string) {
  return invokeCommand<ClusterTopologyInfo>('engine_cluster_topology', {
    connection: selectEnginePayload(config),
    lang,
  });
}

export function engineDeploy(
  config: EngineConnectionConfig,
  fileName: string,
  xml: string,
  lang: string,
) {
  return invokeCommand<DeployResult>('engine_deploy', {
    connection: selectEnginePayload(config),
    fileName,
    xml,
    lang,
  });
}

export function engineDeployAndStart(
  config: EngineConnectionConfig,
  fileName: string,
  xml: string,
  variable: string | undefined,
  lang: string,
) {
  return invokeCommand<DeployAndStartResult>('engine_deploy_and_start', {
    connection: selectEnginePayload(config),
    fileName,
    xml,
    variable: variable?.trim() || undefined,
    lang,
  });
}

export function engineListTemplates(config: EngineConnectionConfig, lang: string) {
  return invokeCommand<EngineTemplate[]>('engine_list_templates', {
    connection: selectEnginePayload(config),
    lang,
  });
}
