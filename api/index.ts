import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createServerlessHandler } from '../dist/bootstrap';

let handler: Awaited<ReturnType<typeof createServerlessHandler>> | undefined;

export default async function vercelHandler(req: VercelRequest, res: VercelResponse) {
  if (!handler) {
    handler = await createServerlessHandler();
  }
  return handler(req, res, () => undefined);
}
