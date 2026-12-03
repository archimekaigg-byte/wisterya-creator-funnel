import { createHash, randomUUID, randomBytes } from 'node:crypto';
import site from '../config/site.config.json' with { type: 'json' };

export { site, randomUUID };
const ephemeralSalt = randomBytes(32).toString('hex');
const minuteCounters = new Map();

export function getIP(req) {
  // Vercel and proxy headers are trusted only when deployed behind the hosting provider.
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 90);
}
export function ipHash(req) {
  const salt = process.env.EVENT_IP_SALT || ephemeralSalt;
  const ip = getIP(req);
  return ip ? createHash('sha256').update(`${salt}:${ip}`).digest('hex') : null;
}
export function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Some direct form submissions omit Origin.
  try {
    const parsed = new URL(origin);
    const host = String(req.headers.host || '').toLowerCase();
    return parsed.protocol === 'https:' && parsed.host.toLowerCase() === host || (process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:' && parsed.host.toLowerCase() === host);
  } catch { return false; }
}
export async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const response = await fetch(url, {
    method:'POST', headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
    body:JSON.stringify(command),signal:AbortSignal.timeout(2500)
  });
  if (!response.ok) throw Error('Event store request failed');
  const result = await response.json();
  if (result.error) throw Error('Event store operation failed');
  return result.result;
}
export async function rateLimit(req, count = 20) {
  const key = ipHash(req) || 'unknown';
  const currentMinute = Math.floor(Date.now() / 60000);
  const scoped = `rl:${currentMinute}:${key}`;
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const hit = Number(await redis(['INCR',scoped]));
    if (hit === 1) await redis(['EXPIRE',scoped,75]);
    return hit <= count;
  }
  // Best-effort fallback across a warm function process; configure Redis for a global limit.
  if (minuteCounters.size > 5000) minuteCounters.clear();
  const hit = (minuteCounters.get(scoped) || 0) + 1;
  minuteCounters.set(scoped,hit);
  return hit <= count;
}
export async function recordEvent(req, event, extra={}) {
  const record = {
    event,
    at:new Date().toISOString(),
    country:String(req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || '').slice(0,2) || null,
    referrer:String(req.headers.referer || req.headers.referrer || '').slice(0,350) || null,
    user_agent:String(req.headers['user-agent'] || '').slice(0,400) || null,
    ip_hash:ipHash(req),
    ...extra
  };
  console.info(JSON.stringify({source:'creator-funnel',...record}));
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const key = `events:${new Date().toISOString().slice(0,10)}`;
    try {
      await redis(['LPUSH',key,JSON.stringify(record)]);
      await redis(['EXPIRE',key,60*60*24*30]);
    } catch (err) { console.error('Event persistence failed:',err.message); }
  }
}
export function sendError(res,status,message) {
  res.status(status).setHeader('Content-Type','text/plain; charset=utf-8').setHeader('Cache-Control','no-store').send(message);
}
