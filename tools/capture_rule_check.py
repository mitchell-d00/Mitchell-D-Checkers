"""Check forced-capture preference, real move replay and save compatibility in the UI."""
import argparse,json,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--url',required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--chromium',default='/usr/bin/chromium');a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
fixture=json.loads(subprocess.check_output(['node','-e',r"""
const C=require('./src/engine.js').Checkers;let s=C.initial({forcedJumps:false}),moves=[],seed=551;
for(let n=0;n<150&&!s.over;n++){const legal=C.legal(s),quiet=legal.find(m=>m.capture===null),capture=legal.find(m=>m.capture!==null);if(quiet&&capture){console.log(JSON.stringify({game:{format:'mitchell-checkers-v1',variant:'checkers',mode:'hot',cpuSeat:'2',forcedJumps:false,moves},quiet,capture}));process.exit(0);}seed=(Math.imul(seed,1664525)+1013904223)>>>0;const m=legal[seed%legal.length];moves.push({from:m.from,to:m.to});s=C.apply(s,m);}throw Error('No fixture');
"""],cwd=Path(__file__).resolve().parents[1]))
report={'checks':[],'errors':[],'scope':'Chromium mobile touch emulation; local HTTP then offline gameplay'}
def check(name,ok):
 report['checks'].append({'name':name,'pass':bool(ok)})
 if not ok:raise AssertionError(name)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(viewport={'width':390,'height':950},is_mobile=True,has_touch=True,accept_downloads=True);page=c.new_page();page.on('dialog',lambda d:d.accept());page.on('pageerror',lambda e:report['errors'].append(str(e)))
 def count():return page.locator('#history .move').count()
 def details(text):
  el=page.locator('details').filter(has=page.get_by_text(text,exact=True)).first
  if el.get_attribute('open') is None:el.locator('summary').tap()
 def export(name):
  with page.expect_download() as download:page.locator('#export').tap()
  path=(a.output/name).resolve();download.value.save_as(path);return path,json.loads(path.read_text())
 def load(data,name):
  details('Game library & move record');path=(a.output/name).resolve();path.write_text(json.dumps(data));page.locator('#import').set_input_files(path);page.wait_for_function("document.querySelector('#feedback').textContent.includes('Imported')")
 def play(move):
  page.locator(f'#board [data-index="{move["from"]}"]').tap();page.locator(f'#board [data-index="{move["to"]}"]').tap()
 try:
  page.goto(a.url);c.set_offline(True);check('forced captures default on',page.locator('#forcedJumps').is_checked())
  page.locator('#forcedJumps').uncheck();details('Rules at this table');check('pending preference does not rewrite current game rules','Forced jumps are on' in page.locator('#rules').inner_text())
  page.locator('#mode').select_option('hot');page.locator('#new').tap();check('new game applies optional capture rule','Forced jumps are off' in page.locator('#rules').inner_text())
  check('king movement and jump distance are explicit','Kings move one square diagonally forward or backward' in page.locator('#rules').inner_text() and 'empty square beyond' in page.locator('#rules').inner_text())
  load(fixture['game'],'optional-input.json');base=count();play(fixture['quiet']);check('optional mode accepts a quiet move while a capture is available',count()==base+1)
  details('Game library & move record');path,doc=export('optional-export.json');check('portable save carries the false rule and refuses older readers',doc.get('forcedJumps') is False and doc.get('format')=='mitchell-checkers-v2')
  c.set_offline(False);page.reload();page.wait_for_selector('#board .cell');c.set_offline(True);check('autosave restores optional-rule position',count()==base+1 and not page.locator('#forcedJumps').is_checked())
  page.locator('#undo').tap();check('undo replays using the saved optional rule',count()==base)
  load(doc,'optional-roundtrip.json');check('optional game round-trips through import',count()==base+1 and not page.locator('#forcedJumps').is_checked())
  details('Game library & move record');page.locator('#save-name').fill('Optional captures');page.locator('#save').tap();page.locator('#forcedJumps').check();page.locator('#new').tap();details('Game library & move record');page.get_by_role('button',name='Open Optional captures',exact=True).tap();check('named save restores its own rule',count()==base+1 and not page.locator('#forcedJumps').is_checked())
  on={**fixture['game'],'forcedJumps':True};load(on,'compulsory-input.json');play(fixture['quiet']);check('compulsory mode refuses that same quiet move',count()==base)
  play(fixture['capture']);check('compulsory mode accepts its legal capture',count()==base+1)
  legacy=dict(fixture['game']);legacy.pop('forcedJumps');load(legacy,'legacy-input.json');check('old saves without a rule remain compulsory',page.locator('#forcedJumps').is_checked() and 'Forced jumps are on' in page.locator('#rules').inner_text())
  bad={**fixture['game'],'forcedJumps':'false'};invalid=(a.output/'invalid-rule.json').resolve();invalid.write_text(json.dumps(bad));page.locator('#import').set_input_files(invalid);page.wait_for_function("document.querySelector('#feedback').textContent.includes('Import refused')");check('non-boolean imported rule is refused without replacing game',count()==base and page.locator('#forcedJumps').is_checked())
  page.locator('#choose-ttt').tap();check('checkers rule control hides for tic-tac-toe',not page.locator('#checkers-rule-options').is_visible());page.locator('#choose-chinese').tap();check('checkers rule control hides for Chinese checkers',not page.locator('#checkers-rule-options').is_visible());page.locator('#choose-checkers').tap();check('returning restores the checkers rule',page.locator('#forcedJumps').is_checked())
  check('no application errors',not report['errors']);page.screenshot(path=str(a.output/'result.png'),full_page=True)
 except Exception as error:report['exception']=str(error);page.screenshot(path=str(a.output/'failure.png'),full_page=True)
 b.close()
report['passed']=sum(x['pass'] for x in report['checks']);report['total']=len(report['checks']);report['complete']='exception' not in report;(a.output/'summary.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));raise SystemExit(0 if report['complete'] and report['passed']==report['total'] else 1)
