import { monitoringApi } from '../services/api'
import DashboardLayout from '../components/DashboardLayout'

const Dash1 = () => {
  return (
    <DashboardLayout
      title="전자뇌관 1호기 불량현황 모니터링"
      fetchDataFn={monitoringApi.getMachine1Dashboard}
    />
  )
}

export default Dash1
