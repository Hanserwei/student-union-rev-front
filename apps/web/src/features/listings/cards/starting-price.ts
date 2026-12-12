export function startingPrice(amount: number | null | undefined): string {
  return amount == null ? "面议" : `¥${amount} 起`;
}
