import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import type { SearchHit } from '../types';
import { ErrorBox, Loading } from '../components/Common';

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const parts = useMemo(() => {
    const words = keyword
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    if (!words.length) return [text];
    const re = new RegExp(`(${words.map(escapeRegExp).join('|')})`, 'gi');
    return text.split(re).filter((x) => x !== '');
  }, [text, keyword]);

  const words = keyword.split(/\s+/).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        words.some((w) => part.toLowerCase() === w.toLowerCase()) ? (
          <mark key={i}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export default function SearchPage({ initialQuery }: { initialQuery: string }) {
  const [keyword, setKeyword] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(Boolean(initialQuery));

  useEffect(() => {
    if (!submitted) {
      setResults([]);
      setTotal(0);
      setTouched(false);
      return;
    }
    setLoading(true);
    setError('');
    setTouched(true);
    api
      .search(submitted)
      .then((res) => {
        setResults(res.results);
        setTotal(res.total);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [submitted]);

  const submit = () => {
    const q = keyword.trim();
    location.hash = q ? `#/search?q=${encodeURIComponent(q)}` : '#/search';
    setSubmitted(q);
  };

  return (
    <div>
      <div className="crumb">
        <a href="#/">全部错误动作</a> / 搜索
      </div>
      <h2 className="page-title">搜索</h2>
      <p className="page-sub">支持俗称（翻腕、抬肘、脚不动）、症状（下网、出界）、表现与要领关键词。</p>

      <div className="search-box">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="例如：翻腕 / 下网 / 没有力量 / 摩擦"
          autoFocus
        />
        <button className="btn primary" onClick={submit}>
          搜索
        </button>
      </div>

      {loading && <Loading text="搜索中…" />}
      {error && <ErrorBox message={error} />}

      {!loading && !error && touched && (
        <p style={{ color: 'var(--text-mute)', fontSize: 13.5, marginTop: 0 }}>共命中 {total} 个错误动作</p>
      )}

      {!loading && !error && touched && !results.length && <div className="empty">没搜到，换个说法试试</div>}

      {results.map((hit, idx) => (
        <a className="card result-row" key={hit.id} href={`#/fault/${hit.slug}`} style={{ display: 'block' }}>
          <div className="result-top">
            <span className={`rank${idx < 3 ? ' top' : ''}`}>{idx + 1}</span>
            <h3>
              <Highlight text={hit.name} keyword={submitted} />
            </h3>
            <span className="score">相关度 {hit.relevance}%</span>
          </div>
          <p style={{ margin: '6px 0 0', color: 'var(--text-soft)', fontSize: 13.5 }}>
            <Highlight text={hit.summary} keyword={submitted} />
          </p>
          {hit.matched.slice(0, 4).map((m, i) => (
            <p className="hit-line" key={i}>
              <span className="hit-field">{m.field}</span>
              <Highlight text={m.text} keyword={submitted} />
            </p>
          ))}
          <div className="meta" style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {hit.techNames.map((t) => (
              <span className="pill" key={t}>
                {t}
              </span>
            ))}
          </div>
        </a>
      ))}
    </div>
  );
}
