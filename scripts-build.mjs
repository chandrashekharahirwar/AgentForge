import {copyFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
  await copyFile(require.resolve('pdfjs-dist/build/'+name),'dist/'+name);
}
await copyFile(require.resolve('pdfjs-dist/LICENSE'),'dist/pdfjs-LICENSE.txt');
