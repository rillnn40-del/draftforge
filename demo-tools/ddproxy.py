# Sandbox-only: Chromium can't authenticate to the sandbox's egress proxy, so Data Dragon requests are
# fetched with Python (which can) and handed back to the page unchanged. The app still calls the real CDN URLs.
import os, hashlib, urllib.request
CACHE='/workspace/work/df-rec/ddcache'; os.makedirs(CACHE, exist_ok=True)
def handler(route):
    url=route.request.url
    fn=os.path.join(CACHE, hashlib.md5(url.encode()).hexdigest())
    try:
        if os.path.exists(fn) and 'versions.json' not in url:
            body=open(fn,'rb').read(); ct=open(fn+'.ct').read()
        else:
            with urllib.request.urlopen(url, timeout=20) as r:
                body=r.read(); ct=r.headers.get('Content-Type','application/octet-stream')
            open(fn,'wb').write(body); open(fn+'.ct','w').write(ct)
        route.fulfill(status=200, body=body, headers={'Content-Type':ct,'Access-Control-Allow-Origin':'*'})
    except Exception as e:
        print('DDFAIL', url, e); route.abort()
def install(page):
    page.route('https://ddragon.leagueoflegends.com/**', handler)
