import { readFile } from 'node:fs/promises';
import { AutomataIngestionExecutionKernel } from '../engines/recovered-primitive-bridge/src/automata/index.mjs';
import { KleinSituationRouter } from '../engines/recovered-primitive-bridge/src/klein/klein-situation-router.mjs';
import { DimensionPerspectiveRegistry } from '../engines/recovered-primitive-bridge/src/state-space/dimension-perspective-registry.mjs';

const DIMENSIONS=['Movement','Evolution','Being','Design','Space'];
const MAX_CACHE_BYTES=4*1024*1024;

// The historical kernel accepts a storage adapter. Bound its working memory;
// the existing Computer persists the result receipt, not duplicate source blobs.
class ResidentPrimitiveCache {
  constructor(){this.entries=new Map();this.bytes=0;this.scope='';}
  key(k){return k.startsWith('klein-route:')||k.startsWith('klein-learning:')?k:this.scope+':'+k;}
  async get(k){const key=this.key(k),entry=this.entries.get(key);if(!entry)return null;this.entries.delete(key);this.entries.set(key,entry);return structuredClone(entry.value);}
  async put(k,value){
    const key=this.key(k),size=Buffer.byteLength(JSON.stringify(value));
    const prev=this.entries.get(key);if(prev){this.bytes-=prev.size;this.entries.delete(key);}
    if(size>MAX_CACHE_BYTES)return false;
    while(this.entries.size>=64 || this.bytes+size>MAX_CACHE_BYTES){const oldest=this.entries.keys().next().value;if(oldest===undefined)break;this.bytes-=this.entries.get(oldest).size;this.entries.delete(oldest);}
    this.entries.set(key,{value:structuredClone(value),size});this.bytes+=size;return true;
  }
  async audit(){return {mode:'bounded-resident-memory',durable:false,bytes:this.bytes,entries:this.entries.size};}
}

// Use the original VM implementation, not a second table of operators.
// Only explicit primitive-program JSON selects the adapter. All graph work
// runs inside the previously verified time/memory-limited onboard guest.
const vmSourceUrl=new URL('../engines/recovered-primitive-bridge/src/automata/universal-primitive-execution-bridge.mjs',import.meta.url);
function primitiveAdapter(sandbox){
  return {
    id:'recovered-original-primitive-vm',
    kinds:['json'],
    canRun:({artifact})=>String(artifact.name??'').toLowerCase().endsWith('.primitive.json'),
    async execute({artifact}){
      try{
        const program=JSON.parse(artifact.content);
        if(program.schema!=='synthia.primitive-program.v1')throw new Error('Expected synthia.primitive-program.v1');
        const source=await readFile(vmSourceUrl,'utf8');
        // Original module is included byte-for-byte; only adapt ESM export
        // declarations for the guest's function-body loader.
        const guest=source.replace(/^export class /gm,'class ').replace(/^export default UniversalPrimitiveExecutionBridge;\s*$/m,'');
        const result=await sandbox.executeJavaScript(guest+'\nreturn await new PrimitiveExecutionVM({maxNodes:2048}).run(payload.program);',{payload:{program}});
        return {...result.returnValue,isolation:result.isolation,guestEngine:result.engine};
      }catch(error){return {ok:false,engine:'synthia-primitive-vm',error:String(error?.message??error),stdout:[]};}
    }
  };
}

export class RecoveredPrimitivePipeline {
  constructor({system,engine}){
    this.system=system;
    this.store=new ResidentPrimitiveCache();
    this.router=new KleinSituationRouter({engine,store:this.store});
    this.kernel=new AutomataIngestionExecutionKernel({store:this.store,kleinRouter:this.router});
    this.perspectives=new DimensionPerspectiveRegistry();
    system.registerRuntimeAdapter(primitiveAdapter(system.execution.sandbox));
    this.pending=Promise.resolve();
  }
  execute(artifact){
    const next=this.pending.then(()=>this.run(artifact));this.pending=next.catch(()=>{});return next;
  }
  async run(artifact){
    this.store.scope=JSON.stringify([artifact.name,artifact.type]);
    let prepared,preparationError;
    // The current Run endpoint accepts text. Do not activate the historical
    // archive inflater for uploaded binary files through this text endpoint.
    if(/\.(zip|jar|apk|aar|gz|tar)$/i.test(artifact.name)) preparationError='archive analysis needs bounded binary admission';
    else try{prepared=await this.kernel.prepare(artifact);}catch(error){preparationError=String(error?.message??error);}
    // Execute exactly once through the current authoritative, 11-stage spine.
    // The compiler plan is supplied as analysis, not as executable host code.
    const plan=prepared?.plan;
    const result=await this.system.executeArtifact(artifact,{analysis:plan?{kind:prepared.normalized.kind,primitiveCount:prepared.decomposition.primitiveCount,fieldCounts:plan.fieldCounts,unresolvedDependencies:plan.unresolvedDependencies}:null});
    let primitive={ok:false,error:preparationError??'not prepared'};
    if(prepared){
      try{
        const record=await this.kernel.finalize(prepared,{ok:result.ok,kind:prepared.normalized.kind,path:result.path,result:result.result,error:result.error});
        primitive={ok:true,fingerprint:record.fingerprint,kind:record.artifact.kind,primitiveCount:record.decomposition.primitiveCount,fieldCounts:record.fields.counts,fieldOrder:record.fields.order,dependencies:record.plan.unresolvedDependencies,
          selectedKleinTools:record.kleinRoute?.selected?.map(x=>x.id)??[],learned:record.execution.kleinLearning,integrityAddress:record.address.id,reusedCompiledForm:record.reusedCompiledForm,execution:{ok:record.execution.ok,path:record.execution.path,kind:record.execution.kind,error:record.execution.error}};
      }catch(error){primitive={ok:false,error:String(error?.message??error)};}
    }
    // Avoid duplicate full histories on the phone; receipts remain in the
    // existing Computer state and only the compact result is returned.
    this.kernel.history.splice(0,Math.max(0,this.kernel.history.length-1));
    this.router.history.splice(0,Math.max(0,this.router.history.length-16));
    const dimension=result.canonicalAddress?.dimension;
    const perspective=DIMENSIONS.includes(dimension)?{observer:dimension,view:this.perspectives.perspective(dimension).view.viewKind,readings:DIMENSIONS.map(referencePoint=>this.perspectives.readFrom(dimension,{referencePoint}))}:null;
    return {result,primitive,perspective};
  }
}
