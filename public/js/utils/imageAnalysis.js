/**
 * 画像分析・特徴抽出ユーティリティ
 * 選択された画像からファッション特徴を抽出し、商品推薦に活用
 */

export class ImageAnalyzer {
  constructor() {
    this.analysisCache = new Map();
  }

  /**
   * 選択された画像からファッション特徴を抽出
   * @param {Array} selectedImageUrls - 選択された画像のURL配列
   * @returns {Promise<Object>} 抽出された特徴オブジェクト
   */
  async analyzeSelectedImages(selectedImageUrls) {
    console.log('🔍 Analyzing selected images for fashion features...');
    
    const features = {
      dominantColors: [],
      styleCategories: [],
      clothingTypes: [],
      patterns: [],
      textures: [],
      silhouettes: [],
      accessories: [],
      colorMood: 'neutral',
      styleIntensity: 'medium',
      vintageLevel: 'medium',
      formality: 'casual'
    };

    try {
      // 各画像を分析
      const analysisPromises = selectedImageUrls.map(url => this.analyzeSingleImage(url));
      const imageAnalyses = await Promise.all(analysisPromises);
      
      // 分析結果を統合
      features.dominantColors = this.extractDominantColors(imageAnalyses);
      features.styleCategories = this.extractStyleCategories(imageAnalyses);
      features.clothingTypes = this.extractClothingTypes(imageAnalyses);
      features.patterns = this.extractPatterns(imageAnalyses);
      features.textures = this.extractTextures(imageAnalyses);
      features.silhouettes = this.extractSilhouettes(imageAnalyses);
      features.accessories = this.extractAccessories(imageAnalyses);
      
      // 統合的な特徴を計算
      features.colorMood = this.calculateColorMood(features.dominantColors);
      features.styleIntensity = this.calculateStyleIntensity(features);
      features.vintageLevel = this.calculateVintageLevel(features);
      features.formality = this.calculateFormality(features);
      
      console.log('✅ Image analysis completed:', features);
      return features;
      
    } catch (error) {
      console.error('❌ Error analyzing images:', error);
      return this.getDefaultFeatures();
    }
  }

  /**
   * 単一画像の分析
   * @param {string} imageUrl - 画像URL
   * @returns {Promise<Object>} 画像分析結果
   */
  async analyzeSingleImage(imageUrl) {
    // キャッシュをチェック
    if (this.analysisCache.has(imageUrl)) {
      return this.analysisCache.get(imageUrl);
    }

    try {
      // URLから特徴を推測（実際の画像解析APIがない場合の代替）
      const analysis = this.analyzeImageFromUrl(imageUrl);
      
      // キャッシュに保存
      this.analysisCache.set(imageUrl, analysis);
      
      return analysis;
    } catch (error) {
      console.warn(`Failed to analyze image: ${imageUrl}`, error);
      return this.getDefaultImageAnalysis();
    }
  }

  /**
   * URLから画像特徴を推測（ヒューリスティック分析）
   * @param {string} imageUrl - 画像URL
   * @returns {Object} 推測された特徴
   */
  analyzeImageFromUrl(imageUrl) {
    const url = imageUrl.toLowerCase();
    const analysis = {
      colors: [],
      style: [],
      clothing: [],
      patterns: [],
      textures: [],
      silhouette: 'regular',
      accessories: []
    };

    // 色の推測
    if (url.includes('black') || url.includes('dark')) {
      analysis.colors.push('black', 'dark');
    }
    if (url.includes('white') || url.includes('light')) {
      analysis.colors.push('white', 'light');
    }
    if (url.includes('blue') || url.includes('navy')) {
      analysis.colors.push('blue', 'navy');
    }
    if (url.includes('red') || url.includes('burgundy')) {
      analysis.colors.push('red', 'burgundy');
    }
    if (url.includes('green') || url.includes('olive')) {
      analysis.colors.push('green', 'olive');
    }
    if (url.includes('brown') || url.includes('tan')) {
      analysis.colors.push('brown', 'tan');
    }
    if (url.includes('gray') || url.includes('grey')) {
      analysis.colors.push('gray', 'grey');
    }

    // スタイルの推測
    if (url.includes('vintage') || url.includes('retro')) {
      analysis.style.push('vintage', 'retro');
    }
    if (url.includes('casual') || url.includes('street')) {
      analysis.style.push('casual', 'street');
    }
    if (url.includes('formal') || url.includes('business')) {
      analysis.style.push('formal', 'business');
    }
    if (url.includes('minimal') || url.includes('simple')) {
      analysis.style.push('minimal', 'simple');
    }
    if (url.includes('bohemian') || url.includes('boho')) {
      analysis.style.push('bohemian', 'boho');
    }

    // 衣類タイプの推測
    if (url.includes('denim') || url.includes('jeans')) {
      analysis.clothing.push('denim', 'jeans');
    }
    if (url.includes('shirt') || url.includes('blouse')) {
      analysis.clothing.push('shirt', 'blouse');
    }
    if (url.includes('jacket') || url.includes('blazer')) {
      analysis.clothing.push('jacket', 'blazer');
    }
    if (url.includes('dress') || url.includes('skirt')) {
      analysis.clothing.push('dress', 'skirt');
    }
    if (url.includes('pants') || url.includes('trousers')) {
      analysis.clothing.push('pants', 'trousers');
    }

    // パターンの推測
    if (url.includes('striped') || url.includes('stripe')) {
      analysis.patterns.push('striped');
    }
    if (url.includes('checked') || url.includes('plaid')) {
      analysis.patterns.push('checked', 'plaid');
    }
    if (url.includes('floral') || url.includes('flower')) {
      analysis.patterns.push('floral');
    }
    if (url.includes('polka') || url.includes('dot')) {
      analysis.patterns.push('polka', 'dot');
    }

    // テクスチャーの推測
    if (url.includes('leather') || url.includes('suede')) {
      analysis.textures.push('leather', 'suede');
    }
    if (url.includes('knit') || url.includes('wool')) {
      analysis.textures.push('knit', 'wool');
    }
    if (url.includes('cotton') || url.includes('linen')) {
      analysis.textures.push('cotton', 'linen');
    }

    // シルエットの推測
    if (url.includes('oversized') || url.includes('loose')) {
      analysis.silhouette = 'oversized';
    }
    if (url.includes('fitted') || url.includes('slim')) {
      analysis.silhouette = 'fitted';
    }
    if (url.includes('wide') || url.includes('baggy')) {
      analysis.silhouette = 'wide';
    }

    return analysis;
  }

  /**
   * 支配的な色を抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} 支配的な色の配列
   */
  extractDominantColors(imageAnalyses) {
    const colorCounts = {};
    
    imageAnalyses.forEach(analysis => {
      analysis.colors.forEach(color => {
        colorCounts[color] = (colorCounts[color] || 0) + 1;
      });
    });

    return Object.entries(colorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([color]) => color);
  }

  /**
   * スタイルカテゴリを抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} スタイルカテゴリの配列
   */
  extractStyleCategories(imageAnalyses) {
    const styleCounts = {};
    
    imageAnalyses.forEach(analysis => {
      analysis.style.forEach(style => {
        styleCounts[style] = (styleCounts[style] || 0) + 1;
      });
    });

    return Object.entries(styleCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([style]) => style);
  }

  /**
   * 衣類タイプを抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} 衣類タイプの配列
   */
  extractClothingTypes(imageAnalyses) {
    const clothingCounts = {};
    
    imageAnalyses.forEach(analysis => {
      analysis.clothing.forEach(clothing => {
        clothingCounts[clothing] = (clothingCounts[clothing] || 0) + 1;
      });
    });

    return Object.entries(clothingCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([clothing]) => clothing);
  }

  /**
   * パターンを抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} パターンの配列
   */
  extractPatterns(imageAnalyses) {
    const patternCounts = {};
    
    imageAnalyses.forEach(analysis => {
      analysis.patterns.forEach(pattern => {
        patternCounts[pattern] = (patternCounts[pattern] || 0) + 1;
      });
    });

    return Object.entries(patternCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([pattern]) => pattern);
  }

  /**
   * テクスチャーを抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} テクスチャーの配列
   */
  extractTextures(imageAnalyses) {
    const textureCounts = {};
    
    imageAnalyses.forEach(analysis => {
      analysis.textures.forEach(texture => {
        textureCounts[texture] = (textureCounts[texture] || 0) + 1;
      });
    });

    return Object.entries(textureCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([texture]) => texture);
  }

  /**
   * シルエットを抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} シルエットの配列
   */
  extractSilhouettes(imageAnalyses) {
    const silhouetteCounts = {};
    
    imageAnalyses.forEach(analysis => {
      silhouetteCounts[analysis.silhouette] = (silhouetteCounts[analysis.silhouette] || 0) + 1;
    });

    return Object.entries(silhouetteCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 2)
      .map(([silhouette]) => silhouette);
  }

  /**
   * アクセサリーを抽出
   * @param {Array} imageAnalyses - 画像分析結果の配列
   * @returns {Array} アクセサリーの配列
   */
  extractAccessories(imageAnalyses) {
    const accessoryCounts = {};
    
    imageAnalyses.forEach(analysis => {
      analysis.accessories.forEach(accessory => {
        accessoryCounts[accessory] = (accessoryCounts[accessory] || 0) + 1;
      });
    });

    return Object.entries(accessoryCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([accessory]) => accessory);
  }

  /**
   * カラームードを計算
   * @param {Array} dominantColors - 支配的な色の配列
   * @returns {string} カラームード
   */
  calculateColorMood(dominantColors) {
    const warmColors = ['red', 'orange', 'yellow', 'burgundy', 'tan', 'brown'];
    const coolColors = ['blue', 'navy', 'green', 'gray', 'grey'];
    const neutralColors = ['black', 'white', 'light', 'dark'];

    const warmCount = dominantColors.filter(color => warmColors.includes(color)).length;
    const coolCount = dominantColors.filter(color => coolColors.includes(color)).length;
    const neutralCount = dominantColors.filter(color => neutralColors.includes(color)).length;

    if (warmCount > coolCount && warmCount > neutralCount) return 'warm';
    if (coolCount > warmCount && coolCount > neutralCount) return 'cool';
    return 'neutral';
  }

  /**
   * スタイル強度を計算
   * @param {Object} features - 特徴オブジェクト
   * @returns {string} スタイル強度
   */
  calculateStyleIntensity(features) {
    const intensityScore = 
      features.styleCategories.length * 2 +
      features.patterns.length * 1.5 +
      features.accessories.length * 1;

    if (intensityScore >= 8) return 'high';
    if (intensityScore >= 4) return 'medium';
    return 'low';
  }

  /**
   * ビンテージレベルを計算
   * @param {Object} features - 特徴オブジェクト
   * @returns {string} ビンテージレベル
   */
  calculateVintageLevel(features) {
    const vintageKeywords = ['vintage', 'retro', 'classic', 'timeless'];
    const vintageScore = features.styleCategories.filter(style => 
      vintageKeywords.some(keyword => style.includes(keyword))
    ).length;

    if (vintageScore >= 2) return 'high';
    if (vintageScore >= 1) return 'medium';
    return 'low';
  }

  /**
   * フォーマリティを計算
   * @param {Object} features - 特徴オブジェクト
   * @returns {string} フォーマリティ
   */
  calculateFormality(features) {
    const formalKeywords = ['formal', 'business', 'elegant', 'sophisticated'];
    const casualKeywords = ['casual', 'street', 'relaxed', 'comfortable'];
    
    const formalScore = features.styleCategories.filter(style => 
      formalKeywords.some(keyword => style.includes(keyword))
    ).length;
    
    const casualScore = features.styleCategories.filter(style => 
      casualKeywords.some(keyword => style.includes(keyword))
    ).length;

    if (formalScore > casualScore) return 'formal';
    if (casualScore > formalScore) return 'casual';
    return 'smart-casual';
  }

  /**
   * デフォルトの特徴を取得
   * @returns {Object} デフォルト特徴
   */
  getDefaultFeatures() {
    return {
      dominantColors: ['black', 'white', 'blue'],
      styleCategories: ['casual', 'minimal'],
      clothingTypes: ['shirt', 'pants'],
      patterns: [],
      textures: ['cotton'],
      silhouettes: ['regular'],
      accessories: [],
      colorMood: 'neutral',
      styleIntensity: 'medium',
      vintageLevel: 'medium',
      formality: 'casual'
    };
  }

  /**
   * デフォルトの画像分析結果を取得
   * @returns {Object} デフォルト分析結果
   */
  getDefaultImageAnalysis() {
    return {
      colors: ['black', 'white'],
      style: ['casual'],
      clothing: ['shirt'],
      patterns: [],
      textures: ['cotton'],
      silhouette: 'regular',
      accessories: []
    };
  }
}
