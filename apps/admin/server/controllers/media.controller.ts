import { badRequest } from '../http/errors.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import type { AuthService } from '../services/auth.service.js';
import type { MediaService } from '../services/media.service.js';
import { jsonSuccess } from '../views/json.view.js';

export interface MediaControllerDeps {
  authService: AuthService;
  mediaService: MediaService;
  allowedOrigin: string;
}

export class MediaController {
  private readonly authService: AuthService;
  private readonly mediaService: MediaService;
  private readonly allowedOrigin: string;

  constructor(deps: MediaControllerDeps) {
    this.authService = deps.authService;
    this.mediaService = deps.mediaService;
    this.allowedOrigin = deps.allowedOrigin;
  }

  async upload(request: Request): Promise<Response> {
    const auth = await requireAuth(request, this.authService);
    requireCsrf(request, auth, this.allowedOrigin);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw badRequest('Envie os dados em formato multipart/form-data.');
    }

    const fileEntry = formData.get('file');
    const folderEntry = formData.get('folder');

    if (!(fileEntry instanceof File)) {
      throw badRequest('Arquivo de imagem (campo "file") é obrigatório.');
    }

    if (typeof folderEntry !== 'string' || !folderEntry.trim()) {
      throw badRequest('Pasta de destino (campo "folder") é obrigatória.');
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await this.mediaService.uploadLogo({
      buffer,
      folder: folderEntry.trim(),
      originalName: fileEntry.name || 'logo',
      userId: auth.user.id,
      ipAddress: auth.ipAddress,
    });

    return jsonSuccess(result, { status: 201 });
  }
}
