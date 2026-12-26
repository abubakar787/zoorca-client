import { LISTING_CONDITIONS } from "@/lib/listing-condition";
import { z } from "zod";
import { idSchema } from "@/lib/commerce-model";
import type { Profile } from "@/lib/auth-model";
const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const amount=z.number().nonnegative();
export const isApprovedSeller=(p:Profile)=>p.role==="seller"&&p.sellerStatus==="approved"&&!p.sellerSuspended&&!p.isBanned;
export const sellerStatusSchema=z.enum(["pending","active","rejected","sold"]);
export const sellerListingSchema=z.object({
  id:idSchema,sellerId:z.string(),title:z.string(),description:z.string(),categoryId:idSchema,
  category:z.string().nullable(),categorySlug:z.string().nullable(),price:amount,currency:z.literal("BDT"),
  condition:z.enum(LISTING_CONDITIONS),location:z.string(),images:z.array(z.string()).max(8),mediaIds:z.array(idSchema).max(8),
  sizes:z.array(z.string()),colors:z.array(z.string()), status:sellerStatusSchema, isFeatured:z.boolean(),
  views:count,isArchived:z.boolean(),isReserved:z.boolean(),moderationReason:z.string().nullable(),
  revision:z.number().int().positive(),createdAt:z.string(),updatedAt:z.string(),
}).refine(v=>v.images.length===v.mediaIds.length);
export type SellerListing=z.infer<typeof sellerListingSchema>;
export const categoryOptionSchema=z.object({id:idSchema,name:z.string(),slug:z.string(),isActive:z.literal(true)});
const attr=z.array(z.string().trim().min(1).max(40)).max(20);
const price=z.number().finite().min(0.01).max(10_000_000).refine(v=>Math.abs(v*100-Math.round(v*100))<0.00001,"Use at most two decimals");
export const listingInputSchema=z.strictObject({
  title:z.string().trim().min(3).max(150),description:z.string().trim().min(10).max(5000),categoryId:idSchema,
  condition:z.enum(LISTING_CONDITIONS),price,location:z.string().trim().min(2).max(120),
  mediaIds:z.array(idSchema).min(1).max(8).refine(ids=>new Set(ids.map(v=>v.toLowerCase())).size===ids.length,"Duplicate images"),
  sizes:attr,colors:attr,
});
export type ListingInput=z.infer<typeof listingInputSchema>;
export const listingPatchSchema=listingInputSchema.partial().refine(v=>Object.keys(v).length>0,"Provide at least one change");
export const canEditListing=(item:SellerListing)=>!item.isArchived&&!item.isReserved&&item.status!=="sold";
export const canArchiveListing=(item:SellerListing)=>!item.isArchived&&!item.isReserved;
export const parseAttributes=(value:string)=>[...new Set(value.split(",").map(v=>v.trim()).filter(Boolean))];
// Do not include unchanged fields on edits; avoid unnecessary review resets.
export function listingChanges(before:SellerListing, after:ListingInput){
  const previous={title:before.title,description:before.description,categoryId:before.categoryId,condition:before.condition,price:before.price,location:before.location,mediaIds:before.mediaIds,sizes:before.sizes,colors:before.colors};
  return Object.fromEntries(Object.entries(after).filter(([key,value])=>JSON.stringify(value)!==JSON.stringify(previous[key as keyof ListingInput]))) as Partial<ListingInput>;
}
const distribution=z.array(z.object({status:z.string(),count}));
export const sellerAnalyticsSchema=z.object({
  currency:z.literal("BDT"),timeZone:z.literal("Asia/Dhaka"),asOf:z.string(),months:z.number().int().min(1).max(12),
  salesBasis:z.literal("currently_verified_paid_gmv"),
  summary:z.object({totalListings:count,activeListings:count,pendingListings:count,soldListings:count,rejectedListings:count,archivedListings:count,
    totalOrders:count,verifiedPaidOrders:count,totalSalesAmount:amount,totalSalesAmountMinor:count,pendingShipments:count}),
  orderStatusDistribution:distribution,listingStatusDistribution:distribution,paymentStatusDistribution:distribution,
  paymentMethodBreakdown:z.array(z.object({provider:z.enum(["stripe","sslcommerz"]),verifiedPaidOrders:count,paidAmount:amount})),
  monthly:z.array(z.object({month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),orders:count,newListings:count,verifiedPaidOrders:count,paidAmount:amount})).max(12),
  recentOrders:z.array(z.object({id:idSchema,orderNumber:z.string(),listingId:idSchema,title:z.string(),amount:amount,status:z.string(),paymentStatus:z.string(),verifiedPaid:z.boolean(),createdAt:z.string()})).max(5),
});
export const businessSchema=z.strictObject({
  businessName:z.string().trim().min(2).max(100).refine(v=>!/[<>\u0000-\u001f]/u.test(v)),
  businessDescription:z.string().trim().min(10).max(1000).refine(v=>!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(v)),
});
