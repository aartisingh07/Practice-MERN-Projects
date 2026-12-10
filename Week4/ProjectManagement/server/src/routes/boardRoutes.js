import { Router } from 'express';
import {
  addOrUpdateBoardMember,
  createBoard,
  deleteBoard,
  getBoardDetail,
  getBoards,
  removeBoardMember,
  updateBoard,
} from '../controllers/boardController.js';
import {
  createList,
  deleteList,
  reorderLists,
  updateList,
} from '../controllers/listController.js';
import {
  addCardComment,
  createCard,
  deleteCard,
  moveCard,
  updateCard,
} from '../controllers/cardController.js';
import {
  protect,
  requireBoardRole,
  requireWorkspaceRole,
} from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(protect);

// Boards
router.get('/', getBoards);
router.post('/', requireWorkspaceRole('admin', 'manager', 'member'), createBoard);
router.get('/:id', requireBoardRole('viewer'), getBoardDetail);
router.put('/:id', requireBoardRole('manager'), updateBoard);
router.delete('/:id', requireBoardRole('admin'), deleteBoard);

// Board Members & RBAC
router.post('/:id/members', requireBoardRole('manager'), addOrUpdateBoardMember);
router.delete('/:id/members/:userId', requireBoardRole('admin'), removeBoardMember);

// Lists
router.post('/:boardId/lists', requireBoardRole('manager'), createList);
router.patch('/:boardId/lists/reorder', requireBoardRole('manager'), reorderLists);
router.put('/:boardId/lists/:listId', requireBoardRole('manager'), updateList);
router.delete('/:boardId/lists/:listId', requireBoardRole('manager'), deleteList);

// Cards & Drag-and-Drop Moves
router.post('/:boardId/cards', requireBoardRole('member'), createCard);
router.put('/:boardId/cards/:cardId', requireBoardRole('member'), updateCard);
router.patch('/:boardId/cards/:cardId/move', requireBoardRole('member'), moveCard);
router.post('/:boardId/cards/:cardId/comments', requireBoardRole('member'), addCardComment);
router.delete('/:boardId/cards/:cardId', requireBoardRole('member'), deleteCard);

export default router;
