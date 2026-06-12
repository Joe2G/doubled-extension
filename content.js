// content.js
let currentVideoUrl = '';

// بدء المراقبة التكتيكية لـ يوتيوب وباقي المواقع
initDoubleDSniper();

function initDoubleDSniper() {
  const observer = new MutationObserver(() => {
    if (window.location.href !== currentVideoUrl) {
      currentVideoUrl = window.location.href;
      
      const videoDomains = ['youtube.com', 'youtu.be', 'facebook.com', 'fb.watch', 'instagram.com', 'tiktok.com', 'twitter.com', 'x.com', 'vimeo.com'];
      const isVideoSite = videoDomains.some(domain => window.location.hostname.includes(domain));
      
      if (isVideoSite) {
        chrome.runtime.sendMessage({ action: 'fetch_real_qualities', url: currentVideoUrl });
      } else {
        console.log("⏭️ تخطي الفحص (ليس موقع فيديو):", window.location.hostname);
      }
    }
    handleYouTubeIntegration();
    handleGenericVideos();
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
}

// استقبال الجودات الحقيقية من الـ background.js وحقنها في الـ Dropdown
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'render_real_qualities') {
    console.log("🎯 استلمنا الجودات بنجاح من البرنامج:", request.qualities);
    updateDropdownMenus(request.qualities);
  }
  sendResponse({ status: 'ui_updated' });
});

// باقي الدوال (handleYouTubeIntegration, handleGenericVideos, updateDropdownMenus, setupDropdownEvents)
// نفس الكود الأصلي تماماً ...
function handleYouTubeIntegration() {
  if (!window.location.hostname.includes('youtube.com')) return;

  const ytDownloadButton = document.querySelector('ytd-download-button-renderer');
  
  if (ytDownloadButton && !ytDownloadButton.classList.contains('dd-hijacked')) {
    ytDownloadButton.classList.add('dd-hijacked');
    ytDownloadButton.style.setProperty('display', 'none', 'important');

    const ddContainer = document.createElement('div');
    ddContainer.className = 'dd-youtube-menu-container';
    
    ddContainer.innerHTML = `
      <button class="dd-btn-main" type="button">
        <i class="fas fa-spinner fa-spin"></i> جاري استخراج الجودات... ▼
      </button>
      <div class="dd-dropdown-menu">
        <div class="dd-dropdown-loading">جاري فحص مسارات الفيديو عبر Double D Engine...</div>
      </div>
    `;

    ytDownloadButton.parentNode.insertBefore(ddContainer, ytDownloadButton);
    setupDropdownEvents(ddContainer);
  }
}

function handleGenericVideos() {
  if (window.location.hostname.includes('youtube.com')) return;

  const videos = document.querySelectorAll('video');
  videos.forEach(video => {
    if (video.classList.contains('dd-tracked')) return;
    video.classList.add('dd-tracked');

    const floatingBar = document.createElement('div');
    floatingBar.className = 'dd-floating-sniper';
    floatingBar.innerHTML = `
      <div class="dd-floating-trigger"><span class="dd-pulse"></span> استخراج الفيديو بواسطة Double D ▼</div>
      <div class="dd-dropdown-menu">
         <div class="dd-dropdown-loading">جاري فحص المسارات المتاحة...</div>
      </div>
    `;

    video.parentNode.appendChild(floatingBar);
    setupDropdownEvents(floatingBar);
  });
}

function updateDropdownMenus(qualitiesArray) {
  const menus = document.querySelectorAll('.dd-dropdown-menu');
  const mainButtons = document.querySelectorAll('.dd-btn-main');

  mainButtons.forEach(btn => {
    btn.innerHTML = `<i class="fas fa-cloud-download-alt"></i>Double D ▼`;
  });

  menus.forEach(menu => {
    if (qualitiesArray && qualitiesArray.length > 0) {
      menu.innerHTML = qualitiesArray.map(q => `
        <div class="dd-dropdown-item" data-rule="${q.format_id}">
          <i class="fas fa-video"></i> ${q.resolution} [${q.ext}] ${q.filesize ? `(${q.filesize})` : ''}
        </div>
      `).join('');
    } else {
      menu.innerHTML = `<div class="dd-dropdown-loading text-danger">⚠️ تعذر استخراج الجودات، اضغط لتحميل أفضل جودة تلقائية</div>`;
    }

    menu.querySelectorAll('.dd-dropdown-item').forEach(item => {
      item.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        const selectedRule = this.getAttribute('data-rule');
        
        chrome.runtime.sendMessage({
          action: 'start_video_download',
          url: window.location.href,
          qualityRule: selectedRule
        });
        menu.classList.remove('show');
      });
    });
  });
}

function setupDropdownEvents(container) {
  const trigger = container.querySelector('.dd-btn-main') || container.querySelector('.dd-floating-trigger');
  const dropdown = container.querySelector('.dd-dropdown-menu');

  trigger.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    dropdown.classList.toggle('show');
  });

  document.addEventListener('click', () => dropdown.classList.remove('show'));
}