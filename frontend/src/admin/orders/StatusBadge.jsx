import { STATUS_LABELS, STATUS_STYLES } from './orderStatus'

export default function StatusBadge({ status }) {
  return <span className={STATUS_STYLES[status]}>{STATUS_LABELS[status] ?? status}</span>
}
