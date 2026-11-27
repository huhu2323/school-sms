import { Hono } from 'hono';
import type { Env } from '../types/env';

const photos = new Hono<{ Bindings: Env }>();

photos.get('/*', async (c) => {
  const key = c.req.path.replace(/^\/api\/photos\//, '');
  const object = await c.env.PHOTOS.get(key);
  if (!object) {
    return c.notFound();
  }

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: object.httpEtag,
    },
  });
});

export default photos;
