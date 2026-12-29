import { useEffect, useState } from 'react';
import { api } from '../api';
import type { SelfCheckItem, Symptom } from '../types';
import { ErrorBox, Loading, Notice } from '../components/Common';

export default function SelfCheckPage() {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [results, setResults] = useState<SelfCheckItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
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
      setHint('先勾一个你打球时真出现过的情况，再看结果。');
      return;
    }
    setHint('');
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

  const recommended = (results ?? []).filter((it) => it.recommended);
  const others = (results ?? []).filter((it) => !it.recommended);
  const unchecked = picked.length === 0;

  return (
    <div>
      <div className="crumb">
        <a href="#/">全部错误动作</a> / 快速自查
      </div>
      <h2 className="page-title">快速自查</h2>
      <p className="page-sub">勾选你打球时真实出现的情况（可以多选），我们挑出最像的 1-3 条，你先练这些。</p>
      <p className="core-tip">标着「核心」的，是球友里最常见、也最该优先处理的症状。</p>

      {loading && <Loading />}
      {error && <ErrorBox message={error} />}

      {!loading && (
        <>
          <div className="check-grid">
            {symptoms.map((s) => (
              <label className={`check-item${picked.includes(s.id) ? ' on' : ''}`} key={s.id}>
                <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} />
                <span style={{ flex: 1 }}>{s.name}</span>
                {s.isCore && (
                  <span className="core" title="最常见、也最该优先处理的症状">
                    核心
                  </span>
                )}
              </label>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, margin: '16px 0 8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn primary" onClick={run} disabled={running || unchecked}>
              {running ? '计算中…' : `查看结果（已选 ${picked.length}）`}
            </button>
            <button
              className="btn"
              onClick={() => {
                setPicked([]);
                setResults(null);
                setError('');
                setHint('');
              }}
            >
              清空选择
            </button>
          </div>

          {unchecked && <Notice text={hint || '还没勾选症状：先选一个最像你的情况，再点「查看结果」。'} />}
        </>
      )}

      {results && !results.length && <div className="empty">{message || '没有匹配到错误动作，试试多选几个症状'}</div>}

      {recommended.length > 0 && (
        <div className="result-group">
          <h3 className="group-title">
            先练这 {recommended.length} 条
            <small>按顺序来，改顺一条再碰下一条</small>
          </h3>
          {recommended.map((it, idx) => (
            <a className="card result-row" key={it.id} href={`#/fault/${it.slug}`} style={{ display: 'block' }}>
              <div className="result-top">
                <span className="rank top">{idx + 1}</span>
                <h3>{it.name}</h3>
                <span className="score">{idx === 0 ? '最像你' : '也符合'}</span>
              </div>
              <div className="bar">
                <span
                  style={{
                    width: `${Math.round((it.score / (recommended[0].score || 1)) * 100)}%`,
                  }}
                />
              </div>
              <p className="reason">{it.reason}</p>
              <p className="result-summary">{it.summary}</p>
            </a>
          ))}
        </div>
      )}

      {others.length > 0 && (
        <div className="result-group minor">
          <h3 className="group-title minor">
            也可能相关
            <small>上面那几条练顺了再看</small>
          </h3>
          <div className="minor-list">
            {others.map((it) => (
              <a className="result-row-minor" key={it.id} href={`#/fault/${it.slug}`}>
                <span className="minor-name">{it.name}</span>
                <span className="minor-reason">{it.reason}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
