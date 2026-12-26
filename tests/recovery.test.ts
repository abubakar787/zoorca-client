import {test} from "node:test";
import assert from "node:assert/strict";
import {recoveryList,recoverySummary,prepareSchema,statusLabel} from "@/lib/recovery-model";
import {recordActivity,myRecovery,setRecoveryConsent,getRecovery,getRecoverySummary,prepareFollowup,recordFollowup} from "@/services/recovery";
import {safeReturnTo} from "@/lib/auth-model";

const id="6b2e7dc5523862cca3c1c4ce",ts="2026-12-26T00:00:00.000Z";
const summary={tracked:1,cart:1,orderNow:1,checkout:1,converted:0,recoverable:1,ready:1,pending:0,stages:[{stage:"abandoned_checkout",count:1}],truncated:false,asOf:ts};
const row={id,listingId:id,title:"Test item",firstAt:ts,lastAt:ts,expiresAt:ts,stage:"abandoned_checkout",cart:true,orderNow:true,checkout:true,consent:true,channel:"email",followup:"new",ready:true,demo:true,history:[]};
const result={success:true,data:[row],meta:{page:1,limit:12,total:1,totalPages:1},summary};
test("live summary and activity schemas distinguish verified payments, review and incomplete intent",()=>{
 assert.equal(recoveryList.parse(result).data[0].stage,"abandoned_checkout");
 assert.equal(statusLabel("payment_review"),"Needs verification");
 assert.equal(statusLabel("converted"),"Verified paid");
 assert.equal(recoverySummary.safeParse({...summary,ready:-1}).success,false);
 assert.equal(recoveryList.safeParse({...result,data:[{...row,stage:"fake_paid"}]}).success,false);
 assert.equal(safeReturnTo("/dashboard/admin/sales-recovery"),"/dashboard/admin/sales-recovery");
});
test("demo response cannot disclose contact, list strips extraneous identity",()=>{
 assert.equal(prepareSchema.safeParse({channel:"email",demo:true,contact:"real@example.test",name:"Person",consentExpiresAt:ts}).success,false);
 assert.equal(prepareSchema.safeParse({channel:"email",demo:true,contact:null,name:null,consentExpiresAt:ts}).success,true);
 const parsed=recoveryList.parse({...result,data:[{...row,buyerId:"private",email:"private@example.test"}]});
 assert.equal("buyerId" in parsed.data[0],false);
 assert.equal("email" in parsed.data[0],false);
});
test("recovery requests authenticate and never send buyer ID, amount, contact value or payment flags",async()=>{
 const old=globalThis.fetch,requests:string[]=[];
 globalThis.fetch=async(input,init)=>{
   const url=new URL(String(input)),path=url.pathname+url.search;
   if(url.pathname==="/api/auth/token"){assert.equal(init?.credentials,"include");return Response.json({token:"abc.def.ghi"});}
   assert.equal(new Headers(init?.headers).get("Authorization"),"Bearer abc.def.ghi");assert.equal(init?.cache,"no-store");
   requests.push(path);
   const body=init?.body?JSON.parse(String(init.body)):undefined;
   assert.ok(!body||!("buyerId" in body)&&!("amount" in body)&&!("paymentStatus" in body)&&!("contact" in body));
   if(path==="/api/v1/sales-recovery/events"){assert.deepEqual(body,{listingId:id,event:"order_now"});return Response.json({success:true});}
   if(path==="/api/v1/sales-recovery/me")return Response.json({success:true,data:[{listingId:id,title:"Test item",lastAt:ts,expiresAt:ts,consent:null}]});
   if(path==="/api/v1/sales-recovery/consent/"+id){assert.equal(init?.method,"PUT");assert.deepEqual(body,{channel:"email"});return Response.json({success:true});}
   if(path==="/api/v1/admin/sales-recovery?page=1&limit=12&stage=abandoned_checkout&followup=ready")return Response.json(result);
   if(path==="/api/v1/admin/sales-recovery/summary")return Response.json({success:true,data:summary});
   if(path==="/api/v1/admin/sales-recovery/"+id+"/prepare"){assert.deepEqual(body,{});return Response.json({success:true,data:{channel:"email",demo:true,contact:null,name:null,consentExpiresAt:ts}});}
   if(path==="/api/v1/admin/sales-recovery/"+id+"/follow-up"){assert.deepEqual(body,{outcome:"contacted",note:"Demo"});return Response.json({success:true});}
   throw Error("unexpected request "+path);
 };
 try{
  await recordActivity(id,"order_now");
  assert.equal((await myRecovery())[0].consent,null);
  await setRecoveryConsent(id,"email");
  assert.equal((await getRecovery(1,"abandoned_checkout","ready")).summary.ready,1);
  assert.equal((await getRecoverySummary()).ready,1);
  assert.equal((await prepareFollowup(id)).contact,null);
  await recordFollowup(id,"contacted","Demo");
  assert.equal(requests.length,7);
  await assert.rejects(()=>recordActivity("bad","cart"));
  assert.equal(requests.length,7);
 }finally{globalThis.fetch=old;}
});
