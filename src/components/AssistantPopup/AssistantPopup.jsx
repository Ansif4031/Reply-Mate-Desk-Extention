import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Star, FileText, User, ChevronLeft, Trash2, Edit2, Search, Plus, CornerDownLeft, Filter } from 'lucide-react';
import { MessageRepository } from '../../services/storage/MessageRepository.js';
import { EditorInsertionService } from '../../services/browser/EditorInsertionService.js';

const SHADOW_CSS = `
  :host {
    all: initial;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
  }
  
  .popup-wrapper {
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(226, 232, 240, 0.9);
    border-radius: 20px;
    box-shadow: 0 12px 40px rgba(15, 23, 42, 0.08), 0 4px 12px rgba(15, 23, 42, 0.03);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
  }
  
  .header {
    padding: 16px 16px 12px 16px;
    border-bottom: 1px solid rgba(241, 245, 249, 0.8);
  }
  
  .brand {
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  
  .brand-left {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .close-popup-btn {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 16px;
    color: #94a3b8;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-popup-btn:hover {
    color: #64748b;
  }
  
  .search-container {
    position: relative;
    display: flex;
    align-items: center;
  }
  
  .search-input {
    width: 100%;
    padding: 8px 12px 8px 36px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    font-size: 13px;
    color: #1e293b;
    outline: none;
    box-sizing: border-box;
    transition: all 0.2s ease;
  }
  
  .search-input:focus {
    border-color: #2563eb;
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
  
  .search-icon {
    position: absolute;
    left: 12px;
    color: #94a3b8;
    width: 16px;
    height: 16px;
  }
  
  .tabs-bar {
    display: flex;
    justify-content: space-around;
    background: #f8fafc;
    padding: 6px;
    border-bottom: 1px solid rgba(241, 245, 249, 0.8);
  }
  
  .tab-btn {
    position: relative;
    padding: 8px 16px;
    background: transparent;
    border: none;
    border-radius: 8px;
    color: #64748b;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }
  
  .tab-btn.active {
    color: #ffffff;
    background: #2563eb;
  }
  
  .tab-btn:hover:not(.active) {
    color: #0f172a;
    background: rgba(241, 245, 249, 0.8);
  }
  
  .tooltip {
    position: absolute;
    bottom: -32px;
    background: #0f172a;
    color: #ffffff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
    z-index: 100;
  }
  
  .tab-btn:hover .tooltip {
    opacity: 1;
  }
  
  .content-area {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    position: relative;
  }
  
  .card-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .message-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 12px;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-sizing: border-box;
    position: relative;
  }
  
  .message-card:hover {
    border-color: #cbd5e1;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
  }
  
  .message-card.selected {
    border-color: #2563eb;
    background: rgba(37, 99, 235, 0.02);
  }
  
  .message-text {
    font-size: 13px;
    line-height: 1.5;
    color: #334155;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
  }
  
  .highlight {
    background-color: #fef08a;
    font-weight: 550;
  }
  
  .card-actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
  }

  .card-fav-btn {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    color: #cbd5e1;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.2s;
  }

  .card-fav-btn:hover {
    color: #94a3b8;
  }

  .card-fav-btn.active {
    color: #fbbf24;
  }
  
  .btn {
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    border-radius: 8px;
    cursor: pointer;
    border: none;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  
  .btn-outline {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    color: #475569;
  }
  
  .btn-outline:hover {
    background: #f1f5f9;
    color: #0f172a;
  }
  
  .btn-primary {
    background: #2563eb;
    color: #ffffff;
  }
  
  .btn-primary:hover {
    background: #1d4ed8;
  }
  
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 200px;
    color: #94a3b8;
    gap: 8px;
    font-size: 13px;
    text-align: center;
  }
  
  .dialog-overlay {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.3);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    z-index: 200;
  }
  
  .dialog-card {
    background: #ffffff;
    border-radius: 16px;
    padding: 20px;
    width: 100%;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    box-sizing: border-box;
  }
  
  .dialog-title {
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 12px;
  }
  
  .dialog-options {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
  }

  .dialog-option {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: #334155;
    cursor: pointer;
  }
  
  .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  
  .edit-view {
    position: absolute;
    inset: 0;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    z-index: 150;
  }
  
  .edit-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 16px;
    border-bottom: 1px solid #f1f5f9;
  }
  
  .back-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: #64748b;
    display: flex;
    align-items: center;
    padding: 4px;
  }
  
  .back-btn:hover {
    color: #0f172a;
  }
  
  .edit-title {
    font-size: 15px;
    font-weight: 700;
    color: #0f172a;
  }
  
  .edit-body {
    flex: 1;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-sizing: border-box;
  }
  
  .edit-textarea {
    width: 100%;
    flex: 1;
    min-height: 150px;
    padding: 12px;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    font-size: 13px;
    color: #1e293b;
    outline: none;
    resize: none;
    box-sizing: border-box;
    font-family: inherit;
    transition: border-color 0.2s;
  }
  
  .edit-textarea:focus {
    border-color: #2563eb;
  }
  
  .char-counter {
    text-align: right;
    font-size: 11px;
    color: #94a3b8;
  }
  
  .edit-footer {
    padding: 16px;
    border-top: 1px solid #f1f5f9;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  
  .my-msg-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  
  .add-msg-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    color: #2563eb;
    background: none;
    border: none;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    padding: 4px;
  }
  
  .add-msg-btn:hover {
    color: #1d4ed8;
  }
`;

export const AssistantPopup = ({ editor, onClose }) => {
  const [activeTab, setActiveTab] = useState('recent');
  
  // Tab specific search queries
  const [searchQueries, setSearchQueries] = useState({
    recent: '',
    favorites: '',
    templates: '',
    'my-messages': ''
  });
  const searchQuery = searchQueries[activeTab] || '';
  const setSearchQuery = (val) => {
    setSearchQueries(prev => ({ ...prev, [activeTab]: val }));
  };

  const [messages, setMessages] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState(null);
  
  // Sort and Filters States
  const [sortBy, setSortBy] = useState('recently-used');
  const [activeFilters, setActiveFilters] = useState([]);
  const [showFiltersPopover, setShowFiltersPopover] = useState(false);

  // Navigation & Scroll states
  const [scrollPositions, setScrollPositions] = useState({});
  const [lastSelectedCards, setLastSelectedCards] = useState({});

  // Confirmation dialog state
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingText, setPendingText] = useState('');
  const [insertMode, setInsertMode] = useState('append');

  // Editing Screen view state
  const [isEditing, setIsEditing] = useState(false);
  const [editSource, setEditSource] = useState(null); // original message ref
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTags, setEditTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [editFavorite, setEditFavorite] = useState(false);
  const [editPinned, setEditPinned] = useState(false);
  const [editText, setEditText] = useState('');
  const [formError, setFormError] = useState('');

  const scrollRef = useRef(null);

  // Load last choice insert mode from storage
  useEffect(() => {
    const savedMode = localStorage.getItem('replymate_last_insert_mode') || 'append';
    setInsertMode(savedMode);
  }, []);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, searchQuery, sortBy, activeFilters]);

  // Load appropriate records
  const loadData = async () => {
    // 1. Get ranked/sorted results from Repository search
    let list = await MessageRepository.search(searchQuery, activeTab, sortBy);
    
    // 2. Apply active filters
    activeFilters.forEach(filter => {
      if (filter === 'Favorite') {
        list = list.filter(m => m.favorite === true);
      } else if (filter === 'Pinned') {
        list = list.filter(m => m.isPinned === true);
      } else if (filter === 'Editable') {
        list = list.filter(m => m.isEditable === true);
      } else if (filter === 'System Templates') {
        list = list.filter(m => m.isSystem === true);
      } else if (filter === 'Custom Messages') {
        list = list.filter(m => m.category === 'custom');
      } else {
        // Assume category/tag filter
        const lowerFilter = filter.toLowerCase();
        list = list.filter(m => {
          const categoryMatch = (m.category || '').toLowerCase() === lowerFilter;
          const tagMatch = m.tags && m.tags.some(t => t.toLowerCase() === lowerFilter);
          return categoryMatch || tagMatch;
        });
      }
    });

    // 3. Sync favorites list for toggle star rendering
    const favs = await MessageRepository.getFavorites();
    setFavorites(favs);
    setMessages(list);

    // Restore selected card if previously stored for this tab
    if (lastSelectedCards[activeTab]) {
      setSelectedCardId(lastSelectedCards[activeTab]);
    } else {
      setSelectedCardId(null);
    }

    // Restore scroll position
    setTimeout(() => {
      if (scrollRef.current && scrollPositions[activeTab]) {
        scrollRef.current.scrollTop = scrollPositions[activeTab];
      }
    }, 50);
  };

  // Capture scroll position before switching tabs or opening edit mode
  const saveTabState = () => {
    if (scrollRef.current) {
      setScrollPositions(prev => ({ ...prev, [activeTab]: scrollRef.current.scrollTop }));
    }
    if (selectedCardId) {
      setLastSelectedCards(prev => ({ ...prev, [activeTab]: selectedCardId }));
    }
  };

  const handleTabChange = (tab) => {
    saveTabState();
    setActiveTab(tab);
  };

  const handleToggleFavorite = async (e, msg) => {
    e.stopPropagation();
    const isFav = favorites.some(f => f.id === msg.id);
    if (isFav) {
      await MessageRepository.unfavorite(msg.id);
    } else {
      await MessageRepository.favorite(msg);
    }
    loadData();
  };

  const handleDeleteMessage = async (e, id) => {
    e.stopPropagation();
    await MessageRepository.delete(id);
    loadData();
  };

  const handleCardClick = (id) => {
    setSelectedCardId(id);
  };

  const handleInsertClick = (e, text, msgObj) => {
    e.stopPropagation();
    
    // Add to recent messages cache (metrics update)
    if (msgObj) {
      MessageRepository.addRecent(msgObj);
    }

    const currentText = EditorInsertionService.getCurrentContent(editor);
    if (currentText.trim() !== '') {
      // Show Replace/Append overlay
      setPendingText(text);
      setShowConfirmDialog(true);
    } else {
      // Directly replace (insert)
      EditorInsertionService.insert(editor, text, 'replace');
      onClose();
    }
  };

  const handleConfirmInsert = () => {
    localStorage.setItem('replymate_last_insert_mode', insertMode);
    EditorInsertionService.insert(editor, pendingText, insertMode);
    setShowConfirmDialog(false);
    onClose();
  };

  // Edit action
  const handleEditClick = (e, msg) => {
    e.stopPropagation();
    saveTabState();
    setEditSource(msg);
    setEditName(msg.title || msg.name || '');
    setEditCategory(msg.category || '');
    setEditDescription(msg.description || '');
    setEditTags(msg.tags || []);
    setTagInput('');
    setEditFavorite(msg.favorite || false);
    setEditPinned(msg.isPinned || false);
    setEditText(msg.message || msg.text || '');
    setFormError('');
    setIsEditing(true);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/,$/, '');
    if (clean && !editTags.includes(clean)) {
      setEditTags([...editTags, clean]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tag) => {
    setEditTags(editTags.filter(t => t !== tag));
  };

  const handleToggleFilter = (filter) => {
    if (activeFilters.includes(filter)) {
      setActiveFilters(activeFilters.filter(f => f !== filter));
    } else {
      setActiveFilters([...activeFilters, filter]);
    }
  };

  const handleRemoveFilter = (filter) => {
    setActiveFilters(activeFilters.filter(f => f !== filter));
  };

  const handleClearAllFilters = () => {
    setActiveFilters([]);
  };

  const validateForm = async () => {
    if (!editName.trim()) {
      setFormError("Message Name required");
      return false;
    }
    if (!editText.trim()) {
      setFormError("Message required");
      return false;
    }
    if (!editCategory) {
      setFormError("Category required");
      return false;
    }
    
    // Prevent duplicate names
    const allMsgs = await MessageRepository.search('', 'my-messages');
    const isDuplicate = allMsgs.some(m => m.name.toLowerCase() === editName.trim().toLowerCase() && (!editSource || m.id !== editSource.id));
    if (isDuplicate) {
      setFormError("Message Name already exists");
      return false;
    }
    return true;
  };

  const handleSaveOnly = async () => {
    const valid = await validateForm();
    if (!valid) return;

    const savedMsg = {
      name: editName.trim(),
      title: editName.trim(),
      message: editText,
      text: editText,
      category: editCategory || 'custom',
      favorite: editFavorite,
      recent: false,
      isPinned: editPinned,
      description: editDescription.trim(),
      tags: editTags,
      isEditable: true,
      isSystem: false
    };

    if (editSource && editSource.isEditable) {
      await MessageRepository.update(editSource.id, editText);
      // Update other fields using Service
      const merged = { ...editSource, ...savedMsg };
      await MessageRepository.favorite(merged); // syncs fav state
      await MessageRepository.unfavorite(editSource.id); // clear if unset
      if (editFavorite) await MessageRepository.favorite(merged);
      // save complete model
      const dbList = await MessageRepository.getMyMessages();
      const idx = dbList.findIndex(x => x.id === editSource.id);
      if (idx !== -1) {
        dbList[idx] = { ...dbList[idx], ...savedMsg };
        await chrome.storage.local.set({ reply_mate_database_messages: dbList });
      }
    } else {
      const id = `msg_${Date.now()}`;
      const newMsg = {
        ...savedMsg,
        id,
        createdAt: new Date().toISOString()
      };
      // save directly to custom list
      const dbList = await MessageRepository.getMyMessages();
      dbList.unshift(newMsg);
      await chrome.storage.local.set({ reply_mate_database_messages: dbList });
    }

    setIsEditing(false);
    setActiveTab('my-messages');
    loadData();
  };

  const handleSaveAndInsert = async () => {
    const valid = await validateForm();
    if (!valid) return;

    const savedMsg = {
      name: editName.trim(),
      title: editName.trim(),
      message: editText,
      text: editText,
      category: editCategory || 'custom',
      favorite: editFavorite,
      recent: true,
      isPinned: editPinned,
      description: editDescription.trim(),
      tags: editTags,
      isEditable: true,
      isSystem: false
    };

    let targetMsg;
    if (editSource && editSource.isEditable) {
      const merged = { ...editSource, ...savedMsg };
      const dbList = await MessageRepository.getMyMessages();
      const idx = dbList.findIndex(x => x.id === editSource.id);
      if (idx !== -1) {
        dbList[idx] = { ...dbList[idx], ...savedMsg };
        await chrome.storage.local.set({ reply_mate_database_messages: dbList });
      }
      targetMsg = { ...editSource, ...savedMsg };
    } else {
      const id = `msg_${Date.now()}`;
      targetMsg = {
        ...savedMsg,
        id,
        createdAt: new Date().toISOString()
      };
      const dbList = await MessageRepository.getMyMessages();
      dbList.unshift(targetMsg);
      await chrome.storage.local.set({ reply_mate_database_messages: dbList });
    }

    // Add to metrics/recent
    await MessageRepository.addRecent(targetMsg);

    // Perform Insertion
    const currentText = EditorInsertionService.getCurrentContent(editor);
    if (currentText.trim() !== '') {
      setPendingText(editText);
      setShowConfirmDialog(true);
    } else {
      EditorInsertionService.insert(editor, editText, 'replace');
      onClose();
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditSource(null);
    setEditText('');
    setFormError('');
    loadData();
  };

  const handleBack = () => {
    handleCancelEdit();
  };

  const renderHighlight = (text) => {
    if (!text) return '';
    if (!searchQuery || !searchQuery.trim()) return text;

    const words = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return text;

    // Escape regex characters
    // eslint-disable-next-line no-useless-escape
    const escaped = words.map(w => w.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
    const pattern = `(${escaped.join('|')})`;
    const parts = text.split(new RegExp(pattern, 'gi'));

    return parts.map((part, index) => {
      const isMatch = words.some(w => part.toLowerCase() === w);
      return isMatch 
        ? <span key={index} className="highlight">{part}</span> 
        : part;
    });
  };

  const getEmptyStateLabel = () => {
    if (activeTab === 'recent') return 'No Recent Messages';
    if (activeTab === 'favorites') return 'No Favorite Messages';
    if (activeTab === 'templates') return 'No Templates Available';
    return 'No Personal Messages Yet';
  };

  return (
    <div className="popup-wrapper">
      <style dangerouslySetInnerHTML={{ __html: SHADOW_CSS }} />
      
      {/* Search Header */}
      {!isEditing && (
        <div className="header">
          <div className="brand">
            <div className="brand-left">
              <span>🤖</span>
              <span>ReplyMate</span>
            </div>
            <button className="close-popup-btn" onClick={onClose} aria-label="Close popup">×</button>
          </div>
          <div className="search-container" style={{ display: 'flex', gap: '6px', alignItems: 'center', width: '100%' }}>
            <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
              <Search className="search-icon" />
              <input 
                type="text" 
                className="search-input" 
                placeholder="Search Messages..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button 
              type="button"
              className="filter-toggle-btn"
              onClick={() => setShowFiltersPopover(!showFiltersPopover)}
              style={{
                padding: '8px 10px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                background: showFiltersPopover ? '#eff6ff' : '#f8fafc',
                borderColor: showFiltersPopover ? '#bfdbfe' : '#e2e8f0',
                color: showFiltersPopover ? '#2563eb' : '#64748b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                outline: 'none',
                transition: 'all 0.2s'
              }}
            >
              <Filter size={16} />
            </button>
          </div>

          {/* Chips container */}
          {activeFilters.length > 0 && (
            <div className="chips-container" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px', padding: '0 4px', alignItems: 'center' }}>
              {activeFilters.map(filter => (
                <span key={filter} className="filter-chip" style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1e40af',
                  fontSize: '10px',
                  fontWeight: '600',
                  padding: '2px 6px',
                  borderRadius: '9999px',
                  gap: '4px'
                }}>
                  {filter}
                  <button 
                    onClick={() => handleRemoveFilter(filter)} 
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      color: '#1e40af',
                      fontSize: '11px',
                      lineHeight: 1
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
              <button 
                onClick={handleClearAllFilters} 
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#2563eb',
                  fontSize: '10px',
                  fontWeight: '700',
                  padding: '2px 4px'
                }}
              >
                Clear All
              </button>
            </div>
          )}

          {/* Popover overlay dropdown */}
          {showFiltersPopover && (
            <div className="filters-popover" style={{
              position: 'absolute',
              top: '86px',
              right: '16px',
              width: '280px',
              maxHeight: '320px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
              zIndex: '100',
              padding: '12px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: '800', color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Filter & Sort</span>
                <button 
                  onClick={() => setShowFiltersPopover(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#94a3b8', padding: '2px' }}
                >
                  ×
                </button>
              </div>
              
              <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Sort selector */}
                <div>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '700', color: '#64748b', marginBottom: '3px' }}>Sort Messages By</label>
                  <select 
                    value={sortBy} 
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '11px', outline: 'none', background: '#f8fafc', cursor: 'pointer' }}
                  >
                    <option value="recently-used">Recently Used</option>
                    <option value="most-used">Most Used</option>
                    <option value="newest">Recently Created (Newest)</option>
                    <option value="oldest">Oldest First</option>
                    <option value="alphabetical">Alphabetical (A-Z)</option>
                  </select>
                </div>

                {/* Checkbox categories */}
                <div>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>Categories</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', maxHeight: '110px', overflowY: 'auto', padding: '2px' }}>
                    {['Greeting', 'Follow Up', 'Sales', 'Support', 'Customer Service', 'Interview', 'Meeting', 'Reminder', 'Marketing', 'Job Application', 'Closing', 'Thank You', 'Professional', 'Personal', 'Technical', 'Internal'].map(cat => {
                      const active = activeFilters.includes(cat);
                      return (
                        <label key={cat} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#475569', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={active} 
                            onChange={() => handleToggleFilter(cat)}
                          />
                          {cat}
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Status attributes */}
                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>Attributes</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {['Favorite', 'Pinned', 'Editable', 'System Templates', 'Custom Messages'].map(attr => {
                      const active = activeFilters.includes(attr);
                      return (
                        <label key={attr} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: '#475569', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={active} 
                            onChange={() => handleToggleFilter(attr)}
                          />
                          {attr}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '6px', borderTop: '1px solid #f1f5f9', paddingTop: '8px' }}>
                <button 
                  onClick={handleClearAllFilters}
                  style={{ flex: 1, padding: '5px 0', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '10px', fontWeight: '700', color: '#475569', background: 'none', cursor: 'pointer' }}
                >
                  Clear All
                </button>
                <button 
                  onClick={() => setShowFiltersPopover(false)}
                  style={{ flex: 1, padding: '5px 0', border: 'none', borderRadius: '6px', fontSize: '10px', fontWeight: '750', color: '#ffffff', background: '#2563eb', cursor: 'pointer' }}
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tabs list */}
      {!isEditing && (
        <div className="tabs-bar">
          <button 
            className={`tab-btn ${activeTab === 'recent' ? 'active' : ''}`}
            onClick={() => handleTabChange('recent')}
          >
            <Clock size={18} />
            <span className="tooltip">Recent</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === 'favorites' ? 'active' : ''}`}
            onClick={() => handleTabChange('favorites')}
          >
            <Star size={18} />
            <span className="tooltip">Favorites</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === 'templates' ? 'active' : ''}`}
            onClick={() => handleTabChange('templates')}
          >
            <FileText size={18} />
            <span className="tooltip">Templates</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === 'my-messages' ? 'active' : ''}`}
            onClick={() => handleTabChange('my-messages')}
          >
            <User size={18} />
            <span className="tooltip">My Messages</span>
          </button>
        </div>
      )}

      {/* Main Content scroll window */}
      <div className="content-area" ref={scrollRef}>
        <AnimatePresence mode="wait">
          {!isEditing ? (
            <motion.div 
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="card-list"
            >
              {activeTab === 'my-messages' && (
                <div className="my-msg-header">
                  <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Custom shortcuts</span>
                  <button 
                    className="add-msg-btn"
                    onClick={() => {
                      saveTabState();
                      setEditSource(null);
                      setEditName('');
                      setEditCategory('custom');
                      setEditDescription('');
                      setEditTags([]);
                      setTagInput('');
                      setEditFavorite(false);
                      setEditPinned(false);
                      setEditText('');
                      setFormError('');
                      setIsEditing(true);
                    }}
                  >
                    <Plus size={14} /> Add New
                  </button>
                </div>
              )}

              {messages.length === 0 ? (
                <div className="empty-state">
                  <span>✨</span>
                  <span>{getEmptyStateLabel()}</span>
                </div>
              ) : (
                messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    className={`message-card ${selectedCardId === msg.id ? 'selected' : ''}`}
                    onClick={() => handleCardClick(msg.id)}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <div className="card-header-row" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <span className="card-icon" style={{ fontSize: '14px' }}>{msg.icon || '📄'}</span>
                      <span className="card-title" style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
                        {renderHighlight(msg.title || msg.name || 'Message')}
                      </span>
                      {msg.isSystem && (
                        <span style={{ fontSize: '9px', background: '#e2e8f0', color: '#475569', padding: '2px 6px', borderRadius: '4px', marginLeft: 'auto', fontWeight: '600' }}>
                          System
                        </span>
                      )}
                    </div>
                    {msg.description && (
                      <div className="card-desc" style={{ fontSize: '10px', color: '#64748b', marginBottom: '8px', lineHeight: '1.3' }}>
                        {renderHighlight(msg.description)}
                      </div>
                    )}
                    <div className="message-text" style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                      {renderHighlight(msg.message || msg.text || '')}
                    </div>
                    <div className="card-actions">
                      <button 
                        className={`card-fav-btn ${favorites.some(f => f.id === msg.id) ? 'active' : ''}`}
                        onClick={(e) => handleToggleFavorite(e, msg)}
                        aria-label="Favorite message"
                      >
                        <Star size={16} fill={favorites.some(f => f.id === msg.id) ? '#fbbf24' : 'none'} />
                      </button>
                      {activeTab === 'my-messages' && (
                        <button 
                          className="card-fav-btn"
                          onClick={(e) => handleDeleteMessage(e, msg.id)}
                          style={{ marginRight: 'auto' }}
                          aria-label="Delete message"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {msg.isEditable && (
                        <button 
                          className="btn btn-outline"
                          onClick={(e) => handleEditClick(e, msg)}
                        >
                          <Edit2 size={12} /> Edit
                        </button>
                      )}
                      <button 
                        className="btn btn-primary"
                        onClick={(e) => handleInsertClick(e, msg.message || msg.text || '', msg)}
                      >
                        <CornerDownLeft size={12} /> Insert
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </motion.div>
          ) : (
            /* slide-in Edit Screen view */
            <motion.div
              key="edit-screen"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="edit-view"
              style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
            >
              <div className="edit-header" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
                <button className="back-btn" onClick={handleBack} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#64748b', fontSize: '12px', fontWeight: '600' }} aria-label="Back to messages list">
                  <ChevronLeft size={18} style={{ marginRight: '2px' }} /> Back
                </button>
                <span className="edit-title" style={{ fontSize: '13px', fontWeight: '750', color: '#0f172a', marginLeft: 'auto' }}>
                  {editSource ? 'Edit Message' : 'Create Message'}
                </span>
              </div>
              
              <div className="edit-body" style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', boxSizing: 'border-box' }}>
                {formError && (
                  <div style={{ color: '#dc2626', fontSize: '11px', fontWeight: '600', marginBottom: '12px', background: '#fef2f2', padding: '8px', borderRadius: '6px', border: '1px solid #fca5a5' }}>
                    ⚠️ {formError}
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Message Name *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Sales Intro Outreach"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px', boxSizing: 'border-box', outline: 'none' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Category *</label>
                  <select 
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px', boxSizing: 'border-box', background: '#ffffff', cursor: 'pointer', outline: 'none' }}
                  >
                    <option value="">Select Category...</option>
                    <option value="custom">My Messages</option>
                    <option value="greeting">Greeting</option>
                    <option value="followup">Follow Up</option>
                    <option value="sales">Sales</option>
                    <option value="support">Support</option>
                    <option value="meeting">Meeting</option>
                    <option value="reminder">Reminder</option>
                    <option value="marketing">Marketing</option>
                    <option value="personal">Personal</option>
                    <option value="technical">Technical</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Tags (comma/enter to add)</label>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input 
                      type="text" 
                      placeholder="e.g. outreach"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      style={{ flex: 1, padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px', boxSizing: 'border-box', outline: 'none' }}
                    />
                    <button 
                      type="button" 
                      onClick={handleAddTag}
                      style={{ padding: '8px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}
                    >
                      Add
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                    {editTags.map(tag => (
                      <span key={tag} className="tag-chip" style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        background: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        color: '#334155',
                        fontSize: '10px',
                        fontWeight: '600',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        gap: '3px'
                      }}>
                        {tag}
                        <button 
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: 0,
                            color: '#64748b',
                            fontSize: '10px',
                            lineHeight: 1
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Description (optional)</label>
                  <input 
                    type="text" 
                    placeholder="Brief description of when to use this template..."
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px', boxSizing: 'border-box', outline: 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', color: '#475569', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={editFavorite} 
                      onChange={(e) => setEditFavorite(e.target.checked)} 
                    />
                    Mark Favorite
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', color: '#475569', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={editPinned} 
                      onChange={(e) => setEditPinned(e.target.checked)} 
                    />
                    Pin Message
                  </label>
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Message *</label>
                  <textarea 
                    placeholder="Type message text here..."
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    style={{ width: '100%', height: '110px', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'vertical', outline: 'none' }}
                  />
                  <div className="char-counter" style={{ fontSize: '10px', color: '#64748b', textAlign: 'right', marginTop: '3px' }}>
                    {editText.length} characters
                  </div>
                </div>
              </div>

              <div className="edit-footer" style={{ display: 'flex', gap: '8px', padding: '12px 16px', borderTop: '1px solid #e2e8f0', background: '#ffffff', boxSizing: 'border-box' }}>
                <button 
                  type="button" 
                  className="btn" 
                  onClick={handleCancelEdit} 
                  style={{ flex: 1, backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', color: '#475569', fontWeight: '600', fontSize: '11px', padding: '8px 0', borderRadius: '8px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={handleSaveOnly} 
                  style={{ flex: 1.2, backgroundColor: '#2563eb', border: 'none', color: '#ffffff', fontWeight: '600', fontSize: '11px', padding: '8px 0', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 2px 4px rgba(37, 99, 235, 0.15)' }}
                >
                  Save
                </button>
                <button 
                  type="button" 
                  className="btn" 
                  onClick={handleSaveAndInsert} 
                  style={{ flex: 1.5, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', fontWeight: '600', fontSize: '11px', padding: '8px 0', borderRadius: '8px', cursor: 'pointer' }}
                >
                  Save & Insert
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Confirmation dialog card for replacement modes */}
      {showConfirmDialog && (
        <div className="dialog-overlay">
          <div className="dialog-card" id="replymate-confirm-insert-dialog">
            <div className="dialog-title">This field already contains text.</div>
            <div className="dialog-options">
              <label className="dialog-option">
                <input 
                  type="radio" 
                  name="insertMode" 
                  value="append" 
                  checked={insertMode === 'append'}
                  onChange={() => setInsertMode('append')}
                />
                Append after current message
              </label>
              <label className="dialog-option">
                <input 
                  type="radio" 
                  name="insertMode" 
                  value="replace" 
                  checked={insertMode === 'replace'}
                  onChange={() => setInsertMode('replace')}
                />
                Replace existing message
              </label>
            </div>
            <div className="dialog-actions">
              <button className="btn btn-outline" onClick={() => setShowConfirmDialog(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleConfirmInsert}>
                Insert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
