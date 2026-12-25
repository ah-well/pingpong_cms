import { useState } from 'react';
import { Button, Form, Input, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { api, auth } from '../api';
import { useThemeMode } from '../themeContext';

export default function Login() {
  const navigate = useNavigate();
  const { mode, toggle } = useThemeMode();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.login(values.username, values.password);
      auth.save(res.token, res.user);
      navigate('/faults', { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <button
        className="theme-toggle login-toggle"
        onClick={toggle}
        title="切换深浅色"
        aria-label="切换深浅色"
        type="button"
      >
        {mode === 'dark' ? '☀︎' : '☾'}
      </button>
      <div className="login-card">
        <h1>好逑</h1>
        <p className="login-slogan">喂，好球！</p>
        <p className="login-hint">内容管理 · 登录后可管理错误动作、分类与症状权重。</p>
        <Form layout="vertical" onFinish={onFinish} initialValues={{ username: 'admin', password: 'pingpong123' }}>
          <Form.Item name="username" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
            <Input size="large" placeholder="admin" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password size="large" placeholder="pingpong123" />
          </Form.Item>
          {error && (
            <Typography.Paragraph type="danger" style={{ fontSize: 13 }}>
              {error}
            </Typography.Paragraph>
          )}
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            登录
          </Button>
        </Form>
        <p className="login-foot">默认账号：admin / pingpong123</p>
      </div>
    </div>
  );
}
