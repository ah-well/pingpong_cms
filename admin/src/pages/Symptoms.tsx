import { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { api } from '../api';
import type { Symptom } from '../types';

interface SymptomFormValues extends Record<string, unknown> {
  name: string;
  slug?: string;
  description?: string;
  aliases?: string[];
  isCore?: boolean;
  sortOrder?: number;
}

export default function Symptoms() {
  const { message } = App.useApp();
  const [rows, setRows] = useState<Symptom[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Symptom | null>(null);
  const [form] = Form.useForm<SymptomFormValues>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.symptoms.list());
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    void load();
  }, [load]);

  const openModal = (row?: Symptom) => {
    setEditing(row ?? null);
    const aliases = row?.aliases;
    form.setFieldsValue({
      name: row?.name ?? '',
      slug: row?.slug ?? '',
      description: row?.description ?? '',
      aliases: Array.isArray(aliases) ? aliases : typeof aliases === 'string' && aliases ? aliases.split(',') : [],
      isCore: row?.isCore ?? false,
      sortOrder: row?.sortOrder ?? 100,
    });
    setOpen(true);
  };

  const submit = async () => {
    try {
      const values = await form.validateFields();
      if (editing) {
        await api.symptoms.update(editing.id, values);
        message.success('症状已更新');
      } else {
        await api.symptoms.create(values);
        message.success('症状已创建');
      }
      setOpen(false);
      void load();
    } catch (e) {
      if ((e as { errorFields?: unknown }).errorFields) return;
      message.error((e as Error).message);
    }
  };

  const remove = async (row: Symptom) => {
    try {
      await api.symptoms.remove(row.id);
      message.success('症状已删除');
      void load();
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  const columns: ColumnsType<Symptom> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '症状',
      dataIndex: 'name',
      render: (v: string, row) => (
        <Space>
          <span>{v}</span>
          {row.isCore && <Tag className="tag-core">核心</Tag>}
        </Space>
      ),
    },
    { title: 'slug', dataIndex: 'slug', width: 150 },
    { title: '说明', dataIndex: 'description', ellipsis: true },
    {
      title: '口语别名',
      dataIndex: 'aliases',
      width: 220,
      render: (v: string[] | string) => {
        const list = Array.isArray(v) ? v : String(v ?? '').split(',').filter(Boolean);
        return list.length ? list.map((a) => <Tag key={a}>{a}</Tag>) : <span className="muted-cell">无</span>;
      },
    },
    { title: '排序', dataIndex: 'sortOrder', width: 80 },
    {
      title: '操作',
      width: 130,
      render: (_, row) => (
        <Space>
          <Button size="small" onClick={() => openModal(row)}>
            编辑
          </Button>
          <Popconfirm title={`删除症状「${row.name}」？`} onConfirm={() => remove(row)} okText="删除" cancelText="取消">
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
        症状管理
      </Typography.Title>
      <div className="field-hint" style={{ marginBottom: 12 }}>
        症状是快速自查的入口项；每个错误动作与症状的相关程度在「错误动作 → 编辑 → 症状权重」里配置。
      </div>
      <div className="list-toolbar">
        <Button type="primary" onClick={() => openModal()}>
          新建症状
        </Button>
        <Button onClick={() => void load()}>刷新</Button>
      </div>
      <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={rows} pagination={false} />

      <Modal title={editing ? '编辑症状' : '新建症状'} open={open} onOk={submit} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="name" label="症状名称" rules={[{ required: true, message: '请输入症状名称' }]}>
            <Input placeholder="例如：球总下网" />
          </Form.Item>
          <Form.Item name="slug" label="slug" tooltip="留空自动生成">
            <Input placeholder="net" />
          </Form.Item>
          <Form.Item name="description" label="说明">
            <Input.TextArea rows={2} placeholder="球迷视角的一句话解释" />
          </Form.Item>
          <Form.Item name="aliases" label="口语别名" tooltip="输入后回车添加，用于搜索命中">
            <Select mode="tags" tokenSeparators={[',', '，']} placeholder="下网 / 撞网 / 吃转" />
          </Form.Item>
          <Space size={16}>
            <Form.Item name="isCore" label="核心症状" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
