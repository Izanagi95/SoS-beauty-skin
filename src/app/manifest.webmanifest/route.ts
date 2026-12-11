import { manifestResponse } from "@/lib/pwa/manifest";

export const dynamic = "force-static";
export const GET = () => manifestResponse("it");
