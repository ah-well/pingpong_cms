import { useEffect, useState } from 'react';
import { api } from '../api';
import type { SelfCheckItem, Symptom } from '../types';
import { ErrorBox, Loading } from '../components/Common';

export default function SelfCheckPage() {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [results, setResults] = useState<SelfCheckItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api
      .symptoms()
      .then(setSymptoms)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id: number) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const run = async () => {
    if (!picked.length) {
      setError('请至少勾选一个症状');
      return;
    }
    setRunning(true);
    setError('');
    try {
      const res = await api.selfCheck(picked);
      setResults(res.results);
      setMessage(res.message ?? '');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <div className="crumb">
        <a href="#/">全部错误动作</a> / 快速自查
      </div>
      <h2 className="page-title">快速自查</h2>
      <p className="page-sub">勾选你打球时真实出现的情况（可以多选），系统按症状权重算出你最该先改的动作。</p>

      {loading && <Loading />}
      {error && <ErrorBox message={error} />}

      {!loading && (
        <>
          <div className="check-grid">
            {symptoms.map((s) => (
              <label className={`check-item${picked.includes(s.id) ? ' on' : ''}`} key={s.id}>
                <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} />
                <span style={{ flex: 1 }}>{s.name}</span>
                {s.isCore && <span className="core">核心</span>}
              </label>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, margin: '16px 0 22px', flexWrap: 'wrap' }}>
            <button className="btn primary" onClick={run} disabled={running}>
              {running ? '计算中…' : `查看结果（已选 ${picked.length}）`}
            </button>
            <button
              className="btn"
              onClick={() => {
                setPicked([]);
                setResults(null);
                setError('');
              }}
            >
              清空选择
            </button>
          </div>
        </>
      )}

      {results && !results.length && <div className="empty">{message || '没有匹配到错误动作，试试多选几个症状'}</div>}

      {results?.map((it, idx) => (
        <a className="card result-row" key={it.id} href={`#/fault/${it.slug}`} style={{ display: 'block' }}>
          <div className="result-top">
            <span className={`rank${idx < 3 ? ' top' : ''}`}>{idx + 1}</span>
            <h3>{it.name}</h3>
            <span className="score">匹配度 {it.score}</span>
          </div>
          <div className="bar">
            <span style={{ width: `${Math.min(100, it.score)}%` }} />
          </div>
          <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: 13.5 }}>
            命中：{it.matched.map((m) => `${m.name}(${Math.round(m.weight * 100)})`).join('、')}
          </p>
        </a>
      ))}
    </div>
  );
}
