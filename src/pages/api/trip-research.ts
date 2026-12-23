import type { APIRoute } from 'astro';
import {supabase} from '../../lib/supabase';
import {provider} from '../../lib/hotel-research.mjs';
import {work} from '../../lib/trip-queue.mjs';

export const prerender = false;
export const GET: APIRoute = async ({request}) => {
    const {CRON_SECRET,SERP_API_KEY,TRIP_RESEARCH_ENABLED}=process.env;
    if (!CRON_SECRET || request.headers.get('Authorization') !== 'Bearer '+CRON_SECRET)
        return new Response(null,{status:401});
    if (TRIP_RESEARCH_ENABLED !== 'true') return new Response(null,{status:204});
    if (!SERP_API_KEY) return new Response(null,{status:503});
    try {
        const status=await work(supabase.storage,provider(supabase.storage,SERP_API_KEY));
        return Response.json({status},{headers:{'Cache-Control':'no-store'}});
    } catch {
        return new Response('Private research unavailable',{status:503});
    }
};
