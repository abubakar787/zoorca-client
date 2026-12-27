import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {checkoutAttemptKey,readCheckoutAttempt,writeCheckoutAttempt,clearCheckoutAttempt} from "@/lib/checkout-attempt";
import {recoverCheckoutRequest} from "@/services/commerce";
const a="a".repeat(24),b="b".repeat(24),uuid=randomUUID();
function memory(){
 const map=new Map<string,string>();
 return {getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)},map};
}
test("Stable reference across refresh/reorder, scoped per buyer and basket, no shipping data stored",()=>{
 const s=memory(), key=checkoutAttemptKey("buyer-a",[a,b]);
 assert.equal(key,checkoutAttemptKey("buyer-a",[b.toUpperCase(),a]));
 assert.notEqual(key,checkoutAttemptKey("buyer-b",[a,b]));
 assert.notEqual(key,checkoutAttemptKey("buyer-a",[a]));
 assert(writeCheckoutAttempt(s,key,uuid));
 assert.equal(readCheckoutAttempt(s,checkoutAttemptKey("buyer-a",[b,a])),uuid);
 assert.deepEqual([...s.map.values()],[uuid]);
 assert.equal(readCheckoutAttempt(s,checkoutAttemptKey("buyer-b",[a,b])),null);
});
test("Clear only the matching attempt, not a newer reference",()=>{
 const s=memory(),key=checkoutAttemptKey("buyer-a",[a]), newer=randomUUID();
 writeCheckoutAttempt(s,key,newer);clearCheckoutAttempt(s,key,uuid);assert.equal(readCheckoutAttempt(s,key),newer);
 clearCheckoutAttempt(s,key,newer);assert.equal(readCheckoutAttempt(s,key),null);
 assert(!writeCheckoutAttempt(s,key,"invalid"));assert.equal(readCheckoutAttempt(s,key),null);
});
test("Blocked/unavailable session storage does not throw",()=>{
 const bad={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")},removeItem(){throw Error("blocked")}};
 assert.equal(readCheckoutAttempt(bad,"key"),null);assert.equal(writeCheckoutAttempt(bad,"key",uuid),false);clearCheckoutAttempt(bad,"key",uuid);
 assert.equal(readCheckoutAttempt(undefined,"key"),null);assert.equal(writeCheckoutAttempt(undefined,"key",uuid),false);
});
test("Read-only recovery uses authenticated request and never creates order; null and failure differ",async()=>{
 const actual=globalThis.fetch;
 let payload:{id:string;status:string}|null={id:a,status:"pending"}, fail=false,calls=0;
 try {
  globalThis.fetch=async(url,opts)=>{
   const path=String(url);
   if(path.endsWith("/api/auth/token"))return Response.json({token:"synthetic.payload.signature"});
   calls++;
   assert(path.endsWith("/api/v1/orders/requests/"+uuid));
   assert.equal(opts?.method,undefined);
   assert.equal(opts?.credentials,"omit");assert.equal(opts?.cache,"no-store");
   assert.equal(new Headers(opts?.headers).get("authorization"),"Bearer synthetic.payload.signature");
   return fail?new Response(null,{status:503}):Response.json({success:true,data:payload});
  };
  assert.deepEqual(await recoverCheckoutRequest(uuid),payload);
  payload=null;assert.equal(await recoverCheckoutRequest(uuid),null);
  fail=true;await assert.rejects(()=>recoverCheckoutRequest(uuid));
  assert.equal(calls,3);
  await assert.rejects(()=>recoverCheckoutRequest("bad"));assert.equal(calls,3);
 }finally{globalThis.fetch=actual;}
});
