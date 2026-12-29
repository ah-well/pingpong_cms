import type { Category, Symptom } from '../types';

interface Props {
  techs: Category[];
  symptoms: Symptom[];
  activeKey: string;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ techs, symptoms, activeKey, open, onClose }: Props) {
  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <a className="brand" href="#/" onClick={onClose}>
        <span className="brand-ball" />
        <span className="brand-text">
          <h1>好逑</h1>
          <span className="brand-slogan">喂，好球！</span>
          <span className="brand-cat">业余乒乓动作纠错手册</span>
        </span>
      </a>

      <div className="nav-group">
        <p>开始</p>
        <a className={`nav-item${activeKey === 'home' ? ' active' : ''}`} href="#/" onClick={onClose}>
          全部错误动作
        </a>
        <a className={`nav-item${activeKey === 'check' ? ' active' : ''}`} href="#/check" onClick={onClose}>
          快速自查
        </a>
        <a className={`nav-item${activeKey === 'search' ? ' active' : ''}`} href="#/search" onClick={onClose}>
          搜索
        </a>
      </div>

      <div className="nav-group">
        <p>按技术分类</p>
        {techs.map((t) => (
          <a
            key={t.id}
            className={`nav-item${activeKey === `tech:${t.slug}` ? ' active' : ''}`}
            href={`#/tech/${t.slug}`}
            onClick={onClose}
          >
            <span>{t.name}</span>
            {typeof t.faultCount === 'number' && <span className="count">{t.faultCount}</span>}
          </a>
        ))}
      </div>

      <div className="nav-group">
        <p>按症状分类</p>
        <p className="nav-note">带「核心」的，是球友最常见、也最该先处理的症状。</p>
        {symptoms.map((s) => (
          <a
            key={s.id}
            className={`nav-item${activeKey === `sym:${s.id}` ? ' active' : ''}`}
            href={`#/sym/${s.id}`}
            onClick={onClose}
          >
            <span>{s.name}</span>
            {s.isCore && (
              <span className="count" title="最常见、也最该优先处理的症状">
                核心
              </span>
            )}
          </a>
        ))}
      </div>

      <div className="sidebar-foot">
        <div className="foot-brand">好逑</div>
        业余乒乓动作纠错手册 · 别急着全改，先挑一条最像你的，练顺了再看下一条。
      </div>
    </aside>
  );
}
