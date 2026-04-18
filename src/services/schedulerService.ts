/**
 * Scheduler Service
 * Runs daily to auto-create monthly payment requests for active members.
 * Uses Node's built-in setInterval — no extra packages needed.
 */
import prisma from '../lib/prisma';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const CYCLE_DAYS = 30; // send a new request every 30 days

export async function checkAndCreateMonthlyRequests(): Promise<void> {
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - CYCLE_DAYS);

    // All active memberships that are at least 30 days old
    const memberships = await prisma.membership.findMany({
      where: {
        status: 'ACTIVE',
        joinDate: { lte: cutoff },
      },
      include: {
        gym: { select: { id: true, name: true, feeAmount: true, feeCurrency: true, ownerId: true } },
        user: { select: { id: true, name: true } },
      },
    });

    let created = 0;

    for (const ms of memberships) {
      if (!ms.gym.feeAmount) continue; // skip gyms with no fee set

      // Check if there's already a request for this member in the last 30 days
      const recent = await prisma.paymentRequest.findFirst({
        where: {
          memberId: ms.userId,
          gymId: ms.gymId,
          createdAt: { gte: cutoff },
        },
      });

      if (recent) continue; // already sent recently

      // Create auto payment request
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7); // due in 7 days

      await prisma.paymentRequest.create({
        data: {
          amount: ms.gym.feeAmount,
          currency: ms.gym.feeCurrency,
          dueDate,
          notes: `Monthly membership fee – auto generated`,
          gymId: ms.gymId,
          memberId: ms.userId,
        },
      });

      created++;
    }

    if (created > 0) {
      console.log(`[Scheduler] Auto-created ${created} monthly payment request(s)`);
    }
  } catch (err) {
    console.error('[Scheduler] Error in checkAndCreateMonthlyRequests:', err);
  }
}

export function startScheduler(): void {
  // Run once on server startup (catches anything missed during downtime)
  void checkAndCreateMonthlyRequests();

  // Then run every 24 hours
  setInterval(() => {
    void checkAndCreateMonthlyRequests();
  }, MS_PER_DAY);

  console.log('[Scheduler] Monthly billing scheduler started');
}
