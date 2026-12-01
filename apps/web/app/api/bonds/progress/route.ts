/**
 * Bond Progress API Route
 *
 * POST /api/bonds/progress - Update bond XP and progress
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase';
import { updateBondProgress, getXpReward } from '@/lib/database/services/bond-service';
import {
  successResponse,
  errorResponse,
  handleApiError,
  parseRequestBody,
} from '@/lib/api-utils';

/**
 * POST /api/bonds/progress
 *
 * Update bond progress and XP
 *
 * Body parameters:
 * - userId: User ID
 * - luminorId: Luminor ID
 * - xpGained: XP amount (optional, can use interactionType instead)
 * - interactionType: Type of interaction (message, creation, achievement, daily_streak)
 * - metadata: Additional interaction metadata
 */
export async function POST(request: NextRequest) {
  try {
    // Require authentication and derive userId from the session
    const { data: { session } } = await supabaseServer.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    // Parse request body
    const body = await parseRequestBody(request);
    if (!body) {
      return errorResponse('INVALID_INPUT', 'Invalid request body', 400);
    }

    // Validate input using Zod
    const progressSchema = z.object({
      userId: z.string().uuid().optional(),
      luminorId: z.string().uuid(),
      xpGained: z.never().optional(),
      interactionType: z.enum(['message', 'creation', 'achievement', 'daily_streak']).optional(),
      metadata: z.record(z.any()).optional(),
    });

    const validation = progressSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse(
        'VALIDATION_ERROR',
        'Invalid input',
        400,
        { errors: validation.error.errors }
      );
    }

    const { luminorId, interactionType, metadata } = validation.data;

    // Determine XP amount from server-side reward table only
    let xp: number;
    if (interactionType) {
      xp = getXpReward(interactionType);
    } else {
      return errorResponse(
        'INVALID_INPUT',
        'interactionType must be provided',
        400
      );
    }

    // Update bond progress
    const updatedBond = await updateBondProgress(supabaseServer, {
      userId,
      luminorId,
      xpGained: xp,
      interactionType,
      metadata,
    });
      interactionType,
      metadata,
    });

    if (!updatedBond) {
      return errorResponse('NOT_FOUND', 'Bond not found', 404);
    }

    const bondLevel = updatedBond.bondLevel ?? updatedBond.level ?? 1;
    return successResponse({
      bond: updatedBond,
      xpGained: xp,
      message: bondLevel > 1 ? `Bond level ${bondLevel}` : 'Progress updated',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
