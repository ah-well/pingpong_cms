import React, { useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App as AntApp, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AppRoot from './App';
import { buildTheme } from './theme';
import { useAdminTheme } from './hooks/useAdminTheme';
import { ThemeCtx } from './themeContext';
import 'antd/dist/reset.css';
import './index.css';

function Shell() {
  const { mode, toggle } = useAdminTheme();
  const ctx = useMemo(() => ({ mode, toggle }), [mode, toggle]);
  const antdConfig = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ThemeCtx.Provider value={ctx}>
      <ConfigProvider locale={zhCN} theme={antdConfig}>
        <AntApp>
          <HashRouter>
            <AppRoot />
          </HashRouter>
        </AntApp>
      </ConfigProvider>
    </ThemeCtx.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Shell />
  </React.StrictMode>,
);
