import { createHash, timingSafeEqual } from 'node:crypto';
import { get, list, put } from '@vercel/blob';
import { products } from '../src/catalog.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);
const pathFor = (day, type, id = '') => `activity/${day}/${type}/${id}`;
const digest = value => createHash('sha256').update(value).digest();

function authorized(req) {
  const secret = process.env.PRUDENT_ADMIN_PASSWORD;
  const header = req.headers.authorization;
  return !!secret && typeof header === 'string' && header.startsWith('Bearer ') &&
    timingSafeEqual(digest(header.slice(7)), digest(secret));
}

async function write(path, record) {
  try {
    await put(path, JSON.stringify(record), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: false,
    });
  } catch (error) {
    if (!await read(path)) throw error;
  }
}

async function read(path) {
  const result = await get(path, { access: 'private', useCache: false });
  return result?.statusCode === 200 ? new Response(result.stream).json() : null;
}

async function getFiles(prefix) {
  const files = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor });
    files.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return files;
}

function orderLines(lines) {
  if (!Array.isArray(lines) || !lines.length || lines.length > products.length) return null;
  const seen = new Set();
  const result = [];
  for (const line of lines) {
    const product = products.find(item => item.id === line?.productId);
    const quantity = line?.quantity;
    if (!product || seen.has(product.id) || !Number.isSafeInteger(quantity) || quantity < 1 ||
        quantity > Math.floor(Number.MAX_SAFE_INTEGER / (products.length * product.price))) return null;
    seen.add(product.id);
    result.push({
      product: product.name, pack: product.pack, quantity,
      unitPrice: product.price, total: product.price * quantity,
    });
  }
  return result;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body ?? {};
  const day = req.query?.day ?? body.day ?? today();
  const publicEvent = req.method === 'POST' && ['visit', 'order'].includes(body.type);
  if (!publicEvent && !authorized(req)) return res.status(401).json({ error: 'Enter your dashboard password.' });
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  if (typeof day !== 'string' || !dayPattern.test(day)) return res.status(400).json({ error: 'Choose a date.' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'Tracking storage is unavailable.' });

  try {
    if (req.method === 'GET') {
      const [visits, orders, confirmations] = await Promise.all(
        ['visit', 'order', 'confirmation'].map(type => getFiles(pathFor(day, type)))
      );
      const confirmed = new Set(confirmations.map(file => file.pathname.split('/').pop()));
      const entries = [];
      for (let start = 0; start < orders.length; start += 20) {
        const batch = await Promise.all(orders.slice(start, start + 20).map(file => read(file.pathname)));
        entries.push(...batch.filter(Boolean));
      }
      return res.json({
        visits: visits.length,
        orders: entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(entry => ({ ...entry, confirmed: confirmed.has(entry.id) })),
      });
    }

    if (typeof body.id !== 'string' || !uuid.test(body.id)) return res.status(400).end();
    if (publicEvent && req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).end();
    if (body.type === 'visit') {
      await write(pathFor(today(), 'visit', body.id), {});
    } else if (body.type === 'order') {
      const lines = orderLines(body.lines);
      if (!lines || !['WhatsApp', 'Email'].includes(body.channel)) return res.status(400).end();
      await write(pathFor(today(), 'order', body.id), {
        id: body.id, channel: body.channel, createdAt: new Date().toISOString(), lines,
        total: lines.reduce((sum, line) => sum + line.total, 0),
      });
    } else if (body.type === 'confirm') {
      if (!await read(pathFor(day, 'order', body.id))) return res.status(404).json({ error: 'Enquiry not found.' });
      await write(pathFor(day, 'confirmation', body.id), {});
    } else {
      return res.status(400).end();
    }
    return res.status(204).end();
  } catch (error) {
    console.error('Activity storage operation failed', error.name);
    return res.status(503).json({ error: 'Tracking storage is unavailable. Try again shortly.' });
  }
}
