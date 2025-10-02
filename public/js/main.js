/**
 * メインアプリケーション
 * リファクタリング後のエントリーポイント
 */

import { OnboardingUI } from './ui/onboarding.js';
import { VintageShopUI } from './ui/vintageShop.js';
import { StyleSelectionManager } from './ui/styleSelection.js';
import { appStore } from './state/store.js';
import { api } from './api/endpoints.js';
import { dom } from './utils/dom.js';

class NookApp {
  constructor() {
    this.onboardingUI = new OnboardingUI();
    this.vintageShopUI = new VintageShopUI();
    this.styleSelectionManager = new StyleSelectionManager();
    
    this.setupEventListeners();
    this.init();
  }

  // 初期化
  init() {
    console.log('🚀 Initializing Nook App...');
    
    // オンボーディングUIの初期化
    this.onboardingUI.init();
    
    // イベントハンドラーの設定
    this.setupOnboardingHandlers();
    
    console.log('✅ Nook App initialized successfully');
  }

  // イベントリスナーの設定
  setupEventListeners() {
    // 状態変更の監視
    appStore.subscribe('selectedGender', (gender) => {
      if (gender) {
        this.loadStyleCards(gender);
      }
    });

    appStore.subscribe('selectedCards', (selectedCards) => {
      this.updateSelectionStats(selectedCards);
    });
  }

  // オンボーディングハンドラーの設定
  setupOnboardingHandlers() {
    // 性別選択時の処理
    this.onboardingUI.onGenderSelected = async (gender) => {
      appStore.setGender(gender);
    };

    // 嗜好生成時の処理
    this.onboardingUI.onPreferencesGenerated = async (preferences) => {
      await this.handlePreferencesGenerated(preferences);
    };
  }

  // スタイルカードの読み込み
  async loadStyleCards(gender) {
    try {
      console.log(`🎨 Loading style cards for ${gender}...`);
      const styleGroups = await this.styleSelectionManager.generateStyleCards(gender);
      
      // スタイルグループを状態に保存
      styleGroups.forEach(group => {
        appStore.addStyle(group.name, group);
      });
      
      // UIに表示
      this.styleSelectionManager.displayStyleCards(styleGroups, (cardId) => {
        this.handleStyleCardClick(cardId);
      });
      
      console.log(`✅ Loaded ${styleGroups.length} style groups`);
    } catch (error) {
      console.error('❌ Error loading style cards:', error);
      alert('スタイルカードの読み込みに失敗しました: ' + error.message);
    }
  }

  // スタイルカードのクリック処理
  handleStyleCardClick(cardId) {
    const selectedCards = appStore.getSelectedCards();
    
    if (selectedCards.includes(cardId)) {
      appStore.removeSelectedCard(cardId);
      document.getElementById(cardId)?.classList.remove('selected');
    } else {
      appStore.addSelectedCard(cardId);
      document.getElementById(cardId)?.classList.add('selected');
    }
    
    // 選択統計を更新
    this.updateSelectionStats(appStore.getSelectedCards());
  }

  // 選択統計の更新
  updateSelectionStats(selectedCards) {
    const countElement = document.getElementById('selectedCount');
    const generateBtn = document.getElementById('generatePrefs');
    
    if (countElement) {
      countElement.textContent = selectedCards.length;
    }
    
    if (generateBtn) {
      generateBtn.disabled = selectedCards.length === 0;
    }
  }

  // 嗜好生成の処理
  async handlePreferencesGenerated(preferences) {
    try {
      console.log('🎯 Generating preferences...');
      
      // APIに送信
      const response = await api.preferences.firstTime(preferences);
      
      // ユーザー嗜好を状態に保存
      appStore.setUserPreferences(response.userPreferences || preferences);
      
      // 画面を切り替え
      this.showVintageShop();
      
      console.log('✅ Preferences generated successfully');
    } catch (error) {
      console.error('❌ Error generating preferences:', error);
      throw error;
    }
  }

  // 古着屋の表示
  async showVintageShop() {
    try {
      // オンボーディング画面を非表示
      this.onboardingUI.hide();
      
      // 古着屋画面を表示
      dom.show('recommend');
      
      // 少し待ってから古着屋を起動
      setTimeout(async () => {
        const userProfile = appStore.get('userPreferences');
        if (userProfile) {
          await this.vintageShopUI.open(userProfile);
        }
      }, 500);
      
    } catch (error) {
      console.error('❌ Error showing vintage shop:', error);
      alert('古着屋の表示に失敗しました: ' + error.message);
    }
  }

  // アプリケーションのリセット
  reset() {
    appStore.reset();
    this.onboardingUI.show();
    dom.hide('recommend');
  }

  // デバッグ情報の表示
  debug() {
    appStore.debug();
  }
}

// アプリケーションの起動
document.addEventListener('DOMContentLoaded', () => {
  window.nookApp = new NookApp();
});

// グローバルに公開（デバッグ用）
window.NookApp = NookApp;
