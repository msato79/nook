/**
 * 古着屋UIの管理
 */

import { dom } from '../utils/dom.js';
import { validation } from '../utils/validation.js';
import { api } from '../api/endpoints.js';
import { ImageAnalyzer } from '../utils/imageAnalysis.js';
import { FeatureProcessor } from '../utils/featureProcessor.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { FeedbackSystem } from '../utils/feedbackSystem.js';

export class VintageShopUI {
  constructor() {
    this.isLoading = false;
    this.imageAnalyzer = new ImageAnalyzer();
    this.featureProcessor = new FeatureProcessor();
    this.recommendationEngine = new RecommendationEngine();
    this.feedbackSystem = new FeedbackSystem();
    // グローバルな重複チェック用
    this.globalSeenItems = new Set();
    this.globalItemsRegistry = new Map();
  }

  // 古着屋のローディング表示の制御
  showVintageLoading(message = '古着屋を準備中...') {
    const loadingOverlay = document.getElementById('vintageLoadingOverlay');
    const loadingText = loadingOverlay?.querySelector('.loading-text');
    
    if (loadingOverlay) {
      if (loadingText) {
        loadingText.textContent = message;
      }
      loadingOverlay.style.display = 'flex';
    }
  }

  hideVintageLoading() {
    const loadingOverlay = document.getElementById('vintageLoadingOverlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
    }
  }

  // 高度な推薦生成（画像特徴分析ベース）
  async generateAdvancedRecommendations(userProfile) {
    console.log('🔍 Generating advanced recommendations based on image analysis...');
    
    try {
      // 選択された画像URLを取得
      const selectedImageUrls = await this.getSelectedImageUrls(userProfile);
      
      if (selectedImageUrls.length === 0) {
        console.warn('No selected images found, using fallback recommendations');
        await this.displayFallbackRecommendations();
        return;
      }

      // ローディング表示を更新
      this.showVintageLoading('選択された画像を分析中...');

      // 1. 画像特徴抽出
      const rawFeatures = await this.imageAnalyzer.analyzeSelectedImages(selectedImageUrls);
      console.log('📊 Extracted features:', rawFeatures);

      // ローディング表示を更新
      this.showVintageLoading('特徴を加工中...');

      // 2. 特徴加工・正規化
      const processedFeatures = this.featureProcessor.processFeatures(rawFeatures);
      console.log('⚙️ Processed features:', processedFeatures);

      // ローディング表示を更新
      this.showVintageLoading('最適な古着を検索中...');

      // 3. 高度な推薦生成
      const recommendations = await this.recommendationEngine.generateRecommendations(
        processedFeatures, 
        userProfile
      );
      console.log('🎯 Generated recommendations:', recommendations);
      console.log('🎯 Number of recommendations:', recommendations ? recommendations.length : 0);

      // 4. グローバル重複チェックを適用
      const uniqueRecommendations = recommendations && recommendations.length > 0 
        ? this.applyGlobalDuplicateCheck(recommendations)
        : [];

      // 5. 推薦結果を表示
      if (uniqueRecommendations.length > 0) {
        await this.displayAdvancedRecommendations(uniqueRecommendations, processedFeatures);
      } else {
        console.warn('⚠️ No unique recommendations after deduplication, using fallback');
        await this.displayFallbackRecommendations();
      }

    } catch (error) {
      console.error('❌ Error generating advanced recommendations:', error);
      await this.displayFallbackRecommendations();
    }
  }

  // 選択された画像URLを取得
  async getSelectedImageUrls(userProfile) {
    // appStoreから選択されたカードを取得
    const { appStore } = await import('../state/store.js');
    const selectedCards = appStore.getSelectedCards();
    
    // 選択されたカードから画像URLを抽出
    const imageUrls = [];
    selectedCards.forEach(cardId => {
      const cardElement = document.getElementById(cardId);
      if (cardElement) {
        const imgElement = cardElement.querySelector('img');
        if (imgElement && imgElement.src) {
          imageUrls.push(imgElement.src);
        }
      }
    });
    
    console.log('📸 Selected image URLs:', imageUrls);
    return imageUrls;
  }

  // 高度な推薦結果を表示
  async displayAdvancedRecommendations(recommendations, processedFeatures) {
    console.log('🎨 Displaying advanced recommendations...', recommendations);
    console.log('📊 推薦アイテム数:', recommendations ? recommendations.length : 0);
    
    const feedElement = dom.getElement('feed');
    if (!feedElement) {
      console.error('❌ Feed element not found');
      return;
    }
    
    console.log('✅ Feed element found:', feedElement);

    // フィードをクリア
    feedElement.innerHTML = '';

    // 推薦結果をカテゴリ別に整理
    const categorizedRecommendations = this.categorizeRecommendations(recommendations, processedFeatures);

    // 各カテゴリを表示
    for (const [categoryName, items] of Object.entries(categorizedRecommendations)) {
      if (items.length > 0) {
        await this.displayRecommendationCategory(categoryName, items, processedFeatures);
      }
    }

    // 推薦の説明を追加
    this.displayRecommendationInsights(processedFeatures);
  }

  // 推薦結果をカテゴリ別に整理
  categorizeRecommendations(recommendations, processedFeatures) {
    const categories = {
      'メインコレクション': [],
      'アクセントコレクション': [],
      'ビンテージコレクション': [],
      'おすすめアイテム': []
    };

    recommendations.forEach((item, index) => {
      if (index < 3) {
        categories['メインコレクション'].push(item);
      } else if (index < 6) {
        categories['アクセントコレクション'].push(item);
      } else if (index < 9) {
        categories['ビンテージコレクション'].push(item);
      } else {
        categories['おすすめアイテム'].push(item);
      }
    });

    return categories;
  }

  // 推薦カテゴリを表示
  async displayRecommendationCategory(categoryName, items, processedFeatures) {
    console.log(`🎯 推薦カテゴリを表示中: ${categoryName}, アイテム数: ${items.length}`);
    const feedElement = dom.getElement('feed');
    
    // カテゴリヘッダー
    const categoryHeader = dom.createElement('div', {
      className: 'recommendation-category',
      innerHTML: `
        <h3 class="category-title">${categoryName}</h3>
        <p class="category-description">${this.getCategoryDescription(categoryName, processedFeatures)}</p>
      `
    });
    feedElement.appendChild(categoryHeader);

    // アイテムグリッド
    const itemsGrid = dom.createElement('div', {
      className: 'items-grid'
    });

    for (const item of items) {
      console.log(`🔨 アイテムカードを作成中:`, item.title || 'タイトルなし');
      const itemCard = await this.createAdvancedItemCard(item, processedFeatures);
      itemsGrid.appendChild(itemCard);
      console.log(`✅ アイテムカードを追加しました`);
    }

    feedElement.appendChild(itemsGrid);
  }

  // 高度なアイテムカードを作成
  async createAdvancedItemCard(item, processedFeatures) {
    const card = dom.createElement('div', {
      className: 'vintage-item-card advanced'
    });

    // アイテム画像
    const imageContainer = dom.createElement('div', {
      className: 'item-image-container'
    });

    const img = dom.createElement('img', {
      src: item.image || '/images/placeholder.jpg',
      alt: item.title || 'Vintage Item',
      className: 'item-image',
      loading: 'lazy'
    });

    // 画像読み込みエラーハンドリング
    img.onerror = () => {
      img.src = '/images/placeholder.jpg';
    };

    imageContainer.appendChild(img);
    card.appendChild(imageContainer);

    // アイテム情報
    const itemInfo = dom.createElement('div', {
      className: 'item-info'
    });

    // タイトル
    const title = dom.createElement('h4', {
      className: 'item-title',
      textContent: item.title || 'Vintage Item'
    });
    itemInfo.appendChild(title);

    // 価格
    if (item.price) {
      const price = dom.createElement('p', {
        className: 'item-price',
        textContent: `¥${item.price.toLocaleString()}`
      });
      itemInfo.appendChild(price);
    }

    // ブランド
    if (item.brand) {
      const brand = dom.createElement('p', {
        className: 'item-brand',
        textContent: item.brand
      });
      itemInfo.appendChild(brand);
    }

    // 推薦理由
    if (item.reasons && item.reasons.length > 0) {
      const reasonsContainer = dom.createElement('div', {
        className: 'recommendation-reasons'
      });

      const reasonsTitle = dom.createElement('p', {
        className: 'reasons-title',
        textContent: 'おすすめポイント:'
      });
      reasonsContainer.appendChild(reasonsTitle);

      const reasonsList = dom.createElement('ul', {
        className: 'reasons-list'
      });

      item.reasons.forEach(reason => {
        const reasonItem = dom.createElement('li', {
          className: 'reason-item',
          textContent: reason
        });
        reasonsList.appendChild(reasonItem);
      });

      reasonsContainer.appendChild(reasonsList);
      itemInfo.appendChild(reasonsContainer);
    }

    // スコア表示（デバッグ用）
    if (item.finalScore) {
      const score = dom.createElement('div', {
        className: 'item-score',
        textContent: `適合度: ${Math.round(item.finalScore * 100)}%`
      });
      itemInfo.appendChild(score);
    }

    // フィードバックボタン
    const feedbackContainer = dom.createElement('div', {
      className: 'feedback-buttons'
    });

    const likeButton = dom.createElement('button', {
      className: 'feedback-btn like-btn',
      innerHTML: '👍',
      title: '気に入った'
    });
    likeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleFeedback(item, 'like');
    });

    const dislikeButton = dom.createElement('button', {
      className: 'feedback-btn dislike-btn',
      innerHTML: '👎',
      title: '気に入らない'
    });
    dislikeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleFeedback(item, 'dislike');
    });

    const addToShopButton = dom.createElement('button', {
      className: 'add-to-shop-btn',
      innerHTML: '🏪 古着屋に追加',
      title: '自分の古着屋に追加'
    });
    addToShopButton.addEventListener('click', (e) => {
      e.stopPropagation();
      console.log('🏪 古着屋に追加ボタンがクリックされました:', item);
      this.handleAddToShop(item);
    });
    
    console.log('🔧 古着屋に追加ボタンを作成しました:', addToShopButton);

    feedbackContainer.appendChild(likeButton);
    feedbackContainer.appendChild(dislikeButton);
    feedbackContainer.appendChild(addToShopButton);
    itemInfo.appendChild(feedbackContainer);

    card.appendChild(itemInfo);

    // クリックイベント
    card.addEventListener('click', () => {
      this.handleItemClick(item);
    });

    return card;
  }

  // カテゴリ説明を取得
  getCategoryDescription(categoryName, processedFeatures) {
    const descriptions = {
      'メインコレクション': `あなたの好みの${processedFeatures.colorProfile.primary}色と${processedFeatures.styleProfile.primary}スタイルに基づいた、メインで着用いただけるアイテムです。`,
      'アクセントコレクション': `${processedFeatures.colorProfile.secondary}色をアクセントに使った、コーディネートのポイントとなるアイテムです。`,
      'ビンテージコレクション': `レアで価値の高いビンテージアイテム。${processedFeatures.overallPreference.vintage === 'high' ? '特にこだわりのある' : 'おすすめの'}古着です。`,
      'おすすめアイテム': 'あなたのスタイルに合う、その他のおすすめアイテムです。'
    };

    return descriptions[categoryName] || 'おすすめの古着アイテムです。';
  }

  // 推薦の洞察を表示
  displayRecommendationInsights(processedFeatures) {
    const feedElement = dom.getElement('feed');
    
    const insightsContainer = dom.createElement('div', {
      className: 'recommendation-insights'
    });

    const insightsTitle = dom.createElement('h3', {
      className: 'insights-title',
      textContent: 'あなたのスタイル分析'
    });
    insightsContainer.appendChild(insightsTitle);

    // より具体的で意味のある分析を生成
    const insightsContent = dom.createElement('div', {
      className: 'insights-content',
      innerHTML: this.generateDetailedStyleAnalysis(processedFeatures)
    });
    insightsContainer.appendChild(insightsContent);

    feedElement.appendChild(insightsContainer);
  }

  // 詳細なスタイル分析を生成
  generateDetailedStyleAnalysis(processedFeatures) {
    const colorAnalysis = this.generateColorAnalysis(processedFeatures.colorProfile);
    const styleAnalysis = this.generateStyleAnalysis(processedFeatures.styleProfile);
    const personalityAnalysis = this.generatePersonalityAnalysis(processedFeatures.overallPreference);
    const recommendationAnalysis = this.generateRecommendationAnalysis(processedFeatures);

    return `
      <div class="insight-item">
        <strong>🎨 カラーテーマ:</strong> ${colorAnalysis}
      </div>
      <div class="insight-item">
        <strong>👔 スタイル傾向:</strong> ${styleAnalysis}
      </div>
      <div class="insight-item">
        <strong>💎 ビンテージ志向:</strong> ${personalityAnalysis}
      </div>
      <div class="insight-item">
        <strong>🎯 おすすめポイント:</strong> ${recommendationAnalysis}
      </div>
    `;
  }

  // 色の分析を生成
  generateColorAnalysis(colorProfile) {
    const primary = colorProfile.primary;
    const secondary = colorProfile.secondary;
    const mood = colorProfile.mood;
    
    const colorDescriptions = {
      'black': '落ち着いた黒',
      'white': '清潔感のある白',
      'blue': '信頼感のある青',
      'navy': '上品なネイビー',
      'red': '情熱的な赤',
      'green': '自然な緑',
      'brown': '温かみのある茶色',
      'gray': '洗練されたグレー'
    };

    const moodDescriptions = {
      'warm': '温かみのある',
      'cool': 'クールな',
      'neutral': 'バランスの取れた'
    };

    const primaryDesc = colorDescriptions[primary] || primary;
    const secondaryDesc = colorDescriptions[secondary] || secondary;
    const moodDesc = moodDescriptions[mood] || mood;

    return `${moodDesc}${primaryDesc}を基調とし、${secondaryDesc}をアクセントに使った洗練されたコーディネートがお好みですね。`;
  }

  // スタイルの分析を生成
  generateStyleAnalysis(styleProfile) {
    const primary = styleProfile.primary;
    const intensity = styleProfile.intensity;
    
    const styleDescriptions = {
      'vintage': 'レトロでクラシックな',
      'casual': 'リラックスした',
      'minimal': 'シンプルで洗練された',
      'street': 'エッジの効いた',
      'formal': '上品でエレガントな',
      'bohemian': '自由で個性的な'
    };

    const intensityDescriptions = {
      'high': 'インパクトのある',
      'medium': 'バランスの取れた',
      'low': '控えめで上品な'
    };

    const styleDesc = styleDescriptions[primary] || primary;
    const intensityDesc = intensityDescriptions[intensity] || intensity;

    return `${intensityDesc}${styleDesc}スタイルを好み、自分らしさを大切にされる方ですね。`;
  }

  // パーソナリティの分析を生成
  generatePersonalityAnalysis(overallPreference) {
    const vintage = overallPreference.vintage;
    const formality = overallPreference.formality;
    
    const vintageDescriptions = {
      'high': 'レアなビンテージアイテムにこだわり、独自性を重視する',
      'medium': 'クラシックなアイテムとモダンな要素をバランスよく取り入れる',
      'low': '現代的で実用的なアイテムを好む'
    };

    const formalityDescriptions = {
      'formal': 'フォーマルな場面でも自信を持てる装いを重視する',
      'casual': '日常的に着こなせるカジュアルな装いを好む',
      'smart-casual': 'ビジネスとプライベートを上手に使い分ける'
    };

    const vintageDesc = vintageDescriptions[vintage] || 'バランスの取れた';
    const formalityDesc = formalityDescriptions[formality] || '適度な';

    return `${vintageDesc}方で、${formalityDesc}装いを心がけていらっしゃいます。`;
  }

  // 推薦の分析を生成
  generateRecommendationAnalysis(processedFeatures) {
    const characteristics = processedFeatures.styleProfile.characteristics;
    const clothingTypes = processedFeatures.clothingProfile;
    
    const hasTops = clothingTypes.tops && clothingTypes.tops.length > 0;
    const hasBottoms = clothingTypes.bottoms && clothingTypes.bottoms.length > 0;
    const hasOuterwear = clothingTypes.outerwear && clothingTypes.outerwear.length > 0;

    let clothingFocus = '';
    if (hasTops && hasBottoms && hasOuterwear) {
      clothingFocus = 'トップス、ボトムス、アウターをバランスよくコーディネート';
    } else if (hasTops && hasBottoms) {
      clothingFocus = 'トップスとボトムスの組み合わせを重視';
    } else if (hasTops) {
      clothingFocus = 'トップスを中心としたコーディネート';
    } else {
      clothingFocus = 'バランスの取れたコーディネート';
    }

    const characteristicText = characteristics.length > 0 
      ? characteristics.join('、') + 'な要素を大切にし、'
      : '';

    return `${characteristicText}${clothingFocus}を心がけていらっしゃいます。`;
  }

  // アイテムクリック処理
  handleItemClick(item) {
    console.log('Item clicked:', item);
    
    // フィードバックを記録
    this.feedbackSystem.recordFeedback(item.id || item.url, 'click', {
      features: this.extractItemFeatures(item),
      timestamp: Date.now()
    });
    
    // アイテム詳細表示や外部リンクなどの処理
    if (item.url) {
      window.open(item.url, '_blank');
    }
  }

  // アイテムの特徴を抽出
  extractItemFeatures(item) {
    return {
      title: item.title,
      brand: item.brand,
      price: item.price,
      category: this.extractCategoryFromTitle(item.title),
      color: this.extractColorFromTitle(item.title),
      style: this.extractStyleFromTitle(item.title)
    };
  }

  // タイトルからカテゴリを抽出
  extractCategoryFromTitle(title) {
    const titleLower = (title || '').toLowerCase();
    if (titleLower.includes('shirt') || titleLower.includes('blouse')) return 'tops';
    if (titleLower.includes('pants') || titleLower.includes('jeans')) return 'bottoms';
    if (titleLower.includes('jacket') || titleLower.includes('blazer')) return 'outerwear';
    if (titleLower.includes('dress')) return 'dresses';
    return 'other';
  }

  // タイトルから色を抽出
  extractColorFromTitle(title) {
    const titleLower = (title || '').toLowerCase();
    const colors = ['black', 'white', 'blue', 'red', 'green', 'brown', 'gray', 'navy'];
    return colors.find(color => titleLower.includes(color)) || 'unknown';
  }

  // タイトルからスタイルを抽出
  extractStyleFromTitle(title) {
    const titleLower = (title || '').toLowerCase();
    const styles = ['vintage', 'casual', 'formal', 'minimal', 'street'];
    return styles.find(style => titleLower.includes(style)) || 'classic';
  }

  // フィードバック処理
  handleFeedback(item, action) {
    console.log(`📝 User feedback: ${action} for item ${item.id || item.url}`);
    
    // フィードバックを記録
    this.feedbackSystem.recordFeedback(item.id || item.url, action, {
      features: this.extractItemFeatures(item),
      timestamp: Date.now()
    });

    // 視覚的フィードバック
    this.showFeedbackConfirmation(action);
    
    // 推薦品質を評価
    const quality = this.feedbackSystem.evaluateRecommendationQuality();
    console.log('📊 Current recommendation quality:', quality);
  }

  // 古着屋に追加処理
  handleAddToShop(item) {
    console.log(`🏪 Adding item to shop:`, item);
    
    try {
      // 現在のユーザーの古着屋を取得
      const savedShops = JSON.parse(localStorage.getItem('savedShops') || '[]');
      let userShop = savedShops.find(shop => shop.userId === 'current_user');
      
      // ユーザーの古着屋が存在しない場合は作成
      if (!userShop) {
        userShop = this.createUserShop();
        savedShops.push(userShop);
      }
      
      // アイテムを適切なコレクションに追加
      const targetCollection = this.determineItemCollection(item);
      const collection = userShop.collections.find(col => col.id === targetCollection);
      
      if (collection) {
        // 重複チェック
        const isDuplicate = collection.items.some(existingItem => 
          this.isSameItem(existingItem, item)
        );
        
        if (!isDuplicate) {
          // アイテムを追加
          collection.items.push({
            ...item,
            addedAt: new Date().toISOString(),
            addedFrom: 'recommendation'
          });
          
          // ローカルストレージに保存
          localStorage.setItem('savedShops', JSON.stringify(savedShops));
          
          // 成功メッセージを表示
          this.showAddToShopSuccess(item, targetCollection);
          
          console.log(`✅ Item added to ${targetCollection} collection`);
        } else {
          this.showAddToShopMessage('このアイテムは既に古着屋に追加されています', 'warning');
        }
      }
      
    } catch (error) {
      console.error('❌ Error adding item to shop:', error);
      this.showAddToShopMessage('古着屋への追加に失敗しました', 'error');
    }
  }

  // ユーザーの古着屋を作成
  createUserShop() {
    return {
      userId: 'current_user',
      userName: 'あなた',
      createdAt: new Date().toISOString(),
      rating: 5.0,
      reviewCount: 0,
      visitors: 0,
      style: 'パーソナル',
      collections: [
        {
          id: 'tops-collection',
          name: '👕 トップス',
          items: []
        },
        {
          id: 'bottoms-collection', 
          name: '👖 ボトムス',
          items: []
        },
        {
          id: 'outerwear-collection',
          name: '🧥 アウター', 
          items: []
        },
        {
          id: 'accessories-collection',
          name: '👜 アクセサリー',
          items: []
        }
      ]
    };
  }

  // アイテムがどのコレクションに属するかを判定
  determineItemCollection(item) {
    const title = (item.title || '').toLowerCase();
    
    // トップス
    if (title.includes('shirt') || title.includes('tshirt') || title.includes('blouse') || 
        title.includes('top') || title.includes('sweater') || title.includes('cardigan') ||
        title.includes('シャツ') || title.includes('ブラウス') || title.includes('セーター') ||
        title.includes('カーディガン') || title.includes('ニット')) {
      return 'tops-collection';
    }
    
    // ボトムス
    if (title.includes('pants') || title.includes('jeans') || title.includes('skirt') || 
        title.includes('shorts') || title.includes('trousers') ||
        title.includes('パンツ') || title.includes('ジーンズ') || title.includes('スカート') ||
        title.includes('ショーツ')) {
      return 'bottoms-collection';
    }
    
    // アウター
    if (title.includes('jacket') || title.includes('coat') || title.includes('blazer') ||
        title.includes('ジャケット') || title.includes('コート') || title.includes('ブレザー')) {
      return 'outerwear-collection';
    }
    
    // アクセサリー
    if (title.includes('bag') || title.includes('hat') || title.includes('scarf') || 
        title.includes('belt') || title.includes('jewelry') ||
        title.includes('バッグ') || title.includes('帽子') || title.includes('スカーフ') ||
        title.includes('ベルト') || title.includes('アクセサリー')) {
      return 'accessories-collection';
    }
    
    // デフォルトはトップス
    return 'tops-collection';
  }

  // 同じアイテムかどうかをチェック
  isSameItem(item1, item2) {
    // 複数の識別子で比較
    const identifiers1 = [
      item1.id, item1.title, item1.image_url, item1.platform_url
    ].filter(Boolean);
    
    const identifiers2 = [
      item2.id, item2.title, item2.image_url, item2.platform_url
    ].filter(Boolean);
    
    return identifiers1.some(id1 => 
      identifiers2.some(id2 => id1 === id2)
    );
  }

  // 古着屋追加成功メッセージ
  showAddToShopSuccess(item, collectionType) {
    const collectionNames = {
      'tops-collection': 'トップス',
      'bottoms-collection': 'ボトムス', 
      'outerwear-collection': 'アウター',
      'accessories-collection': 'アクセサリー'
    };
    
    const collectionName = collectionNames[collectionType] || 'コレクション';
    const message = `✅ ${collectionName}コレクションに追加しました！`;
    
    this.showAddToShopMessage(message, 'success');
  }

  // 古着屋追加メッセージ表示
  showAddToShopMessage(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `add-to-shop-notification ${type}`;
    notification.textContent = message;
    
    const colors = {
      success: '#4CAF50',
      warning: '#ff9800', 
      error: '#f44336'
    };
    
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${colors[type] || colors.success};
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      z-index: 10000;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideIn 0.3s ease;
      max-width: 300px;
    `;
    
    document.body.appendChild(notification);
    
    // 3秒後に削除
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }

  // フィードバック確認表示
  showFeedbackConfirmation(action) {
    const message = action === 'like' ? '👍 ありがとうございます！' : '👎 フィードバックありがとうございます';
    
    // 一時的な通知を表示
    const notification = document.createElement('div');
    notification.className = 'feedback-notification';
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${action === 'like' ? '#4CAF50' : '#f44336'};
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      z-index: 10000;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // 3秒後に削除
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }

  // フォールバック推薦を表示
  async displayFallbackRecommendations() {
    console.log('🔄 Displaying fallback recommendations...');
    
    const feedElement = dom.getElement('feed');
    if (!feedElement) {
      console.error('Feed element not found');
      return;
    }

    feedElement.innerHTML = `
      <div class="fallback-message">
        <h3>おすすめの古着</h3>
        <p>あなたにぴったりの古着を探しています...</p>
        <p>しばらくお待ちください。</p>
      </div>
    `;
  }

  // 古着屋を開く
  async open(userProfile) {
    console.log('👕 Setting up your personalized vintage shop...');
    
    // 古着屋のローディング表示を開始
    this.showVintageLoading('あなただけの古着屋を準備中...');
    
    try {
      // 必要なDOM要素の確認
      if (!this.ensureDOMElements()) {
        throw new Error('Required DOM elements not found');
      }

      // 古着屋の雰囲気を作る
      this.displayHeader(userProfile);
      
      // 古着屋らしい説明を最初に追加
      this.displayDescription(userProfile);
      
      // 段階的におすすめを表示
      await this.displayCollections(userProfile);
      
      console.log('✅ Vintage shop setup completed successfully');
    } catch (error) {
      console.error('❌ Error setting up vintage shop:', error);
      this.displayError(error);
    } finally {
      // 古着屋のローディング表示を終了
      this.hideVintageLoading();
    }
  }

  // DOM要素の確認
  ensureDOMElements() {
    const recommendSection = dom.getElement('recommend');
    const feedElement = dom.getElement('feed');
    
    if (!recommendSection) {
      console.error('Recommend section not found');
      return false;
    }
    
    if (!feedElement) {
      console.warn('Feed element not found, creating new one');
      const newFeed = document.createElement('div');
      newFeed.id = 'feed';
      recommendSection.appendChild(newFeed);
    }
    
    return true;
  }

  // ヘッダー表示（商品推薦画面では不要）
  displayHeader(userProfile) {
    // 商品推薦画面では上部の説明文は表示しない
    return;
  }

  // 安全なプロファイル作成
  createSafeProfile(userProfile) {
    return {
      gender: validation.getSafeValue(userProfile, 'gender', 'unisex'),
      styles: validation.getSafeValue(userProfile, 'styles', []),
      colors: validation.getSafeValue(userProfile, 'colors', []),
      categories: validation.getSafeValue(userProfile, 'categories', []),
      budget: validation.getSafeValue(userProfile, 'budget', 'mid'),
      stylePreferences: validation.getSafeValue(userProfile, 'stylePreferences', {}),
      colorProfile: validation.getSafeValue(userProfile, 'colorProfile', {}),
      vintageProfile: validation.getSafeValue(userProfile, 'vintageProfile', {}),
      personality: validation.getSafeValue(userProfile, 'personality', {})
    };
  }

  // ショップヘッダーの作成
  createShopHeader(safeProfile) {
    const shopHeader = document.createElement('div');
    shopHeader.className = 'vintage-shop-header';
    
    const subtitle = this.generateShopSubtitle(safeProfile);
    const stats = this.generateShopStats(safeProfile);
    
    shopHeader.innerHTML = `
      <div class="shop-welcome">
        <h2>👕 あなただけの古着屋へようこそ</h2>
        <div class="shop-subtitle">${subtitle}</div>
      </div>
      <div class="shop-stats">
        ${stats}
      </div>
    `;
    
    return shopHeader;
  }

  // ショップサブタイトル生成
  generateShopSubtitle(userProfile) {
    const personality = userProfile.personality || {};
    const adventurous = personality.adventurous || 0;
    const classic = personality.classic || 0;
    const trendy = personality.trendy || 0;
    const unique = personality.unique || 0;
    
    if (adventurous > 0.7) return '冒険心あふれるあなたにぴったりの古着を厳選しました';
    if (classic > 0.7) return '上品でクラシックな古着を集めました';
    if (trendy > 0.7) return 'トレンドを意識した古着をご用意しました';
    if (unique > 0.7) return '個性的でユニークな古着を選びました';
    
    return 'あなたの好みに合わせて厳選した古着をご紹介します';
  }

  // ショップ統計の生成
  generateShopStats(userProfile) {
    const styles = userProfile.styles || [];
    const colors = userProfile.colors || [];
    const categories = userProfile.categories || [];
    
    return `
      <div class="stat-item">
        <span class="stat-label">お気に入りスタイル</span>
        <span class="stat-value">${styles.length}種類</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">好みの色</span>
        <span class="stat-value">${colors.length > 0 ? colors.join('、') : '多様'}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">カテゴリ</span>
        <span class="stat-value">${categories.length > 0 ? categories.join('、') : '幅広く'}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">おすすめ年代</span>
        <span class="stat-value">90s</span>
      </div>
    `;
  }

  // コレクションタブの作成
  createCollectionTabs(collections) {
    const feed = dom.getElement('feed');
    if (!feed) return;

    // タブコンテナを作成
    const tabContainer = document.createElement('div');
    tabContainer.className = 'collection-tabs-container';
    
    // タブナビゲーション
    const tabNav = document.createElement('div');
    tabNav.className = 'collection-tabs-nav';
    
    collections.forEach((collection, index) => {
      const tabButton = document.createElement('button');
      tabButton.className = `collection-tab ${index === 0 ? 'active' : ''}`;
      tabButton.textContent = collection.name;
      tabButton.dataset.collectionId = collection.id;
      tabButton.addEventListener('click', () => this.switchCollectionTab(collection.id));
      tabNav.appendChild(tabButton);
    });
    
    // タブコンテンツエリア
    const tabContent = document.createElement('div');
    tabContent.className = 'collection-tabs-content';
    tabContent.id = 'collection-tabs-content';
    
    tabContainer.appendChild(tabNav);
    tabContainer.appendChild(tabContent);
    feed.appendChild(tabContainer);
  }

  // タブ切り替え
  switchCollectionTab(collectionId) {
    // すべてのタブボタンのアクティブ状態をリセット
    const tabButtons = document.querySelectorAll('.collection-tab');
    tabButtons.forEach(button => button.classList.remove('active'));
    
    // クリックされたタブをアクティブに
    const activeTab = document.querySelector(`[data-collection-id="${collectionId}"]`);
    if (activeTab) {
      activeTab.classList.add('active');
    }
    
    // コレクションデータを取得して表示
    const collectionData = this.collectionData;
    if (collectionData && collectionData[collectionId]) {
      this.showCollectionTab(collectionId, collectionData);
    }
  }

  // コレクションタブの表示
  showCollectionTab(collectionId, collectionData) {
    const tabContent = document.getElementById('collection-tabs-content');
    if (!tabContent) {
      console.error('❌ collection-tabs-content element not found');
      return;
    }

    // 既存のコンテンツをクリア
    tabContent.innerHTML = '';

    const collection = collectionData[collectionId];
    console.log(`📋 Showing collection ${collectionId}:`, collection);
    
    if (!collection || !collection.items || collection.items.length === 0) {
      console.log(`⚠️ No items found for collection ${collectionId}`);
      tabContent.innerHTML = `
        <div class="empty-collection">
          <p>このコレクションにはまだアイテムがありません。</p>
        </div>
      `;
      return;
    }

    // コレクションタイトル
    const collectionTitle = document.createElement('h3');
    collectionTitle.className = 'collection-title';
    collectionTitle.textContent = collection.name;
    tabContent.appendChild(collectionTitle);

    // アイテムグリッド
    const vintageGrid = document.createElement('div');
    vintageGrid.className = 'vintage-grid';
    vintageGrid.id = `grid-${collectionId}`;

    // 初期表示アイテム数（最初は12個表示）
    const initialItemsCount = Math.min(12, collection.items.length);
    for (let i = 0; i < initialItemsCount; i++) {
      const card = this.createVintageCard(collection.items[i], {}, i);
      vintageGrid.appendChild(card);
    }

    tabContent.appendChild(vintageGrid);

    // さらに表示ボタンを追加（アイテムが12個以上ある場合）
    if (collection.items.length > 12) {
      this.addLoadMoreButton(collectionId, collection.items, vintageGrid);
    }
    
    // コレクションデータを保存
    this.collectionData = collectionData;
  }

  // さらに表示ボタンを追加
  addLoadMoreButton(collectionId, allItems, vintageGrid) {
    const tabContent = document.getElementById('collection-tabs-content');
    if (!tabContent) return;

    // 既存のボタンを削除
    const existingButton = tabContent.querySelector('.load-more-container');
    if (existingButton) {
      existingButton.remove();
    }

    const loadMoreContainer = document.createElement('div');
    loadMoreContainer.className = 'load-more-container';

    const loadMoreBtn = document.createElement('button');
    loadMoreBtn.className = 'load-more-btn';
    loadMoreBtn.textContent = 'さらに表示';
    loadMoreBtn.dataset.collectionId = collectionId;
    loadMoreBtn.dataset.currentCount = '12';
    loadMoreBtn.dataset.totalCount = allItems.length;

    loadMoreBtn.addEventListener('click', () => {
      this.loadMoreItems(collectionId, allItems, vintageGrid, loadMoreBtn);
    });

    loadMoreContainer.appendChild(loadMoreBtn);
    tabContent.appendChild(loadMoreContainer);
  }

  // さらにアイテムを読み込み
  async loadMoreItems(collectionId, allItems, vintageGrid, button) {
    const currentCount = parseInt(button.dataset.currentCount);
    const totalCount = parseInt(button.dataset.totalCount);
    const itemsToLoad = Math.min(6, totalCount - currentCount);

    if (itemsToLoad <= 0) {
      button.textContent = 'すべて表示済み';
      button.disabled = true;
      return;
    }

    // ローディング状態
    button.classList.add('loading');
    button.disabled = true;

    try {
      // より多様なアイテムを取得するため、追加の検索を実行
      const additionalItems = await this.loadAdditionalItems(collectionId, currentCount);
      
      // アニメーション効果のために少し遅延
      setTimeout(() => {
        // 既存のアイテムから追加
        for (let i = currentCount; i < currentCount + itemsToLoad && i < allItems.length; i++) {
          const card = this.createVintageCard(allItems[i], {}, i);
          vintageGrid.appendChild(card);
        }

        // 追加のアイテムがあれば追加
        if (additionalItems && additionalItems.length > 0) {
          additionalItems.slice(0, Math.max(0, itemsToLoad - (allItems.length - currentCount))).forEach((item, index) => {
            const card = this.createVintageCard(item, {}, currentCount + index);
            vintageGrid.appendChild(card);
          });
        }

        // ボタンの状態を更新
        const newCount = currentCount + itemsToLoad;
        button.dataset.currentCount = newCount;

        if (newCount >= totalCount) {
          button.textContent = 'すべて表示済み';
          button.disabled = true;
          button.classList.remove('loading');
        } else {
          button.textContent = 'さらに表示';
          button.disabled = false;
          button.classList.remove('loading');
        }
      }, 500);
    } catch (error) {
      console.error('Error loading additional items:', error);
      // エラーが発生した場合は既存のアイテムのみで続行
      setTimeout(() => {
        for (let i = currentCount; i < currentCount + itemsToLoad && i < allItems.length; i++) {
          const card = this.createVintageCard(allItems[i], {}, i);
          vintageGrid.appendChild(card);
        }

        const newCount = currentCount + itemsToLoad;
        button.dataset.currentCount = newCount;

        if (newCount >= totalCount) {
          button.textContent = 'すべて表示済み';
          button.disabled = true;
        } else {
          button.textContent = 'さらに表示';
          button.disabled = false;
        }
        button.classList.remove('loading');
      }, 500);
    }
  }

  // 追加のアイテムを読み込み（多様性を高めるため）
  async loadAdditionalItems(collectionId, currentCount) {
    try {
      // コレクションタイプに応じた追加キーワードを生成
      const additionalKeywords = this.generateAdditionalKeywords(collectionId);
      
      // 追加の検索を実行
      const additionalItems = await api.items.searchByText(additionalKeywords, 10);
      
      // 重複を避けるためフィルタリング
      const uniqueAdditionalItems = this.removeDuplicateItems(additionalItems || []);
      
      return uniqueAdditionalItems;
    } catch (error) {
      console.error('Error loading additional items:', error);
      return [];
    }
  }

  // 追加キーワードを生成（多様性を高めるため）
  generateAdditionalKeywords(collectionId) {
    const baseKeywords = {
      'tops-collection': ['シャツ', 'Tシャツ', 'ブラウス', 'ニット', 'セーター', 'カットソー', 'トップス', '上着', 'ベーシック', 'カジュアル'],
      'bottoms-collection': ['パンツ', 'ジーンズ', 'スカート', 'ショートパンツ', 'チノパン', 'ボトムス', '下着', 'デニム', 'ワークパンツ'],
      'outerwear-collection': ['ジャケット', 'コート', 'ブレザー', 'カーディガン', 'アウター', '上着', 'アウトウェア', 'レインコート', 'ダウン'],
      'accessories-collection': ['バッグ', '帽子', 'スカーフ', 'ベルト', '靴', 'アクセサリー', '小物', 'ファッション小物', 'ハンドバッグ', 'キャップ']
    };

    const keywords = baseKeywords[collectionId] || ['ファッション', '古着', 'ビンテージ'];
    
    // ランダムな追加キーワードを混ぜる
    const randomKeywords = ['レトロ', 'クラシック', 'スタイリッシュ', 'トレンド', 'ユニーク', 'オリジナル'];
    const shuffled = randomKeywords.sort(() => 0.5 - Math.random());
    
    return [...keywords, ...shuffled.slice(0, 3)].join(' ');
  }

  // ショップ保存ボタンを追加
  addSaveShopButton(userProfile, selectedImageFeatures) {
    const feedElement = document.getElementById('feed');
    if (!feedElement) return;

    // 既存の保存ボタンを削除
    const existingButton = feedElement.querySelector('.save-shop-btn');
    if (existingButton) {
      existingButton.remove();
    }

    const saveButton = document.createElement('button');
    saveButton.className = 'save-shop-btn';
    saveButton.innerHTML = '💾 この古着屋を保存';
    saveButton.addEventListener('click', () => {
      this.saveShop(userProfile, selectedImageFeatures);
    });

    // 説明セクションの後に挿入
    const descriptionElement = feedElement.querySelector('.shop-description');
    if (descriptionElement) {
      descriptionElement.insertAdjacentElement('afterend', saveButton);
    } else {
      feedElement.insertBefore(saveButton, feedElement.firstChild);
    }
  }

  // ショップを保存
  async saveShop(userProfile, selectedImageFeatures) {
    try {
      const shopData = {
        userId: userProfile.userId || 'user_' + Date.now(),
        userName: userProfile.userName || 'ユーザー',
        userProfile: userProfile,
        selectedImageFeatures: selectedImageFeatures,
        createdAt: new Date().toISOString(),
        collections: []
      };

      // 現在のコレクションデータを取得
      const collections = [
        { name: '👕 トップス', type: 'tops', id: 'tops-collection' },
        { name: '👖 ボトムス', type: 'bottoms', id: 'bottoms-collection' },
        { name: '🧥 アウター', type: 'outerwear', id: 'outerwear-collection' },
        { name: '👜 アクセサリー', type: 'accessories', id: 'accessories-collection' }
      ];

      // 各コレクションのアイテムを読み込み
      for (const collection of collections) {
        try {
          const items = await this.loadCollectionItems(collection, userProfile, selectedImageFeatures);
          shopData.collections.push({
            ...collection,
            items: items || []
          });
        } catch (error) {
          console.error(`Error loading ${collection.name}:`, error);
          shopData.collections.push({
            ...collection,
            items: []
          });
        }
      }

      // ローカルストレージに保存
      const savedShops = JSON.parse(localStorage.getItem('savedShops') || '[]');
      savedShops.push(shopData);
      localStorage.setItem('savedShops', JSON.stringify(savedShops));

      // 成功メッセージを表示
      this.showSaveSuccessMessage();

    } catch (error) {
      console.error('Error saving shop:', error);
      this.showSaveErrorMessage();
    }
  }

  // 保存成功メッセージを表示
  showSaveSuccessMessage() {
    const saveButton = document.querySelector('.save-shop-btn');
    if (saveButton) {
      const originalText = saveButton.innerHTML;
      saveButton.innerHTML = '✅ 保存完了！';
      saveButton.disabled = true;
      
      setTimeout(() => {
        saveButton.innerHTML = originalText;
        saveButton.disabled = false;
      }, 2000);
    }
  }

  // 保存エラーメッセージを表示
  showSaveErrorMessage() {
    const saveButton = document.querySelector('.save-shop-btn');
    if (saveButton) {
      const originalText = saveButton.innerHTML;
      saveButton.innerHTML = '❌ 保存に失敗しました';
      saveButton.disabled = true;
      
      setTimeout(() => {
        saveButton.innerHTML = originalText;
        saveButton.disabled = false;
      }, 2000);
    }
  }

  // コレクション表示
  async displayCollections(userProfile) {
    console.log('👕 Displaying collections based on selected images...');
    
    try {
      // グローバル重複チェックをリセット
      this.resetGlobalDuplicateCheck();
      
      // 選択された画像の特徴を分析
      const selectedImageFeatures = await this.analyzeSelectedImages(userProfile);
      console.log('📊 Selected image features:', selectedImageFeatures);
      
      // ショップ保存ボタンを追加
      this.addSaveShopButton(userProfile, selectedImageFeatures);
      
      const collections = [
        { name: '👕 トップス', type: 'tops', id: 'tops-collection', description: 'シャツ、Tシャツ、ニットなど' },
        { name: '👖 ボトムス', type: 'bottoms', id: 'bottoms-collection', description: 'パンツ、スカート、ショートパンツなど' },
        { name: '🧥 アウター', type: 'outerwear', id: 'outerwear-collection', description: 'ジャケット、コート、ブレザーなど' },
        { name: '👜 アクセサリー', type: 'accessories', id: 'accessories-collection', description: 'バッグ、帽子、スカーフ、ベルトなど' }
      ];

      // タブインターフェースを作成
      this.createCollectionTabs(collections);

      // 各コレクションのアイテムを読み込み（グローバル重複チェック付き）
      const collectionData = {};
      for (const collection of collections) {
        try {
          const items = await this.loadCollectionItems(collection, userProfile, selectedImageFeatures);
          // グローバル重複チェックを適用
          const uniqueItems = this.applyGlobalDuplicateCheck(items || []);
          collectionData[collection.id] = {
            ...collection,
            items: uniqueItems
          };
          console.log(`📦 Collection ${collection.name}: ${items?.length || 0} → ${uniqueItems.length} items after global dedup`);
        } catch (error) {
          console.error(`Error loading ${collection.name}:`, error);
          collectionData[collection.id] = {
            ...collection,
            items: []
          };
        }
      }

      // 最初のタブを表示
      this.showCollectionTab('tops-collection', collectionData);

    } catch (error) {
      console.error('❌ Error in displayCollections:', error);
      // フォールバック表示
      this.displayFallbackMessage();
    }
  }

  /**
   * グローバル重複チェックをリセット
   */
  resetGlobalDuplicateCheck() {
    this.globalSeenItems.clear();
    this.globalItemsRegistry.clear();
    console.log('🔄 Reset global duplicate check');
  }

  /**
   * グローバル重複チェックを適用
   * @param {Array} items - チェックするアイテム配列
   * @returns {Array} 重複除去後のアイテム配列
   */
  applyGlobalDuplicateCheck(items) {
    const uniqueItems = [];
    
    for (const item of items) {
      const identifiers = this.getItemIdentifiers(item);
      const isDuplicate = identifiers.some(id => this.globalSeenItems.has(id));
      
      if (!isDuplicate) {
        uniqueItems.push(item);
        // グローバルレジストリに登録
        identifiers.forEach(id => {
          this.globalSeenItems.add(id);
          this.globalItemsRegistry.set(id, item);
        });
      } else {
        console.log(`🔄 Skipped duplicate item: ${item.title || item.name || 'Unknown'}`);
      }
    }
    
    return uniqueItems;
  }

  // 選択された画像の特徴を分析
  async analyzeSelectedImages(userProfile) {
    const { appStore } = await import('../state/store.js');
    const selectedCards = appStore.getSelectedCards();
    
    const features = {
      colors: [],
      styles: [],
      clothingTypes: [],
      patterns: [],
      textures: [],
      materials: [],
      occasions: [],
      seasons: [],
      brands: [],
      aesthetics: [],
      silhouettes: [],
      details: []
    };
    
    // 選択されたカードから画像URLを取得して分析
    for (const cardId of selectedCards) {
      const cardElement = document.getElementById(cardId);
      if (cardElement) {
        const imgElement = cardElement.querySelector('img');
        if (imgElement && imgElement.src) {
          const imageFeatures = this.analyzeImageUrl(imgElement.src, cardId);
          this.mergeFeatures(features, imageFeatures);
        }
      }
    }
    
    return features;
  }

  // 画像URLから特徴を分析（大幅拡張版）
  analyzeImageUrl(imageUrl, cardId) {
    const lowerUrl = imageUrl.toLowerCase();
    const features = {
      colors: [],
      styles: [],
      clothingTypes: [],
      patterns: [],
      textures: [],
      materials: [],
      occasions: [],
      seasons: [],
      brands: [],
      aesthetics: [],
      silhouettes: [],
      details: []
    };

    // カードIDからスタイルを推測（拡張）
    if (cardId.includes('ストリート')) {
      features.styles.push('street', 'urban', 'edgy', 'casual');
      features.aesthetics.push('cool', 'rebellious', 'youthful');
    }
    if (cardId.includes('アメカジ')) {
      features.styles.push('americancasual', 'workwear', 'heritage', 'rugged');
      features.aesthetics.push('masculine', 'timeless', 'authentic');
    }
    if (cardId.includes('トラッド')) {
      features.styles.push('trad', 'preppy', 'ivy', 'classic');
      features.aesthetics.push('preppy', 'sophisticated', 'academic');
    }
    if (cardId.includes('ミニマル')) {
      features.styles.push('minimal', 'clean', 'simple', 'modern');
      features.aesthetics.push('minimalist', 'clean', 'sophisticated');
    }
    if (cardId.includes('モード')) {
      features.styles.push('mode', 'fashion', 'trendy', 'designer');
      features.aesthetics.push('fashionable', 'trendy', 'sophisticated');
    }
    if (cardId.includes('スポーツ')) {
      features.styles.push('sporty', 'athletic', 'active', 'casual');
      features.aesthetics.push('dynamic', 'energetic', 'functional');
    }
    if (cardId.includes('ワーク')) {
      features.styles.push('workwear', 'utility', 'functional', 'durable');
      features.aesthetics.push('utilitarian', 'practical', 'rugged');
    }
    if (cardId.includes('ビンテージ')) {
      features.styles.push('vintage', 'retro', 'antique', 'classic');
      features.aesthetics.push('nostalgic', 'unique', 'timeless');
    }
    if (cardId.includes('アウトドア')) {
      features.styles.push('outdoor', 'adventure', 'hiking', 'camping');
      features.aesthetics.push('adventurous', 'nature', 'functional');
    }
    if (cardId.includes('韓国')) {
      features.styles.push('korean', 'k-fashion', 'trendy', 'youthful');
      features.aesthetics.push('cute', 'trendy', 'youthful');
    }

    // 色の分析（大幅拡張）
    const colorKeywords = {
      'black': ['black', 'noir', 'dark', 'charcoal'],
      'white': ['white', 'blanc', 'cream', 'ivory'],
      'blue': ['blue', 'bleu', 'navy', 'indigo', 'cobalt', 'sky'],
      'red': ['red', 'rouge', 'crimson', 'burgundy', 'maroon'],
      'green': ['green', 'vert', 'emerald', 'forest', 'olive', 'mint'],
      'brown': ['brown', 'brun', 'tan', 'camel', 'beige', 'khaki'],
      'gray': ['gray', 'grey', 'gris', 'silver', 'ash'],
      'navy': ['navy', 'marine', 'darkblue'],
      'beige': ['beige', 'nude', 'sand', 'taupe'],
      'pink': ['pink', 'rose', 'coral', 'salmon'],
      'purple': ['purple', 'violet', 'lavender', 'plum'],
      'yellow': ['yellow', 'gold', 'mustard', 'lemon'],
      'orange': ['orange', 'peach', 'apricot', 'terracotta']
    };

    Object.entries(colorKeywords).forEach(([color, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.colors.push(color);
      }
    });

    // 衣類タイプの分析（拡張）
    const clothingKeywords = {
      'tops': ['shirt', 'tshirt', 'blouse', 'top', 'sweater', 'cardigan', 'tank', 'crop'],
      'bottoms': ['pants', 'jeans', 'skirt', 'shorts', 'trousers', 'leggings', 'culottes'],
      'outerwear': ['jacket', 'coat', 'blazer', 'cardigan', 'hoodie', 'sweater', 'vest'],
      'dresses': ['dress', 'onepiece', 'jumpsuit', 'romper', 'gown'],
      'accessories': ['bag', 'hat', 'scarf', 'belt', 'jewelry', 'watch', 'shoes', 'boots']
    };

    Object.entries(clothingKeywords).forEach(([type, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.clothingTypes.push(type);
      }
    });

    // パターンの分析（拡張）
    const patternKeywords = {
      'striped': ['stripe', 'striped', 'line', 'pinstripe'],
      'plaid': ['plaid', 'check', 'tartan', 'gingham'],
      'floral': ['floral', 'flower', 'botanical', 'garden'],
      'geometric': ['geometric', 'abstract', 'modern', 'art'],
      'polka': ['polka', 'dot', 'dotted'],
      'animal': ['animal', 'leopard', 'zebra', 'snake'],
      'tie-dye': ['tie-dye', 'tiedye', 'tie dye'],
      'camouflage': ['camouflage', 'camo', 'military']
    };

    Object.entries(patternKeywords).forEach(([pattern, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.patterns.push(pattern);
      }
    });

    // テクスチャーと素材の分析（拡張）
    const textureKeywords = {
      'denim': ['denim', 'jeans', 'jean'],
      'leather': ['leather', 'suede', 'hide'],
      'cotton': ['cotton', 'cotton'],
      'wool': ['wool', 'knit', 'sweater'],
      'silk': ['silk', 'satin', 'silk'],
      'linen': ['linen', 'linen'],
      'cashmere': ['cashmere', 'cashmere'],
      'polyester': ['polyester', 'poly'],
      'velvet': ['velvet', 'velour'],
      'corduroy': ['corduroy', 'cord'],
      'canvas': ['canvas', 'duck'],
      'mesh': ['mesh', 'net', 'breathable']
    };

    Object.entries(textureKeywords).forEach(([texture, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.textures.push(texture);
        features.materials.push(texture);
      }
    });

    // シーズンの分析
    const seasonKeywords = {
      'spring': ['spring', 'fresh', 'light', 'pastel'],
      'summer': ['summer', 'hot', 'light', 'breathable', 'cool'],
      'autumn': ['autumn', 'fall', 'warm', 'cozy', 'earth'],
      'winter': ['winter', 'cold', 'warm', 'heavy', 'layered']
    };

    Object.entries(seasonKeywords).forEach(([season, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.seasons.push(season);
      }
    });

    // シルエットの分析
    const silhouetteKeywords = {
      'oversized': ['oversized', 'loose', 'baggy', 'relaxed'],
      'fitted': ['fitted', 'slim', 'tight', 'bodycon'],
      'wide': ['wide', 'flared', 'bell', 'a-line'],
      'cropped': ['cropped', 'short', 'mini'],
      'long': ['long', 'maxi', 'floor', 'ankle']
    };

    Object.entries(silhouetteKeywords).forEach(([silhouette, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.silhouettes.push(silhouette);
      }
    });

    // ディテールの分析
    const detailKeywords = {
      'buttons': ['button', 'buttons'],
      'zipper': ['zipper', 'zip'],
      'pockets': ['pocket', 'pockets'],
      'collar': ['collar', 'collarless'],
      'sleeves': ['sleeve', 'sleeveless', 'long-sleeve', 'short-sleeve'],
      'hood': ['hood', 'hoodie'],
      'belt': ['belt', 'belted'],
      'ruffles': ['ruffle', 'ruffles', 'frill'],
      'lace': ['lace', 'lacy'],
      'embroidery': ['embroidery', 'embroidered']
    };

    Object.entries(detailKeywords).forEach(([detail, keywords]) => {
      if (keywords.some(keyword => lowerUrl.includes(keyword))) {
        features.details.push(detail);
      }
    });

    return features;
  }

  // 特徴をマージ
  mergeFeatures(targetFeatures, sourceFeatures) {
    Object.keys(sourceFeatures).forEach(key => {
      if (Array.isArray(sourceFeatures[key]) && Array.isArray(targetFeatures[key])) {
        targetFeatures[key].push(...sourceFeatures[key]);
      }
    });
  }

  // コレクションアイテムの読み込み
  async loadCollectionItems(collection, userProfile, imageFeatures) {
    try {
      // テキストベース検索を使用（画像特徴を活用した高度な検索 + キーワード拡張）
      const searchTerms = await this.generateAdvancedSearchTerms(imageFeatures, collection.type, userProfile.gender);
      console.log(`🔍 Searching for ${collection.name} with terms:`, searchTerms);
      
      // より多くのアイテムを取得（重複を避けるため）
      const searchData = await api.items.searchByText(searchTerms, 50);
      console.log(`📦 Found ${searchData?.length || 0} items for ${collection.name}:`, searchData);
      
      // 重複を避けるためのフィルタリング
      const uniqueItems = this.removeDuplicateItems(searchData || []);
      console.log(`🔄 After deduplication: ${uniqueItems.length} unique items`);
      
      return uniqueItems;
    } catch (error) {
      console.error(`Error loading ${collection.name}:`, error);
      return [];
    }
  }


  // 重複アイテムを除去
  removeDuplicateItems(items) {
    const seen = new Set();
    const uniqueItems = [];
    
    for (const item of items) {
      const identifiers = this.getItemIdentifiers(item);
      const isDuplicate = identifiers.some(id => seen.has(id));
      
      if (!isDuplicate) {
        uniqueItems.push(item);
        identifiers.forEach(id => seen.add(id));
      }
    }
    
    return uniqueItems;
  }

  /**
   * アイテムの識別子を取得（重複チェック用）
   * @param {Object} item - アイテムオブジェクト
   * @returns {Array} 識別子の配列
   */
  getItemIdentifiers(item) {
    const identifiers = [];
    
    // 基本的な識別子
    if (item.id) identifiers.push(`id:${item.id}`);
    if (item.item_id) identifiers.push(`item_id:${item.item_id}`);
    if (item.product_id) identifiers.push(`product_id:${item.product_id}`);
    
    // URL系の識別子
    if (item.url) identifiers.push(`url:${item.url}`);
    if (item.platform_url) identifiers.push(`platform_url:${item.platform_url}`);
    if (item.product_url) identifiers.push(`product_url:${item.product_url}`);
    if (item.link) identifiers.push(`link:${item.link}`);
    
    // 画像URL（重複チェックに有効）
    if (item.image) identifiers.push(`image:${item.image}`);
    if (item.image_url) identifiers.push(`image_url:${item.image_url}`);
    if (item.imageUrl) identifiers.push(`imageUrl:${item.imageUrl}`);
    if (item.photo) identifiers.push(`photo:${item.photo}`);
    if (item.picture) identifiers.push(`picture:${item.picture}`);
    if (item.thumbnail) identifiers.push(`thumbnail:${item.thumbnail}`);
    
    // タイトル + 価格の組み合わせ（類似商品の検出）
    const title = item.title || item.name || item.product_name || item.item_name || item.display_name;
    const price = item.price || item.cost || item.amount || item.value;
    if (title && price) {
      const normalizedTitle = title.toLowerCase().replace(/\s+/g, '').replace(/[^\w]/g, '');
      identifiers.push(`title_price:${normalizedTitle}_${price}`);
    }
    
    // タイトル + ブランドの組み合わせ
    const brand = item.brand || item.brand_name || item.manufacturer || item.maker || item.label;
    if (title && brand) {
      const normalizedTitle = title.toLowerCase().replace(/\s+/g, '').replace(/[^\w]/g, '');
      const normalizedBrand = brand.toLowerCase().replace(/\s+/g, '').replace(/[^\w]/g, '');
      identifiers.push(`title_brand:${normalizedTitle}_${normalizedBrand}`);
    }
    
    // タイトルのハッシュ（類似タイトルの検出）
    if (title && title.length > 10) {
      const normalizedTitle = title.toLowerCase().replace(/\s+/g, '').replace(/[^\w]/g, '');
      if (normalizedTitle.length > 5) {
        identifiers.push(`title_hash:${this.simpleHash(normalizedTitle)}`);
      }
    }
    
    // 最低1つの識別子は必要
    if (identifiers.length === 0 && title) {
      identifiers.push(`fallback_title:${title.toLowerCase().replace(/\s+/g, '').replace(/[^\w]/g, '')}`);
    }
    
    return identifiers;
  }

  /**
   * 簡単なハッシュ関数（文字列の類似性チェック用）
   * @param {string} str - ハッシュ化する文字列
   * @returns {string} ハッシュ値
   */
  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 32bit整数に変換
    }
    return hash.toString();
  }

  // 高度な検索キーワード生成（類似性重視版 + キーワード拡張）
  async generateAdvancedSearchTerms(imageFeatures, collectionType, gender) {
    const { 
      colors, styles, clothingTypes, patterns, textures, materials, 
      occasions, seasons, brands, aesthetics, silhouettes, details 
    } = imageFeatures;
    
    // 類似性の高い商品を見つけるための戦略的キーワード選択
    let searchTerms = [];
    
    // 1. スタイルキーワード（最重要・類似性の核心）
    const topStyles = this.getTopFeatures(styles, 2);
    if (topStyles.length > 0) {
      searchTerms.push(...topStyles);
      // スタイルに関連する具体的なアイテムキーワードを追加
      searchTerms.push(...this.getStyleSpecificKeywords(topStyles));
    }
    
    // 2. 色キーワード（視覚的類似性）
    const topColors = this.getTopFeatures(colors, 2);
    if (topColors.length > 0) {
      searchTerms.push(...topColors);
      // 色の組み合わせキーワードを追加
      searchTerms.push(...this.getColorCombinationKeywords(topColors));
    }
    
    // 3. 衣類タイプ（機能類似性）
    const topClothingTypes = this.getTopFeatures(clothingTypes, 2);
    if (topClothingTypes.length > 0) {
      searchTerms.push(...topClothingTypes);
      // 具体的なアイテム名を追加
      searchTerms.push(...this.getClothingItemKeywords(topClothingTypes));
    }
    
    // 4. 素材・テクスチャー（質感類似性）
    const topMaterials = this.getTopFeatures(materials, 1);
    const topTextures = this.getTopFeatures(textures, 1);
    if (topMaterials.length > 0) searchTerms.push(...topMaterials);
    if (topTextures.length > 0) searchTerms.push(...topTextures);
    
    // 5. パターン（デザイン類似性）
    const topPatterns = this.getTopFeatures(patterns, 1);
    if (topPatterns.length > 0) {
      searchTerms.push(...topPatterns);
    }
    
    // 6. 性別を追加
    if (gender && gender !== 'unisex') {
      searchTerms.push(gender === 'male' ? 'メンズ' : 'レディース');
    }
    
    // 7. 衣類タイプに応じた具体的なキーワード
    switch (collectionType) {
      case 'tops':
        searchTerms.push('シャツ', 'Tシャツ', 'ブラウス', 'ニット', 'セーター', 'カットソー', 'トップス', '上着');
        break;
      case 'bottoms':
        searchTerms.push('パンツ', 'ジーンズ', 'スカート', 'ショートパンツ', 'チノパン', 'ボトムス', '下着');
        break;
      case 'outerwear':
        searchTerms.push('ジャケット', 'コート', 'ブレザー', 'カーディガン', 'アウター', '上着', 'アウトウェア');
        break;
      case 'accessories':
        searchTerms.push('バッグ', '帽子', 'スカーフ', 'ベルト', '靴', 'アクセサリー', '小物', 'ファッション小物');
        break;
    }
    
    // 8. 類似性を高めるための追加キーワード
    searchTerms.push(...this.getSimilarityKeywords(topStyles, topColors, topClothingTypes));
    
    // 9. 画像の詳細特徴を活用したキーワード
    searchTerms.push(...this.getDetailedImageKeywords(imageFeatures));
    
    // 10. キーワード拡張は一時的に無効化（API 404エラーのため）
    // 基本検索語句のみを使用
    
    // 重複を除去して結合（最大25キーワードに制限）
    const uniqueTerms = [...new Set(searchTerms)].slice(0, 25);
    console.log(`🔍 Generated advanced search terms for ${collectionType}:`, uniqueTerms);
    return uniqueTerms.join(' ');
  }

  // スタイル固有のキーワードを取得
  getStyleSpecificKeywords(styles) {
    const styleKeywords = {
      'street': ['グラフィック', 'ロゴ', 'スニーカー', 'フーディー', 'キャップ'],
      'americancasual': ['デニム', 'チェック', 'ワークブーツ', 'フランネル', 'ベースボール'],
      'trad': ['オックスフォード', 'ブレザー', 'チノパン', 'ローファー', 'ポロシャツ'],
      'minimal': ['ベーシック', 'シンプル', 'モノトーン', 'クリーン', 'ミニマル'],
      'vintage': ['レトロ', 'アンティーク', 'クラシック', 'ユニーク', 'レア'],
      'korean': ['トレンディ', 'カジュアル', 'モード', 'ファッション', 'スタイル']
    };
    
    const keywords = [];
    styles.forEach(style => {
      if (styleKeywords[style]) {
        keywords.push(...styleKeywords[style]);
      }
    });
    return keywords;
  }

  // 色の組み合わせキーワードを取得
  getColorCombinationKeywords(colors) {
    const colorCombinations = {
      'black': ['モノトーン', 'ダーク', 'シック'],
      'white': ['クリーン', 'フレッシュ', 'ミニマル'],
      'blue': ['ネイビー', 'ブルー', 'クール'],
      'brown': ['アース', 'ウォーム', 'ナチュラル'],
      'gray': ['ニュートラル', 'シック', 'モダン']
    };
    
    const keywords = [];
    colors.forEach(color => {
      if (colorCombinations[color]) {
        keywords.push(...colorCombinations[color]);
      }
    });
    return keywords;
  }

  // 衣類アイテムキーワードを取得
  getClothingItemKeywords(clothingTypes) {
    const itemKeywords = {
      'tops': ['シャツ', 'Tシャツ', 'ブラウス', 'ニット', 'セーター'],
      'bottoms': ['パンツ', 'ジーンズ', 'スカート', 'ショートパンツ'],
      'outerwear': ['ジャケット', 'コート', 'ブレザー', 'カーディガン'],
      'dresses': ['ワンピース', 'ドレス', 'ジャンプスーツ'],
      'accessories': ['バッグ', '帽子', 'スカーフ', 'ベルト', '靴']
    };
    
    const keywords = [];
    clothingTypes.forEach(type => {
      if (itemKeywords[type]) {
        keywords.push(...itemKeywords[type]);
      }
    });
    return keywords;
  }

  // 類似性を高めるキーワードを取得
  getSimilarityKeywords(styles, colors, clothingTypes) {
    const keywords = [];
    
    // スタイルと色の組み合わせ
    if (styles.includes('street') && colors.includes('black')) {
      keywords.push('ストリート', 'ブラック', 'エッジ');
    }
    if (styles.includes('americancasual') && colors.includes('blue')) {
      keywords.push('デニム', 'ブルー', 'カジュアル');
    }
    if (styles.includes('minimal') && colors.includes('white')) {
      keywords.push('ミニマル', 'ホワイト', 'シンプル');
    }
    
    // 衣類タイプとスタイルの組み合わせ
    if (clothingTypes.includes('tops') && styles.includes('trad')) {
      keywords.push('シャツ', 'オックスフォード', 'クラシック');
    }
    if (clothingTypes.includes('bottoms') && styles.includes('street')) {
      keywords.push('パンツ', 'ジーンズ', 'ストリート');
    }
    
    return keywords;
  }

  // 画像の詳細特徴を活用したキーワードを取得
  getDetailedImageKeywords(imageFeatures) {
    const { 
      occasions, seasons, brands, aesthetics, silhouettes, details 
    } = imageFeatures;
    
    const keywords = [];
    
    // シーズンキーワード
    const topSeasons = this.getTopFeatures(seasons, 1);
    if (topSeasons.length > 0) {
      keywords.push(...topSeasons);
      // シーズンに関連するアイテムキーワード
      topSeasons.forEach(season => {
        if (season.includes('spring')) keywords.push('春物', 'ライト', 'パステル');
        if (season.includes('summer')) keywords.push('夏物', 'クール', '涼しい');
        if (season.includes('autumn')) keywords.push('秋物', 'ウォーム', 'アース');
        if (season.includes('winter')) keywords.push('冬物', 'ウォーム', '厚手');
      });
    }
    
    // ブランドキーワード
    const topBrands = this.getTopFeatures(brands, 1);
    if (topBrands.length > 0) {
      keywords.push(...topBrands);
    }
    
    // エステティックキーワード
    const topAesthetics = this.getTopFeatures(aesthetics, 1);
    if (topAesthetics.length > 0) {
      keywords.push(...topAesthetics);
      // エステティックに関連するキーワード
      topAesthetics.forEach(aesthetic => {
        if (aesthetic.includes('vintage')) keywords.push('レトロ', 'アンティーク', 'クラシック');
        if (aesthetic.includes('modern')) keywords.push('モダン', 'コンテンポラリー', '現代的');
        if (aesthetic.includes('casual')) keywords.push('カジュアル', 'リラックス', '気軽');
        if (aesthetic.includes('formal')) keywords.push('フォーマル', '正装', '上品');
      });
    }
    
    // シルエットキーワード
    const topSilhouettes = this.getTopFeatures(silhouettes, 1);
    if (topSilhouettes.length > 0) {
      keywords.push(...topSilhouettes);
      // シルエットに関連するキーワード
      topSilhouettes.forEach(silhouette => {
        if (silhouette.includes('slim')) keywords.push('スリム', '細身', 'フィット');
        if (silhouette.includes('loose')) keywords.push('ルーズ', 'ゆったり', 'オーバーサイズ');
        if (silhouette.includes('fitted')) keywords.push('フィット', '体に沿う', 'シルエット');
      });
    }
    
    // ディテールキーワード
    const topDetails = this.getTopFeatures(details, 2);
    if (topDetails.length > 0) {
      keywords.push(...topDetails);
    }
    
    // オケージョンキーワード
    const topOccasions = this.getTopFeatures(occasions, 1);
    if (topOccasions.length > 0) {
      keywords.push(...topOccasions);
      // オケージョンに関連するキーワード
      topOccasions.forEach(occasion => {
        if (occasion.includes('daily')) keywords.push('日常', '普段着', 'カジュアル');
        if (occasion.includes('work')) keywords.push('仕事', 'ビジネス', 'オフィス');
        if (occasion.includes('party')) keywords.push('パーティ', 'イベント', '特別');
        if (occasion.includes('sports')) keywords.push('スポーツ', 'アクティブ', '運動');
      });
    }
    
    return keywords;
  }

  // 特徴の頻度をカウントして上位を取得
  getTopFeatures(features, limit) {
    const counts = {};
    features.forEach(feature => {
      counts[feature] = (counts[feature] || 0) + 1;
    });
    
    return Object.entries(counts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([feature]) => feature);
  }

  // 検索用キーワード生成（旧版、フォールバック用）
  generateSearchTerms(userProfile, collectionType) {
    const styles = userProfile.styles || [];
    const gender = userProfile.gender || 'unisex';
    
    let baseTerms = styles.join(' ');
    
    switch (collectionType) {
      case 'main':
        return `${baseTerms} ${gender} 基本 日常`;
      case 'accent':
        return `${baseTerms} ${gender} アクセント ポイント`;
      case 'vintage':
        return `ビンテージ レトロ ${baseTerms} ${gender}`;
      default:
        return baseTerms;
    }
  }

  // アイテムの表示

  // プレミア物かどうかを判別
  isPremiumItem(item) {
    const title = (item.title || item.name || item.product_name || item.item_name || '').toLowerCase();
    const brand = (item.brand || item.brand_name || item.manufacturer || '').toLowerCase();
    const price = parseFloat(item.price || item.cost || item.amount || item.value || 0);
    
    // プレミアブランドのキーワード
    const premiumBrands = [
      'chanel', 'louis vuitton', 'hermes', 'gucci', 'prada', 'dior', 'balenciaga', 'givenchy',
      'saint laurent', 'celine', 'bottega veneta', 'fendi', 'versace', 'valentino', 'burberry',
      'コムデギャルソン', 'ヨウジヤマモト', 'イッセイミヤケ', '三宅一生', '川久保玲', '山本耀司',
      'ヴィヴィアンウエストウッド', 'マルジェラ', 'リックオウエンス', 'アレキサンダーマックイーン'
    ];
    
    // プレミアキーワード
    const premiumKeywords = [
      '限定', 'レア', 'vintage', 'antique', 'collector', 'exclusive', 'limited edition',
      'コレクター', 'アンティーク', 'ビンテージ', '限定版', '特別版', '希少', '稀少'
    ];
    
    // プレミア価格の閾値（50,000円以上）
    const premiumPriceThreshold = 50000;
    
    // ブランドチェック
    const isPremiumBrand = premiumBrands.some(brandName => 
      brand.includes(brandName) || title.includes(brandName)
    );
    
    // キーワードチェック
    const hasPremiumKeywords = premiumKeywords.some(keyword => 
      title.includes(keyword) || brand.includes(keyword)
    );
    
    // 価格チェック
    const isPremiumPrice = price >= premiumPriceThreshold;
    
    return isPremiumBrand || hasPremiumKeywords || isPremiumPrice;
  }

  // ビンテージカードの作成
  createVintageCard(item, userProfile, index) {
    const card = document.createElement('div');
    card.className = 'vintage-card';
    
    // プレミア物かどうかを判別
    const isPremium = this.isPremiumItem(item);
    if (isPremium) {
      card.classList.add('premium-item');
    }
    
    // 商品URLの処理（API仕様に基づく）
    const itemUrl = this.processItemUrl(item.platform_url || item.url || item.link || item.product_url);
    
    // 商品名の取得（複数のフィールドから試行）
    const itemTitle = item.title || item.name || item.product_name || item.item_name || 
                     item.display_name || item.description || '';
    
    // ブランド名の取得（複数のフィールドから試行）
    const itemBrand = item.brand || item.brand_name || item.manufacturer || 
                     item.maker || item.label || 'ブランド不明';
    
    // 価格の取得（複数のフィールドから試行）
    const itemPrice = item.price || item.cost || item.amount || item.value || '価格要問合せ';
    
    // 画像URLの取得（複数のフィールドから試行）
    const itemImage = item.image_url || item.imageUrl || item.image || 
                     item.photo || item.picture || item.thumbnail || '';
    
    card.innerHTML = `
      <div class="vintage-card-image">
        <img src="${itemImage}" alt="${itemTitle || 'Item'}" loading="lazy" />
        ${isPremium ? '<div class="premium-badge">✨ プレミア</div>' : ''}
      </div>
      <div class="vintage-card-info">
        ${itemTitle ? `<h3 class="vintage-title">${itemTitle}</h3>` : ''}
        <p class="vintage-brand">${itemBrand}</p>
        <div class="vintage-price">
          <span class="price">¥${itemPrice}</span>
        </div>
        <div class="vintage-actions">
          <button class="vintage-link" onclick="window.open('${itemUrl}', '_blank', 'noopener,noreferrer')">
            商品ページを見る
          </button>
          <button class="add-to-shop-btn vintage-add-btn" onclick="event.stopPropagation();">
            🏪 古着屋に追加
          </button>
        </div>
      </div>
    `;
    
    // 古着屋に追加ボタンのイベントリスナーを追加
    const addToShopBtn = card.querySelector('.add-to-shop-btn');
    if (addToShopBtn) {
      addToShopBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        console.log('🏪 古着屋に追加ボタンがクリックされました (createVintageCard):', item);
        this.handleAddToShop(item);
      });
    }
    
    // カード全体をクリック可能にする
    card.style.cursor = 'pointer';
    card.addEventListener('click', (e) => {
      // ボタン以外の部分をクリックした場合のみ商品ページを開く
      if (!e.target.classList.contains('vintage-link') && !e.target.classList.contains('add-to-shop-btn')) {
        if (itemUrl && itemUrl !== '#') {
          window.open(itemUrl, '_blank', 'noopener,noreferrer');
        }
      }
    });
    
    return card;
  }

  // アイテムの希少性計算
  calculateItemRarity(item, userProfile) {
    const price = parseFloat(item.price) || 0;
    const title = (item.title || '').toLowerCase();
    
    // 価格ベースの判定
    if (price > 50000) return 'レア';
    if (price > 20000) return '限定';
    
    // タイトルベースの判定
    if (title.includes('rare') || title.includes('限定') || title.includes('レア')) return 'レア';
    if (title.includes('limited') || title.includes('限定') || title.includes('特別')) return '限定';
    
    // デフォルトは定番
    return '定番';
  }

  // アイテムの年代推定
  estimateItemEra(item, userProfile) {
    const title = (item.title || '').toLowerCase();
    const brand = (item.brand || '').toLowerCase();
    
    // タイトルから年代を推測
    if (title.includes('90s') || title.includes('90年代') || title.includes('1990')) return '90s';
    if (title.includes('80s') || title.includes('80年代') || title.includes('1980')) return '80s';
    if (title.includes('70s') || title.includes('70年代') || title.includes('1970')) return '70s';
    if (title.includes('2000s') || title.includes('2000年代')) return '2000s';
    if (title.includes('2010s') || title.includes('2010年代')) return '2010s';
    
    // ブランドから年代を推測
    if (brand.includes('vintage') || brand.includes('retro')) return '90s';
    if (brand.includes('classic') || brand.includes('timeless')) return '80s';
    
    // デフォルトは90s
    return '90s';
  }

  // 属性の多様性をチェック
  hasVariedAttributes(item, userProfile) {
    const rarity = this.calculateItemRarity(item, userProfile);
    const era = this.estimateItemEra(item, userProfile);
    
    // レアリティが定番以外、または年代が90s以外の場合は表示
    if (rarity !== '定番' || era !== '90s') {
      return true;
    }
    
    // タイトルに特別なキーワードがある場合は表示
    const title = (item.title || '').toLowerCase();
    const specialKeywords = ['vintage', 'retro', 'rare', 'limited', '限定', 'レア', '特別', '80s', '70s', '2000s'];
    
    return specialKeywords.some(keyword => title.includes(keyword));
  }

  // 商品URLの処理
  processItemUrl(url) {
    if (!url || url === '#') {
      return '#';
    }
    
    // URLが相対パスの場合は絶対URLに変換
    if (url.startsWith('/')) {
      return url;
    }
    
    // URLが完全なURLでない場合は、適切な形式に変換
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return `https://${url}`;
    }
    
    return url;
  }

  // ビンテージタグの生成
  generateVintageTags(item, userProfile) {
    const tags = [];
    const title = (item.title || '').toLowerCase();
    
    if (title.includes('vintage') || title.includes('ビンテージ')) tags.push('ビンテージ');
    if (title.includes('retro') || title.includes('レトロ')) tags.push('レトロ');
    if (title.includes('classic') || title.includes('クラシック')) tags.push('クラシック');
    
    if (tags.length === 0) {
      tags.push('古着', 'アンティーク');
    }
    
    return tags.map(tag => `<span class="tag">${tag}</span>`).join('');
  }

  // ビンテージ情報の生成
  generateVintageInfo(item, userProfile) {
    const price = parseFloat(item.price) || 0;
    if (price > 50000) return '希少な一品です';
    if (price > 20000) return '限定アイテムです';
    return 'お得な価格です';
  }

  // 説明の表示
  displayDescription(userProfile) {
    const feed = dom.getElement('feed');
    if (!feed) return;

    const description = this.generateShopDescription(userProfile);
    const descriptionDiv = document.createElement('div');
    descriptionDiv.className = 'vintage-shop-description';
    descriptionDiv.innerHTML = `
      <h2>👕 あなたの古着屋について</h2>
      <p>${description}</p>
    `;
    
    // 上部に挿入
    feed.insertBefore(descriptionDiv, feed.firstChild);
  }

  // ショップ説明の生成
  generateShopDescription(userProfile) {
    const selectedStyles = userProfile.styles || [];
    const gender = userProfile.gender || 'unisex';
    
    // 選択されたスタイルを自然な文章に変換
    const styleDescriptions = this.convertStylesToDescriptions(selectedStyles);
    
    // 性別に応じた表現
    const genderText = this.getGenderText(gender);
    
    // スタイルの特徴を分析
    const characteristics = this.analyzeStyleCharacteristics(selectedStyles);
    
    // 年代の多様性を計算
    const eraDiversity = this.calculateEraDiversity(selectedStyles);
    
    return `あなたが選択された${styleDescriptions}を中心に、${characteristics}を持つ古着を厳選しました。${eraDiversity}のアイテムを中心に、${genderText}向けの特別な古着をご紹介しています。一つ一つに物語があり、着る人を特別な存在にしてくれる古着たちです。この古着屋を保存して、他の人にもあなたのセンスを共有してみませんか？`;
  }

  // スタイルを自然な説明文に変換
  convertStylesToDescriptions(styles) {
    if (!styles || styles.length === 0) {
      return '様々なスタイルの';
    }

    const styleMap = {
      'card-ストリート-0': 'ストリート',
      'card-ストリート-1': 'ストリート',
      'card-ストリート-2': 'ストリート',
      'card-アメカジ-0': 'アメカジ',
      'card-アメカジ-1': 'アメカジ',
      'card-アメカジ-2': 'アメカジ',
      'card-トラッド（プレッピー）-0': 'トラッド',
      'card-トラッド（プレッピー）-1': 'トラッド',
      'card-トラッド（プレッピー）-2': 'トラッド',
      'card-ミニマル-0': 'ミニマル',
      'card-ミニマル-1': 'ミニマル',
      'card-ミニマル-2': 'ミニマル',
      'card-モード-0': 'モード',
      'card-モード-1': 'モード',
      'card-モード-2': 'モード',
      'card-スポーツミックス-0': 'スポーツミックス',
      'card-スポーツミックス-1': 'スポーツミックス',
      'card-スポーツミックス-2': 'スポーツミックス',
      'card-ワークウェア-0': 'ワークウェア',
      'card-ワークウェア-1': 'ワークウェア',
      'card-ワークウェア-2': 'ワークウェア',
      'card-ビンテージ / レトロ-0': 'ビンテージ',
      'card-ビンテージ / レトロ-1': 'ビンテージ',
      'card-ビンテージ / レトロ-2': 'ビンテージ',
      'card-アウトドア / テックウェア-0': 'アウトドア',
      'card-アウトドア / テックウェア-1': 'アウトドア',
      'card-アウトドア / テックウェア-2': 'アウトドア',
      'card-韓国系カジュアル-0': '韓国系カジュアル',
      'card-韓国系カジュアル-1': '韓国系カジュアル',
      'card-韓国系カジュアル-2': '韓国系カジュアル'
    };

    // カードIDからスタイル名を抽出
    const styleNames = styles.map(style => {
      const styleName = styleMap[style];
      return styleName || style.replace(/^card-/, '').replace(/-\d+$/, '');
    });

    // 重複を除去
    const uniqueStyles = [...new Set(styleNames)];

    if (uniqueStyles.length === 0) {
      return '様々なスタイルの';
    } else if (uniqueStyles.length === 1) {
      return `${uniqueStyles[0]}スタイルの`;
    } else if (uniqueStyles.length === 2) {
      return `${uniqueStyles[0]}と${uniqueStyles[1]}スタイルの`;
    } else if (uniqueStyles.length === 3) {
      return `${uniqueStyles[0]}、${uniqueStyles[1]}、${uniqueStyles[2]}スタイルの`;
    } else {
      return `${uniqueStyles.slice(0, 2).join('、')}など、多様なスタイルの`;
    }
  }

  // 性別に応じた表現を取得
  getGenderText(gender) {
    const genderMap = {
      'male': 'メンズ',
      'female': 'レディース',
      'unisex': 'ユニセックス'
    };
    
    return genderMap[gender] || 'ユニセックス';
  }


  // 選択されたスタイル名を取得
  getSelectedStyleNames(selectedCards) {
    const styleMap = {
      'card-ストリート-0': 'ストリート',
      'card-ストリート-1': 'ストリート',
      'card-ストリート-2': 'ストリート',
      'card-アメカジ-0': 'アメカジ',
      'card-アメカジ-1': 'アメカジ',
      'card-アメカジ-2': 'アメカジ',
      'card-トラッド（プレッピー）-0': 'トラッド',
      'card-トラッド（プレッピー）-1': 'トラッド',
      'card-トラッド（プレッピー）-2': 'トラッド',
      'card-ミニマル-0': 'ミニマル',
      'card-ミニマル-1': 'ミニマル',
      'card-ミニマル-2': 'ミニマル',
      'card-モード-0': 'モード',
      'card-モード-1': 'モード',
      'card-モード-2': 'モード',
      'card-スポーツミックス-0': 'スポーツミックス',
      'card-スポーツミックス-1': 'スポーツミックス',
      'card-スポーツミックス-2': 'スポーツミックス',
      'card-ワークウェア-0': 'ワークウェア',
      'card-ワークウェア-1': 'ワークウェア',
      'card-ワークウェア-2': 'ワークウェア',
      'card-ビンテージ / レトロ-0': 'ビンテージ',
      'card-ビンテージ / レトロ-1': 'ビンテージ',
      'card-ビンテージ / レトロ-2': 'ビンテージ',
      'card-アウトドア / テックウェア-0': 'アウトドア',
      'card-アウトドア / テックウェア-1': 'アウトドア',
      'card-アウトドア / テックウェア-2': 'アウトドア',
      'card-韓国系カジュアル-0': '韓国系カジュアル',
      'card-韓国系カジュアル-1': '韓国系カジュアル',
      'card-韓国系カジュアル-2': '韓国系カジュアル'
    };

    const styleNames = selectedCards.map(cardId => styleMap[cardId] || cardId.replace(/^card-/, '').replace(/-\d+$/, ''));
    const uniqueStyleNames = [...new Set(styleNames)]; // 重複を除去
    return uniqueStyleNames.length > 0 ? uniqueStyleNames.join('、') : '様々なスタイル';
  }

  // 年代の多様性を計算
  calculateEraDiversity(selectedStyles) {
    const eraKeywords = {
      'ストリート': '90s-2000s',
      'アメカジ': '80s-90s',
      'トラッド': '70s-80s',
      'ミニマル': '90s-2010s',
      'ビンテージ': '60s-80s',
      '韓国': '2010s-現在'
    };
    
    const eras = selectedStyles.map(style => {
      for (const [key, era] of Object.entries(eraKeywords)) {
        if (style.includes(key)) return era;
      }
      return '90s';
    });
    
    const uniqueEras = [...new Set(eras)];
    return uniqueEras.length > 1 ? `${uniqueEras.join('、')}の多様な年代` : uniqueEras[0] || '90s';
  }

  // スタイルの特徴を分析
  analyzeStyleCharacteristics(selectedCards) {
    const characteristics = [];
    
    if (selectedCards.some(card => card.includes('ストリート'))) {
      characteristics.push('エッジの効いたスタイル');
    }
    if (selectedCards.some(card => card.includes('アメカジ'))) {
      characteristics.push('アメリカンカジュアルな雰囲気');
    }
    if (selectedCards.some(card => card.includes('トラッド'))) {
      characteristics.push('上品で洗練された印象');
    }
    if (selectedCards.some(card => card.includes('ミニマル'))) {
      characteristics.push('シンプルで洗練されたデザイン');
    }
    if (selectedCards.some(card => card.includes('ビンテージ'))) {
      characteristics.push('レトロで個性的な魅力');
    }
    if (selectedCards.some(card => card.includes('韓国'))) {
      characteristics.push('トレンディで若々しい印象');
    }
    
    return characteristics.length > 0 ? characteristics.join('、') : 'バランスの取れたスタイル';
  }

  // フォールバックメッセージ表示
  displayFallbackMessage() {
    const feed = dom.getElement('feed');
    if (feed) {
      feed.innerHTML = `
        <div class="fallback-message">
          <h3>おすすめの古着</h3>
          <p>あなたにぴったりの古着を探しています...</p>
          <p>しばらくお待ちください。</p>
        </div>
      `;
    }
  }

  // エラー表示
  displayError(error) {
    const recommendSection = dom.getElement('recommend');
    if (recommendSection) {
      recommendSection.innerHTML = `
        <div class="error-message">
          <h2>👕 古着屋の準備中にエラーが発生しました</h2>
          <p>申し訳ございませんが、古着屋の準備中に問題が発生しました。</p>
          <p>エラー詳細: ${error.message}</p>
          <p>ページを再読み込みしてお試しください。</p>
        </div>
      `;
    }
  }
}
