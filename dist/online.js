/** Same-origin client for AgentForge's hosted endpoint. Never send user-defined endpoints or model IDs. */
export async function onlineAgent({prompt,system,temperature,tools,signal,onDelta,onTool},fetchImpl=fetch) {
  const response = await fetchImpl('/api/agent',{
    method:'POST', headers:{'Content-Type':'application/json'},redirect:'error',signal,
    body:JSON.stringify({prompt,system,temperature,tools:tools||'off'})
  });
  if (!response.ok) {
    let data;
    try {data=await response.json();} catch {}
    throw Error(data?.error || 'Online AI unavailable (HTTP '+response.status+').');
  }
  if (!response.body || !response.headers.get('content-type')?.includes('application/x-ndjson')) {
    throw Error('This host does not serve the AgentForge online API.');
  }
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer='',answer='',complete=false;
  try {
    while (!complete) {
      signal?.throwIfAborted();
      const {done,value} = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value,{stream:true});
      const lines=buffer.split('\n');
      buffer=lines.pop();
      if (done && buffer) lines.push(buffer);
      for (const line of lines) {
        if (!line.trim()) continue;
        const event=JSON.parse(line);
        if (event.error) throw Error(event.error);
        if (event.tool) onTool?.(event.tool);
        if (typeof event.delta==='string') {answer+=event.delta;onDelta?.(event.delta);}
        if (event.done) {complete=true;break;}
      }
      if (done) break;
    }
  } finally {await reader.cancel().catch(()=>{});}
  if (!complete || !answer.trim()) throw Error('No complete response received. Please retry.');
  return answer;
}
