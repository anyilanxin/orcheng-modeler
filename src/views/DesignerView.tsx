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

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import BpmnModeler from '@/components/BpmnModeler';
import type { BpmnModelerApi } from '@/components/BpmnModeler';
import DmnModeler from '@/components/DmnModeler';
import type { DmnModelerApi } from '@/components/DmnModeler';
import { engineListTemplates } from '@/services/engineGrpc';
import { isTauriRuntime, useEngineConnectionStore } from '@/stores/engineConnection';
import { useLintIssuesStore } from '@/stores/lintIssues';
import type { ProblemItem } from '@/stores/lintIssues';
import { usePanelLayoutStore } from '@/stores/panelLayout';
import { useTabsStore } from '@/stores/tabs';
import { useIsDark } from '@/stores/theme';
import HomeView from '@/views/HomeView';

type ModelerHandle = BpmnModelerApi | DmnModelerApi;

type ConnectorTemplate = Record<string, unknown>;

/** 空模版列表（引用稳定，避免每次渲染触发内核重复 setTemplates） */
const EMPTY_TEMPLATES: ConnectorTemplate[] = [];

/**
 * 同一模版编码（JSON id）在引擎中存在多个已部署版本时只保留最高版本
 * （与 anyi-platform 建模器「同编码取最新」口径一致；模版 JSON 的 version 为准）
 */
function pickLatestByCode(list: ConnectorTemplate[]): ConnectorTemplate[] {
  const latest = new Map<string, ConnectorTemplate>();
  for (const tpl of list) {
    const code = typeof tpl.id === 'string' ? tpl.id.trim() : '';
    if (!code) continue;
    const version = Number(tpl.version) || 0;
    const current = latest.get(code);
    if (!current || version > (Number(current.version) || 0)) {
      latest.set(code, tpl);
    }
  }
  return Array.from(latest.values());
}

export default function DesignerView() {
  const { i18n } = useTranslation();
  const tabs = useTabsStore((s) => s.tabs);
  const activeId = useTabsStore((s) => s.activeId);
  const isDark = useIsDark();
  const showPanel = usePanelLayoutStore((s) => s.showPanel);
  const panelWidth = usePanelLayoutStore((s) => s.panelWidth);
  const setPanelWidth = usePanelLayoutStore((s) => s.setPanelWidth);
  const setShowPanel = usePanelLayoutStore((s) => s.setShowPanel);

  const online = useEngineConnectionStore((s) => s.online);
  const address = useEngineConnectionStore((s) => s.address);
  const tls = useEngineConnectionStore((s) => s.tls);
  const secret = useEngineConnectionStore((s) => s.secret);
  const tenantId = useEngineConnectionStore((s) => s.tenantId);
  const [engineTemplates, setEngineTemplates] = useState<Array<Record<string, unknown>>>([]);

  // 在线模式：从引擎 ListTemplates 拉取连接器模版（引擎是模版的唯一数据源，同编码取最新）；离线模式清空
  useEffect(() => {
    if (!online || !isTauriRuntime()) {
      setEngineTemplates(EMPTY_TEMPLATES);
      return;
    }
    let disposed = false;
    const conn = useEngineConnectionStore.getState();
    engineListTemplates(conn, i18n.language)
      .then((list) => {
        if (!disposed) {
          setEngineTemplates(pickLatestByCode(list.map((item) => item.template)));
        }
      })
      .catch((err) => {
        if (!disposed) {
          console.warn('[DesignerView] fetch engine templates failed:', err);
          setEngineTemplates(EMPTY_TEMPLATES);
        }
      });
    return () => {
      disposed = true;
    };
  }, [online, address, tls, secret, tenantId, i18n.language]);

  // 每个 tab 的 modeler ref 回调按 tabId 缓存，保证引用稳定：
  // 否则每次渲染 React 都会先以 null 再以实例调用新回调，来回改写 lint store
  const refCallbacksRef = useRef(new Map<string, (el: ModelerHandle | null) => void>());

  function modelerRefFor(tabId: string) {
    let cb = refCallbacksRef.current.get(tabId);
    if (!cb) {
      cb = (el) => useLintIssuesStore.getState().setModelerRef(tabId, el);
      refCallbacksRef.current.set(tabId, cb);
    }
    return cb;
  }

  /** 内容变更：写入对应 tab 的 XML */
  function handleChange(tabId: string, xml: string) {
    useTabsStore.getState().updateXml(tabId, xml);
  }

  /**
   * 处理 modeler 校验结果
   * @orcheng/linting 返回扁平的 reports 数组，每项 { id, message, category, rule }
   * 这里映射为 ProblemItem[] 写入 store（跨 ModelerLayout / DesignerView 兄弟层级共享）
   */
  function handleLint(tabId: string, reports: any[]) {
    const items: ProblemItem[] = (reports || []).map((report) => {
      const category = report.category || report.severity || 'error';
      return {
        severity: category === 'warn' || category === 'warning' ? 'warning' : 'error',
        message: report.message || report.name || String(report.rule || '未知问题'),
        source: report.rule,
        id: report.id,
      };
    });
    useLintIssuesStore.getState().setIssues(tabId, items);
  }

  // tab 切换：同步激活 tab 到 lint store（StatusBar / ProblemsPanel 显示对应问题）+
  // 从 display:none 恢复显示后校正画布尺寸并适配视口
  useEffect(() => {
    if (!activeId) return;
    const lint = useLintIssuesStore.getState();
    lint.setActiveTab(activeId);
    lint.modelerRefs[activeId]?.refreshCanvas?.();
  }, [activeId]);

  // 无激活标签时，显示欢迎页
  if (tabs.length === 0) return <HomeView />;

  const theme: 'dark' | 'light' = isDark ? 'dark' : 'light';

  return (
    <div className="designer-view">
      {/* 中间画布（工具栏由内核插件随画布容器渲染，XML 视图态随画布隐藏） */}
      <div className="canvas-wrapper">
        {/* 每个 tab 独立挂载一个 modeler 实例，非激活 tab 仅切可见性 */}
        {tabs.map((tab) => {
          const shared = {
            ref: modelerRefFor(tab.id),
            hidden: tab.id !== activeId,
            xml: tab.xml,
            lang: i18n.language,
            theme,
            showPanel,
            panelWidth,
            viewMode: tab.viewMode,
            onChange: (next: string) => handleChange(tab.id, next),
            onUpdatePanelWidth: setPanelWidth,
            onUpdateShowPanel: setShowPanel,
          };
          return tab.type === 'bpmn' ? (
            <BpmnModeler
              key={tab.id}
              {...shared}
              templates={engineTemplates}
              onLint={(reports) => handleLint(tab.id, reports)}
            />
          ) : (
            <DmnModeler key={tab.id} {...shared} />
          );
        })}
      </div>
    </div>
  );
}
