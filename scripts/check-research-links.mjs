// Optional online check. Requests only the curated public URLs, never private intake.
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const data = await readFile(new URL('../js/researchData.js', import.meta.url), 'utf8');
const sources = runInNewContext(`${data}\nHEALTH_RESEARCH.sources`);
const queue = Object.entries(sources).filter(([id]) => !process.argv[2] || process.argv.slice(2).includes(id));
if (!queue.length) throw Error('No matching sources');
let failures = 0;
async function worker() {
  while (queue.length) {
    const [id, [, url]] = queue.shift();
    if (new URL(url).protocol !== 'https:') throw Error(id);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(18000) });
      const reader = res.body?.getReader();
      let head = '';
      const decoder = new TextDecoder();
      while (reader && head.length < 65536 && !head.includes('</title>')) {
        const { value, done } = await reader.read();
        if (done) break;
        head += decoder.decode(value, {stream:true});
      }
      await reader?.cancel();
      const title = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g,' ').slice(0,105) || '';
      if (!res.ok || /not found|just a moment|access denied/i.test(title)) failures++;
      console.log(id, res.status, title, res.redirected ? res.url : '');
    } catch (e) {
      failures++;
      console.error(id, e.cause?.code || e.message);
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
if (failures) { console.error(`${failures} links require review`); process.exitCode = 1; }
