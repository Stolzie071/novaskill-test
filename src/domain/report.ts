export const months = [
  { label: 'Июнь', warm: 92, hot: 9 },
  { label: 'Июль', warm: 127, hot: 14 },
  { label: 'Август', warm: 176, hot: 18 },
] as const

export const funnels = {
  warm: [100, 64, 18, 7],
  hot: [100, 82, 61, 43],
} as const

export const funnelLabels = [
  'Входящие контакты / заявки', 'Начали диалог',
  'Оформили заказ или внесли деньги', 'Полностью оплатили за 14 дней',
] as const

export function calculateStaffing(managers: number, reservePercent = 20) {
  if (!Number.isInteger(managers) || managers < 1 || !Number.isFinite(reservePercent) || reservePercent < 0 || reservePercent > 100) {
    throw new RangeError('Некорректное число менеджеров или процент резерва')
  }
  const requiredPerShift = Math.ceil(48 / 7)
  const staffFiveDays = Math.ceil(requiredPerShift * 7 / 5)
  const staffSixDays = Math.ceil(requiredPerShift * 7 / 6)
  const status = managers < requiredPerShift ? 'deficit' : managers === requiredPerShift ? 'balance' : 'reserve'
  return {
    requiredPerShift, staffFiveDays, staffSixDays,
    staffWithReserve: Math.ceil(staffFiveDays * (1 + reservePercent / 100)),
    hoursPerPerson: 48 / managers,
    utilization: 48 / (managers * 7),
    balance: managers * 7 - 48,
    status,
    statusLabel: { deficit: 'Дефицит', balance: 'Баланс', reserve: 'Резерв' }[status],
  }
}
