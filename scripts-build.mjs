import {copyFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
  await copyFile(require.resolve('pdfjs-dist/build/'+name),'dist/'+name);
}
await copyFile(require.resolve('pdfjs-dist/LICENSE'),'dist/pdfjs-LICENSE.txt');
const webauthn=new URL('./node_modules/@simplewebauthn/browser/',import.meta.url);
await copyFile(new URL('dist/bundle/index.umd.min.js',webauthn),'dist/passkeys.js');
await copyFile(new URL('LICENSE.md',webauthn),'dist/passkeys-LICENSE.txt');
