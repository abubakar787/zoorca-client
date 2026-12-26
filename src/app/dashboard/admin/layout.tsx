import {Suspense,type ReactNode} from "react";
import type {Metadata} from "next";
import {AdminLoading,AdminShell} from "@/components/dashboard/admin/admin-shell";
export const metadata:Metadata={title:"Admin dashboard",robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){return <Suspense fallback={<AdminLoading/>}><AdminShell>{children}</AdminShell></Suspense>;}
