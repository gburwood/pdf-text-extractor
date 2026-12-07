import test from 'node:test';
import assert from 'node:assert/strict';
import {readPageGeometry,readDocumentGeometry,logicalPage} from '../src/geometry.mjs';
const item=(str,transform,width=5)=>({str,transform,width,height:10,fontName:'f'});
const page=(items,rotate=0,view=[10,20,110,220])=>({pageNumber:1,view,rotate,userUnit:1,getViewport:()=>rotate===90?{rotation:90,width:200,height:100,transform:[0,1,1,0,-20,-10]}:{rotation:0,width:100,height:200,transform:[1,0,0,-1,-10,220]},getTextContent:async()=>({items,styles:{f:{ascent:.8,descent:-.2}}})});
test('crop offset, rotation, original matrix and font size',async()=>{
 const g=await readPageGeometry(page([item('v',[0,10,-10,0,30,40])],90));
 const f=g.fragments[0];assert.deepEqual(f.transform,[0,10,-10,0,30,40]);assert.equal(f.rawAngle,90);assert.equal(f.fontSize,10);assert.deepEqual(f.displayOrigin,[20,20]);assert.equal(f.displayAngle,0);assert.deepEqual(logicalPage(g,{mode:'reading',angle:90}).row[0].column[0].xpos,20);
});
test('all cardinal reading angles, row grouping, provenance and whitespace',async()=>{
 for(const [a,b,angle] of [[10,0,0],[0,10,90],[-10,0,180],[0,-10,-90]]){
  const g=await readPageGeometry(page([item('A',[a,b,-b,a,50,80]),item('B',[a,b,-b,a,50+a,80+b]),item(' ',[a,b,-b,a,50-b/10,80+a/10])]));
  const p=logicalPage(g,{mode:'reading',angle,angleTolerance:1,rowTolerance:.01,whitespace:'ignore'});
  assert.equal(p.row.length,1);assert.deepEqual(p.row[0].column.map(f=>f.text),['A','B']);assert.equal(g.fragments.length,3);assert.equal(p.row[0].column[0].fragmentId,'1:0');
 }
});
test('mixed orientation filter and blank pages',async()=>{
 const g=await readPageGeometry(page([item('A',[10,0,0,10,50,80]),item('B',[0,10,-10,0,50,80])]));
 assert.deepEqual(logicalPage(g,{mode:'reading',angle:90,angleTolerance:1}).row.flatMap(r=>r.column.map(c=>c.text)),['B']);
 assert.equal((await readDocumentGeometry({numPages:1,getPage:async()=>page([])}))[0].fragments.length,0);
 assert.throws(()=>logicalPage(g,{rowTolerance:-1}),/Invalid/);
});
