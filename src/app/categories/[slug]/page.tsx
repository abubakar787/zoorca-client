import {Suspense} from "react";
import {CategoryCatalog} from "@/components/catalog/public-catalog-page";
async function Content({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <CategoryCatalog key={slug} slug={slug}/>;}
export default function Page({params}:{params:Promise<{slug:string}>}){return <Suspense fallback={<main className="p-12" role="status">Loading category…</main>}><Content params={params}/></Suspense>;}
