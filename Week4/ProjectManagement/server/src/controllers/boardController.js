import mongoose from 'mongoose';
import { Activity } from '../models/Activity.js';
import { Board, BOARD_ROLES } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { List } from '../models/List.js';
import { User } from '../models/User.js';
import { createHttpError, resolveBoardRole } from '../middleware/rbacMiddleware.js';
import { logBoardActivity } from '../utils/activityLogger.js';

const DEFAULT_LISTS = ['Backlog', 'In Progress', 'In Review', 'Done'];

/**
 * GET /api/boards
 * List boards visible to the user (all boards if workspace admin, otherwise member/owner).
 */
export async function getBoards(req, res, next) {
  try {
    const query =
      req.user.role === 'admin'
        ? {}
        : {
            $or: [
              { owner: req.user._id },
              { 'members.user': req.user._id },
            ],
          };

    const boards = await Board.find(query)
      .populate('owner', 'name email role')
      .populate('members.user', 'name email role')
      .sort({ updatedAt: -1 });

    const enriched = await Promise.all(
      boards.map(async (board) => {
        const [listCount, cardCount] = await Promise.all([
          List.countDocuments({ board: board._id }),
          Card.countDocuments({ board: board._id }),
        ]);

        return {
          ...board.toJSON(),
          currentUserRole: resolveBoardRole(board, req.user),
          listCount,
          cardCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/boards/:id
 * Fetch board details, ordered lists, ordered cards, and recent activity.
 */
export async function getBoardDetail(req, res, next) {
  try {
    const board = await Board.findById(req.board._id)
      .populate('owner', 'name email role')
      .populate('members.user', 'name email role');

    const [lists, cards, activities] = await Promise.all([
      List.find({ board: board._id }).sort({ position: 1, createdAt: 1 }),
      Card.find({ board: board._id })
        .populate('assignee', 'name email role')
        .sort({ position: 1, createdAt: 1 }),
      Activity.find({ board: board._id }).sort({ createdAt: -1 }).limit(30),
    ]);

    res.status(200).json({
      success: true,
      data: {
        board: {
          ...board.toJSON(),
          currentUserRole: req.boardRole,
        },
        lists,
        cards,
        activities,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/boards
 * Create a new board and optionally seed default Kanban lists & sample cards.
 */
export async function createBoard(req, res, next) {
  try {
    const { title, description, accentColor, seedStarter } = req.body ?? {};
    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'Board title is required');
    }

    const board = await Board.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      accentColor: accentColor || '#6366f1',
      owner: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }],
    });

    const createdLists = await Promise.all(
      DEFAULT_LISTS.map((name, index) =>
        List.create({
          board: board._id,
          title: name,
          position: index,
        })
      )
    );

    if (seedStarter) {
      await Card.create([
        {
          board: board._id,
          list: createdLists[0]._id,
          title: 'Define sprint scope & user roles',
          description: 'Review RBAC permissions across Admin, Manager, Member, and Viewer.',
          priority: 'high',
          labels: ['Planning', 'RBAC'],
          position: 0,
          assignee: req.user._id,
          checklist: [
            { text: 'Invite team members', completed: true },
            { text: 'Assign board roles', completed: false },
          ],
          createdBy: req.user._id,
        },
        {
          board: board._id,
          list: createdLists[1]._id,
          title: 'Drag and drop cards across columns',
          description: 'Reorder cards within a list or move them across workflow stages.',
          priority: 'medium',
          labels: ['Frontend', 'UX'],
          position: 0,
          assignee: req.user._id,
          createdBy: req.user._id,
        },
      ]);
    }

    await logBoardActivity(board._id, req.user, `created board "${board.title}"`);

    const populated = await Board.findById(board._id)
      .populate('owner', 'name email role')
      .populate('members.user', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Board created successfully',
      data: {
        ...populated.toJSON(),
        currentUserRole: 'admin',
        listCount: createdLists.length,
        cardCount: seedStarter ? 2 : 0,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/boards/:id (Requires manager+)
 */
export async function updateBoard(req, res, next) {
  try {
    const { title, description, accentColor } = req.body ?? {};
    if (title !== undefined) {
      if (!String(title).trim()) {
        throw createHttpError(400, 'Board title cannot be empty');
      }
      req.board.title = String(title).trim();
    }
    if (description !== undefined) {
      req.board.description = String(description).trim();
    }
    if (accentColor !== undefined) {
      req.board.accentColor = String(accentColor).trim();
    }

    await req.board.save();
    await logBoardActivity(req.board._id, req.user, `updated board details`);

    res.status(200).json({
      success: true,
      message: 'Board updated successfully',
      data: req.board,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/boards/:id (Requires admin)
 */
export async function deleteBoard(req, res, next) {
  try {
    const boardId = req.board._id;
    await Promise.all([
      Card.deleteMany({ board: boardId }),
      List.deleteMany({ board: boardId }),
      Activity.deleteMany({ board: boardId }),
      Board.findByIdAndDelete(boardId),
    ]);

    res.status(200).json({
      success: true,
      message: 'Board and all its lists/cards deleted',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/boards/:id/members (Requires manager+)
 */
export async function addOrUpdateBoardMember(req, res, next) {
  try {
    const { email, role } = req.body ?? {};
    if (!email || !String(email).trim()) {
      throw createHttpError(400, 'Member email is required');
    }

    const targetRole = role && BOARD_ROLES.includes(role) ? role : 'member';
    if (targetRole === 'admin' && req.boardRole !== 'admin') {
      throw createHttpError(403, 'Only board admins can assign the admin role');
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) {
      throw createHttpError(404, 'No registered user found with that email');
    }

    const existingIndex = req.board.members.findIndex(
      (m) => String(m.user) === String(user._id)
    );

    if (existingIndex >= 0) {
      req.board.members[existingIndex].role = targetRole;
    } else {
      req.board.members.push({ user: user._id, role: targetRole });
    }

    await req.board.save();
    await logBoardActivity(
      req.board._id,
      req.user,
      `set ${user.name}'s board role to ${targetRole}`
    );

    const updated = await Board.findById(req.board._id)
      .populate('owner', 'name email role')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: `${user.name} updated as ${targetRole}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/boards/:id/members/:userId (Requires admin)
 */
export async function removeBoardMember(req, res, next) {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      throw createHttpError(400, 'Invalid user ID');
    }

    if (String(req.board.owner) === String(userId)) {
      throw createHttpError(400, 'Cannot remove the board owner');
    }

    req.board.members = req.board.members.filter(
      (m) => String(m.user) !== String(userId)
    );
    await req.board.save();
    await logBoardActivity(req.board._id, req.user, `removed a member from the board`);

    const updated = await Board.findById(req.board._id)
      .populate('owner', 'name email role')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Member removed from board',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
