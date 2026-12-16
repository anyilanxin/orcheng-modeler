/*
 * Copyright © 2026 anyilanxin zxh (anyilanxin@aliyun.com)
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

import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import bpmnFileIconUrl from '@/assets/filetype/bpmn.svg';
import dmnFileIconUrl from '@/assets/filetype/dmn.svg';
import { setLanguage, supportLanguages } from '@/i18n';
import { useLintIssuesStore } from '@/stores/lintIssues';
import { usePanelLayoutStore } from '@/stores/panelLayout';
import { isTabSaved, useTabsStore, type ModelTab } from '@/stores/tabs';
import { useThemeStore, type ThemeMode } from '@/stores/theme';
import { saveModelFile } from '@/services/modelFile';
import { createEmptyBpmn } from '@/utils/bpmn-templates';
import { createEmptyDmn } from '@/utils/dmn-templates';

/* ---- 图标 SVG（用于渲染下拉项与按钮） ---- */
const SAVE_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M17 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V7l-4-4zM6 5h8v4H6V5zm6 14v-5H8v5H6v-7h12v7h-2z" fill="currentColor"/></svg>';
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 10.586l4.95-4.95 1.414 1.414L13.414 12l4.95 4.95-1.414 1.414L12 13.414l-4.95 4.95-1.414-1.414L10.586 12 5.636 7.05 7.05 5.636 12 10.586z" fill="currentColor"/></svg>';

/** 渲染带图标的下拉项 label（icon 为 React 节点；传字符串则按内联 SVG 处理） */
function iconLabel(icon: ReactNode, text: string, unsaved = false) {
  return (
    <span className="dd-label">
      {typeof icon === 'string' ? (
        <span className="dd-icon" dangerouslySetInnerHTML={{ __html: icon }} />
      ) : (
        <span className="dd-icon">{icon}</span>
      )}
      <span className="dd-text">{text}</span>
      {unsaved ? <span className="dt-mod" /> : null}
    </span>
  );
}

/** 文件类型图标（与系统 .bpmn/.dmn 文件图标同源，见 src-tauri/icons/filetype） */
function FileTypeIcon({
  type,
  size = 16,
  className,
}: {
  type: ModelTab['type'];
  size?: number;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={type === 'bpmn' ? bpmnFileIconUrl : dmnFileIconUrl}
      width={size}
      height={size}
      alt=""
    />
  );
}

/** 主题模式图标 */
function themeIconSvg(mode: ThemeMode): string {
  if (mode === 'light') {
    return '<svg viewBox="0 0 48 48" width="16" height="16" fill="none" stroke="currentColor" stroke-width="4"><circle cx="24" cy="24" r="9" fill="currentColor" stroke="none"/><path d="M21 5.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5ZM21 37.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5ZM42.5 21a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5h5ZM10.5 21a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5h5ZM39.203 34.96a.5.5 0 0 1 0 .707l-3.536 3.536a.5.5 0 0 1-.707 0l-3.535-3.536a.5.5 0 0 1 0-.707l3.535-3.535a.5.5 0 0 1 .707 0l3.536 3.535ZM16.575 12.333a.5.5 0 0 1 0 .707l-3.535 3.535a.5.5 0 0 1-.707 0L8.797 13.04a.5.5 0 0 1 0-.707l3.536-3.536a.5.5 0 0 1 .707 0l3.535 3.536ZM13.04 39.203a.5.5 0 0 1-.707 0l-3.536-3.536a.5.5 0 0 1 0-.707l3.536-3.535a.5.5 0 0 1 .707 0l3.536 3.535a.5.5 0 0 1 0 .707l-3.536 3.536ZM35.668 16.575a.5.5 0 0 1-.708 0l-3.535-3.535a.5.5 0 0 1 0-.707l3.535-3.536a.5.5 0 0 1 .708 0l3.535 3.536a.5.5 0 0 1 0 .707l-3.535 3.535Z" fill="currentColor" stroke="none"/></svg>';
  }
  if (mode === 'dark') {
    return '<svg viewBox="0 0 48 48" width="16" height="16" fill="none" stroke="currentColor" stroke-width="4"><path d="M42.108 29.769c.124-.387-.258-.736-.645-.613A17.99 17.99 0 0 1 36 30c-9.941 0-18-8.059-18-18 0-1.904.296-3.74.844-5.463.123-.387-.226-.768-.613-.645C10.558 8.334 5 15.518 5 24c0 10.493 8.507 19 19 19 8.482 0 15.666-5.558 18.108-13.231Z" fill="currentColor" stroke="none"/></svg>';
  }
  return '<svg viewBox="0 0 48 48" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3"><path d="M24 6C14.059 6 6 14.059 6 24s8.059 18 18 18 18-8.059 18-18S33.941 6 24 6Z" stroke="currentColor"/><path d="M24 6v36M6 24h36M24 6c5 5 7.5 11 7.5 18S29 37 24 42" stroke="currentColor" stroke-linecap="round"/></svg>';
}

export default function TitleBar() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const tabs = useTabsStore((s) => s.tabs);
  const activeId = useTabsStore((s) => s.activeId);
  const themeMode = useThemeStore((s) => s.mode);
  const isDark = useThemeStore((s) => (s.mode === 'auto' ? s.systemDark : s.mode === 'dark'));
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const setThemeMode = useThemeStore((s) => s.setMode);
  const showPanel = usePanelLayoutStore((s) => s.showPanel);
  const togglePanel = usePanelLayoutStore((s) => s.togglePanel);

  /* ---- Tab 宽度自适应 ---- */
  const TAB_DEFAULT_WIDTH = 130;
  const TAB_MIN_WIDTH = 10;
  const ACTIONS_WIDTH = 66; // + 按钮和更多按钮预留宽度

  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  useEffect(() => {
    const el = tabsContainerRef.current;
    if (!el) return;
    setContainerWidth(el.getBoundingClientRect().width);
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, []);

  const tabCount = tabs.length;
  useEffect(() => {
    // tab 数量增加时自动滚动到末尾（让 + 和更多按钮可见）
    const el = tabsContainerRef.current;
    if (el) {
      el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    }
  }, [tabCount]);

  /** 计算 tab 宽度：初始 130px，多了等比缩到 10px，再多了滚动 */
  const tabWidth = (() => {
    const count = tabs.length;
    if (count === 0) return TAB_DEFAULT_WIDTH;
    const available = containerWidth - ACTIONS_WIDTH;
    const ideal = available / count;
    return Math.max(TAB_MIN_WIDTH, Math.min(TAB_DEFAULT_WIDTH, ideal));
  })();

  /* ---- 保存 ---- */

  /**
   * 保存单个 tab 到磁盘：
   * 1. 同步最新画布状态到 tab.xml（调 modeler.saveXML）
   * 2. 写盘（首次弹对话框选路径，已有路径直接写）
   * 3. 更新 tab 的 filePath / saved / title
   * 用户取消则跳过。
   */
  const saveOneTab = useCallback(async (tab: ModelTab) => {
    // 1. 同步最新画布状态到 tab.xml
    const modeler = useLintIssuesStore.getState().modelerRefs[tab.id];
    if (modeler?.saveXML) {
      try {
        const xml = await modeler.saveXML();
        if (xml) useTabsStore.getState().updateXml(tab.id, xml);
      } catch (err) {
        console.error(`[saveOneTab] 同步 ${tab.title} 失败:`, err);
      }
    }

    // 2. 保存到磁盘（首次弹对话框选路径，已有路径直接写）
    const latest = useTabsStore
      .getState()
      .tabs.find((t) => t.id === tab.id);
    if (!latest) return;
    const result = await saveModelFile(latest);
    if (result.ok && result.filePath) {
      // 记住路径 + 标记已保存 + 用实际文件名更新 tab 标题
      const store = useTabsStore.getState();
      store.setFilePath(tab.id, result.filePath);
      store.markSaved(tab.id);
      const fileName = result.filePath.split(/[\\/]/).pop();
      if (fileName) store.setTitle(tab.id, fileName);
    }
  }, []);

  /** 保存所有文件：逐个 tab 写盘 */
  const handleSaveAll = useCallback(async () => {
    for (const tab of useTabsStore.getState().tabs) {
      // 用户取消则跳过该文件，继续保存下一个
      await saveOneTab(tab);
    }
  }, [saveOneTab]);

  /** 保存当前激活文件（Ctrl/Cmd+S 快捷键 & 菜单项共用） */
  const handleSaveCurrent = useCallback(async () => {
    const tab = useTabsStore.getState().tabs.find((t) => t.id === useTabsStore.getState().activeId);
    if (!tab) return;
    await saveOneTab(tab);
  }, [saveOneTab]);

  /* ---- Ctrl/Cmd+S 保存当前文件 ----
   * 直接监听 keydown，preventDefault 阻止 WebView 默认行为（如保存网页）。
   * macOS 用 Meta（Cmd），Windows/Linux 用 Ctrl。
   */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isSave =
        (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === 's' || e.key === 'S');
      if (!isSave) return;
      e.preventDefault();
      void handleSaveCurrent();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSaveCurrent]);

  /* ---- 下拉菜单 ---- */

  /** 新建模型下拉 */
  const newMenu: MenuProps = {
    items: [
      {
        key: 'new-bpmn',
        label: iconLabel(<FileTypeIcon type="bpmn" />, t('tabs.newBpmn')),
      },
      {
        key: 'new-dmn',
        label: iconLabel(<FileTypeIcon type="dmn" />, t('tabs.newDmn')),
      },
    ],
    onClick: ({ key }) => {
      const store = useTabsStore.getState();
      if (key === 'new-bpmn') {
        store.openTab({ type: 'bpmn', title: store.nextDefaultName('bpmn'), xml: createEmptyBpmn() });
        navigate({ pathname: '/designer/bpmn' });
      } else if (key === 'new-dmn') {
        store.openTab({ type: 'dmn', title: store.nextDefaultName('dmn'), xml: createEmptyDmn() });
        navigate({ pathname: '/designer/dmn' });
      }
    },
  };

  /** 更多操作下拉：保存/关闭动作 + 已打开模型列表（可滚动，激活项高亮） */
  const moreMenu: MenuProps = {
    items: [
      { key: 'save-current', label: iconLabel(SAVE_ICON, t('tabs.saveCurrent')) },
      { key: 'save-all', label: iconLabel(SAVE_ICON, t('tabs.saveAll')) },
      { key: 'close-all', label: iconLabel(CLOSE_ICON, t('tabs.closeAll')) },
      { key: 'close-others', label: iconLabel(CLOSE_ICON, t('tabs.closeOthers')) },
      ...(tabs.length > 0
        ? [
            { type: 'divider' as const },
            {
              key: 'models-group',
              type: 'group' as const,
              label: t('tabs.openModels'),
              children: tabs.map((tab) => ({
                key: tab.id,
                label: iconLabel(<FileTypeIcon type={tab.type} />, tab.title, !isTabSaved(tabs, tab.id)),
              })),
            },
          ]
        : []),
    ],
    selectedKeys: activeId ? [activeId] : [],
    style: { maxHeight: '30vh', overflowY: 'auto' },
    onClick: ({ key, domEvent }) => {
      domEvent.stopPropagation();
      if (key === 'save-current') {
        void handleSaveCurrent();
      } else if (key === 'save-all') {
        void handleSaveAll();
      } else if (key === 'close-all') {
        useTabsStore.getState().closeAll();
        navigate('/');
      } else if (key === 'close-others') {
        if (activeId) {
          useTabsStore.getState().closeOthers(activeId);
        }
      } else if (key.startsWith('tab-')) {
        selectTab(key);
      }
    },
  };

  /** 语言下拉 */
  const langMenu: MenuProps = {
    items: supportLanguages.map((lang) => ({
      key: lang.key,
      label: lang.label,
    })),
    selectedKeys: [i18n.language],
    onClick: ({ key }) => {
      setLanguage(key as Parameters<typeof setLanguage>[0]);
    },
  };

  /** 主题下拉（light / dark / auto 三态） */
  const themeMenu: MenuProps = {
    items: (
      [
        ['light', t('settings.lightMode')],
        ['dark', t('settings.darkMode')],
        ['auto', t('settings.autoMode')],
      ] as [ThemeMode, string][]
    ).map(([mode, label]) => ({
      key: mode,
      label: iconLabel(themeIconSvg(mode), label),
    })),
    selectedKeys: [themeMode],
    onClick: ({ key }) => {
      setThemeMode(key as ThemeMode);
    },
  };

  /* ---- 通用方法 ---- */
  function selectTab(id: string) {
    const store = useTabsStore.getState();
    store.setActive(id);
    const tab = store.tabs.find((t) => t.id === id);
    if (tab) {
      navigate({ pathname: `/designer/${tab.type}` });
    }
  }

  function closeTab(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    useTabsStore.getState().closeTab(id);
    if (useTabsStore.getState().tabs.length === 0) {
      navigate('/');
    }
  }

  return (
    <div className="titlebar">
      {/* 左：标签页（含 + 和更多按钮，跟随 tab 流动） */}
      <div ref={tabsContainerRef} className="titlebar-tabs">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`doc-tab${tab.id === activeId ? ' active' : ''}`}
            style={{ width: `${tabWidth}px`, flexShrink: 0 }}
            onClick={() => selectTab(tab.id)}
          >
            <FileTypeIcon type={tab.type} size={14} className="dt-icon" />
            <span className="dt-name">{tab.title}</span>
            {!isTabSaved(tabs, tab.id) && <span className="dt-mod" />}
            <button
              className="dt-close"
              onClick={(e) => closeTab(tab.id, e)}
            >
              ✕
            </button>
          </div>
        ))}

        {/* 新建标签（跟随 tab 末尾） */}
        <Dropdown trigger={['click']} placement="bottomLeft" menu={newMenu}>
          <button className="doc-tab-add">＋</button>
        </Dropdown>

        {/* 更多操作（跟随 tab 末尾） */}
        <Dropdown trigger={['click']} placement="bottomLeft" menu={moreMenu}>
          <button className="doc-tab-add" title={t('tabs.more')}>
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="butt" strokeLinejoin="miter" className="more-icon">
              <path d="M38 25v-2h2v2h-2ZM23 25v-2h2v2h-2ZM8 25v-2h2v2H8Z" fill="currentColor" stroke="none" />
              <path d="M38 25v-2h2v2h-2ZM23 25v-2h2v2h-2ZM8 25v-2h2v2H8Z" />
            </svg>
          </button>
        </Dropdown>
      </div>

      {/* 右：操作 */}
      <div className="titlebar-right">
        {/* 语言切换 */}
        <Dropdown trigger={['hover']} placement="bottomRight" menu={langMenu}>
          <button className="icon-action" title={t('settings.language')}>
            <svg viewBox="0 0 48 48" fill="none" className="theme-icon">
              <path d="M24 6C14.059 6 6 14.059 6 24s8.059 18 18 18 18-8.059 18-18S33.941 6 24 6Z" stroke="currentColor" strokeWidth={3} />
              <path d="M6 24h36M24 6c5 5 7.5 11 7.5 18S29 37 24 42c-5-5-7.5-11-7.5-18S19 11 24 6Z" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
            </svg>
          </button>
        </Dropdown>

        {/* 主题切换（按钮本体快捷切换，悬停出三态菜单） */}
        <Dropdown trigger={['hover']} placement="bottomRight" menu={themeMenu}>
          <button className="icon-action" title={t('settings.switchTheme')} onClick={toggleTheme}>
            <svg
              viewBox="0 0 48 48"
              fill="none"
              stroke="currentColor"
              strokeWidth={4}
              strokeLinecap="butt"
              strokeLinejoin="miter"
              className="theme-icon"
              dangerouslySetInnerHTML={{
                __html: isDark
                  ? '<path d="M42.108 29.769c.124-.387-.258-.736-.645-.613A17.99 17.99 0 0 1 36 30c-9.941 0-18-8.059-18-18 0-1.904.296-3.74.844-5.463.123-.387-.226-.768-.613-.645C10.558 8.334 5 15.518 5 24c0 10.493 8.507 19 19 19 8.482 0 15.666-5.558 18.108-13.231Z" fill="currentColor" stroke="none"/>'
                  : '<circle cx="24" cy="24" r="9" fill="currentColor" stroke="none"></circle><path d="M21 5.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5ZM21 37.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5ZM42.5 21a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5h5ZM10.5 21a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5h5ZM39.203 34.96a.5.5 0 0 1 0 .707l-3.536 3.536a.5.5 0 0 1-.707 0l-3.535-3.536a.5.5 0 0 1 0-.707l3.535-3.535a.5.5 0 0 1 .707 0l3.536 3.535ZM16.575 12.333a.5.5 0 0 1 0 .707l-3.535 3.535a.5.5 0 0 1-.707 0L8.797 13.04a.5.5 0 0 1 0-.707l3.536-3.536a.5.5 0 0 1 .707 0l3.535 3.536ZM13.04 39.203a.5.5 0 0 1-.707 0l-3.536-3.536a.5.5 0 0 1 0-.707l3.536-3.535a.5.5 0 0 1 .707 0l3.536 3.535a.5.5 0 0 1 0 .707l-3.536 3.536ZM35.668 16.575a.5.5 0 0 1-.708 0l-3.535-3.535a.5.5 0 0 1 0-.707l3.535-3.536a.5.5 0 0 1 .708 0l3.535 3.536a.5.5 0 0 1 0 .707l-3.535 3.535Z" fill="currentColor" stroke="none"></path>',
              }}
            />
          </button>
        </Dropdown>

        {tabs.length > 0 && (
          <button
            className={`icon-action${showPanel ? ' active' : ''}`}
            title={t('panel.propertiesToggle')}
            onClick={togglePanel}
          >
            {/* 展开态：右箭头圆圈（点击往右收起/折叠） / 折叠态：左箭头圆圈（点击往左拉出/展开） */}
            <svg
              viewBox="0 0 48 48"
              fill="none"
              stroke="currentColor"
              strokeWidth={4}
              strokeLinecap="butt"
              strokeLinejoin="miter"
              className="action-svg"
            >
              <circle cx="24" cy="24" r="18" />
              {showPanel ? (
                <path d="M19.485 15.515 27.971 24l-8.486 8.485" />
              ) : (
                <path d="M28.485 32.485 20 24l8.485-8.485" />
              )}
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
