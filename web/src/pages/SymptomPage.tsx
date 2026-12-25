import { useEffect, useState } from 'react';
import { api } from '../api';
import type { SelfCheckItem, Symptom } from '../types';
import { ErrorBox, Loading } from '../components/Common';

export default function SymptomPage({ id, symptoms }: { id: string; symptoms: Symptom[] }) {
  const [items, setItems] = useState<SelfCheckItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const symptom = symptoms.find((s) => String(s.id) === String(id));

  useEffect(() => {
    const sid = Number(id);
    if (!Number.isFinite(sid)) {
      setError('症状参数无效');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .selfCheck([sid])
      .then((res) => {
        setItems(res.results);
        setMessage(res.message ?? '');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div>
      <div className="crumb">
        <a href="#/">全部错误动作</a> / 症状
      </div>
      <h2 className="page-title">{symptom?.name ?? '症状'}</h2>
      <p className="page-sub">
        {symptom?.description || '按这个症状的相关程度排序，越靠前越要先改。'}
      </p>

      {loading && <Loading />}
      {error && <ErrorBox message={error} />}
      {!loading && !error && !items.length && <div className="empty">{message || '没有相关内容'}</div>}

      {items.map((it, idx) => (
        <a className="card result-row" key={it.id} href={`#/fault/${it.slug}`} style={{ display: 'block' }}>
          <div className="result-top">
            <span className={`rank${idx < 3 ? ' top' : ''}`}>{idx + 1}</span>
            <h3>{it.name}</h3>
            <span className="score">相关度 {it.score}</span>
          </div>
          <div className="bar">
            <span style={{ width: `${Math.min(100, it.score)}%` }} />
          </div>
          <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: 13.5 }}>{it.summary}</p>
        </a>
      ))}
    </div>
  );
}
