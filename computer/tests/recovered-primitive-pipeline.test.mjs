import test from 'node:test';
import assert from 'node:assert/strict';
import { ComputerRuntime } from '../ComputerRuntime.mjs';
import { ConversationExecution } from '../services/conversation-execution.mjs';
import { PhaseSpaceEngine } from '../engines/unified-execution-spine/src/pure-synthia/engine/v2/phase_space_engine.js';

test('recovered original reducer, compiler, Klein route and observer perspective on live spine',async()=>{
  const computer=await new ComputerRuntime().boot(),c=new ConversationExecution(computer);
  for(const [name,type,content,path] of [['a.js','javascript','console.log(6*7)','direct-probe-complete'],['a.py','python','print(6 * 7)','state-space-runtime-synthesis']]){
    const first=await c.executeArtifact({name,type,content});
    assert.equal(first.ok,true);assert.deepEqual(first.stdout,['42']);assert.equal(first.path,path);
    assert.equal(first.stages.length,11);assert.ok(first.stages.every(s=>s.ok));
    assert.equal(first.primitive.ok,true);assert.ok(first.primitive.primitiveCount>0);
    assert.equal(Object.keys(first.primitive.fieldCounts).length,5);
    assert.ok(first.primitive.selectedKleinTools.includes('autoling'));
    assert.ok(first.primitive.learned.autolingLearned);
    assert.equal(first.perspective.observer,first.address.dimension);
    assert.equal(first.perspective.readings.length,5);
    const repeated=await c.executeArtifact({name,type,content});
    assert.equal(repeated.ok,true);assert.equal(repeated.primitive.reusedCompiledForm,true);
    assert.deepEqual(repeated.stdout,['42']);
  }
});

test('original graph VM runs a matrix in the bounded guest via registered runtime; ordinary JSON stays native',async()=>{
  const computer=await new ComputerRuntime().boot(),c=new ConversationExecution(computer);
  const program={schema:'synthia.primitive-program.v1',nodes:[{id:'a',op:'const',value:[[1,2],[3,4]]},{id:'b',op:'const',value:[[5,6],[7,8]]},{id:'p',op:'matmul',inputs:['a','b']},{id:'r',op:'relu',inputs:['p']}],outputs:['r']};
  const res=await c.executeArtifact({name:'matrix.primitive.json',type:'json',content:JSON.stringify(program)});
  assert.equal(res.ok,true);assert.equal(res.path,'registered-runtime');assert.equal(res.result.result.engine,'synthia-primitive-vm');
  assert.deepEqual(res.result.result.returnValue.r,[[19,22],[43,50]]);
  assert.equal(res.result.result.guestEngine,'onboard-quickjs-execution-spine');
  assert.ok(res.primitive.ok);assert.equal(res.stages.length,11);
  const plain=await c.executeArtifact({name:'plain.json',type:'json',content:'{"answer":42}'});
  assert.equal(plain.ok,true);assert.equal(plain.path,'direct-probe-complete');
  const bad=await c.executeArtifact({name:'bad.primitive.json',type:'json',content:JSON.stringify({...program,nodes:[{op:'host-access'}]})});
  assert.equal(bad.ok,false);assert.match(bad.result.result.error,/unsupported primitive operator/);
});

test('preserved PhaseSpaceEngine can project the same completed trace without re-composition',()=>{
  const engine=new PhaseSpaceEngine({seed:42});
  const result=engine.compose({vector:[1,0,1,0,1,0]});
  assert.equal(result.complete,true);assert.equal(result.trace.length,5);
  const tick=engine.tick;
  const chronological=engine.project(result.trace,'chronological');
  const structural=engine.project(result.trace,'structural');
  assert.equal(engine.tick,tick);
  assert.deepEqual(chronological.First.output,structural.Foundation.output);
  assert.equal(Object.keys(structural).length,5);
});
