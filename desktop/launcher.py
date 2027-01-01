"""Windows desktop launcher; serves the offline game on loopback only."""
import functools,http.server,os,shutil,socketserver,subprocess,sys,threading,webbrowser
from pathlib import Path
ROOT=Path(getattr(sys,'_MEIPASS',Path(__file__).resolve().parents[1]))
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
class Server(socketserver.ThreadingTCPServer):
 allow_reuse_address=True
def main():
 if not (ROOT/'arcade/index.html').is_file():raise SystemExit('Game folder missing. Extract the entire project.')
 with Server(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  url=f'http://127.0.0.1:{server.server_address[1]}/arcade/'
  paths=[Path(os.environ.get('PROGRAMFILES(X86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe', Path(os.environ.get('PROGRAMFILES','C:/Program Files'))/'Google/Chrome/Application/chrome.exe']
  browser=next((p for p in paths if p.is_file()),None)
  if browser:
   subprocess.Popen([str(browser),'--app='+url,'--start-maximized'])
  else:webbrowser.open(url)
  print('AtlasForge Game is ready. Keep this window open while playing.')
  try:input('Press Enter to stop the local game server.\n')
  except (KeyboardInterrupt,EOFError):pass
  server.shutdown()
if __name__=='__main__':main()
