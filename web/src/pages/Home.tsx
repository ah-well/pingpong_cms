import { useEffect, useState } from 'react';
import { api } from '../api';
import type { FaultLite } from '../types';
import { ErrorBox, FaultGrid, Loading } from '../components/Common';

export default function HomePage() {
  const [faults, setFaults] = useState<FaultLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .faults()
      .then(setFaults)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="page-title">好逑</h2>
      <p className="page-slogan">喂，好球！</p>
      <p className="page-sub">
        业余乒乓动作纠错手册。业余球友最常见的 8 个错误动作，逐条讲清「长什么样、为什么、怎么改」。不知道自己错在哪，可以先用快速自查。
      </p>

      <div className="card sec" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 260px' }}>
          <strong style={{ fontSize: 15 }}>不知道问题在哪？</strong>
          <p style={{ margin: '4px 0 0', color: 'var(--text-soft)', fontSize: 13.5 }}>
            勾选你打球时出现的情况，我们帮你挑出最该先练的那 1-3 条。
          </p>
        </div>
        <a className="btn primary" href="#/check">
          开始快速自查 →
        </a>
      </div>

      {loading && <Loading />}
      {error && <ErrorBox message={error} />}
      {!loading && !error && <FaultGrid faults={faults} />}
    </div>
  );
}
