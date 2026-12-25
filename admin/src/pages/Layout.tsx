import { Layout as AntLayout, Menu, Space, Tag, Typography } from 'antd';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../api';
import { useThemeMode } from '../themeContext';

const { Header, Sider, Content } = AntLayout;

const items = [
  { key: '/faults', label: <Link to="/faults">错误动作</Link> },
  { key: '/categories', label: <Link to="/categories">分类管理</Link> },
  { key: '/symptoms', label: <Link to="/symptoms">症状管理</Link> },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, toggle } = useThemeMode();
  const user = auth.user();
  const selected = items.find((i) => location.pathname.startsWith(i.key))?.key ?? '/faults';

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" width={210} className="admin-sider">
        <div className="admin-brand">
          <div className="admin-brand-title">好逑</div>
          <div className="admin-brand-sub">内容管理</div>
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={[selected]} items={items} />
      </Sider>
      <AntLayout>
        <Header
          className="admin-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 12,
          }}
        >
          <Space size={14}>
            <Tag
              style={{
                background: 'var(--tag-soft)',
                color: 'var(--tag-text)',
                border: '1px solid var(--tag-line)',
                borderRadius: 999,
                marginInlineEnd: 0,
              }}
            >
              {user?.displayName || user?.username || '管理员'}
            </Tag>
            <Typography.Link href="#/faults" target="_blank" style={{ fontSize: 13 }}>
              打开手册站预览
            </Typography.Link>
            <Typography.Link
              style={{ fontSize: 13 }}
              onClick={() => {
                auth.clear();
                navigate('/login', { replace: true });
              }}
            >
              退出
            </Typography.Link>
            <button
              className="theme-toggle"
              onClick={toggle}
              title="切换深浅色"
              aria-label="切换深浅色"
              type="button"
            >
              {mode === 'dark' ? '☀︎' : '☾'}
            </button>
          </Space>
        </Header>
        <Content style={{ padding: 20 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
