import { StorageAdapter } from './StorageAdapter.js';
import initialMessages from '../../data/messages.json';

const DATABASE_KEY = 'reply_mate_database_messages';

export const MessageStorageService = {
  /**
   * Generates the searchable text index for a message
   */
  generateSearchText: (msg) => {
    if (!msg) return '';
    const parts = [
      msg.title || '',
      msg.name || '',
      msg.message || '',
      msg.description || '',
      msg.category || '',
      Array.isArray(msg.tags) ? msg.tags.join(' ') : '',
      Array.isArray(msg.keywords) ? msg.keywords.join(' ') : ''
    ];
    return parts.filter(Boolean).join(' ').toLowerCase();
  },

  /**
   * Synchronizes message and text properties for legacy compatibility
   */
  syncProperties: (msg) => {
    if (!msg) return msg;
    if (msg.message !== msg.text) {
      const val = msg.message || msg.text || '';
      msg.message = val;
      msg.text = val;
    }
    return msg;
  },

  /**
   * Initializes database with json seeds if empty
   */
  initialize: async () => {
    const list = await StorageAdapter.get(DATABASE_KEY);
    if (!list || list.length === 0) {
      // Seed initial templates
      const seeded = initialMessages.map(msg => {
        const withIndex = { ...msg };
        MessageStorageService.syncProperties(withIndex);
        withIndex.searchText = MessageStorageService.generateSearchText(withIndex);
        return withIndex;
      });
      await StorageAdapter.set(DATABASE_KEY, seeded);
      return seeded;
    }
    // Make sure loaded list items have synced fields
    return list.map(MessageStorageService.syncProperties);
  },

  load: async () => {
    return MessageStorageService.initialize();
  },

  save: async (newMessage) => {
    const list = await MessageStorageService.load();
    
    // Prevent duplicates
    if (list.some(m => m.id === newMessage.id)) {
      return list.map(MessageStorageService.syncProperties);
    }

    const prepared = {
      ...newMessage,
      searchText: MessageStorageService.generateSearchText(newMessage)
    };
    MessageStorageService.syncProperties(prepared);
    list.unshift(prepared);
    await StorageAdapter.set(DATABASE_KEY, list);
    return list.map(MessageStorageService.syncProperties);
  },

  update: async (id, updatedFields) => {
    const list = await MessageStorageService.load();
    const idx = list.findIndex(m => m.id === id);
    if (idx !== -1) {
      const merged = { ...list[idx], ...updatedFields, updatedAt: new Date().toISOString() };
      MessageStorageService.syncProperties(merged);
      merged.searchText = MessageStorageService.generateSearchText(merged);
      list[idx] = merged;
      await StorageAdapter.set(DATABASE_KEY, list);
      return list.map(MessageStorageService.syncProperties);
    }
    return list.map(MessageStorageService.syncProperties);
  },

  delete: async (id) => {
    const list = await MessageStorageService.load();
    const filtered = list.filter(m => m.id !== id);
    await StorageAdapter.set(DATABASE_KEY, filtered);
    return filtered;
  },

  findById: async (id) => {
    const list = await MessageStorageService.load();
    const found = list.find(m => m.id === id);
    return found ? MessageStorageService.syncProperties(found) : null;
  },

  findByCategory: (list, category) => {
    return list.filter(m => m.category === category);
  },

  findRecent: (list) => {
    return list.filter(m => m.recent);
  },

  findFavorites: (list) => {
    return list.filter(m => m.favorite);
  },

  findPinned: (list) => {
    return list.filter(m => m.isPinned);
  },

  /**
   * Increments usage metrics and pushes message to the top of Recent
   */
  incrementUsage: async (id) => {
    const list = await MessageStorageService.load();
    const idx = list.findIndex(m => m.id === id);
    if (idx !== -1) {
      const msg = list[idx];
      const updated = {
        ...msg,
        usageCount: (msg.usageCount || 0) + 1,
        lastUsedAt: new Date().toISOString(),
        recent: true
      };
      
      // Move to front of list (newest recent is top)
      list.splice(idx, 1);
      list.unshift(updated);
      
      await StorageAdapter.set(DATABASE_KEY, list);
      return list;
    }
    return list;
  },

  /**
   * Ranks search results by matching queries on title/keyword/tags/body
   */
  search: (query, list) => {
    if (!query || !query.trim()) return list;

    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return list;

    const matches = [];

    list.forEach(msg => {
      const searchTarget = (msg.searchText || '').toLowerCase();
      // ALL search terms must match (AND search query)
      const allWordsMatch = words.every(word => searchTarget.includes(word));
      
      if (allWordsMatch) {
        let score = 0;
        const titleLower = (msg.title || '').toLowerCase();
        const nameLower = (msg.name || '').toLowerCase();
        const msgTextLower = (msg.message || '').toLowerCase();

        // 1. Exact match on title/name (high rank boost)
        if (titleLower === query.toLowerCase() || nameLower === query.toLowerCase()) {
          score += 100;
        } else if (titleLower.includes(query.toLowerCase()) || nameLower.includes(query.toLowerCase())) {
          score += 50;
        }

        // 2. Direct keyword/tag matching
        words.forEach(word => {
          if (msg.tags && msg.tags.some(t => t.toLowerCase() === word)) {
            score += 15;
          }
          if (msg.keywords && msg.keywords.some(k => k.toLowerCase() === word)) {
            score += 15;
          }
        });

        // 3. Title partial matching
        words.forEach(word => {
          if (titleLower.includes(word)) score += 5;
        });

        // 4. Message body matching
        words.forEach(word => {
          if (msgTextLower.includes(word)) score += 2;
        });

        // 5. Pinned state boost
        if (msg.isPinned) {
          score += 20;
        }

        matches.push({ msg, score });
      }
    });

    matches.sort((a, b) => b.score - a.score);
    return matches.map(m => m.msg);
  }
};
