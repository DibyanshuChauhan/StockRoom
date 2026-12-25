const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}
