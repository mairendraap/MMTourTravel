import { denyUnlessAdmin } from '@/lib/admin-auth';
import { inTurn } from '@/lib/in-turn';
import { createDashboardOrder } from '@/lib/orders/dashboard-order';

/** Dashboard: pesanan baru dari kasir, atau perubahan pesanan lama. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  return inTurn('orders', () => createDashboardOrder(request));
}
