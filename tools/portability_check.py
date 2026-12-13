"""Round-trip a maximum-length legal Chinese-checkers save through the UI."""
import argparse
import json
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--url',required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--chromium',default='/usr/bin/chromium')
a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
source=Path(__file__).resolve().parents[1]
fixture=subprocess.check_output(['node','-e',r"""
const C=require('./src/engine.js').Chinese;let s=C.initial();
const a=C.legal(s).find(m=>m.hop);s=C.apply(s,a);
const b=C.legal(s).find(m=>m.hop);s=C.apply(s,b);
const c=C.legal(s).find(m=>m.from===a.to&&m.to===a.from);s=C.apply(s,c);
const d=C.legal(s).find(m=>m.from===b.to&&m.to===b.from);s=C.apply(s,d);
const moves=Array.from({length:500},()=>[a,b,c,d].map(m=>({from:m.from,to:m.to}))).flat();
C.replay(moves);
console.log(JSON.stringify({format:'mitchell-checkers-v1',variant:'chinese',moves,mode:'hot',cpuSeat:'2'},null,2));
"""],cwd=source)
input_path=(a.output/'input.json').resolve();input_path.write_bytes(fixture)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(accept_downloads=True);page=c.new_page();page.on('dialog',lambda d:d.accept())
 page.goto(a.url);c.set_offline(True)
 page.locator('details').filter(has=page.get_by_text('Game library & move record',exact=True)).locator('summary').click()
 page.locator('#import').set_input_files(input_path)
 page.wait_for_function("document.querySelector('#feedback').textContent.includes('Imported and checked')")
 assert page.locator('#history .move').count()==2000
 with page.expect_download() as download:page.locator('#export').click()
 target=a.output/'export.json';download.value.save_as(target)
 exported=json.loads(target.read_text());assert exported==json.loads(fixture)
 result={'passed':True,'moves':len(exported['moves']),'export_bytes':target.stat().st_size,'mode':'local HTTP load; offline import and export','scope':'Chromium, not physical iPad or Safari'}
 (a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
 b.close()
