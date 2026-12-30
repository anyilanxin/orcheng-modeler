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

import { Button, Result } from 'antd';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** 全局渲染错误兜底：任何子树异常均显示明确错误与重试入口，杜绝整页白屏 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] caught render error:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <div style={{ padding: 48, height: '100%', overflow: 'auto' }}>
          <Result
            status="error"
            title="页面渲染出现异常"
            subTitle={error.message}
            extra={
              <Button type="primary" onClick={() => window.location.reload()}>
                重新加载
              </Button>
            }
          >
            <pre style={{ textAlign: 'left', whiteSpace: 'pre-wrap', fontSize: 12, opacity: 0.8 }}>
              {error.stack}
            </pre>
          </Result>
        </div>
      );
    }
    return this.props.children;
  }
}
