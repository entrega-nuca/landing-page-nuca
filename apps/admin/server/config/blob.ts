import { del, put } from '@vercel/blob';
import { getServerEnv } from './env.js';

function getBlobToken(): string {
  return getServerEnv().BLOB_READ_WRITE_TOKEN;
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
