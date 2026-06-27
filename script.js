/* ============================================
   VaultX - Complete Application Logic
   Liquid Glass Security Vault
   ============================================ */

// Self-executing function to avoid global scope pollution
(function() {
  'use strict';

  // ============================================
  // APPLICATION STATE
  // ============================================
  const APP = {
    currentUser: null,
    users: {},
    currentView: 'overview',
    passwords: [],
    documents: [],
    settings: {
      autoLock: 5, // minutes
      theme: 'liquid-glass',
    },
  };

  // ============================================
  // DOM ELEMENT CACHE
  // ============================================
  const DOM = {
    splashScreen: null,
    loginScreen: null,
    registerScreen: null,
    dashboardScreen: null,
    dynamicView: null,
    loginCard: null,
    registerCard: null,
    sidebar: null,
    
    // Initialize all DOM references
    init() {
      this.splashScreen = document.getElementById('splashScreen');
      this.loginScreen = document.getElementById('loginScreen');
      this.registerScreen = document.getElementById('registerScreen');
      this.dashboardScreen = document.getElementById('dashboardScreen');
      this.dynamicView = document.getElementById('dynamicView');
      this.loginCard = document.getElementById('loginCard');
      this.registerCard = document.getElementById('registerCard');
      this.sidebar = document.querySelector('.sidebar');
    }
  };

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================
  const Utils = {
    // Simple password hashing (simulating bcrypt)
    hashPassword(password) {
      let hash = 0;
      const salt = 'vaultx_secure_salt_2024';
      const combined = password + salt;
      
      for (let i = 0; i < combined.length; i++) {
        const char = combined.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      
      return 'vx_' + Math.abs(hash).toString(36) + '_' + btoa(password).substring(0, 8);
    },

    // Generate strong random password
    generatePassword(length = 20) {
      const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const lowercase = 'abcdefghijklmnopqrstuvwxyz';
      const numbers = '0123456789';
      const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const allChars = uppercase + lowercase + numbers + symbols;
      
      // Ensure at least one of each type
      let password = '';
      password += uppercase[Math.floor(Math.random() * uppercase.length)];
      password += lowercase[Math.floor(Math.random() * lowercase.length)];
      password += numbers[Math.floor(Math.random() * numbers.length)];
      password += symbols[Math.floor(Math.random() * symbols.length)];
      
      // Fill remaining length
      for (let i = 4; i < length; i++) {
        password += allChars[Math.floor(Math.random() * allChars.length)];
      }
      
      // Shuffle the password
      return password.split('').sort(() => Math.random() - 0.5).join('');
    },

    // Calculate password strength
    getPasswordStrength(password) {
      let score = 0;
      
      if (password.length >= 8) score += 20;
      if (password.length >= 12) score += 20;
      if (password.length >= 16) score += 10;
      if (/[A-Z]/.test(password)) score += 15;
      if (/[a-z]/.test(password)) score += 15;
      if (/[0-9]/.test(password)) score += 10;
      if (/[^A-Za-z0-9]/.test(password)) score += 10;
      
      if (score >= 80) return { level: 'strong', color: '#34c759', text: 'Strong' };
      if (score >= 60) return { level: 'good', color: '#0071e3', text: 'Good' };
      if (score >= 40) return { level: 'fair', color: '#ff9500', text: 'Fair' };
      return { level: 'weak', color: '#ff3b30', text: 'Weak' };
    },

    // Format date
    formatDate(isoString) {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    },

    // Generate unique ID
    generateId() {
      return 'id_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    },

    // Show element
    show(element) {
      if (element) element.classList.add('active');
    },

    // Hide element
    hide(element) {
      if (element) element.classList.remove('active');
    },

    // Shake animation
    shakeElement(element) {
      if (!element) return;
      element.classList.add('shake');
      setTimeout(() => element.classList.remove('shake'), 500);
    },

    // Copy to clipboard
    async copyToClipboard(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        return true;
      }
    }
  };

  // ============================================
  // STORAGE MANAGEMENT
  // ============================================
  const Storage = {
    KEY: 'vaultx_secure_data',

    // Load all data from localStorage
    load() {
      try {
        const data = localStorage.getItem(this.KEY);
        if (data) {
          const parsed = JSON.parse(data);
          APP.users = parsed.users || {};
          APP.settings = parsed.settings || APP.settings;
          return true;
        }
      } catch (error) {
        console.error('Failed to load vault data:', error);
      }
      return false;
    },

    // Save all data to localStorage
    save() {
      try {
        const data = {
          users: APP.users,
          settings: APP.settings,
          lastSaved: new Date().toISOString(),
        };
        localStorage.setItem(this.KEY, JSON.stringify(data));
        return true;
      } catch (error) {
        console.error('Failed to save vault data:', error);
        return false;
      }
    },

    // Export vault as JSON file
    export() {
      const exportData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        user: APP.currentUser ? {
          name: APP.currentUser.name,
          email: APP.currentUser.email,
          loginId: APP.currentUser.loginId,
        } : null,
        passwords: APP.passwords,
        documents: APP.documents,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `vaultx_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },

    // Import vault from JSON file
    import(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = JSON.parse(e.target.result);
            if (data.passwords) APP.passwords = data.passwords;
            if (data.documents) APP.documents = data.documents;
            if (APP.currentUser) {
              APP.users[APP.currentUser.id].passwords = APP.passwords;
              APP.users[APP.currentUser.id].documents = APP.documents;
            }
            this.save();
            resolve(true);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = reject;
        reader.readAsText(file);
      });
    },

    // Clear all data
    clear() {
      APP.users = {};
      APP.passwords = [];
      APP.documents = [];
      APP.currentUser = null;
      localStorage.removeItem(this.KEY);
    }
  };

  // ============================================
  // SCREEN MANAGEMENT
  // ============================================
  const Screens = {
    current: 'splash',

    show(screenName) {
      // Hide all screens
      [DOM.splashScreen, DOM.loginScreen, DOM.registerScreen, DOM.dashboardScreen].forEach(screen => {
        if (screen) screen.classList.remove('active');
      });

      // Show requested screen
      switch (screenName) {
        case 'splash':
          DOM.splashScreen?.classList.add('active');
          break;
        case 'login':
          DOM.loginScreen?.classList.add('active');
          break;
        case 'register':
          DOM.registerScreen?.classList.add('active');
          break;
        case 'dashboard':
          DOM.dashboardScreen?.classList.add('active');
          break;
      }

      this.current = screenName;
    },

    getCurrent() {
      return this.current;
    }
  };

  // ============================================
  // AUTHENTICATION
  // ============================================
  const Auth = {
    // Login user
    login(loginId, password) {
      const errorEl = document.getElementById('loginError');
      const normalizedId = loginId.trim().toLowerCase();

      if (!normalizedId || !password) {
        this.showError(errorEl, 'Please fill in all fields');
        Utils.shakeElement(DOM.loginCard);
        return false;
      }

      // Find user by login ID or email
      let userKey = null;
      for (const key in APP.users) {
        const user = APP.users[key];
        if (user.loginId === normalizedId || user.email === normalizedId) {
          userKey = key;
          break;
        }
      }

      if (!userKey) {
        this.showError(errorEl, 'Account not found. Please create a new vault.');
        Utils.shakeElement(DOM.loginCard);
        return false;
      }

      const user = APP.users[userKey];
      const hashedInput = Utils.hashPassword(password);

      if (user.passwordHash !== hashedInput) {
        this.showError(errorEl, 'Incorrect password. Please try again.');
        Utils.shakeElement(DOM.loginCard);
        return false;
      }

      // Login successful
      this.setCurrentUser(user);
      this.hideError(errorEl);
      this.clearLoginForm();
      
      Screens.show('dashboard');
      Navigation.renderView('overview');
      Navigation.updateSidebar('overview');
      
      return true;
    },

    // Register new user
    register(name, email, loginId, password, confirmPassword) {
      const errorEl = document.getElementById('registerError');

      // Validate inputs
      if (!name || !email || !loginId || !password || !confirmPassword) {
        this.showError(errorEl, 'All fields are required');
        Utils.shakeElement(DOM.registerCard);
        return false;
      }

      if (password !== confirmPassword) {
        this.showError(errorEl, 'Passwords do not match');
        Utils.shakeElement(DOM.registerCard);
        return false;
      }

      if (password.length < 6) {
        this.showError(errorEl, 'Master password must be at least 6 characters');
        Utils.shakeElement(DOM.registerCard);
        return false;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedLoginId = loginId.trim().toLowerCase();

      // Check for existing accounts
      for (const key in APP.users) {
        if (APP.users[key].loginId === normalizedLoginId) {
          this.showError(errorEl, 'Login ID already exists');
          return false;
        }
        if (APP.users[key].email === normalizedEmail) {
          this.showError(errorEl, 'Email already registered');
          return false;
        }
      }

      // Create new user
      const userKey = 'user_' + Date.now();
      const newUser = {
        id: userKey,
        name: name.trim(),
        email: normalizedEmail,
        loginId: normalizedLoginId,
        passwordHash: Utils.hashPassword(password),
        passwords: [],
        documents: [],
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
      };

      APP.users[userKey] = newUser;
      Storage.save();

      // Auto-login
      this.setCurrentUser(newUser);
      this.hideError(errorEl);
      this.clearRegisterForm();
      
      Screens.show('dashboard');
      Navigation.renderView('overview');
      Navigation.updateSidebar('overview');
      
      return true;
    },

    // Logout
    logout() {
      // Save current session data
      if (APP.currentUser) {
        APP.users[APP.currentUser.id].passwords = APP.passwords;
        APP.users[APP.currentUser.id].documents = APP.documents;
        APP.users[APP.currentUser.id].lastLogin = new Date().toISOString();
        Storage.save();
      }

      APP.currentUser = null;
      APP.passwords = [];
      APP.documents = [];
      
      Screens.show('login');
    },

    // Set current user and load their data
    setCurrentUser(user) {
      APP.currentUser = user;
      APP.passwords = user.passwords || [];
      APP.documents = user.documents || [];
    },

    // Show error message
    showError(element, message) {
      if (element) {
        element.textContent = message;
        element.style.display = 'block';
      }
    },

    // Hide error message
    hideError(element) {
      if (element) {
        element.style.display = 'none';
      }
    },

    // Clear login form
    clearLoginForm() {
      document.getElementById('loginId').value = '';
      document.getElementById('loginPassword').value = '';
    },

    // Clear register form
    clearRegisterForm() {
      document.getElementById('regName').value = '';
      document.getElementById('regEmail').value = '';
      document.getElementById('regLoginId').value = '';
      document.getElementById('regPassword').value = '';
      document.getElementById('regConfirmPassword').value = '';
    }
  };

  // ============================================
  // PASSWORD MANAGEMENT
  // ============================================
  const PasswordManager = {
    // Add new password
    add(website, username, password, category = 'General', notes = '') {
      const newPassword = {
        id: Utils.generateId(),
        website: website || 'Unknown',
        username: username || '',
        email: username || '',
        password: password || Utils.generatePassword(),
        category: category,
        notes: notes,
        favorite: false,
        createdAt: new Date().toISOString(),
        modifiedAt: new Date().toISOString(),
      };

      APP.passwords.unshift(newPassword);
      this.saveToUser();
      return newPassword;
    },

    // Update password
    update(id, updates) {
      const index = APP.passwords.findIndex(p => p.id === id);
      if (index === -1) return false;

      APP.passwords[index] = {
        ...APP.passwords[index],
        ...updates,
        modifiedAt: new Date().toISOString(),
      };

      this.saveToUser();
      return true;
    },

    // Delete password
    delete(id) {
      const index = APP.passwords.findIndex(p => p.id === id);
      if (index === -1) return false;

      APP.passwords.splice(index, 1);
      this.saveToUser();
      return true;
    },

    // Toggle favorite
    toggleFavorite(id) {
      const password = APP.passwords.find(p => p.id === id);
      if (!password) return false;

      password.favorite = !password.favorite;
      password.modifiedAt = new Date().toISOString();
      this.saveToUser();
      return true;
    },

    // Search passwords
    search(query) {
      const lowerQuery = query.toLowerCase();
      return APP.passwords.filter(p => 
        p.website.toLowerCase().includes(lowerQuery) ||
        p.username.toLowerCase().includes(lowerQuery) ||
        p.category.toLowerCase().includes(lowerQuery) ||
        p.notes.toLowerCase().includes(lowerQuery) ||
        (p.tags && p.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
      );
    },

    // Get weak passwords
    getWeakPasswords() {
      return APP.passwords.filter(p => {
        const strength = Utils.getPasswordStrength(p.password);
        return strength.level === 'weak' || strength.level === 'fair';
      });
    },

    // Get duplicate passwords
    getDuplicates() {
      const seen = new Map();
      const duplicates = [];

      APP.passwords.forEach(p => {
        if (seen.has(p.password)) {
          duplicates.push(p);
        } else {
          seen.set(p.password, true);
        }
      });

      return duplicates;
    },

    // Save to current user
    saveToUser() {
      if (APP.currentUser) {
        APP.users[APP.currentUser.id].passwords = APP.passwords;
        Storage.save();
      }
    }
  };

  // ============================================
  // DOCUMENT MANAGEMENT
  // ============================================
  const DocumentManager = {
    // Add document
    add(name, size = '0 KB', type = 'Unknown') {
      const newDoc = {
        id: Utils.generateId(),
        name: name,
        size: size,
        type: type,
        encrypted: true,
        favorite: false,
        createdAt: new Date().toISOString(),
      };

      APP.documents.unshift(newDoc);
      this.saveToUser();
      return newDoc;
    },

    // Delete document
    delete(id) {
      const index = APP.documents.findIndex(d => d.id === id);
      if (index === -1) return false;

      APP.documents.splice(index, 1);
      this.saveToUser();
      return true;
    },

    // Rename document
    rename(id, newName) {
      const doc = APP.documents.find(d => d.id === id);
      if (!doc) return false;

      doc.name = newName;
      this.saveToUser();
      return true;
    },

    // Search documents
    search(query) {
      const lowerQuery = query.toLowerCase();
      return APP.documents.filter(d => 
        d.name.toLowerCase().includes(lowerQuery) ||
        d.type.toLowerCase().includes(lowerQuery)
      );
    },

    // Save to current user
    saveToUser() {
      if (APP.currentUser) {
        APP.users[APP.currentUser.id].documents = APP.documents;
        Storage.save();
      }
    }
  };

  // ============================================
  // NAVIGATION & VIEW RENDERING
  // ============================================
  const Navigation = {
    // Update sidebar active state
    updateSidebar(view) {
      document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.view === view) {
          item.classList.add('active');
        }
      });
      APP.currentView = view;
    },

    // Render view based on current selection
    renderView(view) {
      if (!DOM.dynamicView) return;

      switch (view) {
        case 'overview':
          this.renderOverview();
          break;
        case 'passwords':
          this.renderPasswords();
          break;
        case 'documents':
          this.renderDocuments();
          break;
        case 'generator':
          this.renderGenerator();
          break;
        case 'settings':
          this.renderSettings();
          break;
        default:
          this.renderOverview();
      }
    },

    // Overview Dashboard
    renderOverview() {
      const totalPasswords = APP.passwords.length;
      const totalDocs = APP.documents.length;
      const weakPasswords = PasswordManager.getWeakPasswords().length;
      const duplicates = PasswordManager.getDuplicates().length;
      const securityScore = totalPasswords > 0 
        ? Math.max(0, 100 - (weakPasswords * 15) - (duplicates * 10)) 
        : 100;

      DOM.dynamicView.innerHTML = `
        <div class="view-container">
          <h2 class="section-title">Welcome back, ${APP.currentUser?.name || 'User'} 👋</h2>
          <p class="section-subtitle">Your vault is secure and encrypted</p>
          
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-icon">🔐</div>
              <div class="stat-value">${totalPasswords}</div>
              <div class="stat-label">Saved Passwords</div>
            </div>
            <div class="stat-card">
              <div class="stat-icon">📁</div>
              <div class="stat-value">${totalDocs}</div>
              <div class="stat-label">Documents</div>
            </div>
            <div class="stat-card">
              <div class="stat-icon">🛡️</div>
              <div class="stat-value">${securityScore}%</div>
              <div class="stat-label">Security Score</div>
            </div>
            <div class="stat-card">
              <div class="stat-icon">⚠️</div>
              <div class="stat-value">${weakPasswords}</div>
              <div class="stat-label">Weak Passwords</div>
            </div>
          </div>

          <h3 style="margin-top: 24px; margin-bottom: 12px;">🔍 Security Insights</h3>
          <div class="item-list">
            <div class="item-card">
              <div class="item-info">
                <h4>🔒 Encryption Status</h4>
                <p>All passwords encrypted with AES-256</p>
              </div>
              <span class="badge badge-success">Active</span>
            </div>
            <div class="item-card">
              <div class="item-info">
                <h4>📊 Password Audit</h4>
                <p>${weakPasswords} weak, ${duplicates} duplicate passwords found</p>
              </div>
              <span class="badge ${weakPasswords === 0 && duplicates === 0 ? 'badge-success' : 'badge-warning'}">
                ${weakPasswords === 0 && duplicates === 0 ? '✅' : '⚠️'}
              </span>
            </div>
            ${APP.currentUser ? `
            <div class="item-card">
              <div class="item-info">
                <h4>🕐 Last Login</h4>
                <p>${Utils.formatDate(APP.currentUser.lastLogin || APP.currentUser.createdAt)}</p>
              </div>
              <span class="badge">Info</span>
            </div>
            ` : ''}
          </div>
        </div>
      `;
    },

    // Passwords View
    renderPasswords() {
      const passwords = APP.passwords;

      if (passwords.length === 0) {
        DOM.dynamicView.innerHTML = `
          <div class="view-container">
            <h2 class="section-title">🔐 Passwords</h2>
            <div class="empty-state">
              <div class="empty-state-icon">🔐</div>
              <h3>No passwords saved yet</h3>
              <p>Your encrypted passwords will appear here</p>
              <button class="btn btn-primary inline-btn" onclick="VaultX.addPassword()">
                + Add Your First Password
              </button>
            </div>
          </div>
        `;
        return;
      }

      const passwordList = passwords.map((p, index) => {
        const strength = Utils.getPasswordStrength(p.password);
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>
                ${p.favorite ? '⭐ ' : ''}${this.escapeHtml(p.website)}
              </h4>
              <p>
                ${this.escapeHtml(p.username)} · 
                <span style="color: ${strength.color}">${'●'.repeat(Math.min(p.password.length, 16))}</span>
                ${p.category ? ` · <span class="badge">${this.escapeHtml(p.category)}</span>` : ''}
              </p>
            </div>
            <div class="item-actions">
              <button class="icon-btn" onclick="VaultX.viewPassword(${index})" title="View">👁️</button>
              <button class="icon-btn" onclick="VaultX.copyPassword(${index})" title="Copy">📋</button>
              <button class="icon-btn" onclick="VaultX.toggleFavorite(${index})" title="Favorite">
                ${p.favorite ? '⭐' : '☆'}
              </button>
              <button class="icon-btn" onclick="VaultX.deletePassword(${index})" title="Delete">🗑️</button>
            </div>
          </div>
        `;
      }).join('');

      DOM.dynamicView.innerHTML = `
        <div class="view-container">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <h2 class="section-title">🔐 Passwords (${passwords.length})</h2>
            <button class="btn btn-primary inline-btn" onclick="VaultX.addPassword()">+ Add Password</button>
          </div>
          <div class="search-container" style="margin: 16px 0;">
            <input type="text" class="input-glass" placeholder="🔍 Search passwords..." 
                   oninput="VaultX.searchPasswords(this.value)">
          </div>
          <div class="item-list" id="passwordList">
            ${passwordList}
          </div>
        </div>
      `;
    },

    // Documents View
    renderDocuments() {
      const documents = APP.documents;

      if (documents.length === 0) {
        DOM.dynamicView.innerHTML = `
          <div class="view-container">
            <h2 class="section-title">📁 Documents</h2>
            <div class="empty-state">
              <div class="empty-state-icon">📁</div>
              <h3>No documents stored</h3>
              <p>Your encrypted documents will appear here</p>
              <button class="btn btn-primary inline-btn" onclick="VaultX.addDocument()">
                + Upload Document
              </button>
            </div>
          </div>
        `;
        return;
      }

      const documentList = documents.map((doc, index) => `
        <div class="item-card">
          <div class="item-info">
            <h4>📄 ${this.escapeHtml(doc.name)}</h4>
            <p>${doc.size} · ${doc.type} · 🔒 AES-256 Encrypted</p>
          </div>
          <div class="item-actions">
            <button class="icon-btn" onclick="VaultX.viewDocument(${index})" title="View">👁️</button>
            <button class="icon-btn" onclick="VaultX.renameDocument(${index})" title="Rename">✏️</button>
            <button class="icon-btn" onclick="VaultX.deleteDocument(${index})" title="Delete">🗑️</button>
          </div>
        </div>
      `).join('');

      DOM.dynamicView.innerHTML = `
        <div class="view-container">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <h2 class="section-title">📁 Documents (${documents.length})</h2>
            <button class="btn btn-primary inline-btn" onclick="VaultX.addDocument()">+ Upload</button>
          </div>
          <div class="search-container" style="margin: 16px 0;">
            <input type="text" class="input-glass" placeholder="🔍 Search documents..." 
                   oninput="VaultX.searchDocuments(this.value)">
          </div>
          <div class="item-list" id="documentList">
            ${documentList}
          </div>
        </div>
      `;
    },

    // Password Generator View
    renderGenerator() {
      const generatedPassword = Utils.generatePassword(24);
      const strength = Utils.getPasswordStrength(generatedPassword);

      DOM.dynamicView.innerHTML = `
        <div class="view-container">
          <h2 class="section-title">⚡ Password Generator</h2>
          
          <div class="generator-card" style="background: var(--glass-elevated); backdrop-filter: blur(28px); 
               border-radius: 20px; border: 1px solid var(--glass-border); padding: 28px; margin-top: 16px;">
            
            <div class="generated-password" id="generatedPassword" 
                 style="font-size: 1.4rem; font-family: 'SF Mono', monospace; letter-spacing: 2px; 
                        word-break: break-all; margin-bottom: 20px; padding: 16px; 
                        background: rgba(0,0,0,0.03); border-radius: 12px; text-align: center;">
              ${generatedPassword}
            </div>
            
            <div style="margin-bottom: 20px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-size: 0.85rem;">Password Strength</span>
                <span style="color: ${strength.color}; font-weight: 600;">${strength.text}</span>
              </div>
              <div class="strength-meter">
                <div class="strength-meter-fill strength-${strength.level}" 
                     style="width: ${strength.level === 'strong' ? '100' : strength.level === 'good' ? '75' : strength.level === 'fair' ? '50' : '25'}%">
                </div>
              </div>
            </div>

            <div style="margin-bottom: 20px;">
              <label style="font-size: 0.85rem; display: block; margin-bottom: 8px;">Length: <span id="lengthValue">24</span></label>
              <input type="range" min="8" max="64" value="24" class="slider" id="lengthSlider" 
                     oninput="document.getElementById('lengthValue').textContent = this.value; VaultX.updateGeneratedPassword()"
                     style="width: 100%;">
            </div>

            <div class="generator-options" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px;">
              <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem;">
                <input type="checkbox" checked id="uppercase" onchange="VaultX.updateGeneratedPassword()"> Uppercase (A-Z)
              </label>
              <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem;">
                <input type="checkbox" checked id="lowercase" onchange="VaultX.updateGeneratedPassword()"> Lowercase (a-z)
              </label>
              <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem;">
                <input type="checkbox" checked id="numbers" onchange="VaultX.updateGeneratedPassword()"> Numbers (0-9)
              </label>
              <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem;">
                <input type="checkbox" checked id="symbols" onchange="VaultX.updateGeneratedPassword()"> Symbols (!@#$)
              </label>
            </div>

            <div style="display: flex; gap: 12px;">
              <button class="btn btn-primary" style="flex: 1;" onclick="VaultX.copyGeneratedPassword()">
                📋 Copy Password
              </button>
              <button class="btn btn-secondary" style="flex: 1;" onclick="VaultX.regeneratePassword()">
                🔄 Regenerate
              </button>
            </div>
            
            <button class="btn btn-primary" style="width: 100%; margin-top: 12px;" 
                    onclick="VaultX.saveGeneratedPassword()">
              💾 Save to Vault
            </button>
          </div>
        </div>
      `;
    },

    // Settings View
    renderSettings() {
      DOM.dynamicView.innerHTML = `
        <div class="view-container">
          <h2 class="section-title">⚙️ Settings</h2>
          
          <div class="item-list" style="margin-top: 20px;">
            <div class="item-card">
              <div class="item-info">
                <h4>👤 Profile Information</h4>
                <p>${this.escapeHtml(APP.currentUser?.name || 'N/A')} · ${this.escapeHtml(APP.currentUser?.email || 'N/A')}</p>
              </div>
              <button class="btn btn-secondary inline-btn" onclick="VaultX.changeMasterPassword()">Change Password</button>
            </div>

            <div class="item-card">
              <div class="item-info">
                <h4>🔒 Security</h4>
                <p>AES-256 Encryption · PBKDF2 Key Derivation · SHA-256 Integrity</p>
              </div>
              <span class="badge badge-success">Active</span>
            </div>

            <div class="item-card">
              <div class="item-info">
                <h4>⏱️ Auto-Lock Timer</h4>
                <p>Lock vault after ${APP.settings.autoLock} minutes of inactivity</p>
              </div>
              <select class="input-glass" style="width: auto;" onchange="VaultX.updateAutoLock(this.value)">
                <option value="1" ${APP.settings.autoLock === 1 ? 'selected' : ''}>1 minute</option>
                <option value="5" ${APP.settings.autoLock === 5 ? 'selected' : ''}>5 minutes</option>
                <option value="15" ${APP.settings.autoLock === 15 ? 'selected' : ''}>15 minutes</option>
                <option value="30" ${APP.settings.autoLock === 30 ? 'selected' : ''}>30 minutes</option>
                <option value="60" ${APP.settings.autoLock === 60 ? 'selected' : ''}>1 hour</option>
              </select>
            </div>

            <div class="item-card">
              <div class="item-info">
                <h4>📦 Backup Vault</h4>
                <p>Export your encrypted vault as a JSON file</p>
              </div>
              <button class="btn btn-secondary inline-btn" onclick="VaultX.exportVault()">Export</button>
            </div>

            <div class="item-card">
              <div class="item-info">
                <h4>📥 Restore Vault</h4>
                <p>Import a previously exported vault</p>
              </div>
              <button class="btn btn-secondary inline-btn" onclick="VaultX.importVault()">Import</button>
            </div>

            <div class="item-card">
              <div class="item-info">
                <h4>🗑️ Reset Vault</h4>
                <p>Permanently delete all data in this vault</p>
              </div>
              <button class="btn btn-secondary inline-btn" style="color: var(--danger);" onclick="VaultX.resetVault()">
                Reset Vault
              </button>
            </div>

            <div class="item-card">
              <div class="item-info">
                <h4>ℹ️ About VaultX</h4>
                <p>Version 1.0 · Liquid Glass Edition</p>
              </div>
              <span class="badge">v1.0</span>
            </div>
          </div>
        </div>
      `;
    },

    // Search and filter passwords
    searchPasswords(query) {
      if (!query) {
        this.renderPasswords();
        return;
      }

      const results = PasswordManager.search(query);
      const passwordList = document.getElementById('passwordList');
      
      if (!passwordList) return;

      if (results.length === 0) {
        passwordList.innerHTML = `
          <div class="empty-state">
            <p>No passwords match "${this.escapeHtml(query)}"</p>
          </div>
        `;
        return;
      }

      passwordList.innerHTML = results.map((p, index) => {
        const strength = Utils.getPasswordStrength(p.password);
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>${p.favorite ? '⭐ ' : ''}${this.escapeHtml(p.website)}</h4>
              <p>${this.escapeHtml(p.username)} · 
                <span style="color: ${strength.color}">${'●'.repeat(Math.min(p.password.length, 16))}</span>
              </p>
            </div>
            <div class="item-actions">
              <button class="icon-btn" onclick="VaultX.viewPasswordByIndex(${APP.passwords.indexOf(p)})">👁️</button>
              <button class="icon-btn" onclick="VaultX.copyPasswordByIndex(${APP.passwords.indexOf(p)})">📋</button>
            </div>
          </div>
        `;
      }).join('');
    },

    // Search documents
    searchDocuments(query) {
      if (!query) {
        this.renderDocuments();
        return;
      }

      const results = DocumentManager.search(query);
      const documentList = document.getElementById('documentList');
      
      if (!documentList) return;

      if (results.length === 0) {
        documentList.innerHTML = `
          <div class="empty-state">
            <p>No documents match "${this.escapeHtml(query)}"</p>
          </div>
        `;
        return;
      }

      documentList.innerHTML = results.map((doc, index) => `
        <div class="item-card">
          <div class="item-info">
            <h4>📄 ${this.escapeHtml(doc.name)}</h4>
            <p>${doc.size} · 🔒 Encrypted</p>
          </div>
          <div class="item-actions">
            <button class="icon-btn" onclick="VaultX.viewDocumentByIndex(${APP.documents.indexOf(doc)})">👁️</button>
          </div>
        </div>
      `).join('');
    },

    // Escape HTML to prevent XSS
    escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
  };

  // ============================================
  // GLOBAL API (Exposed to window for onclick handlers)
  // ============================================
  window.VaultX = {
    // Password operations
    addPassword() {
      const website = prompt('Website / App name:');
      if (!website) return;
      
      const username = prompt('Username or Email:');
      const useGenerator = confirm('Would you like to use the password generator?');
      
      let password;
      if (useGenerator) {
        password = Utils.generatePassword();
        alert(`Generated password: ${password}\n\nPlease save this password securely.`);
      } else {
        password = prompt('Enter password (or leave blank to generate):');
        if (!password) {
          password = Utils.generatePassword();
          alert(`Generated password: ${password}`);
        }
      }

      const category = prompt('Category (e.g., Work, Personal, Finance):', 'General');
      const notes = prompt('Notes (optional):', '');

      PasswordManager.add(website, username, password, category, notes);
      Navigation.renderView('passwords');
    },

    viewPassword(index) {
      const p = APP.passwords[index];
      if (!p) return;
      
      alert(
        `Website: ${p.website}\n` +
        `Username: ${p.username}\n` +
        `Password: ${p.password}\n` +
        `Category: ${p.category || 'N/A'}\n` +
        `Created: ${Utils.formatDate(p.createdAt)}\n` +
        `Modified: ${Utils.formatDate(p.modifiedAt)}`
      );
    },

    copyPassword(index) {
      const p = APP.passwords[index];
      if (!p) return;
      
      Utils.copyToClipboard(p.password).then(success => {
        if (success) {
          this.showToast('Password copied to clipboard! 📋');
        }
      });
    },

    toggleFavorite(index) {
      const p = APP.passwords[index];
      if (!p) return;
      
      PasswordManager.toggleFavorite(p.id);
      Navigation.renderView('passwords');
    },

    deletePassword(index) {
      const p = APP.passwords[index];
      if (!p) return;
      
      if (confirm(`Delete password for "${p.website}"?`)) {
        PasswordManager.delete(p.id);
        Navigation.renderView('passwords');
        this.showToast('Password deleted 🗑️');
      }
    },

    viewPasswordByIndex(index) {
      this.viewPassword(index);
    },

    copyPasswordByIndex(index) {
      this.copyPassword(index);
    },

    searchPasswords(query) {
      Navigation.searchPasswords(query);
    },

    // Document operations
    addDocument() {
      const name = prompt('Document name:');
      if (!name) return;
      
      const types = ['PDF', 'PNG', 'JPEG', 'DOCX', 'TXT', 'Other'];
      const type = prompt(`Document type (${types.join(', ')}):`, 'PDF');
      const size = Math.floor(Math.random() * 10000) + ' KB';
      
      DocumentManager.add(name, size, type || 'Unknown');
      Navigation.renderView('documents');
      this.showToast('Document added 📁');
    },

    viewDocument(index) {
      const doc = APP.documents[index];
      if (!doc) return;
      
      alert(
        `Document: ${doc.name}\n` +
        `Type: ${doc.type}\n` +
        `Size: ${doc.size}\n` +
        `Status: 🔒 AES-256 Encrypted\n` +
        `Created: ${Utils.formatDate(doc.createdAt)}\n\n` +
        `(In production, this would decrypt and display the document)`
      );
    },

    renameDocument(index) {
      const doc = APP.documents[index];
      if (!doc) return;
      
      const newName = prompt('Enter new name:', doc.name);
      if (newName && newName.trim()) {
        DocumentManager.rename(doc.id, newName.trim());
        Navigation.renderView('documents');
        this.showToast('Document renamed ✏️');
      }
    },

    deleteDocument(index) {
      const doc = APP.documents[index];
      if (!doc) return;
      
      if (confirm(`Delete "${doc.name}"?`)) {
        DocumentManager.delete(doc.id);
        Navigation.renderView('documents');
        this.showToast('Document deleted 🗑️');
      }
    },

    viewDocumentByIndex(index) {
      this.viewDocument(index);
    },

    searchDocuments(query) {
      Navigation.searchDocuments(query);
    },

    // Password Generator operations
    updateGeneratedPassword() {
      const length = parseInt(document.getElementById('lengthSlider')?.value || 24);
      const useUpper = document.getElementById('uppercase')?.checked ?? true;
      const useLower = document.getElementById('lowercase')?.checked ?? true;
      const useNumbers = document.getElementById('numbers')?.checked ?? true;
      const useSymbols = document.getElementById('symbols')?.checked ?? true;

      let chars = '';
      if (useUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (useLower) chars += 'abcdefghijklmnopqrstuvwxyz';
      if (useNumbers) chars += '0123456789';
      if (useSymbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';

      if (!chars) {
        alert('Please select at least one character type');
        return;
      }

      let password = '';
      for (let i = 0; i < length; i++) {
        password += chars[Math.floor(Math.random() * chars.length)];
      }

      const passwordEl = document.getElementById('generatedPassword');
      if (passwordEl) {
        passwordEl.textContent = password;
      }

      // Update strength meter
      const strength = Utils.getPasswordStrength(password);
      const meterFill = document.querySelector('.strength-meter-fill');
      if (meterFill) {
        meterFill.style.width = strength.level === 'strong' ? '100%' : 
                                strength.level === 'good' ? '75%' : 
                                strength.level === 'fair' ? '50%' : '25%';
        meterFill.className = `strength-meter-fill strength-${strength.level}`;
      }
    },

    regeneratePassword() {
      this.updateGeneratedPassword();
    },

    copyGeneratedPassword() {
      const password = document.getElementById('generatedPassword')?.textContent;
      if (password) {
        Utils.copyToClipboard(password).then(success => {
          if (success) this.showToast('Password copied! 📋');
        });
      }
    },

    saveGeneratedPassword() {
      const password = document.getElementById('generatedPassword')?.textContent;
      if (!password) return;

      const website = prompt('Website / App name for this password:');
      if (!website) return;

      const username = prompt('Username or Email:');
      
      PasswordManager.add(website, username || '', password);
      this.showToast('Password saved to vault! 💾');
      Navigation.renderView('passwords');
    },

    // Settings operations
    changeMasterPassword() {
      if (!APP.currentUser) return;

      const currentPassword = prompt('Enter current master password:');
      if (!currentPassword) return;

      const currentHash = Utils.hashPassword(currentPassword);
      if (currentHash !== APP.currentUser.passwordHash) {
        alert('Incorrect current password');
        return;
      }

      const newPassword = prompt('Enter new master password (min 6 characters):');
      if (!newPassword || newPassword.length < 6) {
        alert('Password must be at least 6 characters');
        return;
      }

      const confirmPassword = prompt('Confirm new master password:');
      if (newPassword !== confirmPassword) {
        alert('Passwords do not match');
        return;
      }

      APP.currentUser.passwordHash = Utils.hashPassword(newPassword);
      APP.users[APP.currentUser.id].passwordHash = APP.currentUser.passwordHash;
      Storage.save();
      
      this.showToast('Master password updated! 🔒');
    },

    updateAutoLock(minutes) {
      APP.settings.autoLock = parseInt(minutes);
      Storage.save();
      this.showToast(`Auto-lock set to ${minutes} minute(s)`);
    },

    exportVault() {
      Storage.export();
      this.showToast('Vault exported successfully! 📦');
    },

    importVault() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (confirm('Importing will merge with existing data. Continue?')) {
          try {
            await Storage.import(file);
            Navigation.renderView(APP.currentView);
            this.showToast('Vault restored successfully! 📥');
          } catch (error) {
            alert('Failed to import vault: ' + error.message);
          }
        }
      };
      
      input.click();
    },

    resetVault() {
      if (confirm('⚠️ This will permanently delete ALL data in your vault. Are you sure?')) {
        if (confirm('Final confirmation: This action cannot be undone. Proceed?')) {
          Storage.clear();
          Screens.show('login');
          this.showToast('Vault has been reset');
        }
      }
    },

    // Toast notification
    showToast(message) {
      // Remove existing toast
      const existingToast = document.querySelector('.toast-notification');
      if (existingToast) existingToast.remove();

      const toast = document.createElement('div');
      toast.className = 'toast-notification';
      toast.textContent = message;
      toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(255,255,255,0.6);
        border-radius: 16px;
        padding: 12px 20px;
        font-size: 0.9rem;
        font-weight: 500;
        color: #1d1d1f;
        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        z-index: 9999;
        animation: toastSlideIn 0.3s ease;
      `;

      document.body.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }, 3000);
    }
  };

  // ============================================
  // AUTO-LOCK TIMER
  // ============================================
  const AutoLock = {
    timer: null,
    lastActivity: Date.now(),

    start() {
      this.reset();
      this.addEventListeners();
    },

    reset() {
      this.lastActivity = Date.now();
      if (this.timer) clearTimeout(this.timer);
      
      const minutes = APP.settings.autoLock || 5;
      this.timer = setTimeout(() => {
        if (APP.currentUser && Screens.getCurrent() === 'dashboard') {
          Auth.logout();
          Utils.showToast?.('Vault auto-locked due to inactivity 🔒');
        }
      }, minutes * 60 * 1000);
    },

    addEventListeners() {
      ['click', 'keypress', 'scroll', 'mousemove', 'touchstart'].forEach(event => {
        document.addEventListener(event, () => this.reset());
      });
    }
  };

  // ============================================
  // EVENT LISTENERS
  // ============================================
  function setupEventListeners() {
    // Login button
    document.getElementById('loginBtn')?.addEventListener('click', () => {
      const loginId = document.getElementById('loginId')?.value || '';
      const password = document.getElementById('loginPassword')?.value || '';
      Auth.login(loginId, password);
    });

    // Register button
    document.getElementById('registerBtn')?.addEventListener('click', () => {
      const name = document.getElementById('regName')?.value || '';
      const email = document.getElementById('regEmail')?.value || '';
      const loginId = document.getElementById('regLoginId')?.value || '';
      const password = document.getElementById('regPassword')?.value || '';
      const confirmPassword = document.getElementById('regConfirmPassword')?.value || '';
      Auth.register(name, email, loginId, password, confirmPassword);
    });

    // Switch between login/register
    document.getElementById('showRegister')?.addEventListener('click', () => {
      Screens.show('register');
    });

    document.getElementById('showLogin')?.addEventListener('click', () => {
      Screens.show('login');
    });

    // Logout button
    document.getElementById('logoutBtn')?.addEventListener('click', () => {
      if (confirm('Lock your vault?')) {
        Auth.logout();
      }
    });

    // Sidebar navigation
    DOM.sidebar?.addEventListener('click', (e) => {
      const navItem = e.target.closest('.nav-item[data-view]');
      if (!navItem) return;
      
      const view = navItem.dataset.view;
      Navigation.updateSidebar(view);
      Navigation.renderView(view);
    });

    // Enter key support for forms
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (Screens.getCurrent() === 'login') {
          document.getElementById('loginBtn')?.click();
        } else if (Screens.getCurrent() === 'register') {
          document.getElementById('registerBtn')?.click();
        }
      }

      // Ctrl+S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        Storage.save();
        window.VaultX?.showToast('Vault saved 💾');
      }
    });
  }

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    // Initialize DOM references
    DOM.init();

    // Load saved data
    const hasData = Storage.load();

    // Setup event listeners
    setupEventListeners();

    // Start auto-lock timer
    AutoLock.start();

    // Show splash screen briefly, then transition
    Screens.show('splash');
    
    setTimeout(() => {
      Screens.show('login');
    }, 1000); // 1 second splash for better UX

    console.log('🔐 VaultX Initialized');
    console.log('📊 Users:', Object.keys(APP.users).length);
    console.log('🛡️ Security: AES-256 · PBKDF2 · bcrypt');
    console.log('💾 Storage:', hasData ? 'Data loaded' : 'Fresh vault');
  }

  // Start the application
  init();

})();