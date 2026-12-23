import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {provider,research} from '../src/lib/hotel-research.mjs';
export {research,reserve} from '../src/lib/hotel-research.mjs';
if (import.meta.main) {
    try {
        const seed = JSON.parse(readFileSync(process.argv[2],'utf8'));
        const {createClient} = createRequire(import.meta.url)('@supabase/supabase-js');
        const {storage} = createClient(process.env.SUPABASE_URL.trim(),process.env.SUPABASE_SERVICE_KEY.trim());
        console.log(JSON.stringify(await research(seed,provider(storage,process.env.SERP_API_KEY)),null,2));
    } catch(e) {
        console.error(/^(Provider HTTP \d+|Provider error|Scout credit reservation unavailable|Free plan or reserve guard|Cycle cap reached|Invalid fare)$/.test(e.message)?e.message:'Check configuration or connection');
        process.exitCode=1;
    }
}
