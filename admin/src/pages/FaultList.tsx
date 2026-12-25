import { useCallback, useEffect, useState } from 'react';
import { App, Button, InputNumber, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Fault } from '../types';

export default function FaultList() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Fault[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.faults.list({ status: status || undefined }));
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [status, message]);

  useEffect(() => {
    void load();
  }, [load]);

  const onToggle = async (row: Fault, checked: boolean) => {
    try {
      await api.faults.setStatus(row.id, checked ? 'PUBLISHED' : 'DRAFT');
      message.success(checked ? '已上架，手册站可见' : '已下架');
      void load();
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  const onSort = async (row: Fault, value: number | null) => {
    if (value === null) return;
    try {
      await api.faults.reorder([{ id: row.id, sortOrder: value }]);
      message.success('排序已保存');
      void load();
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  const onRemove = async (row: Fault) => {
    try {
      await api.faults.remove(row.id);
      message.success(`已删除《${row.name}》`);
      void load();
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  const columns: ColumnsType<Fault> = [
    { title: 'ID', dataIndex: 'id', width: 66 },
    {
      title: '错误动作',
      dataIndex: 'name',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Link to={`/faults/${row.id}`}>{row.name}</Link>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.slug} · {row.summary?.slice(0, 28) || '无摘要'}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '技术分类',
      dataIndex: 'techNames',
      width: 190,
      render: (v: string[]) => (v?.length ? v.map((t) => <Tag key={t}>{t}</Tag>) : <span className="muted-cell">未分类</span>),
    },
    {
      title: '练习项',
      width: 90,
      render: (_, row) => `${row.practices?.all?.length ?? 0} 项`,
    },
    {
      title: '状态',
      width: 110,
      render: (_, row) => (
        <Switch
          checked={row.status === 'PUBLISHED'}
          checkedChildren="已上架"
          unCheckedChildren="草稿"
          onChange={(checked) => onToggle(row, checked)}
        />
      ),
    },
    {
      title: '排序',
      width: 110,
      render: (_, row) => (
        <InputNumber
          size="small"
          defaultValue={row.sortOrder}
          min={0}
          onBlur={(e) => onSort(row, Number(e.target.value))}
          onPressEnter={(e) => onSort(row, Number((e.target as HTMLInputElement).value))}
        />
      ),
    },
    {
      title: '操作',
      width: 140,
      render: (_, row) => (
        <Space>
          <Button size="small" onClick={() => navigate(`/faults/${row.id}`)}>
            编辑
          </Button>
          <Popconfirm title={`确定删除《${row.name}》？`} onConfirm={() => onRemove(row)} okText="删除" cancelText="取消">
            <Button size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-bar">
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          错误动作
        </Typography.Title>
      </div>
      <div className="list-toolbar">
        <Button type="primary" onClick={() => navigate('/faults/new')}>
          新建错误动作
        </Button>
        <Select
          allowClear
          placeholder="按状态筛选"
          style={{ width: 150 }}
          value={status || undefined}
          onChange={(v) => setStatus(v ?? '')}
          options={[
            { value: 'PUBLISHED', label: '已上架' },
            { value: 'DRAFT', label: '草稿' },
          ]}
        />
        <Button onClick={() => void load()}>刷新</Button>
      </div>
      <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={rows} pagination={false} />
    </div>
  );
}
