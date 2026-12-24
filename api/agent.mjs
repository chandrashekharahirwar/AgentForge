import {AgentError,runOnline,validateInput} from '../lib/online.mjs';

const limits = new Map();
let active = 0;
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const fail = (error,status) => Response.json({error},{status,headers});

// Per-instance guard for this public trial. This is not a distributed quota.
function admit(ip) {
  const now = Date.now();
  for (const [key,entry] of limits) if (entry.until <= now) limits.delete(key);
  if (active >= 6 || limits.size >= 2000) return false;
  const slot = limits.get(ip) || {count:0,until:now+60000};
  limits.set(ip,slot);
  return ++slot.count <= 10;
}
export async function POST(request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin || request.headers.get('sec-fetch-site') === 'cross-site') {
    return fail('Use the AgentForge website to run an agent.',403);
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return fail('Send JSON.',415);
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0] || 'unknown';
  if (!admit(ip)) return fail('Please wait a minute before sending another request.',429);
  if (Number(request.headers.get('content-length')) > 120000) return fail('Request too large.',413);
  let input;
  try {
    const raw = await request.text();
    if (raw.length > 120000) return fail('Request too large.',413);
    input = JSON.parse(raw);
    validateInput(input);
  } catch (e) {return fail(e instanceof AgentError ? e.message : 'Invalid request.',400);}
  const token = process.env.VERCEL_OIDC_TOKEN || request.headers.get('x-vercel-oidc-token');
  if (!token) return fail('Vercel project authentication is unavailable.',503);
  const abort = new AbortController(), encoder = new TextEncoder();
  const signal = AbortSignal.any([abort.signal,request.signal,AbortSignal.timeout(90000)]);
  active++;
  const stream = new ReadableStream({
    async start(controller) {
      const send = event => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event)+'\n'));
      };
      try {
        await runOnline(input,{signal,token,emit:send});
      } catch (e) {
        if (!abort.signal.aborted && !request.signal.aborted) {
          const message = signal.aborted ? 'Online request timed out.' : e instanceof AgentError ? e.message : 'Could not reach online AI. Please retry.';
          console.error('Hosted agent:', e instanceof AgentError ? e.status : 'network',message);
          send({error:message});
        }
      } finally {
        active--;
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel(){abort.abort();}
  });
  return new Response(stream,{headers:{...headers,'Content-Type':'application/x-ndjson; charset=utf-8'}});
}
