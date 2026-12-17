import AppKit
import WebKit
import Foundation
let cwd = URL(fileURLWithPath:FileManager.default.currentDirectoryPath)
let site = cwd.appendingPathComponent("outputs/site")
let entry = site.appendingPathComponent("index.html")
let bridge = #"""
(() => {
  const send = message => webkit.messageHandlers.qa.postMessage(String(message))
  addEventListener('error',e=>send('error '+(e.message||e.target?.src)+' '+e.lineno+':'+e.colno+' '+(e.error?.stack||'')),true)
  addEventListener('unhandledrejection',e=>send('promise rejection '+e.reason))
  addEventListener('securitypolicyviolation',e=>send('CSP '+e.violatedDirective+' '+e.blockedURI))
  addEventListener('webglcontextlost',()=>send('CONTEXT LOST'),true)
  for (const m of ['warn','error']) {
    const old=console[m]
    console[m]=(...args)=>{send('console '+m+': '+args.join(' ').slice(0,2400));old.apply(console,args)}
  }
  let rendered=0, drawText=[]
  const text=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(s,...rest){
    if(this.canvas.id==='hud'){
      if(drawText.length>32)drawText.shift()
      drawText.push(s)
    }
    return text.call(this,s,...rest)
  }
  const frame=()=>{rendered++;requestAnimationFrame(frame)}
  requestAnimationFrame(frame)
  window.wkQA=function(){
    const world=document.getElementById('world'), hud=document.getElementById('hud')
    const ctx=world?.getContext('webgl2')
    let save
    try{save=JSON.parse(localStorage.getItem('eciv.city.save.1'))}catch{}
    return JSON.stringify({visible:document.visibilityState,title:document.title,url:location.protocol,agent:navigator.userAgent,photoStatus:document.getElementById("status")?.textContent,webgpu:!!document.querySelector("#display"),photo:!document.querySelector("#photo").hidden,step:document.querySelector("#boot progress")?.value,boot:document.getElementById('boot')?.innerText,world:[world?.width,world?.height],hud:[hud?.width,hud?.height],rendered,text:drawText.slice(-16),webgl:ctx?.getParameter(ctx.VERSION),vendor:ctx?.getParameter(ctx.RENDERER),GLerror:ctx?.getError(),saved:save?.played,grade:save?.grade,station:save?.station,money:save?.money})
  }
  window.tap=(...codes)=>codes.forEach(code=>{wkKey(code);wkKey(code,false)})
  window.wkKey = (code, down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}))
})()
"""#
final class Test: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    var web:WKWebView!
    var pane:NSWindow!
    var stage=0
    var waited=0
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        print("WK",message.body)
        fflush(stdout)
    }
    func start(){
        let config=WKWebViewConfiguration();config.preferences.inactiveSchedulingPolicy = .none
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name:"qa")
        config.userContentController.addUserScript(WKUserScript(source:bridge,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        let rect = NSRect(x:10,y:40,width:1024,height:620)
        pane=NSWindow(contentRect:rect,styleMask:[.borderless],backing:.buffered,defer:false)
        pane.ignoresMouseEvents=true
        pane.alphaValue=0.09
        pane.isReleasedWhenClosed=false
        web=WKWebView(frame:NSRect(x:0,y:0,width:rect.width,height:rect.height),configuration:config)
        web.navigationDelegate=self
        pane.contentView=web
        pane.level = .floating; pane.orderFront(nil)
        print("WK bundle",Bundle(for:WKWebView.self).infoDictionary?["CFBundleVersion"] ?? "?")
        web.loadFileURL(entry,allowingReadAccessTo:site)
        DispatchQueue.main.asyncAfter(deadline:.now()+220){print("Timeout");exit(4)}
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        print("File loaded")
        DispatchQueue.main.asyncAfter(deadline:.now()+1){self.exam()}
    }
    func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error){print(error);exit(2)}
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){print(error);exit(2)}
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){print("Terminated");exit(3)}
    func exam(){
        web.evaluateJavaScript("wkQA()"){result,error in
            if let err=error {print(err);exit(5)}
            let summary = result as? String ?? "?"
            print("Stage",self.stage,Date().timeIntervalSince1970,summary)
            fflush(stdout)
            if summary.contains("\"boot\"") && self.waited<70{
                self.waited += 1
                DispatchQueue.main.asyncAfter(deadline:.now()+1){self.exam()}
                return
            }
            if self.stage==6 && self.waited<80 && !summary.contains("samples ·") && !summary.contains("Could not"){
                self.waited += 1
                DispatchQueue.main.asyncAfter(deadline:.now()+1){self.exam()}
                return
            }
            let snapshot=WKSnapshotConfiguration()
            snapshot.snapshotWidth = 1024
            self.web.takeSnapshot(with:snapshot){image,error in
                if let texture=image?.tiffRepresentation, let jpg=NSBitmapImageRep(data:texture)?.representation(using:.jpeg,properties:[.compressionFactor:0.92]){
                    try? jpg.write(to:cwd.appendingPathComponent("work/final/webkit-\(self.stage).jpg"))
                }else if let err=error { print(err) }
                let actions=["tap('Enter','KeyK')","tap('KeyF')","tap('KeyT');wkKey('KeyW')","wkKey('KeyW',false);tap('KeyM')","tap('Enter')","tap('Escape','Escape','KeyP');document.getElementById('trace').click()","tap('Escape','Escape')","tap('KeyS')","tap('Enter')","tap('Enter')","tap('Escape','Escape')","tap('KeyP')","tap('Escape')"]
                if self.stage >= actions.count { self.web.stopLoading();self.pane.close();exit(0) }
                self.web.evaluateJavaScript(actions[self.stage]){result,error in
                    if let e=error {print(e)}
                    self.stage+=1
                    DispatchQueue.main.asyncAfter(deadline:.now()+(self.stage == 2 ? 3.2 : 1.1)){self.exam()}
                }
            }
        }
    }
}
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
let test=Test()
DispatchQueue.main.async{test.start()}
app.run()
