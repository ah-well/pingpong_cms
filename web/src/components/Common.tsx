import { useEffect, useRef } from 'react';
import type { FaultLite } from '../types';
import { shortSummary } from '../lib/format';
import { mountRacket3D, type Racket3DHandle } from '../lib/racket3d';

/**
 * 加载态：three.js 3D 乒乓球拍颠球。
 * three 通过动态 import 单独分包；WebGL 不可用或初始化失败时回退到内联 SVG 加载动画。
 */
export function Loading({ text = '加载中…' }: { text?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let handle: Racket3DHandle | null = null;

    mountRacket3D(host)
      .then((h) => {
        if (cancelled) {
          h.dispose();
          return;
        }
        handle = h;
      })
      .catch(() => {
        // WebGL 不可用或初始化失败：只保留文字提示
      });

    return () => {
      cancelled = true;
      handle?.dispose();
    };
  }, []);

  return (
    <div className="loading" role="status" aria-live="polite">
      <div className="pp3d" aria-hidden="true" ref={hostRef} />
      <span className="loading-text">{text}</span>
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="err">接口请求失败：{message}</div>;
}

/** 轻量提示：用于前端校验、操作引导等非接口类提示，不带「接口请求失败」前缀 */
export function Notice({ text }: { text: string }) {
  return <div className="notice">{text}</div>;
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
