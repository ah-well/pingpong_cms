import { useEffect, useState } from 'react';
import { api } from '../api';
import type { FaultDetail, Practice } from '../types';
import { practiceText, planText } from '../lib/format';
import { ErrorBox, Loading, Section } from '../components/Common';

interface Props {
  slug: string;
  onToast: (msg: string) => void;
}

function PracticeList({ items }: { items: Practice[] }) {
  if (!items.length) return <p style={{ color: 'var(--text-mute)', fontSize: 13.5 }}>暂无</p>;
  return (
    <ul className="practice-list">
      {items.map((p, i) => (
        <li key={p.id ?? i}>
          <span className="idx">{i + 1}</span>
          <span>{practiceText(p)}</span>
        </li>
      ))}
    </ul>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}

export default function FaultDetailPage({ slug, onToast }: Props) {
  const [fault, setFault] = useState<FaultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .fault(slug)
      .then(setFault)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!fault) return null;

  const onCopy = async () => {
    const ok = await copyText(planText(fault));
    onToast(ok ? '练习计划已复制到剪贴板' : '复制失败，请手动选择文本');
  };

  return (
    <div>
      <div className="crumb">
        <a href="#/">全部错误动作</a> / {fault.name}
      </div>

      <header className="detail-head">
        <h2>{fault.name}</h2>
        {fault.summary && <p className="summary">{fault.summary}</p>}
        <div className="detail-actions">
          <button className="btn primary" onClick={onCopy}>
            复制练习计划
          </button>
          {(fault.techNames ?? []).map((t) => (
            <span className="pill accent" key={t} style={{ alignSelf: 'center' }}>
              {t}
            </span>
          ))}
        </div>
      </header>

      <Section index={1} title="常见表现">
        <ul className="bullets">
          {fault.symptoms.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Section>

      <Section index={2} title="为什么会这样">
        <ul className="bullets">
          {fault.causes.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Section>

      <Section index={3} title="危害" hint="不改会怎样">
        <ul className="bullets">
          {fault.harms.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Section>

      <Section index={4} title="正确要领" hint="照这个做">
        <ul className="bullets">
          {fault.keyPoints.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Section>

      <Section index={5} title="纠正练习方法" hint="徒手 + 有球">
        <div className="practice-col">
          <h4>徒手练习（没球也能练）</h4>
          <PracticeList items={fault.practices.bare} />
          <h4>有球练习（上台练）</h4>
          <PracticeList items={fault.practices.ball} />
        </div>
      </Section>

      <Section index={6} title="练习注意事项">
        <ul className="bullets">
          {fault.practiceNotes.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Section>

      {fault.relatedFaults?.length > 0 && (
        <Section index={7} title="相关错误" hint="常常一起出现">
          <div className="related">
            {fault.relatedFaults.map((r) => (
              <a className="btn" key={r.id} href={`#/fault/${r.slug}`}>
                {r.name}
              </a>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
