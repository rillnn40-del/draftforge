import threading, http.server, socketserver, functools
DIST='/workspace/work/cloud9-draftforge/dist'
def start(port=4173):
    h=functools.partial(http.server.SimpleHTTPRequestHandler, directory=DIST)
    class S(socketserver.ThreadingTCPServer): allow_reuse_address=True; daemon_threads=True
    s=S(('127.0.0.1',port),h)
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return s
