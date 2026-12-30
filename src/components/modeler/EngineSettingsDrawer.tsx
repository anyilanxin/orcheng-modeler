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

import { CheckCircleOutlined, DisconnectOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Form, Input, Space, Switch, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ClusterTopologyInfo } from '@/services/engineGrpc';
import { engineTestConnection } from '@/services/engineGrpc';
import { isTauriRuntime, useEngineConnectionStore } from '@/stores/engineConnection';

interface ConnectionFormValues {
  online: boolean;
  address: string;
  tls: boolean;
  secret: string;
  tenantId: string;
}

export default function EngineSettingsDrawer() {
  const { t, i18n } = useTranslation();
  const open = useEngineConnectionStore((s) => s.drawerOpen);
  const setOpen = useEngineConnectionStore((s) => s.setDrawerOpen);
  const config = useEngineConnectionStore();
  const update = useEngineConnectionStore((s) => s.update);

  const [form] = Form.useForm<ConnectionFormValues>();
  const [testing, setTesting] = useState(false);
  const [topo, setTopo] = useState<ClusterTopologyInfo | null>(null);
  const online = Form.useWatch('online', form);
  const tls = Form.useWatch('tls', form);

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        online: config.online,
        address: config.address,
        tls: config.tls,
        secret: config.secret,
        tenantId: config.tenantId,
      });
    }
  }, [open, config, form]);

  const handleSave = async () => {
    const values = await form.validateFields();
    update(values);
    setOpen(false);
    message.success(t('engine.saved'));
    if (values.online && isTauriRuntime()) {
      const store = useEngineConnectionStore.getState();
      store.setConnectionResult('checking', t('engine.checking'));
      engineTestConnection(values, i18n.language)
        .then((info) => {
          useEngineConnectionStore.getState().setConnectionResult('connected', '', info);
        })
        .catch((err) => {
          useEngineConnectionStore
            .getState()
            .setConnectionResult('error', err instanceof Error ? err.message : String(err));
        });
    }
  };

  const handleTest = async () => {
    const values = await form.validateFields(['address', 'tls', 'secret', 'tenantId']);
    setTesting(true);
    setTopo(null);
    try {
      const info = await engineTestConnection({ ...values, online: true }, i18n.language);
      setTopo(info);
      message.success(t('engine.testSuccess'));
    } catch (err) {
      message.error(err instanceof Error ? err.message : String(err));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Drawer
      title={t('engine.settingsTitle')}
      placement="right"
      width={380}
      open={open}
      onClose={() => setOpen(false)}
      destroyOnHidden
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={() => setOpen(false)}>{t('engine.cancel')}</Button>
          <Button type="primary" onClick={() => void handleSave()}>
            {t('engine.save')}
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="online"
          label={t('engine.mode')}
          valuePropName="checked"
          extra={online ? t('engine.onlineHint') : t('engine.offlineHint')}
        >
          <Switch
            checkedChildren={t('engine.online')}
            unCheckedChildren={t('engine.offline')}
          />
        </Form.Item>

        <Form.Item
          name="address"
          label={t('engine.address')}
          rules={online ? [{ required: true, message: t('engine.addressRequired') }] : []}
        >
          <Input placeholder="127.0.0.1:24108" disabled={!online} />
        </Form.Item>

        <Form.Item
          name="tls"
          label={t('engine.tls')}
          valuePropName="checked"
          extra={t('engine.tlsHint')}
        >
          <Switch disabled={!online} />
        </Form.Item>

        <Form.Item
          name="secret"
          label={t('engine.secret')}
          rules={online && tls ? [{ required: true, message: t('engine.secretRequired') }] : []}
          extra={t('engine.secretHint')}
        >
          <Input.Password
            placeholder="Bearer token"
            disabled={!online}
            autoComplete="off"
          />
        </Form.Item>

        <Form.Item name="tenantId" label={t('engine.tenantId')}>
          <Input placeholder={t('engine.tenantIdPlaceholder')} disabled={!online} />
        </Form.Item>

        <Form.Item>
          <Button
            icon={<DisconnectOutlined />}
            loading={testing}
            disabled={!online}
            onClick={() => void handleTest()}
          >
            {t('engine.testConnection')}
          </Button>
        </Form.Item>

        {topo && (
          <div className="engine-topology-card">
            <div className="engine-topology-row">
              <span>{t('engine.gatewayVersion')}</span>
              <Tag color="blue">{topo.gatewayVersion || '-'}</Tag>
            </div>
            <div className="engine-topology-row">
              <span>{t('engine.clusterSummary')}</span>
              <span>
                {t('engine.clusterSummaryValue', {
                  nodes: topo.clusterSize,
                  partitions: topo.partitionsCount,
                  replicas: topo.replicationFactor,
                })}
              </span>
            </div>
            {topo.brokers.map((broker) => (
              <div key={broker.nodeId} className="engine-topology-row engine-broker-row">
                <span>#{broker.nodeId} {broker.host}:{broker.port}</span>
                <Tag color={broker.healthyPartitions === broker.totalPartitions ? 'green' : 'orange'}>
                  {broker.healthyPartitions}/{broker.totalPartitions} {t('engine.healthyPartitions')}
                </Tag>
              </div>
            ))}
          </div>
        )}

        <Alert
          type="info"
          showIcon
          icon={<CheckCircleOutlined />}
          message={t('engine.tauriNotice')}
        />
        <Typography.Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>
          {t('engine.tauriNoticeDesc')}
        </Typography.Paragraph>
      </Form>
    </Drawer>
  );
}
