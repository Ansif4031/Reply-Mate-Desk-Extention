import { MessageStorageService } from './MessageStorageService.js';

// Local Message Repository Implementation
const LocalMessageRepository = {
  getTemplates: async () => {
    const list = await MessageStorageService.load();
    return MessageStorageService.findByCategory(list, 'template');
  },

  getMyMessages: async () => {
    const list = await MessageStorageService.load();
    return MessageStorageService.findByCategory(list, 'custom');
  },

  getRecent: async () => {
    const list = await MessageStorageService.load();
    // Sort recently used first by default
    return LocalMessageRepository.sort(MessageStorageService.findRecent(list), 'recently-used');
  },

  getFavorites: async () => {
    const list = await MessageStorageService.load();
    return MessageStorageService.findFavorites(list);
  },

  save: async (messageText) => {
    const timestamp = new Date().toISOString();
    const newMsg = {
      id: `msg_${Date.now()}`,
      name: `Custom Shortcut ${Date.now()}`,
      title: "Custom Message",
      message: messageText,
      text: messageText, // Legacy support
      category: "custom",
      favorite: false,
      recent: false,
      tags: ["custom"],
      keywords: ["personal"],
      createdAt: timestamp,
      updatedAt: timestamp,
      createdBy: "user",
      updatedBy: "user",
      source: "local",
      status: "active",
      sortOrder: 0,
      language: "en",
      description: "User defined personal shortcut",
      icon: "👤",
      usageCount: 0,
      lastUsedAt: null,
      isPinned: false,
      isEditable: true,
      isSystem: false,
      searchText: ""
    };
    await MessageStorageService.save(newMsg);
    return newMsg;
  },

  update: async (id, updatedText) => {
    const msg = await MessageStorageService.findById(id);
    if (msg && !msg.isEditable) {
      return null;
    }
    await MessageStorageService.update(id, { message: updatedText, text: updatedText });
    return MessageStorageService.findById(id);
  },

  delete: async (id) => {
    await MessageStorageService.delete(id);
    return true;
  },

  favorite: async (msg) => {
    const existing = await MessageStorageService.findById(msg.id);
    if (!existing) {
      // Save it first (legacy unit test objects)
      const prepared = {
        category: 'custom',
        favorite: true,
        recent: false,
        createdAt: new Date().toISOString(),
        isEditable: true,
        isSystem: false,
        message: msg.message || msg.text || '',
        text: msg.text || msg.message || '',
        ...msg
      };
      await MessageStorageService.save(prepared);
    } else {
      await MessageStorageService.update(msg.id, { favorite: true });
    }
    return true;
  },

  unfavorite: async (id) => {
    await MessageStorageService.update(id, { favorite: false });
    return true;
  },

  addRecent: async (msg) => {
    const existing = await MessageStorageService.findById(msg.id);
    if (!existing) {
      // Save it first (legacy unit test objects)
      const prepared = {
        category: 'custom',
        favorite: false,
        recent: true,
        createdAt: new Date().toISOString(),
        isEditable: true,
        isSystem: false,
        message: msg.message || msg.text || '',
        text: msg.text || msg.message || '',
        ...msg
      };
      await MessageStorageService.save(prepared);
    }
    await MessageStorageService.incrementUsage(msg.id);
    return true;
  },

  search: async (query, tab, sortBy = 'newest') => {
    const list = await MessageStorageService.load();
    let sublist = [];
    if (tab === 'recent') {
      sublist = MessageStorageService.findRecent(list);
    } else if (tab === 'favorites') {
      sublist = MessageStorageService.findFavorites(list);
    } else if (tab === 'templates') {
      sublist = MessageStorageService.findByCategory(list, 'template');
    } else if (tab === 'my-messages') {
      sublist = MessageStorageService.findByCategory(list, 'custom');
    }

    const matched = MessageStorageService.search(query, sublist);
    if (query && query.trim()) {
      return matched;
    }
    return LocalMessageRepository.sort(matched, sortBy);
  },

  sort: (list, sortBy) => {
    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'most-used') {
      sorted.sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
    } else if (sortBy === 'recently-used') {
      sorted.sort((a, b) => {
        if (!a.lastUsedAt) return 1;
        if (!b.lastUsedAt) return -1;
        return new Date(b.lastUsedAt) - new Date(a.lastUsedAt);
      });
    } else if (sortBy === 'alphabetical') {
      sorted.sort((a, b) => {
        const titleA = a.title || a.name || '';
        const titleB = b.title || b.name || '';
        return titleA.localeCompare(titleB);
      });
    }
    return sorted;
  }
};

// Expose MessageRepository. Later this could resolve to ApiMessageRepository
export const MessageRepository = LocalMessageRepository;
