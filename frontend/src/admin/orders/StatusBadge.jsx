import { useAdminLang } from '../adminLangContext'
import { statusLabel } from '../i18n'
import { STATUS_STYLES } from './orderStatus'

export default function StatusBadge({ status }) {
  const { t } = useAdminLang()
  return <span className={STATUS_STYLES[status]}>{statusLabel(t, status)}</span>
}
