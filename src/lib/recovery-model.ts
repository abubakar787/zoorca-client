import {z} from "zod";
import {idSchema,pageMeta} from "@/lib/commerce-model";
export const stages=["cart_active","order_interest","checkout_active","abandoned_cart","abandoned_checkout","unpaid_order","payment_pending","payment_expired","payment_failed","payment_review","converted","cancelled","refunded","removed","unavailable"] as const;
export const stageSchema=z.enum(stages);
export type RecoveryStage=z.infer<typeof stageSchema>;
export const followupSchema=z.enum(["new","contacted","resolved","declined"]);
export const filterSchema=z.enum(["ready","new","contacted","resolved","declined"]);
export const channelSchema=z.enum(["email","phone"]);
export type ContactChannel=z.infer<typeof channelSchema>;
export const activitySchema=z.enum(["cart","order_now","checkout","removed"]);
const count=z.number().int().nonnegative();
const timestamp=z.iso.datetime({offset:true});
export const recoverySummary=z.object({tracked:count,cart:count,orderNow:count,checkout:count,converted:count,recoverable:count,ready:count,pending:count,
 stages:z.array(z.object({stage:stageSchema,count})),truncated:z.boolean(),asOf:timestamp});
export const recoveryRow=z.object({id:idSchema,listingId:idSchema,title:z.string(),firstAt:timestamp,lastAt:timestamp,expiresAt:timestamp,stage:stageSchema,
 cart:z.boolean(),orderNow:z.boolean(),checkout:z.boolean(),consent:z.boolean(),channel:channelSchema.nullable(),
 followup:followupSchema,ready:z.boolean(),demo:z.boolean(),history:z.array(z.object({outcome:z.enum(["prepared","contacted","resolved","declined"]),note:z.string(),at:timestamp})).max(20)});
export type RecoveryRow=z.infer<typeof recoveryRow>;
export const recoveryList=z.object({success:z.literal(true),data:z.array(recoveryRow),meta:pageMeta,summary:recoverySummary});
export const mineSchema=z.object({listingId:idSchema,title:z.string(),lastAt:timestamp,expiresAt:timestamp,consent:z.object({channel:channelSchema,expiresAt:timestamp}).nullable()});
export const prepareSchema=z.object({channel:channelSchema,demo:z.boolean(),contact:z.string().nullable(),name:z.string().nullable(),consentExpiresAt:timestamp})
 .refine(v=>v.demo ? v.contact===null&&v.name===null : !!v.contact&&!!v.name);
export const outcomeSchema=z.strictObject({outcome:z.enum(["contacted","resolved","declined"]),note:z.string().trim().max(200)});
export type FollowupOutcome=z.infer<typeof outcomeSchema>["outcome"];
export const statusLabel=(s:RecoveryStage)=>({
 cart_active:"Cart active",order_interest:"Order Now clicked",checkout_active:"Checkout in progress",abandoned_cart:"Inactive cart",abandoned_checkout:"Incomplete checkout",
 unpaid_order:"Unpaid reservation",payment_pending:"Gateway pending",payment_expired:"Verified unpaid expiry",payment_failed:"Payment failed",payment_review:"Needs verification",
 converted:"Verified paid",cancelled:"Cancelled",refunded:"Refunded",removed:"Removed from cart",unavailable:"Unavailable"
})[s];
