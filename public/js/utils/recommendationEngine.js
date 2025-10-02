/**
 * 高度な商品推薦エンジン
 * 画像特徴とユーザー嗜好に基づいて最適な古着を推薦
 */

import { api } from '../api/endpoints.js';

export class RecommendationEngine {
  constructor() {
    this.recommendationCache = new Map();
    this.userFeedback = new Map();
    this.learningRate = 0.1;
  }

  /**
   * メインの推薦処理
   * @param {Object} processedFeatures - 加工された特徴データ
   * @param {Object} userProfile - ユーザープロファイル
   * @returns {Promise<Object>} 推薦結果
   */
  async generateRecommendations(processedFeatures, userProfile) {
    console.log('🎯 Generating personalized recommendations...');
    console.log('📊 Processed features:', processedFeatures);
    console.log('👤 User profile:', userProfile);
    
    try {
      // 複数の推薦戦略を並列実行
      const [
        colorBasedRecs,
        styleBasedRecs,
        vintageBasedRecs,
        hybridRecs
      ] = await Promise.all([
        this.getColorBasedRecommendations(processedFeatures).catch(err => {
          console.warn('Color-based recommendations failed:', err);
          return [];
        }),
        this.getStyleBasedRecommendations(processedFeatures).catch(err => {
          console.warn('Style-based recommendations failed:', err);
          return [];
        }),
        this.getVintageBasedRecommendations(processedFeatures).catch(err => {
          console.warn('Vintage-based recommendations failed:', err);
          return [];
        }),
        this.getHybridRecommendations(processedFeatures, userProfile).catch(err => {
          console.warn('Hybrid recommendations failed:', err);
          return [];
        })
      ]);

      console.log('📈 Recommendation counts:', {
        colorBased: colorBasedRecs.length,
        styleBased: styleBasedRecs.length,
        vintageBased: vintageBasedRecs.length,
        hybrid: hybridRecs.length
      });

      // 推薦結果を統合・重み付け
      const recommendations = this.mergeRecommendations({
        colorBased: colorBasedRecs,
        styleBased: styleBasedRecs,
        vintageBased: vintageBasedRecs,
        hybrid: hybridRecs
      }, processedFeatures.recommendationWeights);

      console.log('🔄 Merged recommendations:', recommendations.length);

      // 推薦品質を評価・フィルタリング
      const filteredRecommendations = this.filterAndRankRecommendations(
        recommendations, 
        processedFeatures, 
        userProfile
      );

      console.log('🎯 Filtered recommendations:', filteredRecommendations.length);

      // 推薦理由を生成
      const recommendationsWithReasons = this.addRecommendationReasons(
        filteredRecommendations, 
        processedFeatures
      );

      console.log('✅ Generated recommendations:', recommendationsWithReasons);
      return recommendationsWithReasons;

    } catch (error) {
      console.error('❌ Error generating recommendations:', error);
      return this.getFallbackRecommendations(processedFeatures);
    }
  }

  /**
   * 色ベースの推薦
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Promise<Array>} 色ベースの推薦商品
   */
  async getColorBasedRecommendations(processedFeatures) {
    const colorProfile = processedFeatures.colorProfile;
    const searchTerms = [
      `${colorProfile.primary} ${colorProfile.mood}`,
      `${colorProfile.secondary} vintage`,
      `${colorProfile.accent} fashion`,
      ...colorProfile.palette.slice(0, 3).map(color => `${color} clothing`)
    ];

    const recommendations = [];
    
    for (const term of searchTerms) {
      try {
        const items = await api.items.searchByText(term, 3);
        recommendations.push(...items);
      } catch (error) {
        console.warn(`Color-based search failed for: ${term}`, error);
      }
    }

    return this.deduplicateItems(recommendations);
  }

  /**
   * スタイルベースの推薦
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Promise<Array>} スタイルベースの推薦商品
   */
  async getStyleBasedRecommendations(processedFeatures) {
    const styleProfile = processedFeatures.styleProfile;
    const searchTerms = [
      `${styleProfile.primary} ${styleProfile.intensity}`,
      `${styleProfile.secondary} vintage`,
      `${styleProfile.tertiary} fashion`,
      ...styleProfile.characteristics.map(char => `${char} clothing`)
    ];

    const recommendations = [];
    
    for (const term of searchTerms) {
      try {
        const items = await api.items.searchByText(term, 3);
        recommendations.push(...items);
      } catch (error) {
        console.warn(`Style-based search failed for: ${term}`, error);
      }
    }

    return this.deduplicateItems(recommendations);
  }

  /**
   * ビンテージベースの推薦
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Promise<Array>} ビンテージベースの推薦商品
   */
  async getVintageBasedRecommendations(processedFeatures) {
    const vintageLevel = processedFeatures.overallPreference.vintage;
    const searchTerms = [
      'vintage clothing',
      'retro fashion',
      'classic style',
      'timeless pieces'
    ];

    if (vintageLevel === 'high') {
      searchTerms.push('authentic vintage', 'rare find', 'collector item');
    }

    const recommendations = [];
    
    for (const term of searchTerms) {
      try {
        const items = await api.items.searchByText(term, 3);
        recommendations.push(...items);
      } catch (error) {
        console.warn(`Vintage-based search failed for: ${term}`, error);
      }
    }

    return this.deduplicateItems(recommendations);
  }

  /**
   * ハイブリッド推薦（複数特徴を組み合わせ）
   * @param {Object} processedFeatures - 加工された特徴データ
   * @param {Object} userProfile - ユーザープロファイル
   * @returns {Promise<Array>} ハイブリッド推薦商品
   */
  async getHybridRecommendations(processedFeatures, userProfile) {
    const hybridTerms = this.generateHybridSearchTerms(processedFeatures, userProfile);
    const recommendations = [];
    
    for (const term of hybridTerms) {
      try {
        const items = await api.items.searchByText(term, 2);
        recommendations.push(...items);
      } catch (error) {
        console.warn(`Hybrid search failed for: ${term}`, error);
      }
    }

    return this.deduplicateItems(recommendations);
  }

  /**
   * ハイブリッド検索用キーワードを生成
   * @param {Object} processedFeatures - 加工された特徴データ
   * @param {Object} userProfile - ユーザープロファイル
   * @returns {Array} ハイブリッド検索キーワード
   */
  generateHybridSearchTerms(processedFeatures, userProfile) {
    const terms = [];
    const colorProfile = processedFeatures.colorProfile;
    const styleProfile = processedFeatures.styleProfile;
    const clothingProfile = processedFeatures.clothingProfile;
    const textureProfile = processedFeatures.textureProfile;

    // 色 + スタイルの組み合わせ
    terms.push(`${colorProfile.primary} ${styleProfile.primary} vintage`);
    terms.push(`${colorProfile.secondary} ${styleProfile.secondary} clothing`);

    // 衣類タイプ + 色の組み合わせ
    if (clothingProfile.tops.length > 0) {
      terms.push(`${clothingProfile.tops[0]} ${colorProfile.primary}`);
    }
    if (clothingProfile.bottoms.length > 0) {
      terms.push(`${clothingProfile.bottoms[0]} ${colorProfile.secondary}`);
    }

    // テクスチャー + スタイルの組み合わせ
    if (textureProfile.materials.length > 0) {
      terms.push(`${textureProfile.materials[0]} ${styleProfile.primary}`);
    }

    // パターン + 色の組み合わせ
    if (textureProfile.patterns.length > 0) {
      terms.push(`${textureProfile.patterns[0]} ${colorProfile.accent}`);
    }

    // ユーザープロファイルに基づく追加キーワード
    if (userProfile.gender) {
      terms.push(`${userProfile.gender} ${styleProfile.primary} vintage`);
    }

    return terms.slice(0, 8); // 最大8つのキーワード
  }

  /**
   * 推薦結果を統合・重み付け
   * @param {Object} recommendationSets - 各推薦戦略の結果
   * @param {Object} weights - 重み付け設定
   * @returns {Array} 統合された推薦商品
   */
  mergeRecommendations(recommendationSets, weights) {
    const allItems = [];
    const itemScores = new Map();
    const seenItems = new Set();

    // 各推薦戦略の結果を統合
    Object.entries(recommendationSets).forEach(([strategy, items]) => {
      const strategyWeight = this.getStrategyWeight(strategy, weights);
      
      items.forEach(item => {
        // より強力な重複チェック
        const itemIdentifiers = this.getItemIdentifiers(item);
        const isDuplicate = itemIdentifiers.some(id => seenItems.has(id));
        
        if (!isDuplicate) {
          // 新しいアイテムとして追加
          const primaryId = itemIdentifiers[0];
          const currentScore = itemScores.get(primaryId) || 0;
          const newScore = currentScore + strategyWeight;
          
          itemScores.set(primaryId, newScore);
          itemIdentifiers.forEach(id => seenItems.add(id));
          
          allItems.push({
            ...item,
            recommendationStrategy: strategy,
            baseScore: strategyWeight,
            primaryId: primaryId
          });
        } else {
          // 既存アイテムのスコアを更新
          const existingItem = allItems.find(existing => 
            itemIdentifiers.some(id => this.getItemIdentifiers(existing).includes(id))
          );
          if (existingItem) {
            const primaryId = existingItem.primaryId;
            const currentScore = itemScores.get(primaryId) || 0;
            const newScore = currentScore + strategyWeight;
            itemScores.set(primaryId, newScore);
            
            // 推薦戦略を統合
            if (!existingItem.recommendationStrategy.includes(strategy)) {
              existingItem.recommendationStrategy += `, ${strategy}`;
            }
          }
        }
      });
    });

    // スコアを正規化
    allItems.forEach(item => {
      const primaryId = item.primaryId;
      const totalScore = itemScores.get(primaryId);
      item.normalizedScore = this.normalizeScore(totalScore, weights);
    });

    return allItems;
  }

  /**
   * 推薦商品をフィルタリング・ランキング
   * @param {Array} recommendations - 推薦商品の配列
   * @param {Object} processedFeatures - 加工された特徴データ
   * @param {Object} userProfile - ユーザープロファイル
   * @returns {Array} フィルタリング・ランキングされた推薦商品
   */
  filterAndRankRecommendations(recommendations, processedFeatures, userProfile) {
    // 品質フィルタリング
    const qualityFiltered = this.applyQualityFilters(recommendations);
    
    // 関連性フィルタリング
    const relevanceFiltered = this.applyRelevanceFilters(qualityFiltered, processedFeatures);
    
    // 多様性確保
    const diversified = this.ensureDiversity(relevanceFiltered, processedFeatures);
    
    // 最終ランキング
    const ranked = this.rankRecommendations(diversified, processedFeatures, userProfile);
    
    return ranked.slice(0, 12); // 最大12件の推薦
  }

  /**
   * 品質フィルタを適用
   * @param {Array} recommendations - 推薦商品の配列
   * @returns {Array} 品質フィルタ適用後の配列
   */
  applyQualityFilters(recommendations) {
    return recommendations.filter(item => {
      // 基本的な品質チェック
      if (!item.title || !item.image) return false;
      
      // 価格の妥当性チェック
      if (item.price && (item.price < 0 || item.price > 10000)) return false;
      
      // 画像の品質チェック
      if (item.image && this.isLowQualityImage(item.image)) return false;
      
      return true;
    });
  }

  /**
   * 関連性フィルタを適用
   * @param {Array} recommendations - 推薦商品の配列
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Array} 関連性フィルタ適用後の配列
   */
  applyRelevanceFilters(recommendations, processedFeatures) {
    return recommendations.filter(item => {
      const relevanceScore = this.calculateRelevanceScore(item, processedFeatures);
      return relevanceScore > 0.3; // 関連性スコアが0.3以上
    });
  }

  /**
   * 多様性を確保
   * @param {Array} recommendations - 推薦商品の配列
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Array} 多様性確保後の配列
   */
  ensureDiversity(recommendations, processedFeatures) {
    const diversified = [];
    const usedCategories = new Set();
    const usedColors = new Set();
    const usedBrands = new Set();

    // スコア順にソート
    const sorted = recommendations.sort((a, b) => 
      (b.normalizedScore || 0) - (a.normalizedScore || 0)
    );

    for (const item of sorted) {
      const category = this.extractCategory(item);
      const color = this.extractColor(item);
      const brand = this.extractBrand(item);

      // 多様性チェック
      const categoryDiversity = !usedCategories.has(category) || usedCategories.size < 3;
      const colorDiversity = !usedColors.has(color) || usedColors.size < 5;
      const brandDiversity = !usedBrands.has(brand) || usedBrands.size < 4;

      if (categoryDiversity && colorDiversity && brandDiversity) {
        diversified.push(item);
        usedCategories.add(category);
        usedColors.add(color);
        usedBrands.add(brand);
      }

      if (diversified.length >= 12) break;
    }

    return diversified;
  }

  /**
   * 推薦商品をランキング
   * @param {Array} recommendations - 推薦商品の配列
   * @param {Object} processedFeatures - 加工された特徴データ
   * @param {Object} userProfile - ユーザープロファイル
   * @returns {Array} ランキングされた配列
   */
  rankRecommendations(recommendations, processedFeatures, userProfile) {
    return recommendations.map(item => {
      const finalScore = this.calculateFinalScore(item, processedFeatures, userProfile);
      return { ...item, finalScore };
    }).sort((a, b) => b.finalScore - a.finalScore);
  }

  /**
   * 推薦理由を追加
   * @param {Array} recommendations - 推薦商品の配列
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Array} 推薦理由付きの配列
   */
  addRecommendationReasons(recommendations, processedFeatures) {
    return recommendations.map(item => {
      const reasons = this.generateRecommendationReasons(item, processedFeatures);
      return { ...item, reasons };
    });
  }

  /**
   * 推薦理由を生成
   * @param {Object} item - 商品アイテム
   * @param {Object} processedFeatures - 加工された特徴データ
   * @returns {Array} 推薦理由の配列
   */
  generateRecommendationReasons(item, processedFeatures) {
    const reasons = [];
    
    // 色の一致
    const itemColor = this.extractColor(item);
    if (processedFeatures.colorProfile.primary === itemColor) {
      reasons.push(`お好みの${itemColor}色にぴったりです`);
    }
    
    // スタイルの一致
    const itemStyle = this.extractStyle(item);
    if (processedFeatures.styleProfile.primary === itemStyle) {
      reasons.push(`${itemStyle}スタイルで統一感があります`);
    }
    
    // ビンテージ要素
    if (this.isVintageItem(item)) {
      reasons.push('レアなビンテージアイテムです');
    }
    
    // 品質
    if (this.isHighQualityItem(item)) {
      reasons.push('高品質で長く愛用できます');
    }
    
    // 汎用性
    if (this.isVersatileItem(item)) {
      reasons.push('様々なシーンで活躍します');
    }

    return reasons.length > 0 ? reasons : ['あなたのスタイルに合いそうです'];
  }

  // ヘルパーメソッド群

  getStrategyWeight(strategy, weights) {
    const weightMap = {
      'colorBased': weights.color,
      'styleBased': weights.style,
      'vintageBased': weights.vintage,
      'hybrid': 0.3 // ハイブリッドは固定重み
    };
    
    return weightMap[strategy] || 0.1;
  }

  normalizeScore(score, weights) {
    const maxPossibleScore = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    return Math.min(score / maxPossibleScore, 1.0);
  }

  calculateRelevanceScore(item, processedFeatures) {
    let score = 0;
    
    // 色の関連性
    const itemColor = this.extractColor(item);
    if (processedFeatures.colorProfile.palette.includes(itemColor)) {
      score += 0.3;
    }
    
    // スタイルの関連性
    const itemStyle = this.extractStyle(item);
    if (processedFeatures.styleProfile.characteristics.some(char => 
      itemStyle.includes(char)
    )) {
      score += 0.3;
    }
    
    // 衣類タイプの関連性
    const itemCategory = this.extractCategory(item);
    if (this.isRelevantCategory(itemCategory, processedFeatures.clothingProfile)) {
      score += 0.2;
    }
    
    // ビンテージ要素の関連性
    if (this.isVintageItem(item) && processedFeatures.overallPreference.vintage === 'high') {
      score += 0.2;
    }
    
    return score;
  }

  isRelevantCategory(category, clothingProfile) {
    const allCategories = [
      ...clothingProfile.tops,
      ...clothingProfile.bottoms,
      ...clothingProfile.outerwear,
      ...clothingProfile.dresses
    ];
    
    return allCategories.some(cat => category.includes(cat));
  }

  calculateFinalScore(item, processedFeatures, userProfile) {
    const baseScore = item.normalizedScore || 0;
    const relevanceScore = this.calculateRelevanceScore(item, processedFeatures);
    const qualityScore = this.calculateQualityScore(item);
    const diversityScore = this.calculateDiversityScore(item, processedFeatures);
    
    return (baseScore * 0.4) + (relevanceScore * 0.3) + (qualityScore * 0.2) + (diversityScore * 0.1);
  }

  calculateQualityScore(item) {
    let score = 0.5; // ベーススコア
    
    // 価格による品質推測
    if (item.price) {
      if (item.price > 100) score += 0.2;
      if (item.price > 300) score += 0.1;
    }
    
    // ブランドによる品質推測
    if (this.isKnownBrand(item.brand)) {
      score += 0.2;
    }
    
    // 画像品質
    if (this.isHighQualityImage(item.image)) {
      score += 0.1;
    }
    
    return Math.min(score, 1.0);
  }

  calculateDiversityScore(item, processedFeatures) {
    // 簡易的な多様性スコア計算
    return 0.5; // 実際の実装ではより複雑な計算を行う
  }

  deduplicateItems(items) {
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
    
    // 画像URL（重複チェックに有効）
    if (item.image) identifiers.push(`image:${item.image}`);
    if (item.image_url) identifiers.push(`image_url:${item.image_url}`);
    if (item.imageUrl) identifiers.push(`imageUrl:${item.imageUrl}`);
    
    // タイトル + 価格の組み合わせ（類似商品の検出）
    const title = item.title || item.name || item.product_name || item.item_name;
    const price = item.price || item.cost || item.amount || item.value;
    if (title && price) {
      const normalizedTitle = title.toLowerCase().replace(/\s+/g, '');
      identifiers.push(`title_price:${normalizedTitle}_${price}`);
    }
    
    // タイトル + ブランドの組み合わせ
    const brand = item.brand || item.brand_name || item.manufacturer;
    if (title && brand) {
      const normalizedTitle = title.toLowerCase().replace(/\s+/g, '');
      const normalizedBrand = brand.toLowerCase().replace(/\s+/g, '');
      identifiers.push(`title_brand:${normalizedTitle}_${normalizedBrand}`);
    }
    
    // 最低1つの識別子は必要
    if (identifiers.length === 0 && title) {
      identifiers.push(`title:${title.toLowerCase().replace(/\s+/g, '')}`);
    }
    
    return identifiers;
  }

  isLowQualityImage(imageUrl) {
    // 簡易的な画像品質チェック
    return imageUrl.includes('thumb') || imageUrl.includes('small');
  }

  isHighQualityImage(imageUrl) {
    return imageUrl.includes('high') || imageUrl.includes('hd') || imageUrl.includes('large');
  }

  isVintageItem(item) {
    const vintageKeywords = ['vintage', 'retro', 'classic', 'antique'];
    const text = `${item.title} ${item.description || ''}`.toLowerCase();
    return vintageKeywords.some(keyword => text.includes(keyword));
  }

  isHighQualityItem(item) {
    const qualityKeywords = ['premium', 'luxury', 'designer', 'high-quality'];
    const text = `${item.title} ${item.description || ''}`.toLowerCase();
    return qualityKeywords.some(keyword => text.includes(keyword));
  }

  isVersatileItem(item) {
    const versatileKeywords = ['versatile', 'classic', 'timeless', 'essential'];
    const text = `${item.title} ${item.description || ''}`.toLowerCase();
    return versatileKeywords.some(keyword => text.includes(keyword));
  }

  isKnownBrand(brand) {
    const knownBrands = ['nike', 'adidas', 'levis', 'uniqlo', 'zara', 'h&m'];
    return knownBrands.some(knownBrand => 
      brand && brand.toLowerCase().includes(knownBrand)
    );
  }

  extractCategory(item) {
    const title = (item.title || '').toLowerCase();
    if (title.includes('shirt') || title.includes('blouse')) return 'tops';
    if (title.includes('pants') || title.includes('jeans')) return 'bottoms';
    if (title.includes('jacket') || title.includes('blazer')) return 'outerwear';
    if (title.includes('dress')) return 'dresses';
    return 'other';
  }

  extractColor(item) {
    const title = (item.title || '').toLowerCase();
    const colors = ['black', 'white', 'blue', 'red', 'green', 'brown', 'gray', 'navy'];
    return colors.find(color => title.includes(color)) || 'unknown';
  }

  extractStyle(item) {
    const title = (item.title || '').toLowerCase();
    const styles = ['vintage', 'casual', 'formal', 'minimal', 'street'];
    return styles.find(style => title.includes(style)) || 'classic';
  }

  extractBrand(item) {
    return item.brand || 'unknown';
  }

  getFallbackRecommendations(processedFeatures) {
    // フォールバック推薦（基本的な推薦）
    console.log('🔄 Using fallback recommendations');
    return [
      {
        id: 'fallback-1',
        title: 'クラシックなビンテージアイテム',
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop',
        price: 1500,
        brand: 'Vintage',
        reasons: ['あなたのスタイルに合いそうです'],
        finalScore: 0.5
      },
      {
        id: 'fallback-2',
        title: 'シンプルなカジュアルアイテム',
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
        price: 1200,
        brand: 'Classic',
        reasons: ['日常使いにぴったりです'],
        finalScore: 0.4
      },
      {
        id: 'fallback-3',
        title: 'レトロなデザインアイテム',
        image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=400&h=400&fit=crop',
        price: 1800,
        brand: 'Retro',
        reasons: ['個性的なスタイルに最適です'],
        finalScore: 0.6
      }
    ];
  }
}
