/**
 * DOM操作ユーティリティ
 */

export const dom = {
  // 要素の取得
  getElement(id) {
    const element = document.getElementById(id);
    if (!element) {
      console.warn(`Element with id '${id}' not found`);
    }
    return element;
  },

  // 要素の存在確認
  exists(id) {
    return !!document.getElementById(id);
  },

  // 要素の表示/非表示
  show(id) {
    const element = this.getElement(id);
    if (element) {
      element.style.display = 'block';
    }
  },

  hide(id) {
    const element = this.getElement(id);
    if (element) {
      element.style.display = 'none';
    }
  },

  // 要素の内容をクリア
  clear(id) {
    const element = this.getElement(id);
    if (element) {
      element.innerHTML = '';
    }
  },

  // 要素に内容を設定
  setContent(id, content) {
    const element = this.getElement(id);
    if (element) {
      element.innerHTML = content;
    }
  },

  // 要素に子要素を追加
  appendChild(parentId, child) {
    const parent = this.getElement(parentId);
    if (parent) {
      parent.appendChild(child);
    }
  },

  // 要素を最初に挿入
  prepend(parentId, child) {
    const parent = this.getElement(parentId);
    if (parent) {
      parent.insertBefore(child, parent.firstChild);
    }
  },

  // 既存の要素を置き換え
  replaceElement(oldElementId, newElement) {
    const oldElement = this.getElement(oldElementId);
    if (oldElement && oldElement.parentNode) {
      oldElement.parentNode.replaceChild(newElement, oldElement);
    }
  },

  // 要素を削除
  remove(id) {
    const element = this.getElement(id);
    if (element && element.parentNode) {
      element.parentNode.removeChild(element);
    }
  },

  // 要素のクラス操作
  addClass(id, className) {
    const element = this.getElement(id);
    if (element) {
      element.classList.add(className);
    }
  },

  removeClass(id, className) {
    const element = this.getElement(id);
    if (element) {
      element.classList.remove(className);
    }
  },

  toggleClass(id, className) {
    const element = this.getElement(id);
    if (element) {
      element.classList.toggle(className);
    }
  },

  // 要素の属性操作
  setAttribute(id, name, value) {
    const element = this.getElement(id);
    if (element) {
      element.setAttribute(name, value);
    }
  },

  getAttribute(id, name) {
    const element = this.getElement(id);
    return element ? element.getAttribute(name) : null;
  },

  // 要素の作成
  createElement(tagName, options = {}) {
    const element = document.createElement(tagName);
    
    // オプションの適用
    if (options.className) {
      element.className = options.className;
    }
    if (options.id) {
      element.id = options.id;
    }
    if (options.textContent) {
      element.textContent = options.textContent;
    }
    if (options.innerHTML) {
      element.innerHTML = options.innerHTML;
    }
    if (options.src) {
      element.src = options.src;
    }
    if (options.alt) {
      element.alt = options.alt;
    }
    if (options.loading) {
      element.loading = options.loading;
    }
    if (options.title) {
      element.title = options.title;
    }
    if (options.style) {
      Object.assign(element.style, options.style);
    }
    
    // イベントリスナーの追加
    if (options.onclick) {
      element.addEventListener('click', options.onclick);
    }
    if (options.onerror) {
      element.addEventListener('error', options.onerror);
    }
    if (options.onload) {
      element.addEventListener('load', options.onload);
    }
    
    return element;
  }
};
