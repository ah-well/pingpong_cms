import { useCallback, useEffect, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Typography,
} from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { api, toFaultPayload } from '../api';
import type { Category, Fault, Symptom } from '../types';

interface StringListFieldProps {
  name: string;
  label: string;
  placeholder: string;
  hint?: string;
}

function StringListField({ name, label, placeholder, hint }: StringListFieldProps) {
  return (
    <Form.Item label={label} style={{ marginBottom: 18 }}>
      {hint && <div className="field-hint" style={{ marginBottom: 6 }}>{hint}</div>}
      <Form.List name={name}>
        {(fields, { add, remove }) => (
          <Space direction="vertical" style={{ width: '100%' }} size={6}>
            {fields.map((field) => (
              <Space key={field.key} align="start" style={{ width: '100%' }}>
                <Form.Item {...field} noStyle>
                  <Input.TextArea rows={1} autoSize={{ minRows: 1, maxRows: 4 }} placeholder={placeholder} />
                </Form.Item>
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
              </Space>
            ))}
            <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add('')}>
              添加一条
            </Button>
          </Space>
        )}
      </Form.List>
    </Form.Item>
  );
}

export default function FaultEdit() {
  const { message } = App.useApp();
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const isNew = !params.id || params.id === 'new';
  const faultId = isNew ? null : Number(params.id);

  const [techs, setTechs] = useState<Category[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [allFaults, setAllFaults] = useState<Fault[]>([]);
  const [weights, setWeights] = useState<{ symptomId: number; weight: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadMeta = useCallback(async () => {
    const [t, s, f] = await Promise.all([
      api.categories.list('TECH'),
      api.symptoms.list(),
      api.faults.list(),
    ]);
    setTechs(t);
    setSymptoms(s);
    setAllFaults(f);
  }, []);

  const loadFault = useCallback(async () => {
    if (faultId === null) {
      form.setFieldsValue({
        status: 'DRAFT',
        sortOrder: 100,
        symptoms: [''],
        causes: [''],
        harms: [''],
        keyPoints: [''],
        practiceNotes: [''],
        practices: [{ type: 'BARE', content: '', setsReps: '' }],
        categoryIds: [],
        relatedFaultIds: [],
      });
      return;
    }
    setLoading(true);
    try {
      const fault = await api.faults.detail(faultId);
      form.setFieldsValue({
        name: fault.name,
        slug: fault.slug,
        summary: fault.summary,
        status: fault.status,
        sortOrder: fault.sortOrder,
        symptoms: fault.symptoms,
        causes: fault.causes,
        harms: fault.harms,
        keyPoints: fault.keyPoints,
        practiceNotes: fault.practiceNotes,
        categoryIds: fault.categories.filter((c) => c.type === 'TECH').map((c) => c.id),
        relatedFaultIds: fault.relatedFaultIds ?? [],
        practices: fault.practices.all.map((p) => ({ type: p.type, content: p.content, setsReps: p.setsReps })),
      });
      setWeights(fault.symptomWeights ?? []);
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [faultId, form, message]);

  useEffect(() => {
    void loadMeta().catch((e: Error) => message.error(e.message));
  }, [loadMeta, message]);

  useEffect(() => {
    void loadFault();
  }, [loadFault]);

  const onSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = toFaultPayload(values as Record<string, unknown>);
      setSaving(true);
      if (faultId === null) {
        const created = await api.faults.create(payload);
        message.success('已创建，可继续完善症状权重');
        navigate(`/faults/${created.id}`, { replace: true });
      } else {
        await api.faults.update(faultId, payload);
        message.success('已保存');
        void loadFault();
      }
    } catch (e) {
      if ((e as { errorFields?: unknown }).errorFields) return;
      message.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const saveWeights = async () => {
    if (faultId === null) {
      message.warning('请先保存错误动作，再配置症状权重');
      return;
    }
    try {
      await api.faults.setWeights(
        faultId,
        weights.filter((w) => w.symptomId),
      );
      message.success('症状权重已保存');
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 14 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {isNew ? '新建错误动作' : '编辑错误动作'}
        </Typography.Title>
        <Button onClick={() => navigate('/faults')}>返回列表</Button>
      </Space>

      <Form form={form} layout="vertical" disabled={loading}>
        <Card size="small" title="基础信息" className="section-card">
          <Row gutter={16}>
            <Col xs={24} md={10}>
              <Form.Item name="name" label="错误名称" rules={[{ required: true, message: '请输入错误名称' }]}>
                <Input placeholder="例如：正手攻球翻手腕" />
              </Form.Item>
            </Col>
            <Col xs={24} md={7}>
              <Form.Item name="slug" label="slug（URL 标识）" tooltip="留空自动生成；建议用 e1 / e2 这类短标识">
                <Input placeholder="e1" />
              </Form.Item>
            </Col>
            <Col xs={12} md={4}>
              <Form.Item name="status" label="状态">
                <Select
                  options={[
                    { value: 'DRAFT', label: '草稿' },
                    { value: 'PUBLISHED', label: '已上架' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={12} md={3}>
              <Form.Item name="sortOrder" label="排序">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="summary" label="一句话总结">
            <Input.TextArea rows={2} maxLength={300} showCount placeholder="用一句口语化的话说清这个错误" />
          </Form.Item>
          <Form.Item name="categoryIds" label="技术分类" tooltip="对应手册站左侧「按技术分类」导航">
            <Select
              mode="multiple"
              allowClear
              placeholder="选择所属技术分类"
              options={techs.map((t) => ({ value: t.id, label: t.name }))}
            />
          </Form.Item>
        </Card>

        <Card size="small" title="八段式内容" className="section-card">
          <StringListField name="symptoms" label="① 常见表现" placeholder="球迷会怎么描述这个错误" />
          <StringListField name="causes" label="② 为什么会这样" placeholder="技术或身体上的原因" />
          <StringListField name="harms" label="③ 危害" placeholder="不改会怎样" />
          <StringListField name="keyPoints" label="④ 正确要领" placeholder="照这个做" />
          <StringListField name="practiceNotes" label="⑦ 练习注意事项" placeholder="练的时候要注意什么" />
        </Card>

        <Card size="small" title="⑤ 纠正练习方法（徒手 / 有球）" className="section-card">
          <Form.List name="practices">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }} size={8}>
                {fields.map((field) => (
                  <Row gutter={8} key={field.key} align="top">
                    <Col xs={24} md={3}>
                      <Form.Item name={[field.name, 'type']} rules={[{ required: true }]} style={{ marginBottom: 8 }}>
                        <Select
                          options={[
                            { value: 'BARE', label: '徒手' },
                            { value: 'BALL', label: '有球' },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={14}>
                      <Form.Item name={[field.name, 'content']} rules={[{ required: true, message: '请填写练习内容' }]} style={{ marginBottom: 8 }}>
                        <Input placeholder="练习内容，可用 {sets} 占位组次" />
                      </Form.Item>
                    </Col>
                    <Col xs={18} md={5}>
                      <Form.Item name={[field.name, 'setsReps']} style={{ marginBottom: 8 }}>
                        <Input placeholder="30 次 × 3 组" />
                      </Form.Item>
                    </Col>
                    <Col xs={6} md={2}>
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                    </Col>
                  </Row>
                ))}
                <Button
                  type="dashed"
                  block
                  icon={<PlusOutlined />}
                  onClick={() => add({ type: 'BARE', content: '', setsReps: '' })}
                >
                  添加练习项
                </Button>
              </Space>
            )}
          </Form.List>
        </Card>

        <Card size="small" title="⑥ 相关错误" className="section-card">
          <Form.Item name="relatedFaultIds" style={{ marginBottom: 0 }}>
            <Select
              mode="multiple"
              allowClear
              placeholder="选择常常一起出现的错误动作"
              options={allFaults.filter((f) => f.id !== faultId).map((f) => ({ value: f.id, label: f.name }))}
            />
          </Form.Item>
        </Card>

        <Card
          size="small"
          title="症状权重（快速自查用）"
          className="section-card"
          extra={
            <Button size="small" type="primary" onClick={saveWeights}>
              保存权重
            </Button>
          }
        >
          <div className="field-hint" style={{ marginBottom: 10 }}>
            权重 0~1，越大表示该症状与这个错误关系越强；自查得分 = 所选症状权重平均值 × 100。
            {faultId === null && ' 新建时请先保存，再配置权重。'}
          </div>
          <Space direction="vertical" style={{ width: '100%' }} size={8}>
            {weights.map((w, idx) => (
              <Space key={idx} style={{ width: '100%' }} align="center">
                <Select
                  style={{ width: 220 }}
                  value={w.symptomId || undefined}
                  placeholder="选择症状"
                  options={symptoms.map((s) => ({ value: s.id, label: s.name }))}
                  onChange={(v) => setWeights((prev) => prev.map((it, i) => (i === idx ? { ...it, symptomId: v } : it)))}
                />
                <InputNumber
                  min={0}
                  max={1}
                  step={0.1}
                  value={w.weight}
                  onChange={(v) => setWeights((prev) => prev.map((it, i) => (i === idx ? { ...it, weight: Number(v ?? 0) } : it)))}
                />
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => setWeights((prev) => prev.filter((_, i) => i !== idx))} />
              </Space>
            ))}
            <Button type="dashed" block icon={<PlusOutlined />} onClick={() => setWeights((prev) => [...prev, { symptomId: 0, weight: 0.5 }])}>
              添加症状权重
            </Button>
          </Space>
        </Card>

        <Divider />
        <Space>
          <Button type="primary" loading={saving} onClick={onSave}>
            {isNew ? '创建' : '保存'}
          </Button>
          <Button onClick={() => navigate('/faults')}>返回列表</Button>
        </Space>
      </Form>
    </div>
  );
}
