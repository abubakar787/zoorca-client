import {z} from "zod";
import {privateRequest} from "@/services/account";
import {idSchema} from "@/lib/commerce-model";
import {activitySchema,channelSchema,filterSchema,mineSchema,outcomeSchema,prepareSchema,recoveryList,recoverySummary,stageSchema,type ContactChannel,type FollowupOutcome} from "@/lib/recovery-model";
const base="/sales-recovery",admin="/admin/sales-recovery";
const ok=z.object({success:z.literal(true)});
const envelope=<T extends z.ZodType>(data:T)=>ok.extend({data});
const json=(body:object,method:string):RequestInit=>({method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
export async function recordActivity(listingId:string,event:z.infer<typeof activitySchema>){
 await privateRequest(base+"/events",ok,json({listingId:idSchema.parse(listingId),event:activitySchema.parse(event)},"POST"));
}
export function trackActivity(listingId:string,event:z.infer<typeof activitySchema>){
 // Best-effort telemetry must not block a real cart or checkout operation.
 void recordActivity(listingId,event).catch(()=>{});
}
export async function myRecovery(signal?:AbortSignal){return (await privateRequest(base+"/me",envelope(z.array(mineSchema)),{signal})).data;}
export async function setRecoveryConsent(listingId:string,channel:ContactChannel|null){
 await privateRequest(base+"/consent/"+idSchema.parse(listingId),ok,json({channel:channelSchema.nullable().parse(channel)},"PUT"));
}
export async function getRecovery(page:number,stage:string,followup:string,signal?:AbortSignal){
 const q=new URLSearchParams({page:String(z.number().int().min(1).max(100).parse(page)),limit:"12"});
 if(stage)q.set("stage",stageSchema.parse(stage));if(followup)q.set("followup",filterSchema.parse(followup));
 return privateRequest(admin+"?"+q,recoveryList,{signal});
}
export async function getRecoverySummary(signal?:AbortSignal){return (await privateRequest(admin+"/summary",envelope(recoverySummary),{signal})).data;}
export async function prepareFollowup(id:string){return (await privateRequest(admin+"/"+idSchema.parse(id)+"/prepare",envelope(prepareSchema),json({},"POST"))).data;}
export async function recordFollowup(id:string,outcome:FollowupOutcome,note:string){
 await privateRequest(admin+"/"+idSchema.parse(id)+"/follow-up",ok,json(outcomeSchema.parse({outcome,note}),"PATCH"));
}
