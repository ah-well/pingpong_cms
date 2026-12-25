import { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { api } from '../api';
import type { Category } from '../types';

export default function Categories() {
  const { message } = App.useApp();
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.categories.list());
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    void load();
  }, [load]);

  const openModal = (row?: Category) => {
    setEditing(row ?? null);
    form.setFieldsValue(
      row ?? { name: '', slug: '', type: 'TECH', description: '', sortOrder: 100, published: true },
    );
    setOpen(true);
  };

  const submit = async () => {
    try {
      const values = await form.validateFields();
      if (editing) {
        await api.categories.update(editing.id, values);
        message.success('分类已更新');
      } else {
        await api.categories.create(values);
        message.success('分类已创建');
      }
      setOpen(false);
      void load();
    } catch (e) {
      if ((e as { errorFields?: unknown }).errorFields) return;
      message.error((e as Error).message);
    }
  };

  const remove = async (row: Category) => {
    try {
      await api.categories.remove(row.id);
      message.success('分类已删除');
      void load();
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  const columns: ColumnsType<Category> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '名称', dataIndex: 'name' },
    { title: 'slug', dataIndex: 'slug', width: 160 },
    {
      title: '类型',
      dataIndex: 'type',
      width: 120,
      render: (v: string) => <Tag color={v === 'TECH' ? 'blue' : 'green'}>{v === 'TECH' ? '技术分类' : '症状分类'}</Tag>,
    },
    { title: '说明', dataIndex: 'description', ellipsis: true },
    { title: '排序', dataIndex: 'sortOrder', width: 80 },
    {
      title: '启用',
      dataIndex: 'published',
      width: 80,
      render: (v: boolean) => <Switch checked={v} size="small" disabled />,
    },
    {
      title: '操作',
      width: 130,
      render: (_, row) => (
        <Space>
          <Button size="small" onClick={() => openModal(row)}>
            编辑
          </Button>
          <Popconfirm title={`删除分类「${row.name}」？`} onConfirm={() => remove(row)} okText="删除" cancelText="取消">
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
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        分类管理
      </Typography.Title>
      <div className="list-toolbar">
        <Button type="primary" onClick={() => openModal()}>
          新建分类
        </Button>
        <Button onClick={() => void load()}>刷新</Button>
      </div>
      <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={rows} pagination={false} />

      <Modal title={editing ? '编辑分类' : '新建分类'} open={open} onOk={submit} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入分类名称' }]}>
            <Input placeholder="例如：正手攻球" />
          </Form.Item>
          <Form.Item name="slug" label="slug" tooltip="留空自动生成">
            <Input placeholder="forehand-drive" />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <Select
              options={[
                { value: 'TECH', label: '技术分类' },
                { value: 'SYMPTOM', label: '症状分类' },
              ]}
            />
          </Form.Item>
          <Form.Item name="description" label="说明">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Space size={16}>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="published" label="启用" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
