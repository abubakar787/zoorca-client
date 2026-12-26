import {Suspense} from "react";
import {SellerCatalog} from "@/components/catalog/public-catalog-page";
async function Content({params}:{params:Promise<{id:string}>}){const {id}=await params;return <SellerCatalog key={id} id={id}/>;}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<main className="p-12" role="status">Loading seller…</main>}><Content params={params}/></Suspense>;}
