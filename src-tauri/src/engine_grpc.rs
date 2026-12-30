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

//! Orcheng 引擎原生 gRPC 客户端（部署模型 / 部署并发起 / 拉取连接器模版）。
//! 契约快照见 `proto/`（与 engine/gateway/gateway-protocol 对齐）。

use std::time::Duration;

use serde::{Deserialize, Serialize};
use tonic::metadata::{Ascii, MetadataKey, MetadataValue};
use tonic::transport::{ClientTlsConfig, Endpoint};
use tonic::Request;

pub mod pb {
    tonic::include_proto!("gateway_protocol");
}

use pb::deployment_service_client::DeploymentServiceClient;
use pb::process_instance_service_client::ProcessInstanceServiceClient;
use pb::{
    ClusterTopologyRequest, CreateProcessInstanceRequest, DeployResourceRequest,
    ListTemplatesRequest, Resource,
};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineConnection {
    /// 引擎 gRPC 地址，如 127.0.0.1:24108 或 https://engine.example.com:24108
    pub address: String,
    /// 是否启用 TLS 加密传输
    pub tls: bool,
    /// 访问密钥（透传为 Authorization: Bearer <secret>）
    pub secret: Option<String>,
    /// 租户 ID（可选）
    pub tenant_id: Option<String>,
}

/// 部署返回的定义信息（流程定义 / 表单定义共用结构；int64 统一转字符串避免前端精度丢失）
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefinitionInfo {
    pub key: String,
    pub version: i32,
    pub id: String,
    pub resource_name: String,
    pub tenant_id: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeployResult {
    pub deployment_id: String,
    pub tenant_id: String,
    pub process_definitions: Vec<DefinitionInfo>,
    pub form_definitions: Vec<DefinitionInfo>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeployAndStartResult {
    pub deployment_id: String,
    pub tenant_id: String,
    pub process_definition_key: String,
    pub process_definition_version: i32,
    pub process_definition_id: String,
    pub process_instance_id: String,
}

fn definition_info(key: String, version: i32, id: i64, resource_name: String, tenant_id: String) -> DefinitionInfo {
    DefinitionInfo {
        key,
        version,
        id: id.to_string(),
        resource_name,
        tenant_id,
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineTemplate {
    pub resource_name: String,
    pub version: i32,
    pub template: serde_json::Value,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrokerNodeInfo {
    pub node_id: i32,
    pub host: String,
    pub port: i32,
    pub version: String,
    pub healthy_partitions: usize,
    pub total_partitions: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClusterTopologyInfo {
    pub cluster_size: i32,
    pub partitions_count: i32,
    pub replication_factor: i32,
    pub gateway_version: String,
    pub brokers: Vec<BrokerNodeInfo>,
}

async fn connect(cfg: &EngineConnection) -> Result<tonic::transport::Channel, String> {
    let addr = cfg.address.trim().trim_end_matches('/');
    let scheme = if cfg.tls { "https" } else { "http" };
    let uri = if addr.starts_with("http://") || addr.starts_with("https://") {
        addr.to_string()
    } else {
        format!("{scheme}://{addr}")
    };

    let mut endpoint = Endpoint::from_shared(uri)
        .map_err(|e| format!("引擎地址无效: {e}"))?
        .connect_timeout(Duration::from_secs(5))
        .timeout(Duration::from_secs(30));

    if cfg.tls {
        endpoint = endpoint
            .tls_config(ClientTlsConfig::new().with_webpki_roots())
            .map_err(|e| format!("TLS 初始化失败: {e}"))?;
    }

    endpoint.connect().await.map_err(|e| format!("连接引擎失败: {e}"))
}

fn build_request<T>(msg: T, cfg: &EngineConnection, lang: &str) -> Result<Request<T>, String> {
    let mut req = Request::new(msg);
    let meta = req.metadata_mut();
    if let Some(secret) = cfg.secret.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        let bearer = format!("Bearer {secret}");
        let value: MetadataValue<Ascii> = bearer
            .parse()
            .map_err(|_| "密钥包含非法字符，无法写入 Authorization 头".to_string())?;
        meta.insert("authorization", value);
    }
    if !lang.trim().is_empty() {
        if let Ok(value) = lang.parse::<MetadataValue<Ascii>>() {
            meta.insert("x-orcheng-language", value);
        }
    }
    if let Ok(key) = MetadataKey::from_bytes(b"x-orcheng-client") {
        meta.insert(key, MetadataValue::from_static("orcheng-modeler"));
    }
    Ok(req)
}

#[tauri::command]
pub async fn engine_cluster_topology(
    connection: EngineConnection,
    lang: Option<String>,
) -> Result<ClusterTopologyInfo, String> {
    let channel = connect(&connection).await?;
    let mut client = pb::cluster_manage_service_client::ClusterManageServiceClient::new(channel);
    let req = build_request(
        ClusterTopologyRequest {},
        &connection,
        lang.as_deref().unwrap_or("zh-CN"),
    )?;

    let topo = client
        .cluster_topology(req)
        .await
        .map_err(|e| format!("查询引擎拓扑失败: {}", e.message()))?
        .into_inner();

    let brokers = topo
        .brokers
        .into_iter()
        .map(|b| {
            let total = b.partitions.len();
            let healthy = b
                .partitions
                .iter()
                .filter(|p| p.health() == pb::partition::PartitionBrokerHealth::Healthy)
                .count();
            BrokerNodeInfo {
                node_id: b.node_id,
                host: b.host,
                port: b.port,
                version: b.version,
                healthy_partitions: healthy,
                total_partitions: total,
            }
        })
        .collect();

    Ok(ClusterTopologyInfo {
        cluster_size: topo.cluster_size,
        partitions_count: topo.partitions_count,
        replication_factor: topo.replication_factor,
        gateway_version: topo.gateway_version,
        brokers,
    })
}

#[tauri::command]
pub async fn engine_test_connection(
    connection: EngineConnection,
    lang: Option<String>,
) -> Result<ClusterTopologyInfo, String> {
    let topo = engine_cluster_topology(connection, lang).await?;
    if topo.cluster_size <= 0 {
        return Err("引擎地址可达，但集群尚无可用 Broker 节点".to_string());
    }
    Ok(topo)
}

#[tauri::command]
pub async fn engine_deploy(
    connection: EngineConnection,
    file_name: String,
    xml: String,
    lang: Option<String>,
) -> Result<DeployResult, String> {
    let channel = connect(&connection).await?;
    let mut client = DeploymentServiceClient::new(channel);
    let mut extended_data = std::collections::HashMap::new();
    extended_data.insert("systemCode".to_string(), "ORCHENG_MODELER".to_string());

    let req = build_request(
        DeployResourceRequest {
            resources: vec![Resource {
                name: file_name,
                content: xml.into_bytes(),
                extended_data,
            }],
            tenant_id: connection.tenant_id.clone().unwrap_or_default(),
        },
        &connection,
        lang.as_deref().unwrap_or("zh-CN"),
    )?;

    let resp = client
        .deploy_resource(req)
        .await
        .map_err(|e| format!("部署失败: {}", e.message()))?
        .into_inner();

    let process_definitions = resp
        .process_definitions
        .iter()
        .map(|d| {
            definition_info(
                d.process_definition_key.clone(),
                d.process_definition_version,
                d.process_definition_id,
                d.resource_name.clone(),
                d.tenant_id.clone(),
            )
        })
        .collect();
    let form_definitions = resp
        .from_definitions
        .iter()
        .map(|d| {
            definition_info(
                d.process_definition_key.clone(),
                d.process_definition_version,
                d.process_definition_id,
                d.resource_name.clone(),
                d.tenant_id.clone(),
            )
        })
        .collect();

    Ok(DeployResult {
        deployment_id: resp.deployment_id.to_string(),
        tenant_id: resp.tenant_id,
        process_definitions,
        form_definitions,
    })
}

#[tauri::command]
pub async fn engine_deploy_and_start(
    connection: EngineConnection,
    file_name: String,
    xml: String,
    variable: Option<String>,
    lang: Option<String>,
) -> Result<DeployAndStartResult, String> {
    let channel = connect(&connection).await?;
    let mut deploy_client = DeploymentServiceClient::new(channel.clone());
    let mut extended_data = std::collections::HashMap::new();
    extended_data.insert("systemCode".to_string(), "ORCHENG_MODELER".to_string());

    let deploy_req = build_request(
        DeployResourceRequest {
            resources: vec![Resource {
                name: file_name,
                content: xml.into_bytes(),
                extended_data,
            }],
            tenant_id: connection.tenant_id.clone().unwrap_or_default(),
        },
        &connection,
        lang.as_deref().unwrap_or("zh-CN"),
    )?;

    let deployed = deploy_client
        .deploy_resource(deploy_req)
        .await
        .map_err(|e| format!("部署失败: {}", e.message()))?
        .into_inner();

    let def = deployed
        .process_definitions
        .first()
        .cloned()
        .ok_or_else(|| "部署成功但未返回流程定义，无法发起流程".to_string())?;
    let deployment_id = deployed.deployment_id;

    let mut instance_client = ProcessInstanceServiceClient::new(channel);
    let start_req = build_request(
        CreateProcessInstanceRequest {
            // 引擎要求 processDefinitionId 与 processDefinitionKey 二选一；用刚部署返回的 ID 定位精确版本
            process_definition_key: String::new(),
            variable: variable.unwrap_or_default(),
            version: 0,
            tenant_id: connection.tenant_id.clone().unwrap_or_default(),
            process_definition_id: def.process_definition_id,
            activate_activity_definition_key: vec![],
            terminate_activity_definition_key: vec![],
        },
        &connection,
        lang.as_deref().unwrap_or("zh-CN"),
    )?;

    // 部署已成功：后续发起环节的失败都要带上部署 ID，提示用户模型已产生新版本
    let instance = instance_client
        .create_process_instance(start_req)
        .await
        .map_err(|e| {
            format!(
                "模型已部署成功（部署 ID {}），但流程发起失败: {}",
                deployment_id,
                e.message()
            )
        })?
        .into_inner()
        .message()
        .await
        .map_err(|e| {
            format!(
                "模型已部署成功（部署 ID {}），但读取流程发起响应失败: {}",
                deployment_id,
                e.message()
            )
        })?
        .ok_or_else(|| {
            format!(
                "模型已部署成功（部署 ID {}），但引擎未返回流程实例信息",
                deployment_id
            )
        })?;

    Ok(DeployAndStartResult {
        deployment_id: deployment_id.to_string(),
        tenant_id: deployed.tenant_id,
        process_definition_key: def.process_definition_key,
        process_definition_version: def.process_definition_version,
        process_definition_id: def.process_definition_id.to_string(),
        process_instance_id: instance.process_instance_id.to_string(),
    })
}

#[tauri::command]
pub async fn engine_list_templates(
    connection: EngineConnection,
    lang: Option<String>,
) -> Result<Vec<EngineTemplate>, String> {
    let channel = connect(&connection).await?;
    let mut client = DeploymentServiceClient::new(channel);

    let mut templates = Vec::new();
    let mut cursor = 0i64;
    loop {
        let req = build_request(
            ListTemplatesRequest {
                tenant_id: connection.tenant_id.clone().unwrap_or_default(),
                after_resource_definition_id: cursor,
                limit: 200,
            },
            &connection,
            lang.as_deref().unwrap_or("zh-CN"),
        )?;

        let resp = client
            .list_templates(req)
            .await
            .map_err(|e| format!("拉取连接器模版失败: {}", e.message()))?
            .into_inner();

        for item in resp.templates {
            match serde_json::from_str::<serde_json::Value>(&item.content) {
                Ok(value) => templates.push(EngineTemplate {
                    resource_name: item.resource_name,
                    version: item.version,
                    template: value,
                }),
                Err(err) => {
                    eprintln!("跳过非法连接器模版 {}: {}", item.resource_name, err);
                }
            }
        }

        if resp.next_cursor <= 0 || resp.next_cursor == cursor {
            break;
        }
        cursor = resp.next_cursor;
    }

    Ok(templates)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 本地引擎冒烟（需 ORCHENG_SMOKE_TEST=1）：连接 -> 拉取模版 -> 部署 -> 部署并发起
    #[tokio::test]
    async fn local_engine_smoke() {
        if std::env::var("ORCHENG_SMOKE_TEST").is_err() {
            return;
        }
        let cfg = EngineConnection {
            address: "127.0.0.1:24108".to_string(),
            tls: false,
            secret: None,
            tenant_id: None,
        };
        let topo = engine_test_connection(cfg.clone(), Some("zh-CN".to_string()))
            .await
            .expect("test_connection failed");
        println!(
            "engine connected: version={}, clusterSize={}, partitions={}",
            topo.gateway_version, topo.cluster_size, topo.partitions_count
        );
        let templates = engine_list_templates(cfg.clone(), Some("zh-CN".to_string()))
            .await
            .expect("list_templates failed");
        println!("engine templates count: {}", templates.len());
        // 可选：把引擎真实模版导出为 JSON（供前端联调/回归用真实数据），路径取 ORCHENG_SMOKE_DUMP
        if let Ok(path) = std::env::var("ORCHENG_SMOKE_DUMP") {
            let json: Vec<serde_json::Value> = templates
                .iter()
                .map(|item| {
                    serde_json::json!({
                        "resourceName": item.resource_name,
                        "version": item.version,
                        "template": item.template,
                    })
                })
                .collect();
            std::fs::write(&path, serde_json::to_string_pretty(&json).unwrap())
                .expect("write template dump failed");
            println!("engine templates dumped to {path}");
        }

        let xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Defs_1" targetNamespace="http://example.com/smoke">
  <bpmn:process id="smoke-process" name="Smoke" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1"/>
  </bpmn:process>
</bpmn:definitions>"#
            .to_string();
        let deployed = engine_deploy(
            cfg.clone(),
            "smoke.bpmn".to_string(),
            xml.clone(),
            Some("zh-CN".to_string()),
        )
        .await
        .expect("deploy failed");
        assert_eq!(deployed.process_definitions[0].key, "smoke-process");
        assert!(!deployed.process_definitions[0].id.is_empty());
        assert!(!deployed.deployment_id.is_empty());

        let started = engine_deploy_and_start(
            cfg,
            "smoke.bpmn".to_string(),
            xml,
            None,
            Some("zh-CN".to_string()),
        )
        .await
        .expect("deploy_and_start failed");
        assert!(!started.process_instance_id.is_empty());
        println!("started process instance: {}", started.process_instance_id);
    }

    /// 单独部署一个模版资源（需 ORCHENG_SMOKE_TEMPLATE=<模版文件路径>）：
    /// 用于核对引擎为新部署资源回填的部署归属（ListTemplates / 控制台模版页可见）
    #[tokio::test]
    async fn local_deploy_template() {
        let Ok(path) = std::env::var("ORCHENG_SMOKE_TEMPLATE") else {
            return;
        };
        let cfg = EngineConnection {
            address: "127.0.0.1:24108".to_string(),
            tls: false,
            secret: None,
            tenant_id: None,
        };
        let content = std::fs::read_to_string(&path).expect("read template file failed");
        let name = std::path::Path::new(&path)
            .file_name()
            .and_then(|n| n.to_str())
            .expect("template file name")
            .to_string();
        let deployed = engine_deploy(cfg, name, content, Some("zh-CN".to_string()))
            .await
            .expect("deploy template failed");
        println!(
            "template deployed: deploymentId={}, definitions={}",
            deployed.deployment_id,
            deployed.process_definitions.len()
        );
    }
}
