import sharp from 'sharp';
import { badRequest, payloadTooLarge, unsupportedMediaType } from '../http/errors.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type { MediaRepository } from '../repositories/media.repository.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_MEDIA_FOLDERS = ['universities', 'partners'] as const;

export type MediaFolder = (typeof ALLOWED_MEDIA_FOLDERS)[number];
export type DetectedImageFormat = 'png' | 'jpeg' | 'webp';

export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

function sanitizeBaseName(originalName: string): string {
  const withoutExt = originalName.replace(/\.[^.]+$/, '').toLowerCase();
  const normalized = withoutExt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return normalized || 'logo';
}

export function isAllowedFolder(folder: string): folder is MediaFolder {
  return (ALLOWED_MEDIA_FOLDERS as readonly string[]).includes(folder);
}

export interface MediaServiceDeps {
  mediaRepo: MediaRepository;
  auditRepo: AuditRepository;
}

export class MediaService {
  private readonly mediaRepo: MediaRepository;
  private readonly auditRepo: AuditRepository;

  constructor(deps: MediaServiceDeps) {
    this.mediaRepo = deps.mediaRepo;
    this.auditRepo = deps.auditRepo;
  }

  async uploadLogo(input: {
    buffer: Buffer;
    folder: string;
    originalName: string;
    userId: string;
    ipAddress: string;
  }): Promise<{ url: string; pathname: string; sizeBytes: number; contentType: 'image/webp' }> {
    if (!isAllowedFolder(input.folder)) {
      throw badRequest('Pasta de destino inválida. Use universities ou partners.');
    }

    if (input.buffer.length === 0) {
      throw badRequest('O arquivo enviado está vazio.');
    }

    if (input.buffer.length > MAX_IMAGE_BYTES) {
      throw payloadTooLarge('A imagem deve ter no máximo 2 MB.');
    }

    const format = detectImageFormat(input.buffer);
    if (!format) {
      throw unsupportedMediaType(
        'Formato não suportado. Envie apenas imagens PNG, JPEG ou WebP válidas.',
      );
    }

    let webpBuffer: Buffer;
    try {
      webpBuffer = await sharp(input.buffer)
        .rotate()
        .resize({
          width: 1024,
          height: 1024,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      throw unsupportedMediaType('Não foi possível processar a imagem enviada.');
    }

    const baseName = sanitizeBaseName(input.originalName);
    const targetPath = `${input.folder}/${baseName}.webp`;
    const uploaded = await this.mediaRepo.uploadWebp(targetPath, webpBuffer);

    await this.auditRepo.record({
      userId: input.userId,
      action: 'CREATE',
      entity: 'media',
      entityId: uploaded.pathname,
      afterData: {
        folder: input.folder,
        sourceFormat: format,
        url: uploaded.url,
        sizeBytes: webpBuffer.length,
      },
      ipAddress: input.ipAddress,
    });

    return {
      url: uploaded.url,
      pathname: uploaded.pathname,
      sizeBytes: webpBuffer.length,
      contentType: 'image/webp',
    };
  }

  async deleteLogoIfBlob(url: string): Promise<void> {
    try {
      const parsed = new URL(url);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname.endsWith('.public.blob.vercel-storage.com')
      ) {
        await this.mediaRepo.deleteByUrl(url);
      }
    } catch {
      // Ignora URLs locais (/media/...) ou inválidas
    }
  }
}
