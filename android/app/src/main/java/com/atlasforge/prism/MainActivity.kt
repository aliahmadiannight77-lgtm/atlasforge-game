package com.atlasforge.prism

import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.database.Cursor
import android.database.MatrixCursor
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import android.provider.Settings
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import android.net.http.SslError
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import javax.net.ssl.HttpsURLConnection

/** Secure native Kotlin host for the packaged WebGL arcade game. */
class MainActivity : Activity() {
    private lateinit var browser: WebView
    private val worker = Executors.newSingleThreadExecutor()
    private val updating = AtomicBoolean(false)
    private var trustedPage = false
    private var waitingPermission = false
    private var pendingVerifiedApk: File? = null
    private var pendingVersion = ""
    private var currentDialog: AlertDialog? = null
    private val installedVersion by lazy { packageManager.getPackageInfo(packageName, 0) }

    companion object {
        private const val LOCAL_HOST = "appassets.androidplatform.net"
        private const val LOCAL_START = "https://appassets.androidplatform.net/arcade/index.html"
        private const val ART_HOST = "atlasforge-3d.codebox-lab.workers.dev"
        private const val MANIFEST_URL = "https://raw.githubusercontent.com/aliahmadiannight77-lgtm/atlasforge-game/main/arcade/release.json"
        private const val OWNER_REPO = "/aliahmadiannight77-lgtm/atlasforge-game/releases/download/"
        private const val ASSET_NAME = "AtlasForge-Prism-Android.apk"
        private const val MAX_APK = 314572800L // 300 MiB safety cap
        private const val MAX_MANIFEST = 65536
        private const val CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://atlasforge-3d.codebox-lab.workers.dev https://raw.githubusercontent.com; font-src 'self' data:; worker-src 'self' blob:; media-src 'self' data: blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        immersive()
        WebView.setWebContentsDebuggingEnabled(false)
        CookieManager.getInstance().setAcceptCookie(false)
        browser = WebView(this)
        browser.setBackgroundColor(0xff071827.toInt())
        browser.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            @Suppress("DEPRECATION")
            allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            allowUniversalAccessFromFileURLs = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            mediaPlaybackRequiresUserGesture = true
            setGeolocationEnabled(false)
            builtInZoomControls = false
            displayZoomControls = false
            if (Build.VERSION.SDK_INT >= 26) safeBrowsingEnabled = true
        }
        browser.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) { request.deny() }
            override fun onGeolocationPermissionsShowPrompt(origin: String?, callback: android.webkit.GeolocationPermissions.Callback?) {
                callback?.invoke(origin, false, false)
            }
        }
        browser.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = !isPackagedOrigin(request.url)
            @Deprecated("Compatibility with older WebView versions")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean = !isPackagedOrigin(Uri.parse(url))
            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                trustedPage = url != null && isPackagedOrigin(Uri.parse(url))
                if (!trustedPage) view.stopLoading()
            }
            override fun onPageFinished(view: WebView, url: String?) {
                trustedPage = url != null && isPackagedOrigin(Uri.parse(url))
            }
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val uri = request.url
                if (request.method != "GET" && request.method != "HEAD") return blocked()
                if (isPackagedOrigin(uri)) return packaged(uri)
                // Remote resources are limited to visual GLB catalog downloads.
                if (!request.isForMainFrame && uri.toString() == MANIFEST_URL) return null
                val path = uri.path.orEmpty()
                if (request.isForMainFrame || !validHttps(uri) || uri.host != ART_HOST ||
                    !path.startsWith("/models/") || !path.endsWith(".glb", true)) return blocked()
                return null
            }
            override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) { handler.cancel() }
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                trustedPage = false
                (view.parent as? android.view.ViewGroup)?.removeView(view)
                view.destroy()
                AlertDialog.Builder(this@MainActivity).setTitle("خطای موتور گرافیکی")
                    .setMessage("موتور WebGL دستگاه متوقف شد. بازی را دوباره باز کنید.")
                    .setPositiveButton("باز کردن دوباره") { _, _ -> recreate() }
                    .setNegativeButton("خروج") { _, _ -> finish() }.setCancelable(false).show()
                return true
            }
        }
        browser.addJavascriptInterface(PrismBridge(), "PrismAndroid")
        browser.setDownloadListener { _, _, _, _, _ -> toast("دانلود و به‌روزرسانی فقط از منوی داخلی بازی امکان‌پذیر است.") }
        setContentView(browser)
        browser.loadUrl(LOCAL_START)
    }

    private fun immersive() {
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
    }
    override fun onWindowFocusChanged(hasFocus: Boolean) { super.onWindowFocusChanged(hasFocus); if (hasFocus) immersive() }

    private fun validHttps(uri: Uri): Boolean = uri.scheme == "https" && uri.userInfo == null && (uri.port == -1 || uri.port == 443)
    private fun isPackagedOrigin(uri: Uri): Boolean =
        validHttps(uri) && uri.host == LOCAL_HOST && uri.path?.startsWith("/arcade/") == true

    private fun blocked(): WebResourceResponse = WebResourceResponse(
        "text/plain", "utf-8", 403, "Forbidden", mapOf("Cache-Control" to "no-store"),
        ByteArrayInputStream("Blocked".toByteArray(Charsets.UTF_8))
    )
    private fun packaged(uri: Uri): WebResourceResponse {
        val parts = uri.pathSegments
        if (parts.isEmpty() || parts[0] != "arcade" || parts.any { it == ".." || it == "." || it.contains('/') || it.contains('\\') || it.contains('\u0000') }) return blocked()
        val asset = if (parts.size == 1 || uri.path?.endsWith('/') == true) "arcade/index.html" else parts.joinToString("/")
        return try {
            val suffix = asset.substringAfterLast('.', "").lowercase()
            val mime = when (suffix) {
                "html","htm" -> "text/html"; "css" -> "text/css"; "js","mjs" -> "application/javascript"
                "json" -> "application/json"; "glb" -> "model/gltf-binary"; "gltf" -> "model/gltf+json"
                "png" -> "image/png"; "jpg","jpeg" -> "image/jpeg"; "svg" -> "image/svg+xml"; "webp" -> "image/webp"
                "wasm" -> "application/wasm"; "mp3" -> "audio/mpeg"; "wav" -> "audio/wav"; "ogg" -> "audio/ogg"
                "woff" -> "font/woff"; "woff2" -> "font/woff2"; "txt","md" -> "text/plain"; else -> "application/octet-stream"
            }
            val text = mime.startsWith("text/") || mime.startsWith("application/javascript") || mime == "application/json" || mime == "model/gltf+json"
            WebResourceResponse(mime, if(text) "utf-8" else null, 200, "OK",
                mapOf("Content-Security-Policy" to CSP, "X-Content-Type-Options" to "nosniff", "Cache-Control" to "no-cache"), assets.open(asset))
        } catch (_: Exception) {
            WebResourceResponse("text/plain", "utf-8", 404, "Not Found", mapOf("Cache-Control" to "no-store"),
                ByteArrayInputStream("Not found".toByteArray(Charsets.UTF_8)))
        }
    }

    inner class PrismBridge {
        @JavascriptInterface fun getVersion(): String = installedVersion.versionName ?: "1.0.0"
        @JavascriptInterface fun getVersionCode(): Int = versionCode(installedVersion).coerceAtMost(Int.MAX_VALUE.toLong()).toInt()
        @JavascriptInterface fun checkForUpdate() { runOnUiThread { if (trustedPage && !isFinishing) startUpdateCheck() } }
        @JavascriptInterface fun installUpdate() { checkForUpdate() }
    }

    private fun versionCode(info: PackageInfo): Long =
        if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else @Suppress("DEPRECATION") info.versionCode.toLong()

    private fun event(status: String, version: String = "", message: String = "") {
        if (!trustedPage || isFinishing || isDestroyed) return
        val payload = JSONObject().put("status", status).put("version", version).put("message", message)
        browser.evaluateJavascript("window.dispatchEvent(new CustomEvent('prism-android-update',{detail:${payload}}));", null)
    }
    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()
    private fun dialog(title: String, message: String, positive: String = "باشه", ok: (() -> Unit)? = null) {
        if (isFinishing || isDestroyed) return
        currentDialog?.dismiss()
        val b = AlertDialog.Builder(this).setTitle(title).setMessage(message).setPositiveButton(positive) { _, _ -> ok?.invoke() }
        if(ok != null) b.setNegativeButton("انصراف", null)
        currentDialog=b.show()
    }

    private data class UpdateSpec(val version:String,val code:Long,val url:URL,val hash:String)

    private fun startUpdateCheck() {
        if (!updating.compareAndSet(false,true)) { toast("در حال بررسی یا دانلود به‌روزرسانی…");return }
        event("checking",message="Checking signed release")
        worker.execute {
            try {
                val spec=readUpdateSpec()
                runOnUiThread {
                    updating.set(false)
                    if(isFinishing||isDestroyed)return@runOnUiThread
                    if(spec.code<=versionCode(installedVersion)) {
                        event("current",installedVersion.versionName.orEmpty(),"نسخه نصب شده به‌روز است.")
                        dialog("AtlasForge Prism","نسخه نصب شده به‌روز است.")
                    } else {
                        event("available",spec.version,"Signed APK available")
                        dialog("نسخه ${spec.version} آماده است","نسخه جدید از مخزن رسمی دریافت می‌شود. ابتدا SHA-256، نام بسته و امضای برنامه بررسی می‌شوند؛ سپس تأیید نصب در اندروید نمایش داده می‌شود.","دانلود") { downloadUpdate(spec) }
                    }
                }
            }catch(e:Exception){runOnUiThread{updating.set(false);event("error",message="Update check failed");dialog("بررسی به‌روزرسانی ناموفق","اتصال اینترنت یا فایل نسخه رسمی را بررسی کنید.")}}
        }
    }
    private fun readUpdateSpec(): UpdateSpec {
        val data=withHttps(URL(MANIFEST_URL),false){ conn -> readBounded(conn.inputStream,MAX_MANIFEST) }
        val root=JSONObject(String(data,Charsets.UTF_8))
        val version=root.getString("version")
        require(version.matches(Regex("^(0|[1-9][0-9]{0,5})\\.(0|[1-9][0-9]{0,5})\\.(0|[1-9][0-9]{0,5})$")))
        val info=root.getJSONObject("android")
        val code=info.getLong("versionCode")
        require(code in 1..Int.MAX_VALUE.toLong())
        val hash=info.getString("sha256").lowercase()
        require(hash.matches(Regex("^[0-9a-f]{64}$")) && hash.any { it != '0' })
        val url=URL(info.getString("url"))
        require(officialApkUrl(url) && url.path == "${OWNER_REPO}v$version/$ASSET_NAME")
        return UpdateSpec(version,code,url,hash)
    }

    private fun officialApkUrl(url:URL):Boolean {
        val suffix=url.path.removePrefix(OWNER_REPO)
        return url.protocol=="https" && url.host=="github.com" && url.userInfo==null &&
            (url.port==-1||url.port==443) && url.query==null && url.ref==null &&
            url.path.startsWith(OWNER_REPO) && suffix.matches(Regex("^[A-Za-z0-9._-]+/${Regex.escape(ASSET_NAME)}$"))
    }
    private fun officialRedirect(url:URL, apk:Boolean):Boolean {
        if(url.protocol!="https"||url.userInfo!=null||(url.port!=-1&&url.port!=443)||url.ref!=null)return false
        if(!apk)return url.toString()==MANIFEST_URL
        return if(url.host=="github.com")officialApkUrl(url)
        else url.host in setOf("release-assets.githubusercontent.com","objects.githubusercontent.com","github-releases.githubusercontent.com")
    }
    private fun <R> withHttps(initial:URL,apk:Boolean,read:(HttpsURLConnection)->R):R {
        require(if(apk) officialApkUrl(initial) else initial.toString()==MANIFEST_URL)
        var url=initial
        repeat(6) {
            require(officialRedirect(url,apk))
            val conn=url.openConnection() as HttpsURLConnection
            conn.connectTimeout=15000;conn.readTimeout=30000;conn.instanceFollowRedirects=false
            conn.setRequestProperty("Accept-Encoding","identity")
            conn.setRequestProperty("User-Agent","AtlasForge-Prism-Android/${installedVersion.versionName}")
            try {
                val status=conn.responseCode
                if(status in 300..399) {
                    val location=conn.getHeaderField("Location")?:error("Missing redirect")
                    url=URL(url,location)
                }else {
                    require(status==200)
                    return read(conn)
                }
            }finally{conn.disconnect()}
        }
        error("Too many redirects")
    }
    private fun readBounded(input:InputStream,limit:Int):ByteArray = input.use { inputStream ->
        val output=java.io.ByteArrayOutputStream()
        val buffer=ByteArray(8192)
        var count:Int
        while(inputStream.read(buffer).also{count=it}!=-1){require(output.size()+count<=limit);output.write(buffer,0,count)}
        output.toByteArray()
    }
    private fun downloadUpdate(spec:UpdateSpec) {
        if(!updating.compareAndSet(false,true))return
        event("downloading",spec.version,"Downloading verified APK")
        toast("در حال دانلود نسخه ${spec.version}…")
        worker.execute{
            val dir=File(cacheDir,"updates").apply{mkdirs()}
            val temp=File(dir,"pending-unverified.apk")
            val verified=File(dir,"prism-update.apk")
            try {
                temp.delete();verified.delete()
                val digest=MessageDigest.getInstance("SHA-256")
                withHttps(spec.url,true){conn->
                    val size=conn.contentLengthLong
                    require(size==-1L||size in 1..MAX_APK)
                    conn.inputStream.use{input->FileOutputStream(temp).use{output->
                        val buffer=ByteArray(64*1024)
                        var count:Int;var total=0L
                        while(input.read(buffer).also{count=it}!=-1){
                            total+=count;require(total<=MAX_APK);digest.update(buffer,0,count);output.write(buffer,0,count)
                        }
                        require(total>0);if(size>=0)require(total==size)
                    }}
                }
                require(digest.digest().toHex()==spec.hash)
                validatePackage(temp,spec)
                require(temp.renameTo(verified))
                runOnUiThread{updating.set(false);if(isFinishing||isDestroyed)return@runOnUiThread
                    pendingVerifiedApk=verified;pendingVersion=spec.version
                    askInstallerPermission()
                }
            }catch(e:Exception){temp.delete();verified.delete();runOnUiThread{updating.set(false);event("error",spec.version,"APK verification failed");dialog("فایل به‌روزرسانی تأیید نشد","دانلود، SHA-256 یا امضای نسخه معتبر نیست؛ هیچ فایلی نصب نشد.")}}
        }
    }
    private fun ByteArray.toHex():String=joinToString(""){"%02x".format(it.toInt() and 255)}
    private fun signatures(info:PackageInfo):Set<String>{
        @Suppress("DEPRECATION")
        val certs=if(Build.VERSION.SDK_INT>=28)info.signingInfo?.apkContentsSigners else info.signatures
        return certs.orEmpty().map{MessageDigest.getInstance("SHA-256").digest(it.toByteArray()).toHex()}.toSet()
    }
    private fun validatePackage(apk:File,spec:UpdateSpec){
        @Suppress("DEPRECATION")
        val flags=if(Build.VERSION.SDK_INT>=28)PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
        @Suppress("DEPRECATION")
        val archive=packageManager.getPackageArchiveInfo(apk.absolutePath,flags)?:error("Not an APK")
        @Suppress("DEPRECATION")
        val installed=packageManager.getPackageInfo(packageName,flags)
        require(archive.packageName==packageName&&archive.versionName==spec.version&&versionCode(archive)==spec.code&&spec.code>versionCode(installed))
        val archiveCerts=signatures(archive);require(archiveCerts.isNotEmpty()&&archiveCerts==signatures(installed))
    }
    private fun askInstallerPermission(){
        val apk=pendingVerifiedApk?:return
        if(!apk.isFile){pendingVerifiedApk=null;dialog("فایل پیدا نشد","به‌روزرسانی را دوباره دانلود کنید.");return}
        if(Build.VERSION.SDK_INT>=26&&!packageManager.canRequestPackageInstalls()){
            dialog("مجوز نصب به‌روزرسانی","اندروید برای نمایش نصب‌کننده نسخه رسمی باید اجازه نصب از این برنامه را دریافت کند. تأیید نهایی نصب همچنان با شماست.","تنظیم مجوز"){
                waitingPermission=true
                try {startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:$packageName")))}
                catch(_:ActivityNotFoundException){waitingPermission=false;toast("مجوز نصب را در تنظیمات اندروید فعال کنید.")}
            }
        }else{
            dialog("به‌روزرسانی تأیید شد","امضا و هش نسخه ${pendingVersion} تأیید شده‌اند. نصب‌کننده اندروید را باز می‌کنید؟","باز کردن نصب‌کننده"){
                if(trustedPage){
                    val detail=JSONObject().put("version",pendingVersion).put("platform","android")
                    browser.evaluateJavascript("window.dispatchEvent(new CustomEvent('prism-before-update',{detail:$detail}));"){launchInstaller(apk)}
                }else launchInstaller(apk)
            }
        }
    }
    private fun launchInstaller(apk:File) {
        if(apk != pendingVerifiedApk || !apk.isFile)return
        val uri=Uri.parse("content://$packageName.updates/prism-update.apk")
        try {
            startActivity(Intent(Intent.ACTION_VIEW).apply{
                setDataAndType(uri,"application/vnd.android.package-archive")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                clipData=android.content.ClipData.newRawUri("AtlasForge verified APK",uri)
            })
            event("installer",pendingVersion,"Android installer opened")
        }catch(_:ActivityNotFoundException){dialog("نصب‌کننده موجود نیست","اندروید نصب‌کننده فایل APK را پیدا نکرد.")}
    }
    override fun onResume(){
        super.onResume();if(::browser.isInitialized)browser.onResume()
        immersive()
        if(waitingPermission&&Build.VERSION.SDK_INT>=26){
            waitingPermission=false
            if(packageManager.canRequestPackageInstalls())askInstallerPermission()
        }
    }
    override fun onPause(){if(::browser.isInitialized)browser.onPause();super.onPause()}
    @Deprecated("Back compatibility for API 24+")
    override fun onBackPressed(){
        if(trustedPage&&::browser.isInitialized){
            browser.evaluateJavascript("try{var s=window.prismStatus&&window.prismStatus();if(s&&s.view==='menu'){ 'menu' }else{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true})); 'game'}}catch(e){'menu'}"){result->
                if(result=="\"menu\"")dialog("خروج از بازی","بازی بسته شود؟","خروج"){finish()}
            }
        }else finish()
    }
    override fun onDestroy(){
        trustedPage=false;currentDialog?.dismiss();worker.shutdownNow()
        if(::browser.isInitialized){browser.removeJavascriptInterface("PrismAndroid");(browser.parent as? android.view.ViewGroup)?.removeView(browser);browser.destroy()}
        super.onDestroy()
    }
}

/** URI grants expose one verified private-cache APK, never arbitrary paths. */
class UpdateApkProvider : ContentProvider() {
    override fun onCreate():Boolean=true
    private fun apk(uri:Uri):File {
        require(uri.authority==context!!.packageName+".updates"&&uri.path=="/prism-update.apk")
        return File(File(context!!.cacheDir,"updates"),"prism-update.apk")
    }
    override fun getType(uri:Uri):String{apk(uri);return "application/vnd.android.package-archive"}
    override fun openFile(uri:Uri,mode:String):ParcelFileDescriptor{
        require(mode=="r")
        return ParcelFileDescriptor.open(apk(uri),ParcelFileDescriptor.MODE_READ_ONLY)
    }
    override fun query(uri:Uri,projection:Array<out String>?,selection:String?,selectionArgs:Array<out String>?,sortOrder:String?):Cursor {
        val f=apk(uri)
        val cols=projection?.toList()?:listOf(OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE)
        return MatrixCursor(cols.toTypedArray()).apply{addRow(cols.map{when(it){OpenableColumns.DISPLAY_NAME->"AtlasForge-Prism-Android.apk";OpenableColumns.SIZE->f.length();else->null}})}
    }
    override fun insert(uri:Uri,values:ContentValues?):Uri?=null
    override fun delete(uri:Uri,selection:String?,selectionArgs:Array<out String>?):Int=0
    override fun update(uri:Uri,values:ContentValues?,selection:String?,selectionArgs:Array<out String>?):Int=0
}
