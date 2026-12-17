import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendHeaders, backendUrl } from "@/lib/auth-cookies";
export async function GET() {
  const token=(await cookies()).get("mbway_access")?.value;
  if(!token)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"Inicia sessão."}},{status:401});
  try{const upstream=await fetch(`${backendUrl()}/api/billing/rails`,{headers:backendHeaders({authorization:`Bearer ${token}`}),cache:"no-store"});return NextResponse.json(await upstream.json(),{status:upstream.status});}
  catch{return NextResponse.json({error:{code:"BACKEND_UNAVAILABLE",message:"Meios de pagamento indisponíveis."}},{status:503});}
}
