import {z} from "zod";
import {profileSchema,type Profile} from "@/lib/auth-model";
import {idSchema,orderSchema} from "@/lib/commerce-model";
import {sellerListingSchema} from "@/lib/seller-dashboard-model";
import {paymentSchema,reviewSchema} from "@/lib/payment-model";
const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),money=z.number().nonnegative();
export const isAdmin=(p:Profile)=>p.role==="admin"&&!p.isBanned;
export const accountId=z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/);
export const userSummarySchema=profileSchema.omit({phone:true,address:true}).extend({createdAt:z.string()});
export const adminProfileSchema=profileSchema.extend({createdAt:z.string()});
export const applicationAdminSchema=z.object({id:idSchema,userId:accountId,applicantName:z.string(),applicantEmail:z.string(),businessName:z.string(),description:z.string(),status:z.enum(["pending","approved","rejected"]),hasVerificationDocument:z.boolean(),reviewedAt:z.string().nullable(),rejectionReason:z.string().nullable(),createdAt:z.string()});
export const adminListingSchema=sellerListingSchema.safeExtend({seller:z.object({id:accountId,name:z.string()}).nullable()});
export const categorySchema=z.object({id:idSchema,name:z.string(),slug:z.string(),description:z.string(),imageUrl:z.string().nullable(),isActive:z.boolean()});
export const publicHttps=(value:string)=>{try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!/(^|\.)r2\.cloudflarestorage\.com$/i.test(u.hostname)&&![...u.searchParams.keys()].some(k=>/^x-amz-|^signature$|^token$|^access_token$/i.test(k));}catch{return false;}};
export const categoryInput=z.strictObject({name:z.string().trim().min(2).max(80),slug:z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),description:z.string().trim().max(500),imageUrl:z.string().trim().max(2048).refine(publicHttps,"Use a public HTTPS image URL").nullable(),isActive:z.boolean()});
export const reasonSchema=z.string().trim().min(3).max(300);
export const reviewReasonSchema=z.string().trim().min(3).max(500).refine(v=>!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v));
export const moderationInput=z.strictObject({decision:z.enum(["approved","rejected","archived"]),revision:z.number().int().positive(),reason:z.string().trim().min(3).max(500).optional()}).refine(v=>v.decision==="approved"||!!v.reason);
export const adminOrderSchema=orderSchema.extend({buyerId:accountId,buyerName:z.string(),cancelReason:z.string().nullish()});
export const adminPaymentSchema=paymentSchema.extend({buyerId:accountId,sellerId:accountId});
export const adminReviewSchema=reviewSchema.extend({reviewerId:accountId,sellerId:accountId,listingId:idSchema,moderationReason:z.string().nullable()});
const distribution=z.array(z.object({status:z.string(),count}));
export const adminAnalyticsSchema=z.object({
 currency:z.literal("BDT"),timeZone:z.literal("Asia/Dhaka"),asOf:z.string(),months:z.number().int().min(1).max(12),salesBasis:z.literal("currently_verified_paid_gmv"),
 summary:z.object({totalUsers:count,buyers:count,admins:count,totalSellers:count,pendingSellerAccounts:count,approvedSellerAccounts:count,activeApprovedSellers:count,bannedUsers:count,suspendedSellers:count,totalListings:count,activeListings:count,pendingListings:count,soldListings:count,rejectedListings:count,archivedListings:count,totalOrders:count,verifiedPaidOrders:count,totalSalesAmount:money,totalSalesAmountMinor:count,pendingShipments:count,pendingApplications:count,approvedApplications:count,rejectedApplications:count,totalApplications:count,refundMarkedOrders:count,unverifiedPaidOrders:count}),
 listingStatusDistribution:distribution,orderStatusDistribution:distribution,applicationStatusDistribution:distribution,paymentStatusDistribution:distribution,
 paymentMethodBreakdown:z.array(z.object({provider:z.enum(["stripe","sslcommerz"]),verifiedPaidOrders:count,paidAmount:money})),
 monthly:z.array(z.object({month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),orders:count,newListings:count,paidAmount:money,sellerApplications:count,approvedApplications:count,rejectedApplications:count})).max(12),
 popularCategories:z.array(z.object({categoryId:idSchema,name:z.string(),listingCount:count,views:count})),
 categorySales:z.array(z.object({categoryId:idSchema,name:z.string(),verifiedPaidOrders:count,paidAmount:money})),
 recentOrders:z.array(z.object({id:idSchema,orderNumber:z.string(),title:z.string(),amount:money,status:z.string(),paymentStatus:z.string(),verifiedPaid:z.boolean(),createdAt:z.string()})).max(5)
});
export function canRefund(order:z.infer<typeof adminOrderSchema>,payment:z.infer<typeof adminPaymentSchema>){
 return order.id===payment.orderId&&order.status==="confirmed"&&order.paymentStatus==="paid"&&payment.provider==="stripe"&&payment.status==="paid"&&!!payment.verifiedAt&&
  (payment.refundStatus!==undefined ? order.refundPending&&payment.refundStatus!=="succeeded" : !order.refundPending&&!payment.requiresReview);
}
export type AdminAnalytics=z.infer<typeof adminAnalyticsSchema>;
export type Category=z.infer<typeof categorySchema>;
export type AdminListing=z.infer<typeof adminListingSchema>;
export type AdminOrder=z.infer<typeof adminOrderSchema>;
export type AdminPayment=z.infer<typeof adminPaymentSchema>;
export type AdminProfile=z.infer<typeof adminProfileSchema>;
