import { useState } from 'react'
import DengueTrialExecutionView from './DengueTrialExecutionView'
import TrialFollowUpDashboard from './TrialFollowUpDashboard'
import PatientFollowUpView from './PatientFollowUpView'

interface Props {
  trialId: string
  disease: string
  onProceedToEndpoints: () => void
  onInspectPatient?: (patientId: string) => void
}

export default function TrialManagementView({
  trialId,
  disease,
  onProceedToEndpoints,
  onInspectPatient
}: Props) {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)

  const isDengue = trialId.includes('4935801') || disease.toLowerCase().includes('dengue')

  const handleSelectPatient = (pid: string) => {
    setSelectedPatientId(pid)
    if (onInspectPatient) {
      onInspectPatient(pid)
    }
  }

  if (isDengue) {
    return (
      <DengueTrialExecutionView
        trialId={trialId}
        onProceedToEndpoints={onProceedToEndpoints}
      />
    )
  }

  return (
    <div>
      {selectedPatientId ? (
        <PatientFollowUpView
          patientId={selectedPatientId}
          trialId={trialId}
          disease={disease}
          onBackToDashboard={() => setSelectedPatientId(null)}
        />
      ) : (
        <TrialFollowUpDashboard
          trialId={trialId}
          disease={disease}
          onSelectPatient={handleSelectPatient}
          onProceedToEndpoints={onProceedToEndpoints}
        />
      )}
    </div>
  )
}
