/** Admin: only the supported tabs, inside the design's page shell. */
import { Suspense } from 'react';
import { AdminTabs } from '@/components/admin/AdminTabs';

export default function AdminPage() {
  return (
    <div className="page scroll">
      <div className="wrap wide">
        <h1>Admin</h1>
        <Suspense>
          <AdminTabs />
        </Suspense>
      </div>
    </div>
  );
}
