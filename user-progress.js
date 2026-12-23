/**
 * User Progress Manager - Hệ thống lưu tiến trình học tập
 * Tích hợp Firebase Auth + Firestore + LocalStorage fallback
 */

class UserProgressManager {
  constructor() {
    this.user = null;
    this.isOnline = navigator.onLine;
    this.syncQueue = [];
    this.lastSync = 0;
    this.unsubscribeAuth = null;
    this.authModal = null;
    
    // Listen for online/offline
    window.addEventListener('online', () => { this.isOnline = true; this.flushSyncQueue(); });
    window.addEventListener('offline', () => { this.isOnline = false; });
  }

  /**
   * Khởi tạo hệ thống
   */
  async init() {
    const { auth, onAuthStateChanged } = window.Firebase;
    
    return new Promise((resolve) => {
      this.unsubscribeAuth = onAuthStateChanged((user) => {
        this.user = user;
        this.updateAuthUI();
        
        if (user) {
          this.loadProgressFromCloud();
          this.startAutoSync();
        } else {
          this.loadProgressFromLocal();
        }
        
        this.updateStatsUI();
        resolve(user);
      });
    });
  }

  // ========== AUTH UI ==========
  
  updateAuthUI() {
    const authArea = document.getElementById('auth-area');
    if (!authArea) return;

    if (this.user) {
      const displayName = this.user.displayName || this.user.email?.split('@')[0] || 'Người dùng';
      const photoURL = this.user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${this.user.uid}`;
      
      authArea.innerHTML = `
        <div class="flex items-center gap-2">
          <img src="${this.user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${this.user.uid}`}" 
               class="w-8 h-8 rounded-full border-2 border-blue-200 dark:border-blue-700" 
               alt="Avatar">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-200 hidden sm:inline">${displayName}</span>
          <button id="btn-signout" class="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 hover:underline px-2 py-1 rounded transition">
            Đăng xuất
          </button>
        </div>
      `;
      document.getElementById('btn-signout')?.addEventListener('click', () => this.signOut());
    } else {
      authArea.innerHTML = `
        <button id="btn-signin" class="mode-btn" data-mode="auth">
          <i class="fas fa-user mr-1"></i> Đăng nhập
        </button>
      `;
      document.getElementById('btn-signin')?.addEventListener('click', () => this.showAuthModal());
    }
  }

  // ========== AUTH METHODS ==========
  
  async signInWithGoogle() {
    const { auth, signInWithPopup, googleProvider } = window.Firebase;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google sign in error:', error);
      this.showError('Đăng nhập Google thất bại: ' + error.message);
    }
  }

  async signInWithGithub() {
    const { auth, signInWithPopup, githubProvider } = window.Firebase;
    try {
      await signInWithPopup(auth, githubProvider);
    } catch (error) {
      console.error('Github sign in error:', error);
      this.showError('Đăng nhập Github thất bại: ' + error.message);
    }
  }

  async signInWithEmail(email, password) {
    const { auth, signInWithEmailAndPassword } = window.Firebase;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      this.closeAuthModal();
    } catch (error) {
      console.error('Email sign in error:', error);
      this.showError('Đăng nhập thất bại: ' + this.getAuthErrorMessage(error.code));
    }
  }

  async signUpWithEmail(email, password) {
    const { auth, createUserWithEmailAndPassword, updateProfile } = window.Firebase;
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      // Update display name
      if (result.user) {
        await updateProfile(result.user, {
          displayName: email.split('@')[0]
        });
      }
      this.closeAuthModal();
    } catch (error) {
      console.error('Sign up error:', error);
      this.showError('Đăng ký thất bại: ' + this.getAuthErrorMessage(error.code));
    }
  }

  async signOut() {
    const { auth, signOut } = window.Firebase;
    try {
      await signOut(auth);
      this.user = null;
      this.updateAuthUI();
      this.clearLocalProgress();
      this.showToast('Đã đăng xuất');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }

  // ========== AUTH MODAL ==========
  
  showAuthModal() {
    if (this.authModal) {
      this.authModal.remove();
    }

    this.authModal = document.createElement('div');
    this.authModal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm';
    this.authModal.innerHTML = `
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-xl animate-slide-up">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-xl font-bold text-gray-900 dark:text-white" id="auth-modal-title">Đăng nhập</h2>
          <button id="auth-close" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl">&times;</button>
        </div>
        
        <div id="auth-forms">
          <!-- Email Form -->
          <form id="email-form" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input type="email" id="auth-email" required autocomplete="email" 
                     class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mật khẩu</label>
              <input type="password" id="auth-password" required autocomplete="current-password"
                     class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            </div>
            <div id="auth-error" class="text-red-500 text-sm hidden"></div>
            <button type="submit" id="auth-submit" class="w-full py-2 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition">
              Đăng nhập
            </button>
          </form>

          <div class="relative my-4">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-gray-200 dark:border-gray-700"></div>
            </div>
            <div class="relative flex justify-center text-sm">
              <span class="px-2 bg-white dark:bg-gray-800 text-gray-500">Hoặc</span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <button type="button" id="btn-google" class="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
              <svg class="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              Google
            </button>
            <button type="button" id="btn-github" class="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 19.797 24 15.296 24 12c0-6.627-5.373-12-12-12z"/></svg>
              Github
            </button>
          </div>

          <p class="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
            Chưa có tài khoản? <button type="button" id="switch-to-signup" class="text-blue-600 hover:underline">Đăng ký</button>
          </p>
        </div>
      </div>
    `;

    document.body.appendChild(this.authModal);
    
    // Event listeners
    this.authModal.querySelector('#auth-close').onclick = () => this.closeAuthModal();
    this.authModal.onclick = (e) => { if (e.target === this.authModal) this.closeAuthModal(); };
    
    this.authModal.querySelector('#btn-google').onclick = () => this.signInWithGoogle();
    this.authModal.querySelector('#btn-github').onclick = () => this.signInWithGithub();
    
    this.authModal.querySelector('#email-form').onsubmit = (e) => {
      e.preventDefault();
      const email = this.authModal.querySelector('#auth-email').value;
      const password = this.authModal.querySelector('#auth-password').value;
      this.signInWithEmail(email, password);
    };

    this.authModal.querySelector('#switch-to-signup').onclick = () => this.showSignUpForm();
  }

  showSignUpForm() {
    const formsContainer = this.authModal.querySelector('#auth-forms');
    formsContainer.innerHTML = `
      <form id="signup-form" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
          <input type="email" id="signup-email" required autocomplete="email"
                 class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mật khẩu</label>
          <input type="password" id="signup-password" required minlength="6" autocomplete="new-password"
                 class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Xác nhận mật khẩu</label>
          <input type="password" id="signup-confirm" required minlength="6" autocomplete="new-password"
                 class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent">
        </div>
        <div id="auth-error" class="text-red-500 text-sm hidden"></div>
        <button type="submit" id="auth-submit" class="w-full py-2 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition">
          Đăng ký
        </button>
      </form>

      <div class="relative my-4">
        <div class="absolute inset-0 flex items-center">
          <div class="w-full border-t border-gray-200 dark:border-gray-700"></div>
        </div>
        <div class="relative flex justify-center text-sm">
          <span class="px-2 bg-white dark:bg-gray-800 text-gray-500">Hoặc</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <button type="button" id="btn-google" class="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
          <svg class="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          Google
        </button>
        <button type="button" id="btn-github" class="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.552 3.297-1.552.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 19.797 24 15.296 24 12c0-6.627-5.373-12-12-12z"/></svg>
          Github
        </button>
      </div>

      <p class="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
        Đã có tài khoản? <button type="button" id="switch-to-login" class="text-blue-600 hover:underline">Đăng nhập</button>
      </p>
    `;

    // Re-attach listeners
    formsContainer.querySelector('#btn-google').onclick = () => this.signInWithGoogle();
    formsContainer.querySelector('#btn-github').onclick = () => this.signInWithGithub();
    formsContainer.querySelector('#email-form')?.onsubmit = (e) => {
      e.preventDefault();
      this.signUpWithEmail(
        formsContainer.querySelector('#signup-email').value,
        formsContainer.querySelector('#signup-password').value
      );
    };
    formsContainer.querySelector('#switch-to-login').onclick = () => this.showAuthModal();
  }

  closeAuthModal() {
    if (this.authModal) {
      this.authModal.remove();
      this.authModal = null;
    }
  }

  // ========== PROGRESS MANAGEMENT ==========
  
  /**
   * Lưu tiến độ - ưu tiên cloud, fallback local
   */
  async saveProgress(chapter, stats) {
    const progressData = {
      ...stats,
      updatedAt: new Date().toISOString(),
      synced: false
    };

    // Always save to localStorage immediately
    this.saveToLocal(chapter, progressData);

    // If logged in and online, save to Firestore
    if (this.user && this.isOnline) {
      try {
        const { userProgressRef, setDoc, serverTimestamp } = window.Firebase;
        const ref = window.Firebase.userProgressRef(this.user.uid, chapter);
        await setDoc(ref, {
          ...progressData,
          updatedAt: serverTimestamp(),
          synced: true
        }, { merge: true });
        
        // Mark local as synced
        const local = this.getLocalProgress();
        if (local[chapter]) {
          local[chapter].synced = true;
          localStorage.setItem('flashcard_progress_v1', JSON.stringify(local));
        }
      } catch (error) {
        console.warn('Cloud save failed, keeping local:', error);
        // Queue for later sync
        this.queueForSync(chapter, progressData);
      }
    }
  }

  /**
   * Tải tiến độ - merge cloud + local
   */
  async loadProgressFromCloud() {
    if (!this.user || !this.isOnline) return;
    
    try {
      const { userProgressCollection, getDocs } = window.Firebase;
      const snapshot = await getDocs(window.Firebase.userProgressCollection(this.user.uid));
      
      const cloudProgress = {};
      snapshot.forEach(doc => {
        cloudProgress[doc.id] = { ...doc.data(), source: 'cloud' };
      });

      // Merge với local
      const merged = this.mergeProgress(cloudProgress, this.getLocalProgress());
      this.applyProgress(merged);
      
      // Save merged back to local
      localStorage.setItem('flashcard_progress_v1', JSON.stringify(merged));
      
    } catch (error) {
      console.warn('Cloud load failed, using local:', error);
      this.loadProgressFromLocal();
    }
  }

  loadProgressFromLocal() {
    const local = this.getLocalProgress();
    this.applyProgress(local);
  }

  getLocalProgress() {
    try {
      return JSON.parse(localStorage.getItem('flashcard_progress_v1') || '{}');
    } catch {
      return {};
    }
  }

  saveToLocal(chapter, data) {
    const local = this.getLocalProgress();
    local[chapter] = data;
    localStorage.setItem('flashcard_progress_v1', JSON.stringify(local));
  }

  mergeProgress(cloud, local) {
    const merged = { ...local };
    
    for (const [chapter, cloudData] of Object.entries(cloud)) {
      const localData = local[chapter];
      
      if (!localData) {
        merged[chapter] = { ...cloudData, source: 'cloud' };
      } else {
        // Merge: lấy max của studied, correct, wrong
        merged[chapter] = {
          studied: Math.max(cloudData.studied || 0, localData.studied || 0),
          correct: Math.max(cloudData.correct || 0, localData.correct || 0),
          wrong: Math.max(cloudData.wrong || 0, localData.wrong || 0),
          accuracy: 0, // sẽ tính lại
          lastStudied: cloudData.lastStudied > localData.lastStudied ? cloudData.lastStudied : localData.lastStudied,
          synced: true,
          source: 'merged'
        };
        // Tính lại accuracy
        const total = merged[chapter].correct + merged[chapter].wrong;
        merged[chapter].accuracy = total > 0 ? Math.round((merged[chapter].correct / total) * 100) : 0;
      }
    }
    
    return merged;
  }

  applyProgress(progress) {
    // Apply to current stats if viewing that chapter
    // This will be called by the main app
    window.dispatchEvent(new CustomEvent('progressLoaded', { detail: progress }));
  }

  clearLocalProgress() {
    localStorage.removeItem('flashcard_progress_v1');
    localStorage.removeItem('flashcard_stats_v6');
  }

  // ========== SYNC QUEUE ==========
  
  queueForSync(chapter, data) {
    this.syncQueue.push({ chapter, data, timestamp: Date.now() });
    this.saveSyncQueue();
  }

  saveSyncQueue() {
    localStorage.setItem('sync_queue_v1', JSON.stringify(this.syncQueue));
  }

  loadSyncQueue() {
    try {
      this.syncQueue = JSON.parse(localStorage.getItem('sync_queue_v1') || '[]');
    } catch {
      this.syncQueue = [];
    }
  }

  async flushSyncQueue() {
    if (!this.user || !this.isOnline || this.syncQueue.length === 0) return;
    
    const { userProgressRef, setDoc, serverTimestamp } = window.Firebase;
    const remaining = [];
    
    for (const item of this.syncQueue) {
      try {
        const ref = window.Firebase.userProgressRef(this.user.uid, item.chapter);
        await setDoc(ref, {
          ...item.data,
          updatedAt: serverTimestamp(),
          synced: true
        }, { merge: true });
      } catch (error) {
        console.warn('Sync failed for', item.chapter, error);
        remaining.push(item);
      }
    }
    
    this.syncQueue = remaining;
    this.saveSyncQueue();
  }

  startAutoSync() {
    this.loadSyncQueue();
    this.flushSyncQueue();
    
    // Sync every 5 minutes
    if (this.syncInterval) clearInterval(this.syncInterval);
    this.syncInterval = setInterval(() => this.flushSyncQueue(), 5 * 60 * 1000);
  }

  // ========== STATS ==========
  
  updateStatsUI() {
    // Dispatch event for main app to update UI
    window.dispatchEvent(new CustomEvent('authStateChanged', { 
      detail: { user: this.user, isOnline: this.isOnline } 
    }));
  }

  // ========== UTILS ==========
  
  getAuthErrorMessage(code) {
    const messages = {
      'auth/email-already-in-use': 'Email đã được sử dụng',
      'auth/invalid-email': 'Email không hợp lệ',
      'auth/weak-password': 'Mật khẩu quá yếu (tối thiểu 6 ký tự)',
      'auth/user-not-found': 'Không tìm thấy tài khoản',
      'auth/wrong-password': 'Mật khẩu sai',
      'auth/too-many-requests': 'Quá nhiều lần thử, hãy thử lại sau',
      'auth/popup-closed-by-user': 'Đã hủy đăng nhập',
      'auth/network-request-failed': 'Lỗi mạng, kiểm tra kết nối'
    };
    return messages[code] || 'Có lỗi xảy ra';
  }

  showError(message) {
    const errorEl = document.getElementById('auth-error');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.remove('hidden');
    }
  }

  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-4 right-4 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-4 py-2 rounded-lg shadow-lg animate-slide-up z-50';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}

// Export singleton
export const userProgress = new UserProgressManager();

// Auto-init when Firebase ready
if (typeof window !== 'undefined') {
  window.UserProgress = userProgress;
  
  // Wait for Firebase to be ready
  const checkFirebase = setInterval(() => {
    if (window.Firebase) {
      clearInterval(checkFirebase);
      userProgress.init();
    }
  }, 100);
}

export default userProgress;
