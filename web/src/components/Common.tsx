import type { FaultLite } from '../types';
import { shortSummary } from '../lib/format';

export function Loading({ text = '加载中…' }: { text?: string }) {
  return <div className="loading">{text}</div>;
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="err">接口请求失败：{message}</div>;
}

export function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}

export function FaultCard({ fault }: { fault: FaultLite }) {
  return (
    <a className="card fault-card" href={`#/fault/${fault.slug}`}>
      <h3>{fault.name}</h3>
      <p>{shortSummary(fault.summary, 46)}</p>
      <div className="meta">
        {(fault.techNames ?? []).map((t) => (
          <span className="pill" key={t}>
            {t}
          </span>
        ))}
        {fault.practices?.all?.length ? (
          <span className="pill accent">练习 {fault.practices.all.length} 项</span>
        ) : null}
      </div>
    </a>
  );
}

export function FaultGrid({ faults }: { faults: FaultLite[] }) {
  if (!faults.length) return <Empty text="这里还没有内容" />;
  return (
    <div className="fault-grid">
      {faults.map((f) => (
        <FaultCard key={f.id} fault={f} />
      ))}
    </div>
  );
}

export function Section({
  index,
  title,
  hint,
  children,
}: {
  index: string | number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card sec">
      <h3 className="sec-title">
        <i>{index}</i>
        {title}
        {hint ? <small>{hint}</small> : null}
      </h3>
      {children}
    </section>
  );
}
