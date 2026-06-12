// فتح اتصال دائم ومستقر مع البرنامج الرئيسي com.joe.doubled لتبادل البيانات الحية
let nativePort = null;

function connectToNativeHost() {
  nativePort = chrome.runtime.connectNative('com.joe.doubled');
  
  nativePort.onMessage.addListener((message) => {
    console.log("📥 استقبلنا بيانات حية من المحرك الرئيسي:", message);
    if (message.action === 'video_qualities_response') {
      broadcastToContentScripts({
        action: 'render_real_qualities',
        qualities: message.qualities
      });
    }
  });

  nativePort.onDisconnect.addListener(() => {
    console.log("⚠️ تم قطع الاتصال بالمحرك، جاري إعادة الاتصال التلقائي...");
    nativePort = null;
    setTimeout(connectToNativeHost, 2000);
  });
}

connectToNativeHost();

function broadcastToContentScripts(message) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, message).catch(() => {});
    });
  });
}

// ==========================================
// 🔥 رادار قنص روابط الميديا من الشبكة (النسخة الخارقة)
// ==========================================
const sniffedPages = new Set(); 

chrome.webRequest.onBeforeRequest.addListener(
  function(details) {
    // تجاهل الطلبات اللي ملهاش تاب (Background requests)
    if (details.tabId < 0) return; 

    const url = details.url;

    if (
      url.includes(".m3u8") || 
      url.includes(".mpd")  || 
      url.includes("videoplayback") 
    ) {
      // 💡 التعديل السحري: جلب الرابط الكامل للفيديو من التاب مباشرة
      chrome.tabs.get(details.tabId, (tab) => {
        if (chrome.runtime.lastError || !tab || !tab.url) return;
        
        const fullPageUrl = tab.url; // مثال: https://www.youtube.com/watch?v=12345

        // منع الإغراق (Flood Prevention)
        if (sniffedPages.has(fullPageUrl)) return;
        sniffedPages.add(fullPageUrl);
        setTimeout(() => sniffedPages.delete(fullPageUrl), 10000);

        console.log("🎯 رادار Double-D قفش ميديا من الصفحة:", fullPageUrl);

        if (nativePort) {
          nativePort.postMessage({ 
            action: 'sniffed_media_url', 
            url: url,
            pageUrl: fullPageUrl // إرسال الرابط السليم 100% للبرنامج
          });
        }
      });
    }
  },
  { urls: ["<all_urls>"] }
);

// مراقبة التنزيلات العادية للملفات
chrome.downloads.onCreated.addListener((downloadItem) => {
  if (downloadItem.url.startsWith('http')) {
    if (downloadItem.mime === 'video/mp4' || downloadItem.url.includes('googlevideo.com') || downloadItem.url.includes('youtube.com')) return;

    chrome.downloads.cancel(downloadItem.id);
    console.log("🎯 قفشنا رابط تحميل ملف عادي:", downloadItem.url);

    if (nativePort) {
      nativePort.postMessage({ action: 'direct_download', url: downloadItem.url });
    }
  }
});

// ==========================================
// 🔌 استقبال الأوامر من صفحة الويب (المنيو) وتمريرها للبرنامج
// ==========================================
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!nativePort) {
    sendResponse({ status: 'no_native_port' });
    return true;
  }

  // في حالة الفحص اليدوي (Fallback) لو الرادار مقفشش حاجة
  if (request.action === 'fetch_real_qualities') {
    nativePort.postMessage({ action: 'analyze_video', url: request.url });
  } 
  // استلام ضغطة اليوزر على الجودة المطلوبة للتحميل
  else if (request.action === 'start_video_download') {
    console.log("🚀 أمر صريح بالتحميل بالجودة المطلوبة:", request.qualityRule);
    nativePort.postMessage({
      action: 'execute_download',
      url: request.url,
      qualityRule: request.qualityRule
    });
  }
  
  sendResponse({ status: 'processed' });
  return true;
});