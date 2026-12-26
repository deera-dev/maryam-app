import { messages } from './messages'

const byCode: Record<string, string> = {
  page_missing: messages.error.pageMissing,
  invalid_credentials: messages.error.wrongCredentials,
  too_many_attempts: messages.error.tooManyAttempts,
  over_request_rate_limit: messages.error.tooManyAttempts,
  too_many_sign_ups: messages.error.tooManySignUps,
  too_many_password_requests: messages.error.tooManyPasswordRequests,
  password_request_ended: messages.error.passwordRequestEnded,
  weak_password: messages.error.weakPassword,
  session_not_found: messages.error.sessionEnded,
  session_expired: messages.error.sessionEnded,
  not_allowed: messages.error.notAllowed,
  '42501': messages.error.notAllowed,
  SF001: messages.error.staffNeedsRole,
  SF002: messages.error.staffAlreadyChanged,
  SF003: messages.error.ownAccess,
  PW001: messages.passwordRequest.wrongCode,
  PW002: messages.error.passwordRequestAnswered,
  FB001: messages.error.fabricUnitKept,
  FB002: messages.fabric.checkColors,
  FB003: messages.error.fabricUnitChanged,
  FB004: messages.receiveFabric.twoPrices,
  SP001: messages.error.supplyUnitKept,
  SP002: messages.error.notEnoughSupply,
  SP003: messages.supplyUsage.checkDate,
  SP004: messages.error.usageAlreadyVoided,
  PC001: messages.purchase.checkDate,
  PC002: messages.error.purchaseAlreadyVoided,
  PC003: messages.void.checkReason,
  PC004: messages.error.purchaseUsed,
  PP001: messages.debt.checkDebts,
  PP002: messages.error.debtChanged,
  PP003: messages.error.debtPaid,
  CT001: messages.error.initialsKept,
  CT002: messages.cutting.checkDate,
  CT003: messages.error.notEnoughFabric,
  CT004: messages.error.missingPieces,
  CT005: messages.error.cuttingAlreadyVoided,
  CT006: messages.error.cutAfterSewing,
  CT007: messages.error.cardsHoldMore,
  CT008: messages.error.colorInStock,
  WO001: messages.error.orderVoided,
  WO002: messages.error.orderCut,
  WO003: messages.workOrder.checkSizes,
  WO004: messages.error.numberOrdered,
  WO005: messages.error.orderDiffers,
  PD001: messages.product.photoNotStored,
  PD002: messages.product.nothingToCopy,
  unreadable_photo: messages.product.photoUnreadable,
  ST001: messages.error.notEnoughStock,
  ST002: messages.error.goodsLeft,
  ST003: messages.error.unknownItem,
  ST004: messages.error.modelInStock,
  ST005: messages.openingStock.checkPieces,
  ST006: messages.error.locationInStock,
  ST007: messages.error.noStockLocation,
  ST008: messages.error.openingAlreadyVoided,
  SC001: messages.error.countClosed,
  SC002: messages.error.goodsNotCounted,
  SC003: messages.stockDifference.checkReason,
  SC004: messages.error.nothingCounted,
  DN001: messages.delivery.checkPlaces,
  DN002: messages.error.deliveryClosed,
  DN003: messages.delivery.checkReceived,
  DN004: messages.error.differenceSettled,
  OR001: messages.error.orderMovedOn,
  OR002: messages.error.unevenSet,
  OR003: messages.error.noPriceYet,
  OR004: messages.error.discountTooBig,
  OR005: messages.error.orderPriceChanged,
  OR006: messages.order.checkAmount,
  OR007: messages.error.paidMoreThanCost,
  OR008: messages.error.locationHasOrders,
  WG001: messages.wageRate.checkDay,
  WG002: messages.wageRate.alreadyUsed,
  KJ001: messages.error.cutHasCards,
  KJ002: messages.error.noWageRate,
  KJ003: messages.error.cannotSew,
  KJ004: messages.issueCards.checkDay,
  KJ005: messages.issueCards.tooMany,
  KJ006: messages.error.notEnoughCut,
  KJ007: messages.error.cardVoided,
  KJ008: messages.error.cardNeedsSewer,
  KJ009: messages.error.cardHandedIn,
  KJ010: messages.error.checkHandInDay,
  KJ011: messages.error.cardComplete,
  KJ012: messages.error.cardStillOut,
  KJ013: messages.error.cardInspected,
  KJ014: messages.error.cardOnSlip,
  KJ015: messages.sewingCard.checkCount,
  WP001: messages.error.onSlip,
  WP002: messages.error.dayToCome,
  WP003: messages.error.overOwed,
  WP004: messages.payroll.checkAccount,
  WP005: messages.error.alreadyVoided,
  WP006: messages.error.advanceRepaid,
  WP007: messages.error.notPayday,
  WP008: messages.error.overWage,
  WP009: messages.error.wagesChanged,
  WP010: messages.error.nothingToPay,
  WP011: messages.error.alreadyPaid,
  WP012: messages.error.notPaidYet,
  SL001: messages.error.notSalaryMonth,
  SL002: messages.error.overSalary,
  SL003: messages.salary.overDeducted,
  SL004: messages.error.oneBase,
  SL005: messages.error.salariesChanged,
  IN001: messages.inspection.checkDay,
  IN002: messages.inspection.checkPieces,
  IN003: messages.inspection.checkPieces,
  IN004: messages.error.inspectionVoided,
  IN005: messages.error.laterInspection,
  no_bluetooth: messages.error.noBluetooth,
  not_a_label_printer: messages.error.notALabelPrinter,
  label_printer_away: messages.error.labelPrinterAway,
  qz_away: messages.error.qzAway,
  CE001: messages.error.categoryNotChoosable,
  CE002: messages.cashTransfer.check,
  CE003: messages.error.openingExists,
  CE004: messages.openingBalance.empty,
  IN006: messages.error.inspectionInFinishing,
  FN001: messages.error.tooManyFinished,
  FN002: messages.error.notEnoughAtFinishing,
  FN003: messages.error.noFinishingRate,
  FN004: messages.error.cannotFinish,
  FN005: messages.error.checkFinishingDay,
  FN006: messages.error.fewerOnCard,
  FN007: messages.error.onSlip,
  FN008: messages.error.alreadyVoided,
  FN009: messages.error.repairReturned,
  FN010: messages.error.batchReceived,
  DR001: messages.error.draftTaken,
  DR002: messages.error.draftGone,
}

const connectionErrors = ['AuthRetryableFetchError', 'FunctionsFetchError']

function readField(error: unknown, field: 'code' | 'name' | 'message') {
  if (typeof error !== 'object' || error === null || !(field in error)) return ''
  return String((error as Record<string, unknown>)[field])
}

export function readErrorCode(error: unknown) {
  return readField(error, 'code')
}

export function isConnectionError(error: unknown) {
  return (
    connectionErrors.includes(readField(error, 'name')) ||
    /failed to fetch|load failed|networkerror/i.test(readField(error, 'message'))
  )
}

export function describeError(error: unknown): string {
  const known = byCode[readErrorCode(error)]
  if (known) return known
  return isConnectionError(error) ? messages.error.offline : messages.error.generic
}

export function isExpectedError(error: unknown) {
  return describeError(error) !== messages.error.generic
}
