import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Category, FaultLite } from '../types';
import { ErrorBox, FaultGrid, Loading } from '../components/Common';

export default function TechPage({ slug, techs }: { slug: string; techs: Category[] }) {
  const [faults, setFaults] = useState<FaultLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const tech = techs.find((t) => t.slug === slug);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .faults({ categorySlug: slug })
      .then(setFaults)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div>
      <div className="crumb">
        <a href="#/">全部错误动作</a> / 技术分类
      </div>
      <h2 className="page-title">{tech?.name ?? slug}</h2>
      <p className="page-sub">{tech?.description || '这个技术动作下常见的错误。'}</p>

      {loading && <Loading />}
      {error && <ErrorBox message={error} />}
      {!loading && !error && <FaultGrid faults={faults} />}
    </div>
  );
}
