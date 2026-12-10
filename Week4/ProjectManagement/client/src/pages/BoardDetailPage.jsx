import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { ActivityDrawer } from '../components/ActivityDrawer';
import { CardModal } from '../components/CardModal';
import { TeamModal } from '../components/TeamModal';

export function BoardDetailPage() {
  const { boardId } = useParams();

  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [cards, setCards] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Inline creation state
  const [newListTitle, setNewListTitle] = useState('');
  const [addingCardListId, setAddingCardListId] = useState(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [renamingListId, setRenamingListId] = useState(null);
  const [renameListValue, setRenameListValue] = useState('');

  // Modals / Drawers
  const [selectedCard, setSelectedCard] = useState(null);
  const [teamOpen, setTeamOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);

  // Drag & Drop state
  const [dragState, setDragState] = useState(null); // { type: 'card' | 'list', id }
  const [dropListId, setDropListId] = useState(null);

  const loadBoard = async () => {
    try {
      setError('');
      const res = await apiRequest(`/api/boards/${boardId}`);
      setBoard(res.data.board);
      setLists(res.data.lists || []);
      setCards(res.data.cards || []);
      setActivities(res.data.activities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
  }, [boardId]);

  const role = board?.currentUserRole || 'viewer';
  const canEditCards = role === 'admin' || role === 'manager' || role === 'member';
  const canManageLists = role === 'admin' || role === 'manager';

  const visibleCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      const matchesPriority =
        priorityFilter === 'all' || card.priority === priorityFilter;
      const matchesQuery =
        !query ||
        card.title.toLowerCase().includes(query) ||
        (card.description || '').toLowerCase().includes(query) ||
        (card.labels || []).some((l) => l.toLowerCase().includes(query));
      return matchesPriority && matchesQuery;
    });
  }, [cards, searchQuery, priorityFilter]);

  /* ---------------- List Mutations ---------------- */
  const handleAddList = async (event) => {
    event.preventDefault();
    if (!canManageLists || !newListTitle.trim()) return;
    setError('');
    try {
      const res = await apiRequest(`/api/boards/${boardId}/lists`, {
        method: 'POST',
        body: { title: newListTitle.trim() },
      });
      setLists((prev) => [...prev, res.data]);
      setNewListTitle('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRenameList = async (listId) => {
    if (!canManageLists || !renameListValue.trim()) {
      setRenamingListId(null);
      return;
    }
    setError('');
    try {
      const res = await apiRequest(`/api/boards/${boardId}/lists/${listId}`, {
        method: 'PUT',
        body: { title: renameListValue.trim() },
      });
      setLists((prev) => prev.map((l) => (l._id === listId ? res.data : l)));
      setRenamingListId(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteList = async (listId) => {
    if (!canManageLists) return;
    setError('');
    try {
      await apiRequest(`/api/boards/${boardId}/lists/${listId}`, {
        method: 'DELETE',
      });
      setLists((prev) => prev.filter((l) => l._id !== listId));
      setCards((prev) => prev.filter((c) => String(c.list) !== String(listId)));
    } catch (err) {
      setError(err.message);
    }
  };

  /* ---------------- Card Mutations ---------------- */
  const handleQuickAddCard = async (event, listId) => {
    event.preventDefault();
    if (!canEditCards || !newCardTitle.trim()) return;
    setError('');
    try {
      const res = await apiRequest(`/api/boards/${boardId}/cards`, {
        method: 'POST',
        body: { listId, title: newCardTitle.trim() },
      });
      setCards((prev) => [...prev, res.data]);
      setNewCardTitle('');
      setAddingCardListId(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateCard = async (cardId, payload) => {
    setError('');
    const res = await apiRequest(`/api/boards/${boardId}/cards/${cardId}`, {
      method: 'PUT',
      body: payload,
    });
    setCards((prev) => prev.map((c) => (c._id === cardId ? res.data : c)));
    if (selectedCard?._id === cardId) {
      setSelectedCard(res.data);
    }
  };

  const handleMoveCard = async (cardId, targetListId, newPosition) => {
    if (!canEditCards) return;

    const previousCards = cards;
    // Optimistic UI reorder
    setCards((prev) => {
      const moving = prev.find((c) => c._id === cardId);
      if (!moving) return prev;
      const withoutMoving = prev.filter((c) => c._id !== cardId);
      const targetGroup = withoutMoving
        .filter((c) => String(c.list) === String(targetListId))
        .sort((a, b) => a.position - b.position);

      const bounded = Math.max(0, Math.min(newPosition, targetGroup.length));
      targetGroup.splice(bounded, 0, { ...moving, list: targetListId });
      const reindexedTarget = targetGroup.map((c, idx) => ({ ...c, position: idx }));
      const otherCards = withoutMoving.filter(
        (c) => String(c.list) !== String(targetListId)
      );
      return [...otherCards, ...reindexedTarget];
    });

    try {
      const res = await apiRequest(`/api/boards/${boardId}/cards/${cardId}/move`, {
        method: 'PATCH',
        body: { targetListId, newPosition },
      });
      setCards(res.data);
      if (selectedCard?._id === cardId) {
        const refreshed = res.data.find((c) => c._id === cardId);
        if (refreshed) setSelectedCard(refreshed);
      }
    } catch (err) {
      setCards(previousCards);
      setError(err.message);
    }
  };

  const handleAddComment = async (cardId, text) => {
    const res = await apiRequest(`/api/boards/${boardId}/cards/${cardId}/comments`, {
      method: 'POST',
      body: { text },
    });
    setCards((prev) => prev.map((c) => (c._id === cardId ? res.data : c)));
    setSelectedCard(res.data);
  };

  const handleDeleteCard = async (cardId) => {
    setError('');
    try {
      await apiRequest(`/api/boards/${boardId}/cards/${cardId}`, {
        method: 'DELETE',
      });
      setCards((prev) => prev.filter((c) => c._id !== cardId));
    } catch (err) {
      setError(err.message);
    }
  };

  /* ---------------- Team Mutations ---------------- */
  const handleInviteMember = async (payload) => {
    const res = await apiRequest(`/api/boards/${boardId}/members`, {
      method: 'POST',
      body: payload,
    });
    setBoard((prev) => ({ ...prev, members: res.data.members }));
  };

  const handleRemoveMember = async (userId) => {
    const res = await apiRequest(`/api/boards/${boardId}/members/${userId}`, {
      method: 'DELETE',
    });
    setBoard((prev) => ({ ...prev, members: res.data.members }));
  };

  /* ---------------- Drag & Drop Handlers ---------------- */
  const onCardDragStart = (event, cardId) => {
    if (!canEditCards) return;
    event.stopPropagation();
    setDragState({ type: 'card', id: cardId });
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `card:${cardId}`);
  };

  const onListDragStart = (event, listId) => {
    if (!canManageLists) return;
    setDragState({ type: 'list', id: listId });
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `list:${listId}`);
  };

  const onColumnDragOver = (event, listId) => {
    if (!dragState) return;
    event.preventDefault();
    if (dropListId !== listId) {
      setDropListId(listId);
    }
  };

  const onDropOnCard = async (event, targetListId, targetIndex) => {
    event.preventDefault();
    event.stopPropagation();
    setDropListId(null);

    if (dragState?.type === 'card' && canEditCards) {
      const cardId = dragState.id;
      setDragState(null);
      await handleMoveCard(cardId, targetListId, targetIndex);
    }
  };

  const onDropOnColumn = async (event, targetListId) => {
    event.preventDefault();
    setDropListId(null);

    if (!dragState) return;

    if (dragState.type === 'card' && canEditCards) {
      const cardId = dragState.id;
      setDragState(null);
      const countInTarget = cards.filter(
        (c) => String(c.list) === String(targetListId) && c._id !== cardId
      ).length;
      await handleMoveCard(cardId, targetListId, countInTarget);
      return;
    }

    if (dragState.type === 'list' && canManageLists) {
      const draggedListId = dragState.id;
      setDragState(null);
      if (draggedListId === targetListId) return;

      const reordered = [...lists];
      const fromIdx = reordered.findIndex((l) => l._id === draggedListId);
      const toIdx = reordered.findIndex((l) => l._id === targetListId);
      if (fromIdx < 0 || toIdx < 0) return;

      const [moved] = reordered.splice(fromIdx, 1);
      reordered.splice(toIdx, 0, moved);
      setLists(reordered);

      try {
        await apiRequest(`/api/boards/${boardId}/lists/reorder`, {
          method: 'PATCH',
          body: { orderedListIds: reordered.map((l) => l._id) },
        });
      } catch (err) {
        setError(err.message);
        loadBoard();
      }
    }
  };

  if (loading) {
    return (
      <div className="center-page">
        <p className="muted-copy">Loading Kanban board...</p>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="panel empty-box">
        <p className="alert-error">{error || 'Board could not be loaded.'}</p>
        <Link to="/boards" className="btn btn-primary btn-sm">
          Back to Boards
        </Link>
      </div>
    );
  }

  return (
    <div className="board-workspace">
      {/* Top Board Bar */}
      <section className="panel board-topbar">
        <div className="board-topbar__left">
          <Link to="/boards" className="btn btn-outline btn-sm">
            &larr; Boards
          </Link>
          <div>
            <div className="board-title-row">
              <h1 className="board-heading">{board.title}</h1>
              <span className={`role-badge role-${role}`}>{role}</span>
            </div>
            {board.description && (
              <p className="muted-copy">{board.description}</p>
            )}
          </div>
        </div>

        <div className="board-topbar__controls">
          <input
            type="search"
            className="input search-compact"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter cards..."
            aria-label="Filter cards"
          />

          <select
            className="input select-compact"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setTeamOpen(true)}
          >
            Team ({(board.members || []).length})
          </button>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              loadBoard();
              setActivityOpen(true);
            }}
          >
            Activity
          </button>
        </div>
      </section>

      {role === 'viewer' && (
        <div className="readonly-banner">
          Read-only mode: As a <strong>Viewer</strong>, you can inspect cards,
          checklists, and comments, but editing or dragging is restricted.
        </div>
      )}

      {error && <p className="alert-error">{error}</p>}

      {/* Horizontal Scrollable Kanban Columns */}
      <section className="kanban-track" aria-label="Kanban Lists">
        {lists.map((list) => {
          const listCards = visibleCards
            .filter((c) => String(c.list) === String(list._id))
            .sort((a, b) => a.position - b.position);

          const isDropTarget = dropListId === list._id;

          return (
            <div
              key={list._id}
              className={`kanban-column ${isDropTarget ? 'is-drop-target' : ''}`}
              onDragOver={(e) => onColumnDragOver(e, list._id)}
              onDragLeave={() => {
                if (dropListId === list._id) setDropListId(null);
              }}
              onDrop={(e) => onDropOnColumn(e, list._id)}
            >
              <div
                className="kanban-column__header"
                draggable={canManageLists}
                onDragStart={(e) => onListDragStart(e, list._id)}
                title={canManageLists ? 'Drag to reorder list' : undefined}
              >
                {renamingListId === list._id ? (
                  <div className="rename-wrap">
                    <input
                      type="text"
                      className="input input-xs"
                      value={renameListValue}
                      onChange={(e) => setRenameListValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameList(list._id);
                        if (e.key === 'Escape') setRenamingListId(null);
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      onClick={() => handleRenameList(list._id)}
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="col-title-group">
                      <h2 className="col-title">{list.title}</h2>
                      <span className="col-badge">{listCards.length}</span>
                    </div>

                    {canManageLists && (
                      <div className="col-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Rename list"
                          onClick={() => {
                            setRenamingListId(list._id);
                            setRenameListValue(list.title);
                          }}
                        >
                          &#9998;
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          title="Delete list"
                          onClick={() => handleDeleteList(list._id)}
                        >
                          &times;
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="kanban-cards">
                {listCards.map((card, idx) => {
                  const totalChecks = (card.checklist || []).length;
                  const doneChecks = (card.checklist || []).filter(
                    (item) => item.completed
                  ).length;

                  return (
                    <article
                      key={card._id}
                      className={`task-card ${
                        dragState?.type === 'card' && dragState.id === card._id
                          ? 'is-dragging'
                          : ''
                      }`}
                      draggable={canEditCards}
                      onDragStart={(e) => onCardDragStart(e, card._id)}
                      onDragEnd={() => {
                        setDragState(null);
                        setDropListId(null);
                      }}
                      onDragOver={(e) => {
                        if (dragState?.type === 'card') e.preventDefault();
                      }}
                      onDrop={(e) => onDropOnCard(e, list._id, idx)}
                      onClick={() => setSelectedCard(card)}
                    >
                      <div className="card-badges">
                        <span className={`badge priority-${card.priority}`}>
                          {card.priority}
                        </span>
                        {(card.labels || []).map((label) => (
                          <span key={label} className="badge label-pill">
                            {label}
                          </span>
                        ))}
                      </div>

                      <h3 className="card-title">{card.title}</h3>

                      <div className="card-footer">
                        <div className="card-meta">
                          {totalChecks > 0 && (
                            <span>
                              &#9745; {doneChecks}/{totalChecks}
                            </span>
                          )}
                          {(card.comments || []).length > 0 && (
                            <span>&#128172; {card.comments.length}</span>
                          )}
                          {card.dueDate && (
                            <span>
                              {new Date(card.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        {card.assignee?.name && (
                          <span className="assignee-chip" title={card.assignee.name}>
                            {card.assignee.name
                              .split(' ')
                              .map((part) => part[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {canEditCards && (
                <div className="kanban-column__footer">
                  {addingCardListId === list._id ? (
                    <form
                      className="quick-card-form"
                      onSubmit={(e) => handleQuickAddCard(e, list._id)}
                    >
                      <input
                        type="text"
                        className="input"
                        value={newCardTitle}
                        onChange={(e) => setNewCardTitle(e.target.value)}
                        placeholder="Enter card title..."
                        autoFocus
                      />
                      <div className="quick-actions">
                        <button type="submit" className="btn btn-primary btn-sm">
                          Add Card
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setAddingCardListId(null);
                            setNewCardTitle('');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="add-card-trigger"
                      onClick={() => {
                        setAddingCardListId(list._id);
                        setNewCardTitle('');
                      }}
                    >
                      + Add Task Card
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Add New List Column */}
        {canManageLists && (
          <form className="kanban-column add-list-col" onSubmit={handleAddList}>
            <h2 className="col-title">+ Add List</h2>
            <input
              type="text"
              className="input"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="e.g., QA Testing"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Create List
            </button>
          </form>
        )}
      </section>

      {selectedCard && (
        <CardModal
          card={selectedCard}
          lists={lists}
          members={board.members || []}
          canEdit={canEditCards}
          onSave={handleUpdateCard}
          onMove={handleMoveCard}
          onAddComment={handleAddComment}
          onDelete={handleDeleteCard}
          onClose={() => setSelectedCard(null)}
        />
      )}

      {teamOpen && (
        <TeamModal
          board={board}
          currentUserRole={role}
          onInviteMember={handleInviteMember}
          onRemoveMember={handleRemoveMember}
          onClose={() => setTeamOpen(false)}
        />
      )}

      {activityOpen && (
        <ActivityDrawer
          activities={activities}
          onClose={() => setActivityOpen(false)}
        />
      )}
    </div>
  );
}
