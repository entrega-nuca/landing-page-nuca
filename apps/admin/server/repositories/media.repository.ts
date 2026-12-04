import { deleteBlobByUrl, putPublicWebpBlob } from '../config/blob.js';

export interface MediaRepository {
  uploadWebp(pathname: string, buffer: Buffer): Promise<{ url: string; pathname: string }>;
  deleteByUrl(url: string): Promise<void>;
}

export class VercelBlobMediaRepository implements MediaRepository {
  async uploadWebp(pathname: string, buffer: Buffer): Promise<{ url: string; pathname: string }> {
    return putPublicWebpBlob(pathname, buffer);
  }

  async deleteByUrl(url: string): Promise<void> {
    await deleteBlobByUrl(url);
  }
}
