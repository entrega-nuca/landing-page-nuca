import { getDefaultAdminHandler } from '../server/router.js';

export async function GET(request: Request): Promise<Response> {
  return getDefaultAdminHandler()(request);
}

export async function POST(request: Request): Promise<Response> {
  return getDefaultAdminHandler()(request);
}

export async function PUT(request: Request): Promise<Response> {
  return getDefaultAdminHandler()(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return getDefaultAdminHandler()(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return getDefaultAdminHandler()(request);
}
