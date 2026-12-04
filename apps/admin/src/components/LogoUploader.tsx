import { useId, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { ApiClientError, uploadLogoFile } from '../lib/api';

interface LogoUploaderProps {
  folder: 'universities' | 'partners';
  value: string;
  onChange: (url: string) => void;
}

const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function LogoUploader({ folder, value, onChange }: LogoUploaderProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metaText, setMetaText] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setMetaText(null);

    if (!ALLOWED_MIME.has(file.type)) {
      setError('Envie apenas arquivos PNG, JPEG ou WebP.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('A imagem excede o limite de 2 MB.');
      return;
    }

    setUploading(true);
    try {
      const result = await uploadLogoFile(file, folder);
      onChange(result.url);
      setMetaText(`Convertido para WebP (${Math.round(result.sizeBytes / 1024)} KB)`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Erro ao enviar imagem.');
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700">
        Logotipo (PNG, JPG ou WebP — máx. 2 MB)
      </label>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
          {value ? (
            <img src={value} alt="Prévia do logo" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-xs text-slate-400">Sem imagem</span>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-nuca-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-nuca-primary-dark"
            >
              {uploading ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
              {uploading ? 'Otimizando para WebP...' : 'Enviar nova imagem'}
            </label>
            <input
              id={inputId}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              onChange={handleFileChange}
              className="sr-only"
            />
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://... ou /media/..."
            required
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-nuca-primary focus:ring-2 focus:ring-nuca-primary/20"
          />

          {metaText && <p className="text-xs font-medium text-emerald-700">{metaText}</p>}
          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
