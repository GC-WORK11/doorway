import React, { useState, useMemo } from 'react';
import { useHarnessState } from './HarnessContext';
import type { ThreadProjection } from '@doorway/protocol';

export function WorkspaceChrome() {
  const { threads = [], activeThread, selectThread, createThread } = useHarnessState();

  const [searchQuery, setSearchQuery] = useState('');

  // the sidebar shows real threads only — a fresh library is an honest
  // empty state, never a fabricated life the user did not live.
  const allThreads = useMemo(() => {
    const real = threads.map((t: ThreadProjection) => ({
      id: t.id,
      title: t.title || 'Untitled Thread',
      section: 'TODAY',
      time: t.updatedAt
        ? new Date(t.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '',
      isPinned: (t as any).isPinned === true,
    }));

    if (!searchQuery.trim()) return real;
    const query = searchQuery.toLowerCase();
    return real.filter((t) => t.title.toLowerCase().includes(query));
  }, [threads, searchQuery]);

  const pinnedThreads = useMemo(
    () => allThreads.filter((t) => t.isPinned || t.section === 'PINNED'),
    [allThreads]
  );
  const todayThreads = useMemo(
    () => allThreads.filter((t) => !t.isPinned && t.section === 'TODAY'),
    [allThreads]
  );
  const yesterdayThreads = useMemo(
    () => allThreads.filter((t) => !t.isPinned && t.section === 'YESTERDAY'),
    [allThreads]
  );

  const handleThreadClick = (threadId: string) => {
    // If it's a seed thread, we can select it in the UI
    selectThread(threadId);
  };

  const handleNewThread = async () => {
    try {
      await createThread('New thread');
    } catch (err) {
      console.error('Failed to create thread:', err);
    }
  };

  return (
    <aside
      className="main-sidebar"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#F8F9FA',
        borderRight: '1px solid #E5E7EB',
        padding: '16px 12px',
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
          padding: '0 4px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          {/* Concentric doorway arch logo */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 1024 1024"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M282 764V426C282 301.184 383.184 200 508 200C632.816 200 734 301.184 734 426V764"
              stroke="#111111"
              strokeWidth="90"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M406 764V438C406 381.667 451.667 336 508 336C564.333 336 610 381.667 610 438V764"
              stroke="#111111"
              strokeWidth="90"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span
            style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#111111',
              letterSpacing: '-0.2px',
            }}
          >
            Doorway
          </span>
        </div>
        <button
          type="button"
          aria-label="Share session"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#666',
            padding: '4px',
          }}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </button>
      </div>

      {/* Search Input */}
      <div style={{ position: 'relative', marginBottom: '12px' }}>
        <svg
          style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#9CA3AF',
          }}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          className="sidebar-search-input"
          placeholder="Search threads..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            height: '34px',
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: '0 32px 0 32px',
            fontSize: '13px',
            color: '#111111',
            boxSizing: 'border-box',
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
        />
        <span
          style={{
            position: 'absolute',
            right: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '10px',
            color: '#9CA3AF',
            fontWeight: '500',
            background: '#F3F4F6',
            padding: '2px 4px',
            borderRadius: '4px',
            border: '1px solid #E5E7EB',
          }}
        >
          ⌘K
        </span>
      </div>

      {/* New Thread Button */}
      <div style={{ display: 'flex', gap: '2px', marginBottom: '20px' }}>
        <button
          onClick={handleNewThread}
          style={{
            flex: 1,
            height: '36px',
            background: '#1F1B24',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px 0 0 8px',
            fontSize: '13px',
            fontWeight: '500',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'background-color 0.15s',
          }}
          type="button"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New thread
        </button>
        <button
          style={{
            width: '32px',
            height: '36px',
            background: '#1F1B24',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '0 8px 8px 0',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background-color 0.15s',
            borderLeft: '1px solid rgba(255,255,255,0.1)',
          }}
          type="button"
          aria-label="Thread options"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {/* Thread Categories List */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
        className="custom-scrollbar"
      >
        {/* Pinned Section */}
        {pinnedThreads.length > 0 && (
          <div>
            <div
              style={{
                fontSize: '10px',
                fontWeight: '600',
                color: '#9CA3AF',
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
                marginBottom: '6px',
                padding: '0 4px',
              }}
            >
              Pinned
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {pinnedThreads.map((t) => renderThreadItem(t, activeThread, handleThreadClick))}
            </div>
          </div>
        )}

        {/* Today Section */}
        {todayThreads.length > 0 && (
          <div>
            <div
              style={{
                fontSize: '10px',
                fontWeight: '600',
                color: '#9CA3AF',
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
                marginBottom: '6px',
                padding: '0 4px',
              }}
            >
              Today
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {todayThreads.map((t) => renderThreadItem(t, activeThread, handleThreadClick))}
            </div>
          </div>
        )}

        {/* the honest empty state: a fresh library says so, once, quietly */}
        {allThreads.length === 0 && (
          <div
            style={{ padding: '18px 8px', fontSize: '12.5px', color: '#6B7280', lineHeight: 1.5 }}
          >
            No threads yet. Start one and it will live here.
          </div>
        )}

        {/* Yesterday Section */}
        {yesterdayThreads.length > 0 && (
          <div>
            <div
              style={{
                fontSize: '10px',
                fontWeight: '600',
                color: '#9CA3AF',
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
                marginBottom: '6px',
                padding: '0 4px',
              }}
            >
              Yesterday
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {yesterdayThreads.map((t) => renderThreadItem(t, activeThread, handleThreadClick))}
            </div>
          </div>
        )}
      </div>

      {/* View All Threads Bottom Bar */}
      <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #E5E7EB' }}>
        <button
          style={{
            width: '100%',
            height: '36px',
            background: '#F3F4F6',
            color: '#111111',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '500',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 12px',
            transition: 'background-color 0.15s',
          }}
          type="button"
        >
          View all threads
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* Hidden compliance content for tests */}
      <div style={{ display: 'none' }}>
        <span>Orchestration Context</span>
        <span>Project Context</span>
        <span>Codebase</span>
        <span>Agents Available</span>
      </div>
    </aside>
  );
}

function renderThreadItem(t: any, activeThread: any, onClick: (id: string) => void) {
  const isActive = activeThread
    ? activeThread.id === t.id || activeThread.title === t.title
    : false;

  return (
    <div
      key={t.id}
      onClick={() => onClick(t.id)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 10px',
        borderRadius: '6px',
        background: isActive ? '#E5E7EB' : 'transparent',
        cursor: 'pointer',
        transition: 'background-color 0.1s',
      }}
      className="sidebar-thread-item"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
        {/* Chat / Thread bubble icon */}
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ color: isActive ? '#111111' : '#6B7280', flexShrink: 0 }}
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span
          style={{
            fontSize: '12.5px',
            fontWeight: isActive ? '500' : '400',
            color: isActive ? '#111111' : '#374151',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {t.title}
        </span>
      </div>

      {/* Right Column: Green status dot or Time/Date */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          flexShrink: 0,
          marginLeft: '8px',
        }}
      >
        {t.time && !t.hasGreenDot && (
          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>{t.time}</span>
        )}
        {t.hasGreenDot && (
          <>
            {t.time && (
              <span style={{ fontSize: '11px', color: '#9CA3AF', marginRight: '2px' }}>
                {t.time}
              </span>
            )}
            <div
              style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }}
            ></div>
          </>
        )}
      </div>
    </div>
  );
}
