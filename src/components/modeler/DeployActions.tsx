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

import { CloudUploadOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Button, Form, Input, Modal, Space, Tooltip, message } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { engineDeploy, engineDeployAndStart, engineTestConnection } from '@/services/engineGrpc';
import { saveModelFile } from '@/services/modelFile';
import { isTauriRuntime, useEngineConnectionStore } from '@/stores/engineConnection';
import { useLintIssuesStore } from '@/stores/lintIssues';
import { isTabSaved, selectActiveTab, useTabsStore, type ModelTab } from '@/stores/tabs';
import DeployResultModal, { type DeployOutcome } from './DeployResultModal';

interface StartFormValues {
  variable?: string;
}

function fileNameOf(tab: ModelTab): string {
  const base = tab.filePath?.split(/[\\/]/).pop() || tab.title || 'diagram';
  return /\.(bpmn|dmn)$/i.test(base) ? base : `${base}.${tab.type}`;
}

export default function DeployActions() {
  const { t, i18n } = useTranslation();
  const activeTab = useTabsStore(selectActiveTab);
  const online = useEngineConnectionStore((s) => s.online);
  const status = useEngineConnectionStore((s) => s.status);
  const statusMessage = useEngineConnectionStore((s) => s.statusMessage);
  const topology = useEngineConnectionStore((s) => s.topology);
  const setDrawerOpen = useEngineConnectionStore((s) => s.setDrawerOpen);

  const [deploying, setDeploying] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [outcome, setOutcome] = useState<DeployOutcome | null>(null);
  const [form] = Form.useForm<StartFormValues>();

  // 应用启动或切换在线后自动通过拓扑接口探测引擎连接状态
  useEffect(() => {
    if (!online || !isTauriRuntime()) return;
    const store = useEngineConnectionStore.getState();
    let cancelled = false;
    store.setConnectionResult('checking', t('engine.checking'));
    engineTestConnection(store, i18n.language)
      .then((info) => {
        if (!cancelled) useEngineConnectionStore.getState().setConnectionResult('connected', '', info);
      })
      .catch((err) => {
        if (!cancelled) {
          useEngineConnectionStore
            .getState()
            .setConnectionResult('error', err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      cancelled = true;
    };
    // 仅在在线开关变化时自动探测；手动重试走下方按钮
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  if (!activeTab) return null;

  const offlineTip = !online ? t('deploy.offlineTip') : undefined;

  function retryProbe() {
    const store = useEngineConnectionStore.getState();
    store.setConnectionResult('checking', t('engine.checking'));
    engineTestConnection(store, i18n.language)
      .then((info) => useEngineConnectionStore.getState().setConnectionResult('connected', '', info))
      .catch((err) =>
        useEngineConnectionStore
          .getState()
          .setConnectionResult('error', err instanceof Error ? err.message : String(err)),
      );
  }

  /** 把画布最新内容序列化并同步进 tab；XML 视图下编辑器内容尚未导入内核，以 tab.xml 为准 */
  async function syncCanvasToTab(tab: ModelTab) {
    if (tab.viewMode === 'xml') return;
    const modeler = useLintIssuesStore.getState().modelerRefs[tab.id];
    if (!modeler?.saveXML) return;
    try {
      const xml = await modeler.saveXML();
      if (xml) useTabsStore.getState().updateXml(tab.id, xml);
    } catch (error) {
      console.error('[DeployActions] saveXML failed', error);
    }
  }

  /**
   * 部署前保存检查：未保存则先保存（首次保存弹系统保存框），
   * 用户取消或保存失败返回 null，表示中止本次部署
   */
  async function ensureSavedBeforeDeploy(tabId: string): Promise<ModelTab | null> {
    const before = useTabsStore.getState().tabs.find((item) => item.id === tabId);
    if (!before) return null;
    await syncCanvasToTab(before);
    const store = useTabsStore.getState();
    const tab = store.tabs.find((item) => item.id === tabId);
    if (!tab) return null;
    if (isTabSaved(store.tabs, tabId)) return tab;

    const saved = await saveModelFile(tab);
    if (!saved.ok) {
      if (saved.canceled) message.info(t('deploy.saveCanceled'));
      else message.error(t('deploy.saveFailed'));
      return null;
    }
    if (saved.filePath) {
      store.setFilePath(tabId, saved.filePath);
      store.markSaved(tabId);
      const name = saved.filePath.split(/[\\/]/).pop();
      if (name) store.setTitle(tabId, name);
    }
    return useTabsStore.getState().tabs.find((item) => item.id === tabId) ?? tab;
  }

  async function handleDeploy() {
    const tabId = activeTab!.id;
    setDeploying(true);
    try {
      const tab = await ensureSavedBeforeDeploy(tabId);
      if (!tab) return;
      const fileName = fileNameOf(tab);
      const result = await engineDeploy(
        useEngineConnectionStore.getState(),
        fileName,
        tab.xml,
        i18n.language,
      );
      setOutcome({ kind: 'deploy', fileName, result });
    } catch (err) {
      message.error(err instanceof Error ? err.message : String(err));
    } finally {
      setDeploying(false);
    }
  }

  function openStartModal() {
    if (!activeTab) return;
    form.setFieldsValue({
      variable: form.getFieldValue('variable') || '',
    });
    setStartOpen(true);
  }

  /** 流程变量须为合法 JSON：发起前先校验，避免模型已部署出新的版本后才因变量格式失败 */
  function validateVariableJson(_: unknown, value?: string) {
    const text = value?.trim();
    if (!text) return Promise.resolve();
    try {
      JSON.parse(text);
      return Promise.resolve();
    } catch {
      return Promise.reject(new Error(t('deploy.variableJsonInvalid')));
    }
  }

  async function handleStartProcess() {
    const values = await form.validateFields();
    const tabId = activeTab!.id;
    setStarting(true);
    try {
      const tab = await ensureSavedBeforeDeploy(tabId);
      // 保存被取消：变量弹框保持打开，用户可再次发起
      if (!tab) return;
      const fileName = fileNameOf(tab);
      const result = await engineDeployAndStart(
        useEngineConnectionStore.getState(),
        fileName,
        tab.xml,
        values.variable,
        i18n.language,
      );
      setStartOpen(false);
      setOutcome({ kind: 'start', fileName, result });
    } catch (err) {
      message.error(err instanceof Error ? err.message : String(err));
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <Space size={4} className="deploy-actions">
        <Tooltip title={offlineTip || t('deploy.deployTip')}>
          <Button
            size="small"
            type="text"
            icon={<CloudUploadOutlined />}
            loading={deploying}
            disabled={!online}
            onClick={() => void handleDeploy()}
          >
            {t('deploy.deploy')}
          </Button>
        </Tooltip>
        {activeTab.type === 'bpmn' && (
          <Tooltip title={offlineTip || t('deploy.startProcessTip')}>
            <Button
              size="small"
              type="primary"
              ghost
              icon={<PlayCircleOutlined />}
              disabled={!online}
              onClick={openStartModal}
            >
              {t('deploy.startProcess')}
            </Button>
          </Tooltip>
        )}
        <Tooltip
          title={
            status === 'connected' && topology
              ? t('engine.statusConnectedTip', {
                  version: topology.gatewayVersion,
                  nodes: topology.clusterSize,
                })
              : statusMessage || t('engine.statusClickTip')
          }
        >
          <button
            type="button"
            className={`engine-status-btn status-${status}`}
            onClick={() => {
              if (status === 'error') retryProbe();
              else setDrawerOpen(true);
            }}
          >
            <span className="engine-status-dot" />
            {status === 'connected' && t('deploy.online')}
            {status === 'checking' && t('engine.checking')}
            {status === 'error' && t('engine.statusError')}
            {status === 'offline' && t('deploy.offline')}
          </button>
        </Tooltip>
      </Space>

      <Modal
        title={t('deploy.startModalTitle')}
        open={startOpen}
        confirmLoading={starting}
        onOk={() => void handleStartProcess()}
        onCancel={() => setStartOpen(false)}
        okText={t('deploy.startProcess')}
        cancelText={t('engine.cancel')}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item
            name="variable"
            label={t('deploy.variables')}
            extra={t('deploy.startHint')}
            rules={[{ validator: validateVariableJson }]}
          >
            <Input.TextArea
              rows={4}
              placeholder='{"applicant":"zhangsan","amount":100}'
            />
          </Form.Item>
        </Form>
      </Modal>

      <DeployResultModal outcome={outcome} onClose={() => setOutcome(null)} />
    </>
  );
}
