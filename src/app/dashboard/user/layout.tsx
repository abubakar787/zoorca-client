import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { BuyerDashboardShell, BuyerDashboardLoading } from "@/components/dashboard/buyer-shell";
export const metadata:Metadata={title:"My dashboard",robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){
  return <Suspense fallback={<BuyerDashboardLoading/>}><BuyerDashboardShell>{children}</BuyerDashboardShell></Suspense>;
}
