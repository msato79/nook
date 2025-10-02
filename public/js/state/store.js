/**
 * アプリケーション状態管理
 */

import { validation } from '../utils/validation.js';

export class AppStore {
  constructor() {
    this.state = {
      // ユーザー情報
      userPreferences: null,
      selectedGender: null,
      
      // UI状態
      isProcessing: false,
      currentView: 'onboarding', // 'onboarding', 'vintage-shop'
      
      // スタイル選択
      loadedStyles: new Map(),
      selectedCards: new Set(),
      
      // 画像管理
      usedImageUrls: new Set(),
      imageDeduplicationSystem: {
        usedUrls: new Set(),
        usedHashes: new Set(),
        usedFilenames: new Set()
      },
      
      // スワイプデータ（後方互換性のため保持）
      swipeData: {
        likedStyles: [],
        skippedStyles: [],
        likedColors: [],
        likedCategories: [],
        currentCardIndex: 0,
        styleCards: [],
        selectedCards: new Set()
      }
    };
    
    this.listeners = new Map();
  }

  // 状態の取得
  getState() {
    return { ...this.state };
  }

  // 特定の状態の取得
  get(key) {
    return this.state[key];
  }

  // 状態の設定
  set(key, value) {
    const oldValue = this.state[key];
    this.state[key] = value;
    this.notifyListeners(key, value, oldValue);
  }

  // 状態の更新（部分更新）
  update(updates) {
    const oldState = { ...this.state };
    Object.assign(this.state, updates);
    
    // 変更されたキーを通知
    Object.keys(updates).forEach(key => {
      if (oldState[key] !== this.state[key]) {
        this.notifyListeners(key, this.state[key], oldState[key]);
      }
    });
  }

  // リスナーの登録
  subscribe(key, callback) {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }
    this.listeners.get(key).add(callback);
    
    // アンサブスクライブ関数を返す
    return () => {
      const listeners = this.listeners.get(key);
      if (listeners) {
        listeners.delete(callback);
        if (listeners.size === 0) {
          this.listeners.delete(key);
        }
      }
    };
  }

  // リスナーへの通知
  notifyListeners(key, newValue, oldValue) {
    const listeners = this.listeners.get(key);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(newValue, oldValue);
        } catch (error) {
          console.error(`Error in listener for ${key}:`, error);
        }
      });
    }
  }

  // ユーザープロファイルの設定
  setUserPreferences(preferences) {
    const validationResult = validation.validateUserProfile(preferences);
    if (!validationResult.valid) {
      throw new Error(`Invalid user preferences: ${validationResult.error}`);
    }
    
    this.set('userPreferences', preferences);
  }

  // 性別の設定
  setGender(gender) {
    if (!validation.isValidGender(gender)) {
      throw new Error(`Invalid gender: ${gender}`);
    }
    
    this.set('selectedGender', gender);
  }

  // 処理状態の設定
  setProcessing(isProcessing) {
    this.set('isProcessing', isProcessing);
  }

  // 現在のビューの設定
  setCurrentView(view) {
    const validViews = ['onboarding', 'vintage-shop'];
    if (!validViews.includes(view)) {
      throw new Error(`Invalid view: ${view}`);
    }
    
    this.set('currentView', view);
  }

  // スタイルの追加
  addStyle(styleName, styleData) {
    const loadedStyles = new Map(this.state.loadedStyles);
    loadedStyles.set(styleName, styleData);
    this.set('loadedStyles', loadedStyles);
  }

  // スタイルの取得
  getStyle(styleName) {
    return this.state.loadedStyles.get(styleName);
  }

  // 選択されたカードの追加
  addSelectedCard(cardId) {
    const selectedCards = new Set(this.state.selectedCards);
    selectedCards.add(cardId);
    this.set('selectedCards', selectedCards);
  }

  // 選択されたカードの削除
  removeSelectedCard(cardId) {
    const selectedCards = new Set(this.state.selectedCards);
    selectedCards.delete(cardId);
    this.set('selectedCards', selectedCards);
  }

  // 選択されたカードのクリア
  clearSelectedCards() {
    this.set('selectedCards', new Set());
  }

  // 選択されたカードの取得
  getSelectedCards() {
    return Array.from(this.state.selectedCards);
  }

  // 使用済み画像URLの追加
  addUsedImageUrl(url) {
    const usedImageUrls = new Set(this.state.usedImageUrls);
    usedImageUrls.add(url);
    this.set('usedImageUrls', usedImageUrls);
  }

  // 使用済み画像URLのチェック
  isImageUrlUsed(url) {
    return this.state.usedImageUrls.has(url);
  }

  // 画像重複チェックシステムの更新
  updateImageDeduplicationSystem(url, hash, filename) {
    const system = { ...this.state.imageDeduplicationSystem };
    
    if (url) system.usedUrls.add(url);
    if (hash) system.usedHashes.add(hash);
    if (filename) system.usedFilenames.add(filename);
    
    this.set('imageDeduplicationSystem', system);
  }

  // 画像重複チェック
  isImageDuplicate(url, hash, filename) {
    const system = this.state.imageDeduplicationSystem;
    
    if (url && system.usedUrls.has(url)) return true;
    if (hash && system.usedHashes.has(hash)) return true;
    if (filename && system.usedFilenames.has(filename)) return true;
    
    return false;
  }

  // 画像重複チェックシステムのクリア
  clearImageDeduplicationSystem() {
    this.set('imageDeduplicationSystem', {
      usedUrls: new Set(),
      usedHashes: new Set(),
      usedFilenames: new Set()
    });
  }

  // 状態のリセット
  reset() {
    this.state = {
      userPreferences: null,
      selectedGender: null,
      isProcessing: false,
      currentView: 'onboarding',
      loadedStyles: new Map(),
      selectedCards: new Set(),
      usedImageUrls: new Set(),
      imageDeduplicationSystem: {
        usedUrls: new Set(),
        usedHashes: new Set(),
        usedFilenames: new Set()
      },
      swipeData: {
        likedStyles: [],
        skippedStyles: [],
        likedColors: [],
        likedCategories: [],
        currentCardIndex: 0,
        styleCards: [],
        selectedCards: new Set()
      }
    };
    
    // 全てのリスナーに通知
    this.listeners.forEach((listeners, key) => {
      listeners.forEach(callback => {
        try {
          callback(this.state[key], undefined);
        } catch (error) {
          console.error(`Error in reset listener for ${key}:`, error);
        }
      });
    });
  }

  // デバッグ用の状態表示
  debug() {
    console.log('Current App State:', {
      ...this.state,
      loadedStyles: Array.from(this.state.loadedStyles.keys()),
      selectedCards: Array.from(this.state.selectedCards),
      usedImageUrls: Array.from(this.state.usedImageUrls)
    });
  }
}

// シングルトンインスタンス
export const appStore = new AppStore();
