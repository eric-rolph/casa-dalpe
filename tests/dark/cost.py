"""What the light costs, on a PC that does nothing else.
python tests/dark/cost.py <result.json> [folder of a built page]. The same
places are drawn with and without it, in turns, and the time of the card is
taken from the card. It ends by itself after one or two minutes."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import look
if __name__ == '__main__':
    if len(sys.argv) > 2: look.FOLDER = Path(sys.argv[2])
    port, server, got = 52728, look.serve(52728), {}
    places = ['shut', 'open', 'blue', 'sole', 'door', 'front']
    with sync_playwright() as p:
        for turn in range(2):
            for kind in ['', '?plain', '?phone']:
                b, page = look.open_page(p, kind, port); at = got.setdefault(kind or 'with', {})
                for n in places:
                    page.evaluate('n=>{dark.moment(n)}', n); at.setdefault(n, []).append(page.evaluate('()=>dark.cost(50)'))
                if not kind:
                    # Every kind of shadow drawn again, one at a time, and a lantern that walks.
                    page.evaluate("()=>{dark.moment('blue')}")
                    at.setdefault('still', []).append(page.evaluate('()=>dark.cost(50)'))
                    for i in range(3): at.setdefault(['near', 'far', 'lamp'][i] + ' again', []).append(page.evaluate('i=>dark.cost(40,()=>dark.again(i))', i))
                    at.setdefault('walking', []).append(page.evaluate('()=>dark.cost(90,i=>dark.stroll(i))'))
                    at.setdefault('tick', []).append(page.evaluate('()=>dark.ticks()'))
                b.close()
    server.shutdown(); Path(sys.argv[1]).write_text(json.dumps(got, indent=1)); print(json.dumps(got))
