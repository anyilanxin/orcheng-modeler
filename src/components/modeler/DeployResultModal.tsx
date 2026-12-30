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

import { CheckCircleFilled } from '@ant-design/icons';
import { Button, Descriptions, Modal, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';

import type {
  DefinitionInfo,
  DeployAndStartResult,
  DeployResult,
} from '@/services/engineGrpc';

export type DeployOutcome =
  | { kind: 'deploy'; fileName: string; result: DeployResult }
  | { kind: 'start'; fileName: string; result: DeployAndStartResult };

interface DeployResultModalProps {
  outcome: DeployOutcome | null;
  onClose: () => void;
}

const EMPTY_DEFINITIONS: DefinitionInfo[] = [];

/** 可一键复制的 ID 文本（等宽字体，空值显示 -） */
function IdText({ value, strong = false }: { value: string; strong?: boolean }) {
  return (
    <Typography.Text copyable={{ text: value }} strong={strong} style={{ fontFamily: 'monospace' }}>
      {value || '-'}
    </Typography.Text>
  );
}

/** 复制文本到剪贴板：优先 Clipboard API，非安全上下文回退 execCommand */
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // 回退到 execCommand
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) throw new Error('copy failed');
}

function DefinitionTable({ rows }: { rows: DefinitionInfo[] }) {
  const { t } = useTranslation();
  const columns: ColumnsType<DefinitionInfo> = [
    {
      title: t('deploy.definitionKey'),
      dataIndex: 'key',
      render: (value: string) => <Typography.Text strong>{value || '-'}</Typography.Text>,
    },
    {
      title: t('deploy.definitionVersion'),
      dataIndex: 'version',
      width: 84,
      render: (value: number) => <Tag color="blue">v{value}</Tag>,
    },
    {
      title: t('deploy.definitionId'),
      dataIndex: 'id',
      render: (value: string) => <IdText value={value} />,
    },
    {
      title: t('deploy.resourceName'),
      dataIndex: 'resourceName',
      render: (value: string) => value || '-',
    },
  ];
  return (
    <Table<DefinitionInfo>
      rowKey="id"
      size="small"
      pagination={false}
      columns={columns}
      dataSource={rows}
    />
  );
}

export default function DeployResultModal({ outcome, onClose }: DeployResultModalProps) {
  const { t } = useTranslation();
  if (!outcome) return null;

  const startResult = outcome.kind === 'start' ? outcome.result : null;
  const deployResult = outcome.kind === 'deploy' ? outcome.result : null;
  const title = startResult ? t('deploy.startResultTitle') : t('deploy.resultTitle');

  /** 生成「复制全部」的纯文本（标签 + 值，逐行） */
  function buildCopyText(result: DeployResult | DeployAndStartResult): string {
    const lines: string[] = [`${t('deploy.deploymentId')}: ${result.deploymentId}`];
    if (result.tenantId) lines.push(`${t('deploy.tenant')}: ${result.tenantId}`);
    if ('processInstanceId' in result) {
      lines.push(`${t('deploy.definitionKey')}: ${result.processDefinitionKey}`);
      lines.push(`${t('deploy.definitionVersion')}: ${result.processDefinitionVersion}`);
      lines.push(`${t('deploy.definitionId')}: ${result.processDefinitionId}`);
      lines.push(`${t('deploy.instanceId')}: ${result.processInstanceId}`);
      return lines.join('\n');
    }
    for (const def of result.processDefinitions) {
      lines.push(
        `${t('deploy.definitionKey')}: ${def.key} (${t('deploy.definitionVersion')} ${def.version}), ` +
          `${t('deploy.definitionId')}: ${def.id}`,
      );
    }
    for (const form of result.formDefinitions) {
      lines.push(
        `${t('deploy.formDefinition')}: ${form.key}, ${t('deploy.definitionId')}: ${form.id}`,
      );
    }
    return lines.join('\n');
  }

  async function handleCopyAll() {
    if (!outcome) return;
    try {
      await copyText(buildCopyText(outcome.result));
      message.success(t('deploy.copied'));
    } catch {
      message.error(t('deploy.copyFailed'));
    }
  }

  return (
    <Modal
      open
      width={720}
      title={
        <Space size={8}>
          <CheckCircleFilled style={{ color: '#52c41a' }} />
          {title}
        </Space>
      }
      onCancel={onClose}
      destroyOnHidden
      footer={
        <Space>
          <Button onClick={() => void handleCopyAll()}>{t('deploy.copyAll')}</Button>
          <Button type="primary" onClick={onClose}>
            {t('deploy.close')}
          </Button>
        </Space>
      }
    >
      {startResult ? (
        <Descriptions column={1} size="small" bordered>
          <Descriptions.Item label={t('deploy.deploymentId')}>
            <IdText value={startResult.deploymentId} />
          </Descriptions.Item>
          <Descriptions.Item label={t('deploy.definitionKey')}>
            <Typography.Text strong>{startResult.processDefinitionKey || '-'}</Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={t('deploy.definitionVersion')}>
            <Tag color="blue">v{startResult.processDefinitionVersion}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label={t('deploy.definitionId')}>
            <IdText value={startResult.processDefinitionId} />
          </Descriptions.Item>
          <Descriptions.Item label={t('deploy.instanceId')}>
            <IdText value={startResult.processInstanceId} strong />
          </Descriptions.Item>
          {startResult.tenantId ? (
            <Descriptions.Item label={t('deploy.tenant')}>{startResult.tenantId}</Descriptions.Item>
          ) : null}
        </Descriptions>
      ) : deployResult ? (
        <>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label={t('deploy.deploymentId')}>
              <IdText value={deployResult.deploymentId} strong />
            </Descriptions.Item>
            {deployResult.tenantId ? (
              <Descriptions.Item label={t('deploy.tenant')}>{deployResult.tenantId}</Descriptions.Item>
            ) : null}
            <Descriptions.Item label={t('deploy.resourceFile')}>{outcome.fileName}</Descriptions.Item>
          </Descriptions>

          {deployResult.processDefinitions.length > 0 && (
            <div className="deploy-result-section">
              <div className="deploy-result-section-title">
                {t('deploy.processDefinitions')}
                <Tag style={{ marginInlineStart: 8 }}>{deployResult.processDefinitions.length}</Tag>
              </div>
              <DefinitionTable rows={deployResult.processDefinitions} />
            </div>
          )}

          {deployResult.formDefinitions.length > 0 && (
            <div className="deploy-result-section">
              <div className="deploy-result-section-title">
                {t('deploy.formDefinitions')}
                <Tag style={{ marginInlineStart: 8 }}>{deployResult.formDefinitions.length}</Tag>
              </div>
              <DefinitionTable rows={deployResult.formDefinitions} />
            </div>
          )}

          {deployResult.processDefinitions.length === 0 &&
            deployResult.formDefinitions.length === 0 && (
              <div className="deploy-result-section deploy-result-empty">
                {t('deploy.noDefinitions')}
              </div>
            )}
        </>
      ) : (
        <DefinitionTable rows={EMPTY_DEFINITIONS} />
      )}
    </Modal>
  );
}
