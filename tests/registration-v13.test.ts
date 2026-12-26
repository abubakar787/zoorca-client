import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "@/services/account";
import { promoteSeller, removeCategory } from "@/services/admin-dashboard";
import { safeReturnTo, canApply, type Profile } from "@/lib/auth-model";
import { isApprovedSeller } from "@/lib/seller-dashboard-model";

const profile:Profile={id:"buyer-a",name:"Test Buyer",email:"buyer@example.invalid",phone:null,address:null,image:null,role:"seller",sellerStatus:"pending",sellerSuspended:false,isBanned:false};
test("Registration sends only the selected intent; pending seller cannot list",async()=>{
 const original=globalThis.fetch;
 let calls=0;
 try{
  globalThis.fetch=async(_input,opts)=>{
   calls++;
   const body=JSON.parse(String(opts?.body));
   assert.deepEqual(body,{name:"Test Buyer",email:"buyer@example.invalid",password:"TestPassword123",registrationIntent:"sell"});
   assert.equal(opts?.credentials,"include");
   return Response.json({user:{id:profile.id}});
  };
  await register(profile.name,profile.email,"TestPassword123","sell");
  assert.equal(calls,1);
  assert(canApply(profile));assert(!isApprovedSeller(profile));
 }finally{globalThis.fetch=original;}
});
test("Promotion is authenticated, cannot send approval; linked categories show actionable conflict",async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(url,opts)=>{
   const path=new URL(String(url)).pathname;
   if(path.endsWith("/token"))return Response.json({token:"abc.def.ghi"});
   assert.equal((opts?.headers as Record<string,string>).Authorization,"Bearer abc.def.ghi");
   if(path.endsWith("/promote-seller")){
    assert.equal(opts?.method,"PATCH");
    assert.deepEqual(JSON.parse(String(opts?.body)),{reason:"Manual review invitation"});
    return Response.json({success:true,data:{...profile,createdAt:"2026-12-26T00:00:00.000Z"}});
   }
   assert.equal(opts?.method,"DELETE");
   return Response.json({success:false},{status:409});
  };
  assert.equal((await promoteSeller(profile.id,"Manual review invitation")).sellerStatus,"pending");
  await assert.rejects(removeCategory("a".repeat(24)),/linked listings/);
  assert.equal(safeReturnTo("/dashboard/admin/product-updates"),"/dashboard/admin/product-updates");
 }finally{globalThis.fetch=original;}
});
