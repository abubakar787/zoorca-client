import type {Metadata} from "next";
import {Suspense,type ReactNode} from "react";
import {SellerDashboardShell,SellerDashboardLoading} from "@/components/dashboard/seller-shell";
export const metadata:Metadata={title:"Seller dashboard",robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){return <Suspense fallback={<SellerDashboardLoading/>}><SellerDashboardShell>{children}</SellerDashboardShell></Suspense>;}
