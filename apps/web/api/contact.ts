import { getDefaultContactHandler } from '../server/contactHandler.js';

export async function POST(request: Request): Promise<Response> {
  return getDefaultContactHandler()(request);
}
