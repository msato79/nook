// ショップ一覧ページのロジック
class ShopsPage {
  constructor() {
    this.shops = [];
    this.filteredShops = [];
    this.favorites = JSON.parse(localStorage.getItem('favoriteShops') || '[]');
    this.currentFilter = 'all';
    this.currentSort = 'newest';
    this.init();
  }

  async init() {
    try {
      // まずローディング表示を削除
      const container = document.getElementById('shops-container');
      if (container) {
        const loadingElement = container.querySelector('.loading-shops');
        if (loadingElement) {
          loadingElement.remove();
        }
      }
      
      await this.loadShops();
      this.createFilterControls();
      this.applyFilters();
      this.renderShops();
    } catch (error) {
      console.error('Error initializing shops page:', error);
      this.showError('古着屋の読み込みに失敗しました');
    }
  }

  async loadShops() {
    try {
      console.log('🔄 Loading shops...');
      
      // ローカルストレージから古着屋データを読み込み
      const savedShops = localStorage.getItem('savedShops');
      if (savedShops) {
        this.shops = JSON.parse(savedShops);
        console.log('✅ Loaded shops from localStorage:', this.shops.length, 'shops');
      } else {
        // デモ用の古着屋データを生成
        console.log('🎭 No saved shops found, generating demo data...');
        this.shops = this.generateDemoShops();
        // デモデータをローカルストレージに保存
        localStorage.setItem('savedShops', JSON.stringify(this.shops));
        console.log('✅ Generated demo shops:', this.shops.length, 'shops');
      }
      
      // データの整合性をチェック
      this.shops = this.shops.map(shop => ({
        ...shop,
        rating: typeof shop.rating === 'number' ? shop.rating : 0,
        reviewCount: typeof shop.reviewCount === 'number' ? shop.reviewCount : 0,
        visitors: typeof shop.visitors === 'number' ? shop.visitors : 0,
        style: shop.style || 'ミックス'
      }));
      
      console.log('✅ Shop data validated');
    } catch (error) {
      console.error('❌ Error loading shops from localStorage:', error);
      this.shops = this.generateDemoShops();
    }
  }

  renderShops() {
    const container = document.getElementById('shops-container');
    if (!container) return;

    // ローディング表示を削除
    const loadingElement = container.querySelector('.loading-shops');
    if (loadingElement) {
      loadingElement.remove();
    }

    // 既存のグリッドと空の状態表示を削除（フィルターコントロールは保持）
    const existingGrid = container.querySelector('.shops-grid');
    const existingEmpty = container.querySelector('.empty-shops');
    if (existingGrid) {
      existingGrid.remove();
    }
    if (existingEmpty) {
      existingEmpty.remove();
    }

    if (this.filteredShops.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-shops';
      emptyDiv.innerHTML = `
        <p>条件に合う古着屋が見つかりませんでした</p>
        <button onclick="window.shopsPage.resetFilters()" class="create-shop-btn">フィルターをリセット</button>
        <a href="/" class="create-shop-btn">古着屋を作成する</a>
      `;
      container.appendChild(emptyDiv);
      return;
    }

    // ショップカードを作成
    const shopsGrid = document.createElement('div');
    shopsGrid.className = 'shops-grid';

    this.filteredShops.forEach(shop => {
      const shopCard = this.createShopCard(shop);
      shopsGrid.appendChild(shopCard);
    });

    container.appendChild(shopsGrid);
  }

  createShopCard(shop) {
    const card = document.createElement('div');
    card.className = `shop-card ${shop.userId === 'current_user' ? 'user-shop' : ''}`;
    card.addEventListener('click', () => {
      this.openShopDetail(shop);
    });

    // ショップのアイテム数を計算
    const totalItems = shop.collections.reduce((total, collection) => {
      return total + (collection.items ? collection.items.length : 0);
    }, 0);

    // 作成日をフォーマット
    const createdDate = new Date(shop.createdAt).toLocaleDateString('ja-JP');

    // プレビュー画像を取得（最初のアイテムの画像）
    let previewImage = 'https://via.placeholder.com/300x200/f0f0f0/666666?text=No+Image';
    if (shop.collections && shop.collections.length > 0) {
      for (const collection of shop.collections) {
        if (collection.items && collection.items.length > 0) {
          for (const item of collection.items) {
            const imageUrl = item.image_url || item.imageUrl || item.image;
            if (imageUrl && this.isValidImageUrl(imageUrl)) {
              previewImage = imageUrl;
              break;
            }
          }
          if (previewImage !== 'https://via.placeholder.com/300x200/f0f0f0/666666?text=No+Image') {
            break;
          }
        }
      }
    }

    // お気に入り状態をチェック
    const isFavorite = this.favorites.includes(shop.userId);
    
    // 評価を取得（安全にデフォルト値を設定）
    const rating = typeof shop.rating === 'number' && !isNaN(shop.rating) ? Math.max(0, Math.min(5, shop.rating)) : 0;
    const reviewCount = typeof shop.reviewCount === 'number' && !isNaN(shop.reviewCount) ? Math.max(0, shop.reviewCount) : 0;

    card.innerHTML = `
      <div class="shop-card-image">
        <img src="${previewImage}" 
             alt="${shop.userName}の古着屋" 
             loading="lazy" 
             onerror="this.src='https://via.placeholder.com/300x200/f0f0f0/666666?text=No+Image'" />
        <div class="shop-card-overlay">
          <span class="shop-items-count">${totalItems}点</span>
          ${shop.userId === 'current_user' ? '<span class="user-badge">👤 あなたの古着屋</span>' : ''}
          <button class="favorite-btn ${isFavorite ? 'active' : ''}" 
                  onclick="event.stopPropagation(); window.shopsPage.toggleFavorite('${shop.userId}')">
            ${isFavorite ? '❤️' : '🤍'}
          </button>
        </div>
      </div>
      <div class="shop-card-info">
        <div class="shop-header">
          <h3 class="shop-owner-name">${shop.userName || 'ユーザー'}</h3>
          <div class="shop-rating">
            <span class="stars">${this.generateStars(rating)}</span>
            <span class="rating-text">${rating.toFixed(1)} (${reviewCount})</span>
          </div>
        </div>
        <p class="shop-created-date">${createdDate}に作成</p>
        <div class="shop-collections">
          ${shop.collections && shop.collections.length > 0 ? 
            shop.collections.map(collection => `
              <span class="collection-tag">${collection.name || 'コレクション'}</span>
            `).join('') : 
            '<span class="collection-tag">アイテムなし</span>'
          }
        </div>
        <div class="shop-stats">
          <span class="stat">👥 ${shop.visitors || 0} 訪問</span>
          <span class="stat">🏷️ ${shop.style || 'ミックス'}</span>
        </div>
      </div>
    `;

    return card;
  }

  openShopDetail(shop) {
    // ショップ詳細ページに遷移
    window.location.href = `/shop-detail.html?userId=${shop.userId}`;
  }

  /**
   * 画像URLが有効かどうかをチェック
   * @param {string} url - チェックする画像URL
   * @returns {boolean} 有効な画像URLかどうか
   */
  isValidImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    
    // 不正なURL（色コードなど）を除外
    if (url.match(/^[0-9a-fA-F]{6}$/) || url.match(/^[0-9a-fA-F]{3}$/) || url === 'ffffff' || url === '000000') {
      return false;
    }
    
    // 基本的なURL形式チェック
    try {
      new URL(url);
      return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:');
    } catch {
      return false;
    }
  }

  /**
   * デモ用の古着屋データを生成
   */
  generateDemoShops() {
    const demoShops = [
      {
        userId: 'demo_user_1',
        userName: 'ヴィンテージ愛好家のあかり',
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        rating: 4.8,
        reviewCount: 24,
        visitors: 156,
        style: 'ヴィンテージ',
        collections: [
          {
            id: 'tops-collection',
            name: '👕 トップス',
            items: [
              {
                title: 'ヴィンテージ デニムジャケット',
                brand: 'Levi\'s',
                price: 8500,
                image_url: 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400&h=400&fit=crop',
                platform_url: '#'
              },
              {
                title: 'レトロ バンドTシャツ',
                brand: 'Vintage',
                price: 3200,
                image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
                platform_url: '#'
              }
            ]
          }
        ]
      },
      {
        userId: 'demo_user_2',
        userName: 'ストリート系のたかし',
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        rating: 4.2,
        reviewCount: 12,
        visitors: 89,
        style: 'ストリート',
        collections: [
          {
            id: 'tops-collection',
            name: '👕 トップス',
            items: [
              {
                title: 'オーバーサイズ パーカー',
                brand: 'Supreme',
                price: 12000,
                image_url: 'https://images.unsplash.com/photo-1556821840-3a9ca85d60dc?w=400&h=400&fit=crop',
                platform_url: '#'
              }
            ]
          }
        ]
      },
      {
        userId: 'demo_user_3',
        userName: 'ミニマル好きのゆき',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        rating: 4.6,
        reviewCount: 18,
        visitors: 203,
        style: 'ミニマル',
        collections: [
          {
            id: 'tops-collection',
            name: '👕 トップス',
            items: [
              {
                title: 'シンプル ホワイトシャツ',
                brand: 'UNIQLO',
                price: 2900,
                image_url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop',
                platform_url: '#'
              }
            ]
          }
        ]
      },
      {
        userId: 'demo_user_4',
        userName: 'アメカジマスターのけん',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        rating: 4.4,
        reviewCount: 31,
        visitors: 127,
        style: 'アメカジ',
        collections: [
          {
            id: 'tops-collection',
            name: '👕 トップス',
            items: [
              {
                title: 'チェック フランネルシャツ',
                brand: 'Pendleton',
                price: 6800,
                image_url: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400&h=400&fit=crop',
                platform_url: '#'
              }
            ]
          }
        ]
      },
      {
        userId: 'demo_user_5',
        userName: 'モード系のりな',
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        rating: 4.9,
        reviewCount: 42,
        visitors: 298,
        style: 'モード',
        collections: [
          {
            id: 'tops-collection',
            name: '👕 トップス',
            items: [
              {
                title: 'アシンメトリー ブラウス',
                brand: 'Comme des Garçons',
                price: 15000,
                image_url: 'https://images.unsplash.com/photo-1564557287817-3785e38ec1f5?w=400&h=400&fit=crop',
                platform_url: '#'
              }
            ]
          }
        ]
      }
    ];

    return demoShops;
  }

  /**
   * フィルターコントロールを作成
   */
  createFilterControls() {
    const container = document.getElementById('shops-container');
    if (!container) return;

    const filterControls = document.createElement('div');
    filterControls.className = 'filter-controls';
    filterControls.innerHTML = `
      <div class="filter-section">
        <div class="search-box">
          <input type="text" id="shop-search" placeholder="古着屋を検索..." />
          <button id="search-btn">🔍</button>
        </div>
        
        <div class="filter-buttons">
          <button class="filter-btn active" data-filter="all">すべて</button>
          <button class="filter-btn" data-filter="favorites">お気に入り</button>
          <button class="filter-btn" data-filter="vintage">ヴィンテージ</button>
          <button class="filter-btn" data-filter="street">ストリート</button>
          <button class="filter-btn" data-filter="minimal">ミニマル</button>
          <button class="filter-btn" data-filter="american">アメカジ</button>
          <button class="filter-btn" data-filter="mode">モード</button>
        </div>
        
        <div class="sort-controls">
          <select id="sort-select">
            <option value="newest">新しい順</option>
            <option value="oldest">古い順</option>
            <option value="rating">評価順</option>
            <option value="popular">人気順</option>
            <option value="items">アイテム数順</option>
          </select>
        </div>
      </div>
      
      <div class="shop-stats-bar">
        <span id="shop-count">${this.shops.length}件の古着屋</span>
      </div>
    `;

    container.insertBefore(filterControls, container.firstChild);

    // イベントリスナーを追加
    this.setupFilterEvents();
  }

  /**
   * フィルターイベントを設定
   */
  setupFilterEvents() {
    // 検索
    const searchInput = document.getElementById('shop-search');
    const searchBtn = document.getElementById('search-btn');
    
    const handleSearch = () => {
      this.applyFilters();
    };
    
    searchInput.addEventListener('input', handleSearch);
    searchBtn.addEventListener('click', handleSearch);

    // フィルターボタン
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.filter;
        this.applyFilters();
      });
    });

    // ソート
    const sortSelect = document.getElementById('sort-select');
    sortSelect.addEventListener('change', (e) => {
      this.currentSort = e.target.value;
      this.applyFilters();
    });

    // マップ表示機能は削除（仮想古着屋のため）
  }

  /**
   * フィルターを適用
   */
  applyFilters() {
    let filtered = [...this.shops];
    
    // 検索フィルター
    const searchTerm = document.getElementById('shop-search')?.value.toLowerCase() || '';
    if (searchTerm) {
      filtered = filtered.filter(shop => 
        shop.userName.toLowerCase().includes(searchTerm) ||
        shop.style.toLowerCase().includes(searchTerm)
      );
    }

    // カテゴリフィルター
    switch (this.currentFilter) {
      case 'favorites':
        filtered = filtered.filter(shop => this.favorites.includes(shop.userId));
        break;
      case 'vintage':
        filtered = filtered.filter(shop => shop.style.includes('ヴィンテージ'));
        break;
      case 'street':
        filtered = filtered.filter(shop => shop.style.includes('ストリート'));
        break;
      case 'minimal':
        filtered = filtered.filter(shop => shop.style.includes('ミニマル'));
        break;
      case 'american':
        filtered = filtered.filter(shop => shop.style.includes('アメカジ'));
        break;
      case 'mode':
        filtered = filtered.filter(shop => shop.style.includes('モード'));
        break;
    }

    // ソート
    switch (this.currentSort) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'oldest':
        filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case 'rating':
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'popular':
        filtered.sort((a, b) => (b.visitors || 0) - (a.visitors || 0));
        break;
      case 'items':
        filtered.sort((a, b) => {
          const aItems = a.collections.reduce((total, col) => total + (col.items?.length || 0), 0);
          const bItems = b.collections.reduce((total, col) => total + (col.items?.length || 0), 0);
          return bItems - aItems;
        });
        break;
    }

    this.filteredShops = filtered;
    
    // 件数を更新
    const countElement = document.getElementById('shop-count');
    if (countElement) {
      countElement.textContent = `${filtered.length}件の古着屋`;
    }

    this.renderShops();
  }

  /**
   * お気に入りを切り替え
   */
  toggleFavorite(userId) {
    const index = this.favorites.indexOf(userId);
    if (index > -1) {
      this.favorites.splice(index, 1);
    } else {
      this.favorites.push(userId);
    }
    
    localStorage.setItem('favoriteShops', JSON.stringify(this.favorites));
    this.applyFilters(); // 再描画
  }

  /**
   * 星評価を生成
   */
  generateStars(rating) {
    // 安全にratingを数値として扱う
    const safeRating = typeof rating === 'number' && !isNaN(rating) ? Math.max(0, Math.min(5, rating)) : 0;
    
    const fullStars = Math.floor(safeRating);
    const hasHalfStar = safeRating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return '★'.repeat(fullStars) + 
           (hasHalfStar ? '☆' : '') + 
           '☆'.repeat(Math.max(0, emptyStars));
  }

  // マップ表示機能は削除（仮想古着屋のため不適切）

  /**
   * フィルターをリセット
   */
  resetFilters() {
    document.getElementById('shop-search').value = '';
    document.getElementById('sort-select').value = 'newest';
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.filter-btn[data-filter="all"]').classList.add('active');
    
    this.currentFilter = 'all';
    this.currentSort = 'newest';
    this.applyFilters();
  }

  showError(message) {
    const container = document.getElementById('shops-container');
    if (container) {
      container.innerHTML = `
        <div class="error-message">
          <p>${message}</p>
          <button onclick="location.reload()" class="retry-btn">再読み込み</button>
        </div>
      `;
    }
  }
}

// ページ読み込み時に初期化
document.addEventListener('DOMContentLoaded', () => {
  window.shopsPage = new ShopsPage();
});
