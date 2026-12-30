export const RANDOM_WHAT_IFS = [
  {
    type: 'sim',
    to: '/simulations/daily-savings?params=' + encodeURIComponent(btoa(JSON.stringify({ daily_saving: 250, years: 15, annual_rate: 7.5, compounding: 'monthly' }))),
    label: 'Save ₹250 every day for 15 years at 7.5%',
  },
  {
    type: 'sim',
    to: '/simulations/study-time?params=' + encodeURIComponent(btoa(JSON.stringify({ daily_minutes: 90, days_per_week: 6, duration_weeks: 52, focus_efficiency: 85, prior_hours: 40 }))),
    label: 'Study 90 minutes extra every day for 1 year',
  },
  {
    type: 'sim',
    to: '/simulations/plastic-reduction?params=' + encodeURIComponent(btoa(JSON.stringify({ bottles_per_week: 12, bags_per_week: 18, packaging_items_per_week: 15, reduction_pct: 70, household_count: 25, years: 5 }))),
    label: '25 households cut single-use plastic by 70%',
  },
  {
    type: 'sim',
    to: '/simulations/public-transport?params=' + encodeURIComponent(btoa(JSON.stringify({ city_commuters_k: 250, current_car_share_pct: 60, shift_to_transit_pct: 25, avg_roundtrip_km: 18, working_days_per_year: 240 }))),
    label: 'Shift 25% of car commuters in a 250k city to transit',
  },
  {
    type: 'lab',
    to: '/lab?chain=petrol-price-ripple',
    label: 'Petrol prices spike +15%: trace the ripple effect',
  },
  {
    type: 'arena',
    to: '/arena',
    label: 'Distribute ₹10 lakh across a small town budget',
  },
  {
    type: 'sim',
    to: '/simulations/product-pricing?params=' + encodeURIComponent(btoa(JSON.stringify({ unit_price: 625, baseline_units_monthly: 1200, unit_variable_cost: 250, monthly_fixed_cost: 120000, price_elasticity: -1.1, months: 18 }))),
    label: 'Raise product price to ₹625 over 18 months',
  },
  {
    type: 'sim',
    to: '/simulations/monthly-investment?params=' + encodeURIComponent(btoa(JSON.stringify({ monthly_amount: 10000, years: 20, expected_annual_return: 11, annual_inflation: 5.5 }))),
    label: 'Invest ₹10,000/month for 20 years adjusted for inflation',
  },
];

export function pickRandomWhatIf(currentPath = '') {
  const pool = RANDOM_WHAT_IFS.filter((item) => item.to !== currentPath);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || RANDOM_WHAT_IFS[0];
  return chosen;
}
