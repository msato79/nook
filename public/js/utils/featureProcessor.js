/**
 * 特徴加工・正規化ユーティリティ
 * 抽出された画像特徴を商品推薦に最適化された形式に変換
 */

export class FeatureProcessor {
  constructor() {
    this.colorMapping = this.initializeColorMapping();
    this.styleMapping = this.initializeStyleMapping();
    this.clothingMapping = this.initializeClothingMapping();
  }

  /**
   * 抽出された特徴を商品推薦用に加工
   * @param {Object} rawFeatures - 生の特徴データ
   * @returns {Object} 加工された特徴データ
   */
  processFeatures(rawFeatures) {
    console.log('⚙️ Processing extracted features for recommendation...');
    
    const processedFeatures = {
      // 色の正規化
      colorProfile: this.processColorProfile(rawFeatures.dominantColors, rawFeatures.colorMood),
      
      // スタイルの正規化
      styleProfile: this.processStyleProfile(rawFeatures.styleCategories, rawFeatures.styleIntensity),
      
      // 衣類タイプの正規化
      clothingProfile: this.processClothingProfile(rawFeatures.clothingTypes),
      
      // パターン・テクスチャーの正規化
      textureProfile: this.processTextureProfile(rawFeatures.patterns, rawFeatures.textures),
      
      // シルエットの正規化
      silhouetteProfile: this.processSilhouetteProfile(rawFeatures.silhouettes),
      
      // アクセサリーの正規化
      accessoryProfile: this.processAccessoryProfile(rawFeatures.accessories),
      
      // 全体的な嗜好プロファイル
      overallPreference: this.generateOverallPreference(rawFeatures),
      
      // 検索クエリ用のキーワード
      searchKeywords: this.generateSearchKeywords(rawFeatures),
      
      // 推薦アルゴリズム用の重み付け
      recommendationWeights: this.calculateRecommendationWeights(rawFeatures)
    };

    console.log('✅ Features processed successfully:', processedFeatures);
    return processedFeatures;
  }

  /**
   * カラープロファイルを処理
   * @param {Array} dominantColors - 支配的な色
   * @param {string} colorMood - カラームード
   * @returns {Object} カラープロファイル
   */
  processColorProfile(dominantColors, colorMood) {
    const normalizedColors = dominantColors.map(color => 
      this.colorMapping[color] || color
    );

    return {
      primary: normalizedColors[0] || 'black',
      secondary: normalizedColors[1] || 'white',
      accent: normalizedColors[2] || 'blue',
      mood: colorMood,
      palette: this.generateColorPalette(normalizedColors, colorMood),
      intensity: this.calculateColorIntensity(normalizedColors)
    };
  }

  /**
   * スタイルプロファイルを処理
   * @param {Array} styleCategories - スタイルカテゴリ
   * @param {string} styleIntensity - スタイル強度
   * @returns {Object} スタイルプロファイル
   */
  processStyleProfile(styleCategories, styleIntensity) {
    const normalizedStyles = styleCategories.map(style => 
      this.styleMapping[style] || style
    );

    return {
      primary: normalizedStyles[0] || 'casual',
      secondary: normalizedStyles[1] || 'minimal',
      tertiary: normalizedStyles[2] || 'classic',
      intensity: styleIntensity,
      characteristics: this.extractStyleCharacteristics(normalizedStyles),
      compatibility: this.calculateStyleCompatibility(normalizedStyles)
    };
  }

  /**
   * 衣類プロファイルを処理
   * @param {Array} clothingTypes - 衣類タイプ
   * @returns {Object} 衣類プロファイル
   */
  processClothingProfile(clothingTypes) {
    const normalizedClothing = clothingTypes.map(clothing => 
      this.clothingMapping[clothing] || clothing
    );

    return {
      tops: this.categorizeClothing(normalizedClothing, 'tops'),
      bottoms: this.categorizeClothing(normalizedClothing, 'bottoms'),
      outerwear: this.categorizeClothing(normalizedClothing, 'outerwear'),
      dresses: this.categorizeClothing(normalizedClothing, 'dresses'),
      preferences: this.calculateClothingPreferences(normalizedClothing)
    };
  }

  /**
   * テクスチャープロファイルを処理
   * @param {Array} patterns - パターン
   * @param {Array} textures - テクスチャー
   * @returns {Object} テクスチャープロファイル
   */
  processTextureProfile(patterns, textures) {
    return {
      patterns: this.normalizePatterns(patterns),
      materials: this.normalizeTextures(textures),
      complexity: this.calculateTextureComplexity(patterns, textures),
      seasonality: this.determineSeasonality(patterns, textures)
    };
  }

  /**
   * シルエットプロファイルを処理
   * @param {Array} silhouettes - シルエット
   * @returns {Object} シルエットプロファイル
   */
  processSilhouetteProfile(silhouettes) {
    const primarySilhouette = silhouettes[0] || 'regular';
    
    return {
      primary: primarySilhouette,
      fit: this.determineFitPreference(primarySilhouette),
      proportions: this.calculateProportions(primarySilhouette),
      versatility: this.calculateVersatility(primarySilhouette)
    };
  }

  /**
   * アクセサリープロファイルを処理
   * @param {Array} accessories - アクセサリー
   * @returns {Object} アクセサリープロファイル
   */
  processAccessoryProfile(accessories) {
    return {
      types: accessories,
      intensity: this.calculateAccessoryIntensity(accessories),
      categories: this.categorizeAccessories(accessories),
      coordination: this.calculateAccessoryCoordination(accessories)
    };
  }

  /**
   * 全体的な嗜好プロファイルを生成
   * @param {Object} rawFeatures - 生の特徴データ
   * @returns {Object} 全体的な嗜好プロファイル
   */
  generateOverallPreference(rawFeatures) {
    return {
      personality: this.inferPersonality(rawFeatures),
      lifestyle: this.inferLifestyle(rawFeatures),
      occasions: this.inferOccasions(rawFeatures),
      budget: this.inferBudget(rawFeatures),
      brand: this.inferBrandPreference(rawFeatures),
      sustainability: this.inferSustainabilityPreference(rawFeatures)
    };
  }

  /**
   * 検索キーワードを生成
   * @param {Object} rawFeatures - 生の特徴データ
   * @returns {Array} 検索キーワードの配列
   */
  generateSearchKeywords(rawFeatures) {
    const keywords = [];
    
    // 色キーワード
    keywords.push(...rawFeatures.dominantColors.slice(0, 3));
    
    // スタイルキーワード
    keywords.push(...rawFeatures.styleCategories.slice(0, 2));
    
    // 衣類キーワード
    keywords.push(...rawFeatures.clothingTypes.slice(0, 3));
    
    // パターンキーワード
    keywords.push(...rawFeatures.patterns);
    
    // テクスチャーキーワード
    keywords.push(...rawFeatures.textures);
    
    // ビンテージキーワード
    if (rawFeatures.vintageLevel === 'high') {
      keywords.push('vintage', 'retro', 'classic');
    }
    
    // フォーマリティキーワード
    if (rawFeatures.formality === 'formal') {
      keywords.push('formal', 'elegant', 'sophisticated');
    } else if (rawFeatures.formality === 'casual') {
      keywords.push('casual', 'relaxed', 'comfortable');
    }

    return [...new Set(keywords)]; // 重複を除去
  }

  /**
   * 推薦重み付けを計算
   * @param {Object} rawFeatures - 生の特徴データ
   * @returns {Object} 推薦重み付け
   */
  calculateRecommendationWeights(rawFeatures) {
    return {
      color: this.calculateColorWeight(rawFeatures),
      style: this.calculateStyleWeight(rawFeatures),
      brand: this.calculateBrandWeight(rawFeatures),
      price: this.calculatePriceWeight(rawFeatures),
      vintage: this.calculateVintageWeight(rawFeatures),
      quality: this.calculateQualityWeight(rawFeatures)
    };
  }

  // ヘルパーメソッド群

  initializeColorMapping() {
    return {
      'black': 'black',
      'white': 'white',
      'blue': 'blue',
      'navy': 'navy',
      'red': 'red',
      'burgundy': 'burgundy',
      'green': 'green',
      'olive': 'olive',
      'brown': 'brown',
      'tan': 'tan',
      'gray': 'gray',
      'grey': 'gray',
      'light': 'white',
      'dark': 'black'
    };
  }

  initializeStyleMapping() {
    return {
      'vintage': 'vintage',
      'retro': 'retro',
      'casual': 'casual',
      'street': 'street',
      'formal': 'formal',
      'business': 'business',
      'minimal': 'minimal',
      'simple': 'minimal',
      'bohemian': 'bohemian',
      'boho': 'bohemian'
    };
  }

  initializeClothingMapping() {
    return {
      'denim': 'jeans',
      'jeans': 'jeans',
      'shirt': 'shirt',
      'blouse': 'blouse',
      'jacket': 'jacket',
      'blazer': 'blazer',
      'dress': 'dress',
      'skirt': 'skirt',
      'pants': 'pants',
      'trousers': 'pants'
    };
  }

  generateColorPalette(colors, mood) {
    const basePalette = colors.slice(0, 3);
    
    if (mood === 'warm') {
      return [...basePalette, 'orange', 'yellow'];
    } else if (mood === 'cool') {
      return [...basePalette, 'purple', 'teal'];
    }
    
    return [...basePalette, 'gray', 'beige'];
  }

  calculateColorIntensity(colors) {
    const brightColors = ['white', 'yellow', 'orange', 'red'];
    const brightCount = colors.filter(color => brightColors.includes(color)).length;
    
    if (brightCount >= 2) return 'high';
    if (brightCount >= 1) return 'medium';
    return 'low';
  }

  extractStyleCharacteristics(styles) {
    const characteristics = [];
    
    if (styles.includes('vintage')) characteristics.push('timeless', 'classic');
    if (styles.includes('minimal')) characteristics.push('clean', 'simple');
    if (styles.includes('casual')) characteristics.push('relaxed', 'comfortable');
    if (styles.includes('street')) characteristics.push('edgy', 'urban');
    
    return characteristics;
  }

  calculateStyleCompatibility(styles) {
    const compatibility = {};
    
    styles.forEach(style => {
      compatibility[style] = this.getStyleCompatibility(style);
    });
    
    return compatibility;
  }

  getStyleCompatibility(style) {
    const compatibilityMap = {
      'vintage': ['retro', 'classic', 'timeless'],
      'minimal': ['modern', 'clean', 'simple'],
      'casual': ['relaxed', 'comfortable', 'everyday'],
      'street': ['urban', 'edgy', 'contemporary'],
      'formal': ['elegant', 'sophisticated', 'professional']
    };
    
    return compatibilityMap[style] || [];
  }

  categorizeClothing(clothing, category) {
    const categoryMap = {
      'tops': ['shirt', 'blouse', 't-shirt', 'sweater'],
      'bottoms': ['pants', 'jeans', 'skirt'],
      'outerwear': ['jacket', 'blazer', 'coat'],
      'dresses': ['dress']
    };
    
    return clothing.filter(item => 
      categoryMap[category]?.includes(item)
    );
  }

  calculateClothingPreferences(clothing) {
    const preferences = {};
    
    clothing.forEach(item => {
      preferences[item] = this.getClothingPreference(item);
    });
    
    return preferences;
  }

  getClothingPreference(item) {
    const preferenceMap = {
      'jeans': { versatility: 'high', formality: 'casual' },
      'shirt': { versatility: 'high', formality: 'smart-casual' },
      'dress': { versatility: 'medium', formality: 'variable' },
      'jacket': { versatility: 'high', formality: 'smart-casual' }
    };
    
    return preferenceMap[item] || { versatility: 'medium', formality: 'casual' };
  }

  normalizePatterns(patterns) {
    return patterns.map(pattern => {
      const patternMap = {
        'striped': 'stripes',
        'checked': 'check',
        'plaid': 'plaid',
        'floral': 'floral',
        'polka': 'polka-dot',
        'dot': 'polka-dot'
      };
      
      return patternMap[pattern] || pattern;
    });
  }

  normalizeTextures(textures) {
    return textures.map(texture => {
      const textureMap = {
        'leather': 'leather',
        'suede': 'suede',
        'knit': 'knit',
        'wool': 'wool',
        'cotton': 'cotton',
        'linen': 'linen'
      };
      
      return textureMap[texture] || texture;
    });
  }

  calculateTextureComplexity(patterns, textures) {
    const complexity = patterns.length + textures.length;
    
    if (complexity >= 4) return 'high';
    if (complexity >= 2) return 'medium';
    return 'low';
  }

  determineSeasonality(patterns, textures) {
    const summerTextures = ['cotton', 'linen'];
    const winterTextures = ['wool', 'knit'];
    
    const hasSummerTextures = textures.some(texture => summerTextures.includes(texture));
    const hasWinterTextures = textures.some(texture => winterTextures.includes(texture));
    
    if (hasSummerTextures && !hasWinterTextures) return 'summer';
    if (hasWinterTextures && !hasSummerTextures) return 'winter';
    return 'all-season';
  }

  determineFitPreference(silhouette) {
    const fitMap = {
      'oversized': 'loose',
      'fitted': 'tight',
      'wide': 'loose',
      'regular': 'regular'
    };
    
    return fitMap[silhouette] || 'regular';
  }

  calculateProportions(silhouette) {
    const proportionMap = {
      'oversized': { top: 'loose', bottom: 'regular' },
      'fitted': { top: 'tight', bottom: 'tight' },
      'wide': { top: 'regular', bottom: 'loose' },
      'regular': { top: 'regular', bottom: 'regular' }
    };
    
    return proportionMap[silhouette] || { top: 'regular', bottom: 'regular' };
  }

  calculateVersatility(silhouette) {
    const versatilityMap = {
      'regular': 'high',
      'fitted': 'medium',
      'oversized': 'medium',
      'wide': 'low'
    };
    
    return versatilityMap[silhouette] || 'medium';
  }

  calculateAccessoryIntensity(accessories) {
    if (accessories.length >= 3) return 'high';
    if (accessories.length >= 1) return 'medium';
    return 'low';
  }

  categorizeAccessories(accessories) {
    const categories = {
      'jewelry': [],
      'bags': [],
      'shoes': [],
      'hats': [],
      'other': []
    };
    
    accessories.forEach(accessory => {
      if (['necklace', 'bracelet', 'ring', 'earrings'].includes(accessory)) {
        categories.jewelry.push(accessory);
      } else if (['bag', 'purse', 'backpack'].includes(accessory)) {
        categories.bags.push(accessory);
      } else if (['shoes', 'boots', 'sneakers'].includes(accessory)) {
        categories.shoes.push(accessory);
      } else if (['hat', 'cap', 'beanie'].includes(accessory)) {
        categories.hats.push(accessory);
      } else {
        categories.other.push(accessory);
      }
    });
    
    return categories;
  }

  calculateAccessoryCoordination(accessories) {
    return {
      colorCoordination: this.calculateColorCoordination(accessories),
      styleCoordination: this.calculateStyleCoordination(accessories),
      occasionCoordination: this.calculateOccasionCoordination(accessories)
    };
  }

  calculateColorCoordination(accessories) {
    // 簡易的な色の調和計算
    return 'neutral'; // 実際の実装ではより複雑な計算を行う
  }

  calculateStyleCoordination(accessories) {
    // 簡易的なスタイルの調和計算
    return 'balanced'; // 実際の実装ではより複雑な計算を行う
  }

  calculateOccasionCoordination(accessories) {
    // 簡易的な場面の調和計算
    return 'versatile'; // 実際の実装ではより複雑な計算を行う
  }

  inferPersonality(rawFeatures) {
    const personality = [];
    
    if (rawFeatures.styleCategories.includes('minimal')) {
      personality.push('practical', 'organized');
    }
    if (rawFeatures.styleCategories.includes('vintage')) {
      personality.push('nostalgic', 'unique');
    }
    if (rawFeatures.styleCategories.includes('street')) {
      personality.push('bold', 'expressive');
    }
    if (rawFeatures.colorMood === 'warm') {
      personality.push('warm', 'approachable');
    }
    
    return personality.length > 0 ? personality : ['balanced', 'versatile'];
  }

  inferLifestyle(rawFeatures) {
    if (rawFeatures.formality === 'formal') {
      return 'professional';
    } else if (rawFeatures.formality === 'casual') {
      return 'relaxed';
    }
    return 'mixed';
  }

  inferOccasions(rawFeatures) {
    const occasions = [];
    
    if (rawFeatures.formality === 'formal') {
      occasions.push('work', 'events', 'dinner');
    } else if (rawFeatures.formality === 'casual') {
      occasions.push('weekend', 'travel', 'outdoor');
    } else {
      occasions.push('everyday', 'social', 'shopping');
    }
    
    return occasions;
  }

  inferBudget(rawFeatures) {
    if (rawFeatures.vintageLevel === 'high') {
      return 'mid-high'; // ビンテージは中〜高価格帯
    } else if (rawFeatures.styleIntensity === 'high') {
      return 'mid'; // スタイル重視は中価格帯
    }
    return 'low-mid'; // その他は低〜中価格帯
  }

  inferBrandPreference(rawFeatures) {
    if (rawFeatures.vintageLevel === 'high') {
      return 'vintage-focused';
    } else if (rawFeatures.styleIntensity === 'high') {
      return 'designer-focused';
    }
    return 'quality-focused';
  }

  inferSustainabilityPreference(rawFeatures) {
    if (rawFeatures.vintageLevel === 'high') {
      return 'high'; // ビンテージは持続可能性が高い
    }
    return 'medium';
  }

  calculateColorWeight(rawFeatures) {
    return rawFeatures.dominantColors.length > 0 ? 0.3 : 0.1;
  }

  calculateStyleWeight(rawFeatures) {
    return rawFeatures.styleCategories.length > 0 ? 0.4 : 0.2;
  }

  calculateBrandWeight(rawFeatures) {
    return rawFeatures.vintageLevel === 'high' ? 0.2 : 0.1;
  }

  calculatePriceWeight(rawFeatures) {
    return 0.1; // 価格は常に低い重み
  }

  calculateVintageWeight(rawFeatures) {
    return rawFeatures.vintageLevel === 'high' ? 0.3 : 0.1;
  }

  calculateQualityWeight(rawFeatures) {
    return 0.2; // 品質は常に中程度の重み
  }
}
