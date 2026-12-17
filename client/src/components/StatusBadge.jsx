// One colored badge for every status the database can produce.
const COLORS = {
  'IN STOCK': 'green',
  ACTIVE: 'green',
  ENOUGH: 'green',
  'LOW STOCK': 'orange',
  'EXPIRING SOON': 'orange',
  'EXPIRES TODAY': 'orange',
  'MEDIUM (AT MINIMUM)': 'yellow',
  'HIGH (BELOW MINIMUM)': 'orange',
  'OUT OF STOCK': 'red',
  'CRITICAL (OUT OF STOCK)': 'red',
  EXPIRED: 'red',
  'NOT ENOUGH': 'red',
  DISCONTINUED: 'grey',
  DEPLETED: 'grey',
};

export default function StatusBadge({ value }) {
  if (!value) return null;
  return <span className={`badge badge-${COLORS[value] || 'grey'}`}>{value}</span>;
}
