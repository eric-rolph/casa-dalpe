"""List or run the browser checks. Each replay gets its own process and profile."""
from pathlib import Path
import argparse,os,re,subprocess,sys

ROOT=Path(__file__).resolve().parents[1]

def cases():
 def many(group,names):
  for name in names.split():yield group,name
 def variants(group,name,options):
  for option in options.split():yield group,name+' '+option
 yield from many('start','opening quiet resume manual guides')
 yield 'tabs','tabs'
 yield 'campaign','campaign3d'
 yield 'foundations','founding'
 yield 'journey','fromTrail'
 yield from many('arrival','touch_arrival touch_arrival_camp touch_arrival_fell touch_arrival_goods')
 yield from many('camp','touch_camp touch_camp_table touch_camp_tent touch_camp_wood')
 yield from many('rooms','touch_openings touch_rooms touch_rooms_desk touch_rooms_more touch_rooms_shop touch_rooms_first')
 yield from many('hold','touch_core touch_grasp touch_grasp_more touch_grasp_phone touch_panel')
 yield from many('meadow','touch_wild touch_wild2 touch_wild3 touch_meadow')
 yield from variants('gathering','hands','wild exit glass stone fruit roots')
 yield from many('yard','touch_yard touch_yard_arrival touch_yard_fire touch_yard_work')
 yield 'north','touch_north visitor knock'
 yield 'north','touch_north north arrival'
 yield from variants('north','touch_mended','lived first')
 yield 'errands','touch_byhand stoves nothing wood words'
 yield 'errands','touch_byhand sill standing'
 yield from variants('errands','touch_byhand','others called snowed')
 yield from many('tools','masonry contact batten orders handwork pinch spillway')
 yield 'tools','winch --all'
 yield from many('village','beech visits explore photo screens inside cues together touch')
 yield 'seasons','thresholds'
 yield from variants('seasons','thresholds','winter spring summer')
 yield 'seasons','weather'
 yield 'coffee','espressoWalk'
 yield from variants('coffee','espressoWalk','full phone')
 yield from many('cooking','supper recipeWalk herbs plots orto')
 yield 'cooking','supper phone'
 yield from variants('garden','gardenLife','cat basin beds gardenlife picnic survey journal jar phone pause')
 yield from variants('field','field','rain salvage bread gardenwater melt model phone reuse mark tarpA tarpB share preserve')
 yield from variants('terrace','terrace','0 winter rain phone early mixed washstand')
 # Play the same outcomes with physics available and with its download blocked.
 for name in ['cistern','terrace barrel','thaw','consequences','materials','solarGlass','soundscape','tour']:
  yield 'hand',name+' hand'
  yield 'fallback',name
 yield 'offline','quiet offline'
 yield 'offline','together offline'
 yield 'pacing','pacing'

def arguments(case,url,label):
 name,*args=case.split()
 command=[sys.executable,'-u',str(ROOT/'tests'/(name+'.py'))]
 if name.startswith('touch_') or name=='opening':return command+args
 if args==['offline']:
  file=ROOT/('Table-for-Two.html' if name=='together' else 'The-Camp.html')
  return command+[label,file.as_uri()]
 # The front page has no game in it. All others play at the camp.
 if name=='together':return command+[label,url+'together.html',*args]
 url+='camp.html'
 if name in ('founding','fromTrail','campaign3d','gardenLife','handwork','spillway') or 'hand' in args or name=='espressoWalk' and 'phone' not in args:
  url+='?review'
 return command+[label,url,*args]

def main():
 all_cases=list(cases())
 groups=list(dict.fromkeys(k for k,_ in all_cases))
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('groups',nargs='*',metavar='group',help=', '.join(groups))
 parser.add_argument('--url',default=os.getenv('CASA_URL','http://127.0.0.1:51632/'))
 parser.add_argument('--label',default='local',help='folder name inside rounds/')
 parser.add_argument('--list',action='store_true',help='show cases and exit')
 parser.add_argument('--all',action='store_true',help='play every group in turn')
 opts=parser.parse_args()
 if set(opts.groups)-set(groups):parser.error('unknown group, see --list')
 if not re.fullmatch(r'[a-zA-Z0-9_-]+',opts.label):parser.error('use a simple folder name')
 if not opts.groups and not opts.all and not opts.list:parser.error('choose a group, --all or --list')
 url=opts.url.rstrip('/')+'/'
 failed=[];count=0
 for group,name in all_cases:
  if opts.groups and group not in opts.groups and not opts.all:continue
  count+=1
  print(group,name,flush=True)
  if opts.list:continue
  cmd=arguments(name,url,opts.label+'-'+group)
  result=subprocess.run(cmd,cwd=ROOT,env={**os.environ,'CASA_URL':url.rstrip('/')})
  if result.returncode:failed.append(name)
 if opts.list:return
 print(count-len(failed),'passed out of',count)
 if failed:
  print('Failed',*failed,sep='\n')
  sys.exit(1)

if __name__=='__main__':main()
