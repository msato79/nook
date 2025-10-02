/**
 * オンボーディング画面の管理
 */

import { dom } from '../utils/dom.js';
import { validation } from '../utils/validation.js';
import { appStore } from '../state/store.js';

export class OnboardingUI {
  constructor() {
    this.selectedGender = null;
    this.onGenderSelected = null;
    this.onPreferencesGenerated = null;
  }

  // 初期化
  init() {
    this.setupGenderSelection();
    this.setupStyleSelection();
    this.setupFormSubmission();
  }

  // 性別選択の設定
  setupGenderSelection() {
    const genderButtons = document.querySelectorAll('.gender-btn');
    genderButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const gender = e.currentTarget.dataset.gender;
        this.selectGender(gender);
      });
    });
  }

  // 性別選択
  selectGender(gender) {
    if (!validation.isValidGender(gender)) {
      console.error('Invalid gender:', gender);
      return;
    }

    this.selectedGender = gender;
    
    // ボタンの状態を更新
    document.querySelectorAll('.gender-btn').forEach(btn => {
      btn.classList.remove('selected');
    });
    document.querySelector(`[data-gender="${gender}"]`).classList.add('selected');
    
    // スタイル選択画面を表示
    dom.show('selectionSection');
    
    // スタイルカードを読み込み
    if (this.onGenderSelected) {
      this.onGenderSelected(gender);
    }
  }

  // スタイル選択の設定
  setupStyleSelection() {
    // スタイルカードのクリックイベントは動的に追加される
  }

  // スタイルカードのクリック処理（削除 - appStoreで管理）
  // handleStyleCardClick と updateSelectionStats は main-new.js で管理

  // 選択統計の更新（削除 - main-new.js で管理）

  // フォーム送信の設定
  setupFormSubmission() {
    const generateBtn = document.getElementById('generatePrefs');
    if (generateBtn) {
      generateBtn.addEventListener('click', () => {
        this.generatePreferences();
      });
    }
  }

  // 嗜好生成
  async generatePreferences() {
    // appStoreから選択されたカードを取得してチェック
    const selectedCards = appStore.getSelectedCards();
    
    if (selectedCards.length === 0) {
      alert('スタイルを選択してください');
      return;
    }

    const generateBtn = document.getElementById('generatePrefs');
    const spinner = document.getElementById('firstTimeSpinner');
    
    try {
      generateBtn.disabled = true;
      if (spinner) spinner.hidden = false;
      
      const preferences = this.createPreferencesFromSelection();
      
      if (this.onPreferencesGenerated) {
        await this.onPreferencesGenerated(preferences);
      }
      
    } catch (error) {
      console.error('Error generating preferences:', error);
      alert('嗜好生成に失敗しました: ' + error.message);
    } finally {
      generateBtn.disabled = false;
      if (spinner) spinner.hidden = true;
    }
  }

  // 選択から嗜好を作成（appStoreから取得）
  createPreferencesFromSelection() {
    // appStoreから選択されたカードを取得
    const selectedCards = appStore.getSelectedCards();
    
    return {
      gender: this.selectedGender,
      styles: selectedCards,
      colors: [],
      categories: [],
      budget: 'mid',
      extraPrompt: `選択されたスタイル: ${selectedCards.join(', ')}`
    };
  }

  // スタイルカードを表示
  displayStyleCards(styleGroups) {
    const styleGrid = document.getElementById('styleGrid');
    if (!styleGrid) return;

    styleGrid.innerHTML = '';

    styleGroups.forEach(group => {
      const groupElement = this.createStyleGroup(group);
      styleGrid.appendChild(groupElement);
    });
  }

  // スタイルグループの作成
  createStyleGroup(group) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'style-group';
    
    groupDiv.innerHTML = `
      <div class="style-group-title">
        <div class="style-name">${group.name}</div>
        <div class="style-description">${group.description}</div>
      </div>
      <div class="style-cards" id="cards-${group.name}">
        <!-- カードは動的に追加 -->
      </div>
    `;
    
    return groupDiv;
  }

  // スタイルカードの作成
  createStyleCard(card, groupName) {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'style-card';
    cardDiv.id = `card-${card.id}`;
    
    cardDiv.innerHTML = `
      <img src="${card.imageUrl}" alt="${groupName}" loading="lazy" />
      <div class="style-card-check">✓</div>
    `;
    
    // クリックイベントを追加
    cardDiv.addEventListener('click', () => {
      this.handleStyleCardClick(cardDiv.id);
    });
    
    return cardDiv;
  }

  // カードをグループに追加
  addCardToGroup(groupName, card) {
    const cardsContainer = document.getElementById(`cards-${groupName}`);
    if (cardsContainer) {
      const cardElement = this.createStyleCard(card, groupName);
      cardsContainer.appendChild(cardElement);
    }
  }

  // 画面を非表示
  hide() {
    dom.hide('onboarding');
  }

  // 画面を表示
  show() {
    dom.show('onboarding');
  }
}
