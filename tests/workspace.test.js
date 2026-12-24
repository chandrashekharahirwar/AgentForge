import test from 'node:test';
import assert from 'node:assert/strict';
import {template} from '../dist/engine.js';
import {BOOK_KEY,loadBook,revise,commitBook,activeItem,activity} from '../dist/workspace.js';
import {samplePDF,extractPages,indexPages,retrieve,documentRequest,localExcerpt} from '../dist/documents.js';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
function init(){return loadBook(null,template('team'),'assistant',()=> 'one',100)}
test('migrates legacy workflow, independently duplicates and updates it',()=>{
 const original=init();
 const duplicate=revise(original,{type:'duplicate'},()=>'two',200);
 assert.equal(duplicate.items.length,2);
 assert.equal(activeItem(duplicate).graph.name,'Research team copy');
 const changed=revise(duplicate,{type:'edit',graph:template('research')});
 assert.equal(activeItem(changed).graph.name,'Web research');
 assert.equal(activeItem(revise(changed,{type:'switch',id:'one'})).graph.name,'Research team');
 assert.equal(original.items.length,1);
});
test('a new workflow preserves the previous one and can be reopened',()=>{
 const next=revise(init(),{type:'create',graph:template('blank')},()=>'two');
 const loaded=loadBook(JSON.parse(JSON.stringify(next)));
 assert.equal(loaded.active,'two');assert.equal(loaded.items.length,2);
 const removed=revise(loaded,{type:'delete',id:'two'});
 assert.equal(removed.active,'one');assert.equal(activeItem(removed).graph.name,'Research team');
 assert.equal(activeItem(revise(removed,{type:'delete'},()=>'three')).graph.nodes.length,0);
});
test('invalid stored graphs are skipped and invalid updates do not corrupt the good state',()=>{
 const original=init();const list=loadBook({items:[{id:'bad',graph:{}},...original.items],active:'bad'});
 assert.equal(list.active,'one');
 assert.throws(()=>revise(original,{type:'edit',graph:{}}),/Invalid/);
});
test('fails safely on cross-tab changes and quota errors',()=>{
 const book=init();const store=new Map();
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const updated=commitBook(storage,book,{type:'edit',graph:template('api')});
 assert.throws(()=>commitBook(storage,book,{type:'delete'}),/Another tab/);
 assert.throws(()=>commitBook({...storage,setItem:()=>{throw Error('Full')}},updated,{type:'delete'}),/Full/);
 assert.equal(activeItem(JSON.parse(store.get(BOOK_KEY))).graph.name,'API explorer');
});
test('run statistics respect legacy records without durations',()=>{
 assert.equal(activity([]).average,null);
 assert.deepEqual(activity([{status:'Completed',events:[{tool:{status:'success'}}]},{status:'Failed',duration:345}]),{total:2,completed:1,success:50,average:345,calls:1});
});
test('page-aware search scores matches, reports no matches and uses multiple pages for summaries',()=>{
 const idx=indexPages([{page:1,text:'This garden needs water.'},{page:2,text:'Pilot launch and pilot budget for solar cells.'}]);
 assert.equal(retrieve(idx,'Pilot budget?')[0].page,2);
 assert.deepEqual(retrieve(idx,'telescope'),[]);
 assert.equal(retrieve(idx,'Summarize the document').length,2);
 assert.match(localExcerpt('telescope',[]),/No matching/);
});
test('retrieval supports non-Latin terms and overlapping chunks',()=>{
 const idx=indexPages([{page:7,text:'Study '.repeat(139)+'परीक्षा timetable. '+'Terms '.repeat(25)}]);
 assert.equal(retrieve(idx,'परीक्षा')[0].page,7);
 assert.equal(idx.parts.length,2);
});
test('model only sees selected passages with tools disabled',()=>{
 const idx=indexPages([{page:1,text:'Private sentence'},{page:2,text:'Fuel budget.'}]);
 const req=documentRequest('budget',retrieve(idx,'budget'));
 assert.equal(req.tools,'off');assert.doesNotMatch(req.prompt,/Private/);
 assert.equal(JSON.parse(req.prompt).excerpts[0].page,2);
 assert.throws(()=>documentRequest('budget',[]),/No relevant/);
});
test('PDF reader rejects oversized and scanned documents and releases the parser',async()=>{
 let closed=0;
 const fake={getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[]}),cleanup(){}})}),async destroy(){closed++}})};
 await assert.rejects(extractPages(new Uint8Array(1),fake),/OCR/);assert.equal(closed,1);
 await assert.rejects(extractPages({byteLength:13*1024*1024},fake),/12 MB/);
});
test('PDF.js parses and retrieves from an actual three-page PDF',async()=>{
 const pdf=await import(pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')));
 const pages=await extractPages(samplePDF(),pdf);
 assert.equal(pages.length,3);
 const q='What is the pilot budget?',results=retrieve(indexPages(pages),q);
 assert.equal(results[0].page,2);
 assert.match(localExcerpt(q,results),/18,000.*\[p\. 2\]/);
});
