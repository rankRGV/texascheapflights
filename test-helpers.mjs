import {build} from 'esbuild';
// Bundles real source files with the network and database modules replaced by mocks.
export async function load(contents, mocks) {
  const names = Object.keys(mocks);
  const out = await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,
    banner:{js:"import {createRequire as __cr} from 'node:module';const require=__cr('file:///'+process.cwd().replaceAll('\\\\','/')+'/x.js');"},
    define:{'import.meta.env':'{}'},plugins:[{name:'mock',setup(b){
      b.onResolve({filter:/.*/},a=>{const n=names.find(n=>a.path===n||a.path.endsWith('/'+n));return n&&{path:n,namespace:'mock'}});
      b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path]}));
    }}]});
  return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
}
