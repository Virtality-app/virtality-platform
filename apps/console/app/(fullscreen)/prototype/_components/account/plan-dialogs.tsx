// PROTOTYPE: throwaway. Changes to what you pay keep their confirm dialogs.
import { IntervalCancelConfirmDialog } from '@/app/(app)/user/[id]/profile/_components/interval-cancel-confirm-dialog'
import { IntervalUpgradeConfirmDialog } from '@/app/(app)/user/[id]/profile/_components/interval-upgrade-confirm-dialog'
import { RemovePromoConfirmDialog } from '@/app/(app)/user/[id]/profile/_components/remove-promo-confirm-dialog'
import type { Billing } from './plan-section'

const PlanDialogs = ({ billing }: { billing: Billing }) => (
  <>
    <RemovePromoConfirmDialog
      open={billing.removeOpen}
      onOpenChange={billing.setRemoveOpen}
      promotionCode={billing.appliedPromoCode}
      confirming={billing.removePending}
      onConfirm={() => void billing.handleRemoveConfirm()}
    />
    {billing.upgradeConfirmCopy ? (
      <IntervalUpgradeConfirmDialog
        open={billing.upgradeConfirmOpen}
        onOpenChange={billing.setUpgradeConfirmOpen}
        {...billing.upgradeConfirmCopy}
        confirming={billing.upgradeConfirming}
        onConfirm={() => void billing.handleUpgradeConfirm()}
      />
    ) : null}
    {billing.cancelConfirmCopy ? (
      <IntervalCancelConfirmDialog
        open={billing.cancelConfirmOpen}
        onOpenChange={billing.setCancelConfirmOpen}
        {...billing.cancelConfirmCopy}
        confirming={billing.cancelConfirming}
        onConfirm={() => void billing.handleCancelConfirm()}
      />
    ) : null}
  </>
)

export default PlanDialogs
