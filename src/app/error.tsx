"use client";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import {container,secondaryLink} from "@/components/shared/styles";
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <section className={container+" py-16"}><div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center"><h1 className="font-heading text-3xl font-bold text-brand-plum">Something went wrong.</h1><p className="mt-3 text-muted-foreground">Please try again. If the problem continues, contact Zoorca support.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button onClick={reset}>Try again</Button><Link href="/" className={secondaryLink}>Back to home</Link></div></div></section>;
}
