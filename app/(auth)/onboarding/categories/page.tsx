import { Suspense } from 'react'
import { CategoryPickerView } from '@/src/features/onboarding/components/category-picker-view'

export default function OnboardingCategoriesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-400">Đang tải...</div>}>
      <CategoryPickerView />
    </Suspense>
  )
}
