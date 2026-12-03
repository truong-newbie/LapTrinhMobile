import { dbExecute, dbQueryAll, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { generateId, nowIso, safeJsonParse } from '@/db/utils';
import type {
  EndRoleplaySessionRequest,
  EndRoleplaySessionResponse,
  RoleplayDifficulty,
  RoleplayMessage,
  RoleplayMessageSender,
  RoleplayScenario,
  RoleplayScenariosResponse,
  RoleplaySession,
  RoleplaySessionStatus,
  SendRoleplayMessageRequest,
  SendRoleplayMessageResponse,
  StartRoleplaySessionRequest,
} from '@/types';

interface ScenarioRow {
  id: string;
  title: string;
  description: string;
  difficulty: RoleplayDifficulty;
  ai_persona: string;
  suggested_opener: string | null;
  estimated_turns: number;
  tags_json: string;
  created_at: string;
}

interface MessageRow {
  id: string;
  sender: RoleplayMessageSender;
  text: string;
  correction: string | null;
  created_at: string;
}

function buildOfflineReply(userText: string, aiPersona: string): {
  reply: string;
  correction?: string;
} {
  const trimmed = userText.trim();
  const endsWithPunctuation = /[.!?]$/.test(trimmed);
  const startsUpper = /^[A-Z]/.test(trimmed);
  const tips: string[] = [];
  if (!startsUpper) {
    tips.push('Nên viết hoa chữ cái đầu câu.');
  }
  if (!endsWithPunctuation) {
    tips.push('Nhớ thêm dấu chấm hoặc dấu chấm hỏi ở cuối câu.');
  }

  const lower = trimmed.toLowerCase();
  let reply = `That sounds great! (${aiPersona}) Could you tell me a little more about what you prefer?`;
  if (lower.includes('coffee') || lower.includes('latte') || lower.includes('drink')) {
    reply =
      'Sure thing! Would you like that hot or iced, and what size would you prefer?';
  } else if (lower.includes('interview') || lower.includes('react') || lower.includes('sqlite')) {
    reply =
      'Nice experience! How did you structure your local SQLite layer to keep the app fast?';
  } else if (lower.includes('passport') || lower.includes('flight') || lower.includes('bag')) {
    reply =
      'Thank you! Would you prefer a window seat or an aisle seat for your flight?';
  } else if (lower.includes('thank')) {
    reply = "You're very welcome! Is there anything else I can help you with today?";
  }

  return {
    reply,
    correction: tips.length > 0 ? tips.join(' ') : undefined,
  };
}

export const roleplayApi = {
  async listScenarios(params?: {
    page?: number;
    size?: number;
    tag?: string;
  }): Promise<RoleplayScenariosResponse> {
    const page = params?.page ?? 0;
    const size = params?.size ?? 20;
    const rows = await dbQueryAll<ScenarioRow & Record<string, string | number | null>>(
      'SELECT * FROM roleplay_scenarios ORDER BY created_at DESC',
    );

    const mapped: RoleplayScenario[] = rows
      .map(r => ({
        id: r.id,
        title: r.title,
        description: r.description,
        difficulty: r.difficulty,
        aiPersona: r.ai_persona,
        suggestedOpener: r.suggested_opener ?? undefined,
        estimatedTurns: Number(r.estimated_turns ?? 5),
        tags: safeJsonParse<string[]>(r.tags_json, []),
        createdAt: r.created_at,
      }))
      .filter(s => (!params?.tag ? true : s.tags.includes(params.tag)));

    const totalItems = mapped.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / size));
    return {
      items: mapped.slice(page * size, (page + 1) * size),
      page,
      size,
      totalItems,
      totalPages,
    };
  },

  async startSession(req: StartRoleplaySessionRequest): Promise<RoleplaySession> {
    const userId = await requireCurrentUserId();
    const scenario = await dbQueryOne<ScenarioRow & Record<string, string | number | null>>(
      'SELECT * FROM roleplay_scenarios WHERE id = ?',
      [req.scenarioId],
    );
    if (!scenario) {
      throw createApiError('Không tìm thấy kịch bản hội thoại', 'SCENARIO_NOT_FOUND');
    }

    const sessionId = generateId();
    const now = nowIso();
    await dbExecute(
      `INSERT INTO roleplay_sessions
        (id, user_id, scenario_id, status, started_at, last_activity_at)
       VALUES (?, ?, ?, 'IN_PROGRESS', ?, ?)`,
      [sessionId, userId, req.scenarioId, now, now],
    );

    const greetingText =
      req.initialMessage?.trim() ||
      `Hello! I am ${scenario.ai_persona}. ${scenario.suggested_opener ? `You can start with: "${scenario.suggested_opener}"` : 'How can I help you today?'}`;

    await dbExecute(
      `INSERT INTO roleplay_messages (id, session_id, sender, text, correction, created_at)
       VALUES (?, ?, 'AI', ?, NULL, ?)`,
      [generateId(), sessionId, greetingText, now],
    );

    return this.getSession(sessionId);
  },

  async getSession(id: string): Promise<RoleplaySession> {
    const s = await dbQueryOne<{
      id: string;
      scenario_id: string;
      status: RoleplaySessionStatus;
      started_at: string;
      last_activity_at: string;
    }>('SELECT * FROM roleplay_sessions WHERE id = ?', [id]);
    if (!s) {
      throw createApiError('Không tìm thấy phiên hội thoại', 'ROLEPLAY_SESSION_NOT_FOUND');
    }

    const msgRows = await dbQueryAll<MessageRow & Record<string, string | null>>(
      'SELECT * FROM roleplay_messages WHERE session_id = ? ORDER BY created_at ASC',
      [id],
    );

    const messages: RoleplayMessage[] = msgRows.map(m => ({
      id: m.id,
      sender: m.sender,
      text: m.text,
      correction: m.correction ?? undefined,
      createdAt: m.created_at,
    }));

    return {
      id: s.id,
      scenarioId: s.scenario_id,
      status: s.status,
      messages,
      startedAt: s.started_at,
      lastActivityAt: s.last_activity_at,
    };
  },

  async sendMessage(
    req: SendRoleplayMessageRequest,
  ): Promise<SendRoleplayMessageResponse> {
    const session = await this.getSession(req.sessionId);
    const scenario = await dbQueryOne<{ ai_persona: string }>(
      'SELECT ai_persona FROM roleplay_scenarios WHERE id = ?',
      [session.scenarioId],
    );

    const userMsgId = generateId();
    const userTime = nowIso();
    await dbExecute(
      `INSERT INTO roleplay_messages (id, session_id, sender, text, correction, created_at)
       VALUES (?, ?, 'USER', ?, NULL, ?)`,
      [userMsgId, req.sessionId, req.text, userTime],
    );

    const { reply, correction } = buildOfflineReply(
      req.text,
      scenario?.ai_persona ?? 'English tutor',
    );
    const aiMsgId = generateId();
    const aiTime = new Date(Date.now() + 10).toISOString();

    await dbExecute(
      `INSERT INTO roleplay_messages (id, session_id, sender, text, correction, created_at)
       VALUES (?, ?, 'AI', ?, ?, ?)`,
      [aiMsgId, req.sessionId, reply, correction ?? null, aiTime],
    );

    await dbExecute(
      'UPDATE roleplay_sessions SET last_activity_at = ? WHERE id = ?',
      [aiTime, req.sessionId],
    );

    return {
      userMessage: {
        id: userMsgId,
        sender: 'USER',
        text: req.text,
        createdAt: userTime,
      },
      aiMessage: {
        id: aiMsgId,
        sender: 'AI',
        text: reply,
        correction,
        createdAt: aiTime,
      },
    };
  },

  async endSession(
    req: EndRoleplaySessionRequest,
  ): Promise<EndRoleplaySessionResponse> {
    const session = await this.getSession(req.sessionId);
    await dbExecute(
      "UPDATE roleplay_sessions SET status = 'COMPLETED', last_activity_at = ? WHERE id = ?",
      [nowIso(), req.sessionId],
    );

    const userTurns = session.messages.filter(m => m.sender === 'USER').length;
    const durationSeconds = Math.max(
      1,
      Math.round(
        (Date.now() - new Date(session.startedAt).getTime()) / 1000,
      ),
    );

    return {
      sessionId: req.sessionId,
      status: 'COMPLETED',
      summary: {
        turns: userTurns,
        durationSeconds,
        proficiency: Math.min(0.95, 0.65 + userTurns * 0.05),
        feedback:
          userTurns > 0
            ? 'Bạn đã hoàn thành tốt cuộc hội thoại! Tiếp tục luyện phản xạ mỗi ngày nhé.'
            : 'Hãy thử gửi thêm câu hội thoại ở phiên tiếp theo nhé.',
      },
    };
  },
};
