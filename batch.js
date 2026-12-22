// Headless batch runner for Life of Neuron.
// Usage:  node batch.js [--seeds 10] [--ticks 100000] [--html index.html]
// Writes runs.csv (one row per run and feature) and generations.csv.
const fs=require('fs'), vm=require('vm'), os=require('os'), path=require('path');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');

function simulate({html,seed,bonds,ticks}){
  const src=fs.readFileSync(html,'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
  // A stand-in for the page: every DOM call does nothing
  const stub=()=>{const own={offsetWidth:600,offsetHeight:400,style:{},classList:{add(){},remove(){},toggle(){}}};
    return new Proxy(function(){},{get:(t,k)=>k in own?own[k]:k===Symbol.toPrimitive?()=>0:(own[k]=stub()),
      set:(t,k,v)=>(own[k]=v,true),apply:()=>stub()});};
  const ctx=vm.createContext({document:stub(),window:stub(),URLSearchParams,
    location:{search:`?seed=${seed}&bonds=${bonds}`},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
  return JSON.parse(vm.runInContext(src+`
    ;for(let i=0;i<${ticks};i++)worldTick();
    JSON.stringify({nullStats,history:generationHistory});`,ctx));
}

if(!isMainThread){ parentPort.postMessage(simulate(workerData)); }
else{
  const arg=(name,def)=>{const i=process.argv.indexOf('--'+name);return i<0?def:process.argv[i+1];};
  const html=path.resolve(arg('html',path.join(__dirname,'index.html')));
  const seeds=+arg('seeds',10), ticks=+arg('ticks',100000);
  const jobs=[];
  for(const bonds of [0,1]) for(let seed=1;seed<=seeds;seed++) jobs.push({html,seed,bonds,ticks});
  const results=[]; let next=0;
  const run=()=>{
    const i=next++; if(i>=jobs.length)return Promise.resolve();
    return new Promise((ok,fail)=>{
      new Worker(__filename,{workerData:jobs[i]}).on('message',r=>{results[i]=r;ok();}).on('error',fail);
    }).then(()=>{console.error(`done seed=${jobs[i].seed} bonds=${jobs[i].bonds}`);return run();});
  };
  Promise.all(Array.from({length:os.cpus().length},run)).then(()=>{
    const runs=['inherit_bonds,seed,feature,checks,observed_rate,null_rate,difference'];
    const gens=['inherit_bonds,seed,generation,avg_survival,avg_bonds'];
    const summary={};
    results.forEach((r,i)=>{
      const {seed,bonds}=jobs[i], n=r.nullStats;
      r.history.forEach(g=>gens.push([bonds,seed,g.gen,g.avgSurvival,g.avgBonds.toFixed(3)].join(',')));
      for(const f in n.observed){
        const o=n.checks?n.observed[f]/n.checks:0, e=n.checks?n.expected[f]/n.checks:0;
        runs.push([bonds,seed,f,n.checks,o.toFixed(5),e.toFixed(5),(o-e).toFixed(5)].join(','));
        const s=summary[bonds+' '+f]||(summary[bonds+' '+f]={obs:0,nul:0,above:0,below:0,seeds:0,checks:0});
        if(n.checks){s.obs+=o;s.nul+=e;s.seeds++;s.checks+=n.checks;if(o>e)s.above++;else if(o<e)s.below++;}
      }
    });
    fs.writeFileSync('runs.csv',runs.join('\n')+'\n');
    fs.writeFileSync('generations.csv',gens.join('\n')+'\n');
    console.log('\ninherit_bonds feature        real%   random%  seeds_above/below/total  checks');
    for(const k in summary){const s=summary[k],[b,f]=k.split(' ');
      console.log(b.padEnd(14)+f.padEnd(14)+(100*s.obs/(s.seeds||1)).toFixed(2).padStart(6)+(100*s.nul/(s.seeds||1)).toFixed(2).padStart(9)+`   ${s.above}/${s.below}/${s.seeds}`.padEnd(24)+s.checks);}
  });
}
