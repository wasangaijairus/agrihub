// AgriHub PWA Install Banner
// This script shows an install prompt for the PWA

class PWAInstaller {
    constructor() {
        this.deferredPrompt = null;
        this.init();
    }

    init() {
        // Listen for the beforeinstallprompt event
        window.addEventListener('beforeinstallprompt', (e) => {
            // Prevent Chrome 67 and earlier from automatically showing the prompt
            e.preventDefault();
            // Store the event for later use
            this.deferredPrompt = e;
            // Show custom install banner after a short delay
            setTimeout(() => this.showInstallBanner(), 3000);
        });

        // Listen for successful installation
        window.addEventListener('appinstalled', (e) => {
            console.log('PWA installed successfully');
            this.hideInstallBanner();
            this.deferredPrompt = null;
        });

        // Check if already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            console.log('App is running in standalone mode');
        }
    }

    showInstallBanner() {
        if (this.deferredPrompt && !this.isAlreadyInstalled()) {
            // Create the install banner
            const banner = document.createElement('div');
            banner.id = 'pwa-install-banner';
            banner.innerHTML = `
                <div class="pwa-banner-content">
                    <img src="images/agrihublogo.png" alt="AgriHub" class="pwa-banner-icon">
                    <div class="pwa-banner-text">
                        <strong>Install AgriHub</strong>
                        <span>Add to home screen for the best experience</span>
                    </div>
                    <button id="pwa-install-btn" class="pwa-install-btn">Install</button>
                    <button id="pwa-dismiss-btn" class="pwa-dismiss-btn" aria-label="Dismiss">&times;</button>
                </div>
            `;

            // Add styles
            this.addBannerStyles();

            // Add to page
            document.body.appendChild(banner);

            // Add event listeners
            document.getElementById('pwa-install-btn').addEventListener('click', () => this.install());
            document.getElementById('pwa-dismiss-btn').addEventListener('click', () => this.dismissBanner());
        }
    }

    addBannerStyles() {
        const style = document.createElement('style');
        style.textContent = `
            #pwa-install-banner {
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                background: white;
                box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
                z-index: 9999;
                padding: 12px 16px;
                animation: slideUp 0.3s ease-out;
            }
            @keyframes slideUp {
                from { transform: translateY(100%); }
                to { transform: translateY(0); }
            }
            .pwa-banner-content {
                display: flex;
                align-items: center;
                max-width: 600px;
                margin: 0 auto;
                gap: 12px;
            }
            .pwa-banner-icon {
                width: 40px;
                height: 40px;
                border-radius: 8px;
                object-fit: cover;
            }
            .pwa-banner-text {
                flex: 1;
                display: flex;
                flex-direction: column;
            }
            .pwa-banner-text strong {
                color: #1B5E20;
                font-size: 14px;
            }
            .pwa-banner-text span {
                color: #666;
                font-size: 12px;
            }
            .pwa-install-btn {
                background: #4CAF50;
                color: white;
                border: none;
                padding: 8px 20px;
                border-radius: 20px;
                font-weight: 600;
                cursor: pointer;
                font-size: 14px;
                transition: background 0.2s;
            }
            .pwa-install-btn:hover {
                background: #388E3C;
            }
            .pwa-dismiss-btn {
                background: transparent;
                border: none;
                font-size: 24px;
                color: #999;
                cursor: pointer;
                padding: 0 8px;
                line-height: 1;
            }
            .pwa-dismiss-btn:hover {
                color: #666;
            }
            @media (max-width: 480px) {
                .pwa-banner-content {
                    flex-wrap: wrap;
                }
                .pwa-banner-text {
                    flex: 1 1 calc(100% - 60px);
                }
                .pwa-install-btn {
                    width: 100%;
                    margin-top: 8px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    async install() {
        if (!this.deferredPrompt) return;

        // Show the prompt
        this.deferredPrompt.prompt();

        // Wait for the user to respond
        const { outcome } = await this.deferredPrompt.userChoice;
        console.log('Install prompt outcome:', outcome);

        if (outcome === 'accepted') {
            this.hideInstallBanner();
        }

        this.deferredPrompt = null;
    }

    dismissBanner() {
        this.hideInstallBanner();
        // Store preference in localStorage
        localStorage.setItem('pwa-install-dismissed', 'true');
    }

    hideInstallBanner() {
        const banner = document.getElementById('pwa-install-banner');
        if (banner) {
            banner.remove();
        }
    }

    isAlreadyInstalled() {
        // Check if already dismissed
        if (localStorage.getItem('pwa-install-dismissed') === 'true') {
            return true;
        }
        // Check if running in standalone mode
        if (window.matchMedia('(display-mode: standalone)').matches) {
            return true;
        }
        return false;
    }
}

// Initialize PWA installer when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new PWAInstaller();
});
