// PWA Science Book - Progressive Web App
let currentPageIndex = 0;
const totalPages = 14;
let deferredPrompt;

// Page configuration
const pages = [
    'cover-front', 'page1', 'page2', 'page3', 'page4', 'page5',
    'page6', 'page7', 'page8', 'page9', 'page10', 'page11',
    'page12', 'page13', 'cover-back'
];

// PWA Installation
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallPrompt();
});

// Initialize the PWA
document.addEventListener('DOMContentLoaded', function() {
    initializeBook();
    setupPWA();
    registerServiceWorker();
    setupOfflineDetection();
});

function initializeBook() {
    document.querySelectorAll('.page:not(#cover-front)').forEach(page => {
        page.style.display = 'none';
    });
    
    document.getElementById('cover-front').style.display = 'flex';
    document.getElementById('cover-front').classList.add('active');
    
    updatePageIndicator();
    console.log('📚 PWA Science Book initialized');
}

// PWA Installation Functions
function showInstallPrompt() {
    const installPrompt = document.getElementById('installPrompt');
    const statusElement = document.getElementById('statusText');
    
    if (deferredPrompt && !isAppInstalled()) {
        installPrompt.style.display = 'block';
        statusElement.textContent = '📱 Install Available';
    }
}

function closeInstallPrompt() {
    document.getElementById('installPrompt').style.display = 'none';
}

async function installApp() {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
        document.getElementById('statusText').textContent = '📱 App Installed';
        closeInstallPrompt();
        deferredPrompt = null;
    }
}

function isAppInstalled() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone ||
           document.referrer.includes('android-app://');
}

// Service Worker Registration
async function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('sw.js');
            console.log('✅ Service Worker registered:', registration);
            
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                console.log('🔄 Service Worker update found');
                
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        showUpdateReady();
                    }
                });
            });
            
        } catch (error) {
            console.log('❌ Service Worker registration failed:', error);
        }
    }
}

function showUpdateReady() {
    const statusElement = document.getElementById('statusText');
    statusElement.textContent = '🔄 Update Available';
    statusElement.style.background = '#ffa726';
    
    // Auto-reload when update is ready
    setTimeout(() => {
        window.location.reload();
    }, 3000);
}

// PWA Setup
function setupPWA() {
    // Handle app launched from home screen
    if (isAppInstalled()) {
        document.getElementById('statusText').textContent = '📱 App Mode';
    }
    
    // Prevent drag and drop (improves PWA experience)
    document.addEventListener('dragstart', (e) => e.preventDefault());
    
    // Prevent context menu on long press
    document.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Enhanced offline detection
function setupOfflineDetection() {
    const statusElement = document.getElementById('statusText');
    
    function updateOnlineStatus() {
        if (navigator.onLine) {
            statusElement.style.background = '';
        } else {
            statusElement.textContent = '📴 Offline Mode';
            statusElement.style.background = '#666';
        }
    }
    
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();
}

// Enhanced page navigation with PWA optimizations
function showPage(pageIndex) {
    if (pageIndex < 0 || pageIndex >= totalPages) return;
    
    const currentPage = document.querySelector('.page.active');
    if (currentPage) {
        currentPage.classList.remove('active');
        currentPage.classList.add('exiting');
        
        setTimeout(() => {
            currentPage.classList.remove('exiting');
            currentPage.style.display = 'none';
        }, 400);
    }
    
    const newPage = document.getElementById(pages[pageIndex]);
    if (newPage) {
        newPage.style.display = 'flex';
        setTimeout(() => {
            newPage.classList.add('active');
            newPage.classList.add('entering');
            
            setTimeout(() => {
                newPage.classList.remove('entering');
            }, 400);
        }, 50);
    }
    
    currentPageIndex = pageIndex;
    updatePageIndicator();
    updateControls();
    playPageFlipSound();
    saveProgress();
}

function flipToPage(pageIndex) {
    if (pageIndex >= 0 && pageIndex < totalPages) {
        showPage(pageIndex);
    }
}

function nextPage() {
    if (currentPageIndex < totalPages - 1) {
        showPage(currentPageIndex + 1);
    } else {
        showPage(0); // Loop back to beginning
    }
}

function previousPage() {
    if (currentPageIndex > 0) {
        showPage(currentPageIndex - 1);
    }
}

function updatePageIndicator() {
    document.getElementById('current-page').textContent = currentPageIndex + 1;
}

function updateControls() {
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');
    
    prevBtn.disabled = currentPageIndex === 0;
    prevBtn.style.opacity = prevBtn.disabled ? '0.5' : '1';
    prevBtn.style.cursor = prevBtn.disabled ? 'not-allowed' : 'pointer';
    
    nextBtn.disabled = currentPageIndex === totalPages - 1;
    nextBtn.style.opacity = nextBtn.disabled ? '0.5' : '1';
    nextBtn.style.cursor = nextBtn.disabled ? 'not-allowed' : 'pointer';
}

function playPageFlipSound() {
    try {
        if (typeof AudioContext !== 'undefined') {
            const audioContext = new AudioContext();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(120, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        }
    } catch (e) {
        // Silently fail
    }
}

// Progress saving with enhanced storage
function saveProgress() {
    try {
        localStorage.setItem('scienceBookLastPage', currentPageIndex);
        localStorage.setItem('scienceBookLastVisit', Date.now());
    } catch (e) {
        console.log('Storage not available');
    }
}

function loadProgress() {
    try {
        const savedPage = localStorage.getItem('scienceBookLastPage');
        if (savedPage !== null) {
            const pageIndex = parseInt(savedPage);
            if (pageIndex >= 0 && pageIndex < totalPages) {
                setTimeout(() => {
                    if (confirm('Continue from where you left off?')) {
                        flipToPage(pageIndex);
                    }
                }, 1000);
            }
        }
    } catch (e) {
        console.log('Storage not available');
    }
}

// Enhanced keyboard navigation
document.addEventListener('keydown', function(event) {
    if (['ArrowRight', 'ArrowLeft', ' ', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
    }
    
    if (event.key === 'ArrowRight' || event.key === ' ') {
        nextPage();
    } else if (event.key === 'ArrowLeft') {
        previousPage();
    } else if (event.key === 'Home') {
        flipToPage(0);
    } else if (event.key === 'End') {
        flipToPage(totalPages - 1);
    }
});

// Enhanced touch with PWA optimizations
let touchStartX = 0;
let touchStartTime = 0;

document.addEventListener('touchstart', function(event) {
    touchStartX = event.changedTouches[0].screenX;
    touchStartTime = Date.now();
});

document.addEventListener('touchend', function(event) {
    const touchEndX = event.changedTouches[0].screenX;
    const touchEndTime = Date.now();
    const deltaX = touchEndX - touchStartX;
    const deltaTime = touchEndTime - touchStartTime;
    
    if (Math.abs(deltaX) > 50 && deltaTime < 300) {
        if (deltaX < 0) {
            nextPage();
        } else {
            previousPage();
        }
    }
});

// Ripple effect for PWA
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.start-btn, .control-btn, .content-item').forEach(button => {
        button.addEventListener('click', function(e) {
            createRippleEffect(this, e);
        });
    });
});

function createRippleEffect(element, event) {
    const ripple = document.createElement('span');
    const rect = element.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;
    
    ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.6);
        transform: scale(0);
        animation: ripple 0.6s linear;
        width: ${size}px;
        height: ${size}px;
        left: ${x}px;
        top: ${y}px;
        pointer-events: none;
    `;
    
    element.style.position = 'relative';
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    
    setTimeout(() => {
        ripple.remove();
    }, 600);
}

// Add ripple animation CSS
if (!document.querySelector('style[data-ripple]')) {
    const style = document.createElement('style');
    style.setAttribute('data-ripple', 'true');
    style.textContent = `@keyframes ripple { to { transform: scale(4); opacity: 0; } }`;
    document.head.appendChild(style);
}

// Parallax effect
let mouseMoveTimeout;
document.addEventListener('mousemove', function(e) {
    clearTimeout(mouseMoveTimeout);
    
    const book = document.querySelector('.book');
    const xAxis = (window.innerWidth / 2 - e.pageX) / 25;
    const yAxis = (window.innerHeight / 2 - e.pageY) / 25;
    
    book.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
    book.style.transition = 'transform 0.1s ease';
    
    mouseMoveTimeout = setTimeout(() => {
        book.style.transition = 'transform 0.5s ease';
        book.style.transform = 'rotateY(0deg) rotateX(0deg)';
    }, 100);
});

// Save progress and load on start
window.addEventListener('beforeunload', saveProgress);
setTimeout(loadProgress, 500);

// Export functions
window.flipToPage = flipToPage;
window.nextPage = nextPage;
window.previousPage = previousPage;
window.installApp = installApp;
window.closeInstallPrompt = closeInstallPrompt;