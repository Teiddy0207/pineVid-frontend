import { ViewerProfile } from '@/src/features/profile/components/viewer-profile'
import { RequireAuth } from '@/src/components/common/require-auth'

export default function ProfilePage() {
  return (
    <RequireAuth>
      <ViewerProfile />
    </RequireAuth>
  )
}
