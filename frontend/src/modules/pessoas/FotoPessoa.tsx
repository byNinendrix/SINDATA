import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import api from '../../services/api';

export function FotoPessoa({ cpf, temFoto }: { cpf: string; temFoto: boolean }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    setUrl(null);
    if (!temFoto) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    api.post<Blob>('/pessoas/foto', { cpf }, { responseType: 'blob', signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(response.data);
        setUrl(objectUrl);
      })
      .catch(() => { /* The neutral placeholder remains visible on errors. */ });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [cpf, temFoto]);

  return <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-slate-400 sm:h-32 sm:w-32">
    {url ? <img src={url} alt="Foto da pessoa" className="h-full w-full object-cover" onError={() => setUrl(null)} /> : <UserRound size={48} aria-label="Foto indisponível" role="img" />}
  </div>;
}
