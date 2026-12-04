import { del, put } from '@vercel/blob';
import { AppError } from '../http/errors.js';
import { getServerEnv } from './env.js';

function getBlobToken(): string {
  const token = getServerEnv().BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new AppError(
      503,
      'BLOB_NOT_CONFIGURED',
      'Armazenamento de mídia (Vercel Blob) não está configurado neste ambiente.',
    );
  }
  return token;
}

export async function putPublicWebpBlob(
  pathname: string,
  buffer: Buffer,
): Promise<{ url: string; pathname: string }> {
  const result = await put(pathname, buffer, {
    access: 'public',
    contentType: 'image/webp',
    addRandomSuffix: true,
    token: getBlobToken(),
  });
  return { url: result.url, pathname: result.pathname };
}

export async function deleteBlobByUrl(url: string): Promise<void> {
  await del(url, { token: getBlobToken() });
}
