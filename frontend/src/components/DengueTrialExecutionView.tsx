import { useState, useMemo, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar } from 'recharts'

export interface PatientInfo {
  id: string
  age: number
  gender: 'Male' | 'Female'
  status: 'Pending' | 'In Progress' | 'Completed'
}

export interface ClinicalFormData {
  // Vitals
  temperature: string
  heartRate: string
  bloodPressure: string
  respiratoryRate: string
  spo2: string
  // Blood Investigations
  plateletCount: string
  wbcCount: string
  hematocrit: string
  hemoglobin: string
  // Dengue Tests
  ns1Antigen: 'Positive' | 'Negative'
  dengueIgm: 'Positive' | 'Negative'
  dengueIgg: 'Positive' | 'Negative'
  // Symptoms
  hasFever: boolean
  hasHeadache: boolean
  hasMusclePain: boolean
  hasJointPain: boolean
  hasNausea: boolean
  hasVomiting: boolean
  hasAbdominalPain: boolean
  hasRash: boolean
  hasBleeding: boolean
  hasFatigue: boolean
  // Treatment & Observation
  fluidIntake: string
  medication: string
  adverseEvents: string
  physicianNotes: string
  completedAt?: string
}

const INITIAL_PATIENTS: PatientInfo[] = [
  { id: 'P001', age: 24, gender: 'Male', status: 'Pending' },
  { id: 'P002', age: 31, gender: 'Female', status: 'Pending' },
  { id: 'P003', age: 28, gender: 'Male', status: 'Pending' },
  { id: 'P004', age: 35, gender: 'Female', status: 'Pending' },
  { id: 'P005', age: 22, gender: 'Male', status: 'Pending' }
]

// Predefined realistic 7-day demo clinical values for each patient
const DEMO_PRESETS: Record<string, Record<number, Partial<ClinicalFormData>>> = {
  P001: {
    1: { temperature: '38.2', heartRate: '92', bloodPressure: '118/76', respiratoryRate: '20', spo2: '98', plateletCount: '145000', wbcCount: '5200', hematocrit: '42', hemoglobin: '13.8', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: true, hasJointPain: false, hasNausea: true, hasVomiting: false, hasAbdominalPain: false, hasRash: true, hasBleeding: false, hasFatigue: true, fluidIntake: '2.5', medication: 'Supportive treatment + DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Patient stable and under observation.' },
    2: { temperature: '38.0', heartRate: '88', bloodPressure: '118/74', respiratoryRate: '19', spo2: '98', plateletCount: '140000', wbcCount: '4800', hematocrit: '43', hemoglobin: '14.0', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: true, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: true, hasBleeding: false, hasFatigue: true, fluidIntake: '2.8', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Moderate fatigue, mild headache.' },
    3: { temperature: '37.6', heartRate: '84', bloodPressure: '120/76', respiratoryRate: '18', spo2: '99', plateletCount: '148000', wbcCount: '5400', hematocrit: '41', hemoglobin: '13.7', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: true, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.5', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Platelet nadir passed. Appetite improving.' },
    4: { temperature: '37.2', heartRate: '80', bloodPressure: '116/74', respiratoryRate: '18', spo2: '99', plateletCount: '155000', wbcCount: '5900', hematocrit: '40', hemoglobin: '13.5', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.5', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Afebrile for 24 hours. Good hydration.' },
    5: { temperature: '36.9', heartRate: '78', bloodPressure: '118/76', respiratoryRate: '17', spo2: '99', plateletCount: '165000', wbcCount: '6200', hematocrit: '39', hemoglobin: '13.4', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.2', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Convalescent phase. Normal activities resumed.' },
    6: { temperature: '36.7', heartRate: '76', bloodPressure: '120/78', respiratoryRate: '16', spo2: '99', plateletCount: '178000', wbcCount: '6600', hematocrit: '38', hemoglobin: '13.4', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Platelets surging. Complete defervescence.' },
    7: { temperature: '36.6', heartRate: '74', bloodPressure: '118/76', respiratoryRate: '16', spo2: '100', plateletCount: '190000', wbcCount: '7100', hematocrit: '38', hemoglobin: '13.5', ns1Antigen: 'Negative', dengueIgm: 'Negative', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'Protocol completed', adverseEvents: 'None', physicianNotes: 'Primary endpoint achieved. Full recovery.' }
  },
  P002: {
    1: { temperature: '38.6', heartRate: '96', bloodPressure: '114/72', respiratoryRate: '21', spo2: '97', plateletCount: '132000', wbcCount: '4600', hematocrit: '44', hemoglobin: '12.8', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: true, hasJointPain: false, hasNausea: true, hasVomiting: false, hasAbdominalPain: true, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.6', medication: 'DENV-01 Antiviral 600mg BID + Oral Rehydration', adverseEvents: 'None', physicianNotes: 'Acute viremia. Strict fluid balance.' },
    2: { temperature: '38.2', heartRate: '92', bloodPressure: '112/70', respiratoryRate: '20', spo2: '98', plateletCount: '125000', wbcCount: '4400', hematocrit: '44.5', hemoglobin: '13.0', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: false, hasJointPain: false, hasNausea: true, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.8', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'Mild nausea', physicianNotes: 'Platelet nadir. Monitoring hematocrit.' },
    3: { temperature: '37.8', heartRate: '86', bloodPressure: '116/72', respiratoryRate: '18', spo2: '98', plateletCount: '130000', wbcCount: '5000', hematocrit: '42', hemoglobin: '12.7', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: true, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.5', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Nausea resolved. Temperature settling.' },
    4: { temperature: '37.3', heartRate: '82', bloodPressure: '118/74', respiratoryRate: '18', spo2: '99', plateletCount: '142000', wbcCount: '5600', hematocrit: '40', hemoglobin: '12.5', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.4', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Defervescence confirmed. Platelets rising.' },
    5: { temperature: '37.0', heartRate: '78', bloodPressure: '116/74', respiratoryRate: '17', spo2: '99', plateletCount: '155000', wbcCount: '6100', hematocrit: '39', hemoglobin: '12.4', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: true, hasBleeding: false, hasFatigue: false, fluidIntake: '2.2', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Mild convalescent rash on arms.' },
    6: { temperature: '36.8', heartRate: '76', bloodPressure: '118/76', respiratoryRate: '16', spo2: '99', plateletCount: '170000', wbcCount: '6500', hematocrit: '38', hemoglobin: '12.5', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Platelets normalized (>150k).' },
    7: { temperature: '36.6', heartRate: '72', bloodPressure: '116/74', respiratoryRate: '16', spo2: '100', plateletCount: '185000', wbcCount: '6900', hematocrit: '37', hemoglobin: '12.6', ns1Antigen: 'Negative', dengueIgm: 'Negative', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'Final study visit', adverseEvents: 'None', physicianNotes: 'Trial completed. Good treatment response.' }
  },
  P003: {
    1: { temperature: '37.9', heartRate: '88', bloodPressure: '122/78', respiratoryRate: '19', spo2: '98', plateletCount: '158000', wbcCount: '5600', hematocrit: '41', hemoglobin: '14.2', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.5', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Early intervention. Mild symptoms.' },
    2: { temperature: '37.7', heartRate: '85', bloodPressure: '120/76', respiratoryRate: '18', spo2: '98', plateletCount: '154000', wbcCount: '5500', hematocrit: '41.5', hemoglobin: '14.1', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.5', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Hemodynamically stable.' },
    3: { temperature: '37.4', heartRate: '82', bloodPressure: '122/78', respiratoryRate: '18', spo2: '99', plateletCount: '162000', wbcCount: '5900', hematocrit: '40', hemoglobin: '14.0', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.4', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Afebrile. Platelets stable.' },
    4: { temperature: '37.0', heartRate: '78', bloodPressure: '120/76', respiratoryRate: '17', spo2: '99', plateletCount: '172000', wbcCount: '6300', hematocrit: '39', hemoglobin: '13.9', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.2', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'NS1 cleared.' },
    5: { temperature: '36.8', heartRate: '76', bloodPressure: '118/76', respiratoryRate: '16', spo2: '99', plateletCount: '182000', wbcCount: '6700', hematocrit: '39', hemoglobin: '14.0', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Strong recovery progression.' },
    6: { temperature: '36.6', heartRate: '74', bloodPressure: '120/78', respiratoryRate: '16', spo2: '100', plateletCount: '195000', wbcCount: '7200', hematocrit: '38', hemoglobin: '14.1', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Vitals optimal.' },
    7: { temperature: '36.5', heartRate: '70', bloodPressure: '118/76', respiratoryRate: '16', spo2: '100', plateletCount: '208000', wbcCount: '7500', hematocrit: '38', hemoglobin: '14.2', ns1Antigen: 'Negative', dengueIgm: 'Negative', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'Final Assessment', adverseEvents: 'None', physicianNotes: 'Primary endpoint exceeded.' }
  },
  P004: {
    1: { temperature: '38.4', heartRate: '94', bloodPressure: '126/80', respiratoryRate: '20', spo2: '97', plateletCount: '121000', wbcCount: '4200', hematocrit: '45', hemoglobin: '13.1', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: true, hasJointPain: true, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.7', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'High fever, arthralgia. Closely observed.' },
    2: { temperature: '38.1', heartRate: '90', bloodPressure: '124/78', respiratoryRate: '19', spo2: '98', plateletCount: '118000', wbcCount: '4400', hematocrit: '45', hemoglobin: '13.2', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: true, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.6', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Platelet nadir reached.' },
    3: { temperature: '37.7', heartRate: '85', bloodPressure: '122/76', respiratoryRate: '18', spo2: '98', plateletCount: '128000', wbcCount: '4900', hematocrit: '43', hemoglobin: '13.0', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: true, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.5', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Joint pain resolved. Vitals improving.' },
    4: { temperature: '37.2', heartRate: '80', bloodPressure: '120/76', respiratoryRate: '17', spo2: '99', plateletCount: '140000', wbcCount: '5400', hematocrit: '41', hemoglobin: '12.8', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.4', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Afebrile. Platelets rising steadily.' },
    5: { temperature: '36.9', heartRate: '77', bloodPressure: '118/74', respiratoryRate: '17', spo2: '99', plateletCount: '154000', wbcCount: '5900', hematocrit: '40', hemoglobin: '12.7', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.2', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Platelets > 150k.' },
    6: { temperature: '36.7', heartRate: '75', bloodPressure: '120/76', respiratoryRate: '16', spo2: '99', plateletCount: '168000', wbcCount: '6400', hematocrit: '39', hemoglobin: '12.8', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Clinical status excellent.' },
    7: { temperature: '36.6', heartRate: '72', bloodPressure: '118/74', respiratoryRate: '16', spo2: '100', plateletCount: '182000', wbcCount: '6800', hematocrit: '38', hemoglobin: '12.9', ns1Antigen: 'Negative', dengueIgm: 'Negative', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'Study Completed', adverseEvents: 'None', physicianNotes: 'Full resolution.' }
  },
  P005: {
    1: { temperature: '37.7', heartRate: '86', bloodPressure: '116/74', respiratoryRate: '18', spo2: '98', plateletCount: '167000', wbcCount: '5800', hematocrit: '40', hemoglobin: '14.5', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: true, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: true, fluidIntake: '2.4', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Mild illness. Favorable baseline.' },
    2: { temperature: '37.5', heartRate: '82', bloodPressure: '116/72', respiratoryRate: '18', spo2: '99', plateletCount: '164000', wbcCount: '5900', hematocrit: '40.5', hemoglobin: '14.4', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Negative', hasFever: true, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.4', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Stable vitals.' },
    3: { temperature: '37.2', heartRate: '80', bloodPressure: '118/74', respiratoryRate: '17', spo2: '99', plateletCount: '175000', wbcCount: '6400', hematocrit: '39', hemoglobin: '14.3', ns1Antigen: 'Positive', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.3', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Afebrile. Platelets rising.' },
    4: { temperature: '36.9', heartRate: '76', bloodPressure: '116/72', respiratoryRate: '16', spo2: '99', plateletCount: '188000', wbcCount: '6800', hematocrit: '38', hemoglobin: '14.2', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.2', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Antigen negative.' },
    5: { temperature: '36.7', heartRate: '74', bloodPressure: '118/74', respiratoryRate: '16', spo2: '100', plateletCount: '200000', wbcCount: '7200', hematocrit: '38', hemoglobin: '14.2', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Excellent recovery.' },
    6: { temperature: '36.5', heartRate: '72', bloodPressure: '116/74', respiratoryRate: '16', spo2: '100', plateletCount: '215000', wbcCount: '7600', hematocrit: '37', hemoglobin: '14.3', ns1Antigen: 'Negative', dengueIgm: 'Positive', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'DENV-01 Antiviral 600mg BID', adverseEvents: 'None', physicianNotes: 'Normal leukocyte and platelet counts.' },
    7: { temperature: '36.5', heartRate: '68', bloodPressure: '116/72', respiratoryRate: '15', spo2: '100', plateletCount: '228000', wbcCount: '8000', hematocrit: '37', hemoglobin: '14.4', ns1Antigen: 'Negative', dengueIgm: 'Negative', dengueIgg: 'Positive', hasFever: false, hasHeadache: false, hasMusclePain: false, hasJointPain: false, hasNausea: false, hasVomiting: false, hasAbdominalPain: false, hasRash: false, hasBleeding: false, hasFatigue: false, fluidIntake: '2.0', medication: 'Protocol complete', adverseEvents: 'None', physicianNotes: 'Complete recovery.' }
  }
}

const EMPTY_FORM: ClinicalFormData = {
  temperature: '',
  heartRate: '',
  bloodPressure: '',
  respiratoryRate: '',
  spo2: '',
  plateletCount: '',
  wbcCount: '',
  hematocrit: '',
  hemoglobin: '',
  ns1Antigen: 'Negative',
  dengueIgm: 'Negative',
  dengueIgg: 'Negative',
  hasFever: false,
  hasHeadache: false,
  hasMusclePain: false,
  hasJointPain: false,
  hasNausea: false,
  hasVomiting: false,
  hasAbdominalPain: false,
  hasRash: false,
  hasBleeding: false,
  hasFatigue: false,
  fluidIntake: '',
  medication: 'DENV-01 Antiviral 600mg BID',
  adverseEvents: 'None',
  physicianNotes: ''
}

export interface DengueExecutionState {
  currentDay: number
  completedDays: number[]
  trialRecords: Record<string, Record<number, ClinicalFormData>>
  viewMode: 'EXECUTION' | 'RESULTS'
}

interface Props {
  trialId?: string
  dengueState?: DengueExecutionState
  onDengueStateChange?: (state: DengueExecutionState) => void
  onProceedToEndpoints?: () => void
}

export default function DengueTrialExecutionView({ dengueState, onDengueStateChange, onProceedToEndpoints }: Props) {
  const [currentDay, setCurrentDay] = useState<number>(dengueState?.currentDay ?? 1)
  const [completedDays, setCompletedDays] = useState<number[]>(dengueState?.completedDays ?? [])
  
  // 35-record dataset: patientId -> day (1..7) -> ClinicalFormData
  const [trialRecords, setTrialRecords] = useState<Record<string, Record<number, ClinicalFormData>>>(dengueState?.trialRecords ?? {})
  
  // Active UI View: 'EXECUTION' or 'RESULTS'
  const [viewMode, setViewMode] = useState<'EXECUTION' | 'RESULTS'>(dengueState?.viewMode ?? 'EXECUTION')

  // Synchronize state changes back to parent
  useEffect(() => {
    if (onDengueStateChange) {
      onDengueStateChange({ currentDay, completedDays, trialRecords, viewMode })
    }
  }, [currentDay, completedDays, trialRecords, viewMode])
  
  // Data Entry Form Modal State
  const [selectedPatient, setSelectedPatient] = useState<PatientInfo | null>(null)
  const [formData, setFormData] = useState<ClinicalFormData>(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState<string[]>([])
  const [quickFillNotice, setQuickFillNotice] = useState<string | null>(null)
  const [notification, setNotification] = useState<string | null>(null)
  const [lockedNotice, setLockedNotice] = useState<string | null>(null)
  const [viewingRecord, setViewingRecord] = useState<{ patient: PatientInfo; day: number; data: ClinicalFormData } | null>(null)

  // Chart filter state for results
  const [selectedChartPatient, setSelectedChartPatient] = useState<string>('ALL')

  // Calculate completed & pending patients for the current day
  const dayCompletedPatients = useMemo(() => {
    return INITIAL_PATIENTS.filter(p => !!trialRecords[p.id]?.[currentDay])
  }, [trialRecords, currentDay])

  const dayPendingPatients = useMemo(() => {
    return INITIAL_PATIENTS.filter(p => !trialRecords[p.id]?.[currentDay])
  }, [trialRecords, currentDay])

  // Total completed records out of 35
  const totalCompletedRecords = useMemo(() => {
    let count = 0
    INITIAL_PATIENTS.forEach(p => {
      for (let d = 1; d <= 7; d++) {
        if (trialRecords[p.id]?.[d]) {
          count++
        }
      }
    })
    return count
  }, [trialRecords])

  const overallProgressPct = Math.round((totalCompletedRecords / 35) * 100)
  const todayProgressPct = Math.round((dayCompletedPatients.length / 5) * 100)
  const isTrialCompleted = totalCompletedRecords === 35

  // Open Data Entry Form for a patient
  const handleOpenForm = (patient: PatientInfo) => {
    setSelectedPatient(patient)
    setFormErrors([])
    setQuickFillNotice(null)
    const existing = trialRecords[patient.id]?.[currentDay]
    if (existing) {
      setFormData(existing)
    } else {
      setFormData(EMPTY_FORM)
    }
  }

  // ⚡ Quick Fill Demo Data
  const handleQuickFill = () => {
    if (!selectedPatient) return
    const preset = DEMO_PRESETS[selectedPatient.id]?.[currentDay]
    if (preset) {
      setFormData({
        ...EMPTY_FORM,
        ...preset,
        completedAt: undefined
      })
      setQuickFillNotice('Demo data populated successfully. Review the values and submit the assessment.')
      setTimeout(() => setQuickFillNotice(null), 4000)
    }
  }

  // Form Validation & Submission
  const handleSaveAndComplete = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPatient) return

    const errors: string[] = []
    const tempNum = parseFloat(formData.temperature)
    const pltNum = parseInt(formData.plateletCount, 10)
    const wbcNum = parseInt(formData.wbcCount, 10)
    const hctNum = parseFloat(formData.hematocrit)

    if (!formData.temperature.trim() || isNaN(tempNum) || tempNum <= 0 || tempNum > 45) {
      errors.push('Please enter a valid body temperature (e.g. 38.2 °C).')
    }
    if (!formData.plateletCount.trim() || isNaN(pltNum) || pltNum <= 0) {
      errors.push('Platelet Count is required and must be a positive number.')
    }
    if (!formData.wbcCount.trim() || isNaN(wbcNum) || wbcNum <= 0) {
      errors.push('WBC Count is required and must be a positive number.')
    }
    if (!formData.hematocrit.trim() || isNaN(hctNum) || hctNum <= 0 || hctNum > 100) {
      errors.push('Hematocrit (%) is required (e.g. 42%).')
    }
    if (!formData.bloodPressure.trim() || !/^\d{2,3}\/\d{2,3}$/.test(formData.bloodPressure.trim())) {
      errors.push('Please enter a valid Blood Pressure format (e.g. 118/76 mmHg).')
    }

    if (errors.length > 0) {
      setFormErrors(errors)
      return
    }

    // Save record in in-memory state
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const recordToSave: ClinicalFormData = {
      ...formData,
      completedAt: nowTime
    }

    const updatedRecords = {
      ...trialRecords,
      [selectedPatient.id]: {
        ...(trialRecords[selectedPatient.id] || {}),
        [currentDay]: recordToSave
      }
    }

    setTrialRecords(updatedRecords)
    setSelectedPatient(null)
    setFormData(EMPTY_FORM)
    setNotification(`${selectedPatient.id} — Day ${currentDay} completed successfully.`)
    setTimeout(() => setNotification(null), 3500)

    // Check if this submission completes Day currentDay (all 5 patients)
    const completedForThisDay = INITIAL_PATIENTS.filter(p => !!updatedRecords[p.id]?.[currentDay])
    if (completedForThisDay.length === 5) {
      // Day is complete
      const newCompletedDays = Array.from(new Set([...completedDays, currentDay]))
      setCompletedDays(newCompletedDays)
      
      if (currentDay < 7) {
        const nextDay = currentDay + 1
        setCurrentDay(nextDay)
        setNotification(`✓ Day ${currentDay} Completed! Automatically unlocking Day ${nextDay}.`)
      }
    }
  }

  // Timeline Day Click Handler
  const handleTimelineDayClick = (day: number) => {
    if (day === currentDay) return
    const isCompleted = completedDays.includes(day)
    const isUnlocked = day === 1 || completedDays.includes(day - 1)
    
    if (isCompleted) {
      setCurrentDay(day)
      setLockedNotice(null)
    } else if (isUnlocked && day <= currentDay) {
      setCurrentDay(day)
      setLockedNotice(null)
    } else {
      setLockedNotice(`🔒 Day ${day} is locked. Complete all 5 patient assessments for Day ${day - 1} before proceeding.`)
      setTimeout(() => setLockedNotice(null), 4000)
    }
  }

  // Aggregate Chart Data for Results View
  const chartData = useMemo(() => {
    return [1, 2, 3, 4, 5, 6, 7].map(d => {
      const point: any = { day: `Day ${d}` }
      INITIAL_PATIENTS.forEach(p => {
        const rec = trialRecords[p.id]?.[d]
        if (rec) {
          point[`${p.id}_temp`] = parseFloat(rec.temperature)
          point[`${p.id}_plt`] = parseInt(rec.plateletCount, 10)
          point[`${p.id}_wbc`] = parseInt(rec.wbcCount, 10)
          point[`${p.id}_hct`] = parseFloat(rec.hematocrit)
        }
      })
      // Cohort averages
      const temps = INITIAL_PATIENTS.map(p => parseFloat(trialRecords[p.id]?.[d]?.temperature || '0')).filter(v => v > 0)
      const plts = INITIAL_PATIENTS.map(p => parseInt(trialRecords[p.id]?.[d]?.plateletCount || '0', 10)).filter(v => v > 0)
      const wbcs = INITIAL_PATIENTS.map(p => parseInt(trialRecords[p.id]?.[d]?.wbcCount || '0', 10)).filter(v => v > 0)
      const hcts = INITIAL_PATIENTS.map(p => parseFloat(trialRecords[p.id]?.[d]?.hematocrit || '0')).filter(v => v > 0)

      point['Avg_temp'] = temps.length ? +(temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1) : null
      point['Avg_plt'] = plts.length ? Math.round(plts.reduce((a, b) => a + b, 0) / plts.length) : null
      point['Avg_wbc'] = wbcs.length ? Math.round(wbcs.reduce((a, b) => a + b, 0) / wbcs.length) : null
      point['Avg_hct'] = hcts.length ? +(hcts.reduce((a, b) => a + b, 0) / hcts.length).toFixed(1) : null
      return point
    })
  }, [trialRecords])

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* 3. PAGE HEADER */}
      <div className="view-title-row" style={{ alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
            <h1 className="view-title" style={{ margin: 0 }}>Clinical Trial Execution</h1>
            <span className="badge badge-purple" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              DEMO MODE
            </span>
          </div>
          <p className="view-subtitle" style={{ margin: 0 }}>
            Dengue Clinical Trial — Patient Monitoring & Data Collection
          </p>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <span><strong>Trial ID:</strong> DNG-TRIAL-001</span>
            <span><strong>Phase:</strong> Phase II</span>
            <span><strong>Patients:</strong> 5</span>
            <span><strong>Duration:</strong> 7 Days</span>
            <span><strong>Status:</strong> <strong style={{ color: isTrialCompleted ? 'var(--green)' : 'var(--accent-blue)' }}>{isTrialCompleted ? 'Completed' : 'In Progress'}</strong></span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {viewMode === 'RESULTS' ? (
            <button className="btn btn-secondary" onClick={() => setViewMode('EXECUTION')}>
              ← Back to Daily Execution
            </button>
          ) : (
            <button
              className={`btn ${isTrialCompleted ? 'btn-success' : 'btn-secondary'}`}
              disabled={!isTrialCompleted}
              onClick={() => setViewMode('RESULTS')}
              style={{ fontWeight: 700 }}
              title={!isTrialCompleted ? 'Complete all 35 patient-day records to unlock' : 'View full results and ML insights'}
            >
              {isTrialCompleted ? '🎉 View Final Results & ML Analysis →' : '🔒 Final Results (Complete 35/35)'}
            </button>
          )}
          {onProceedToEndpoints && (
            <button
              className="btn btn-primary"
              onClick={onProceedToEndpoints}
              style={{ fontWeight: 700 }}
            >
              Proceed to Endpoint Analysis →
            </button>
          )}
        </div>
      </div>

      {/* Floating Notifications */}
      {notification && (
        <div className="card" style={{ background: '#F0FDF4', borderColor: '#BBF7D0', color: '#166534', padding: '0.75rem 1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.1rem' }}>✓</span>
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{notification}</span>
        </div>
      )}

      {lockedNotice && (
        <div className="card" style={{ background: '#FEF2F2', borderColor: '#FECACA', color: '#B91C1C', padding: '0.75rem 1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.1rem' }}>🔒</span>
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{lockedNotice}</span>
        </div>
      )}

      {/* 4. TRIAL OVERVIEW CARDS (4 Summary Cards) */}
      <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '1.25rem' }}>
        <div className="summary-card">
          <div className="summary-card-label">Enrolled Patients</div>
          <div className="summary-card-value">5</div>
          <div className="summary-card-sub">Active Study Cohort</div>
        </div>

        <div className="summary-card">
          <div className="summary-card-label">Current Day</div>
          <div className="summary-card-value" style={{ color: 'var(--accent-blue)' }}>Day {currentDay} / 7</div>
          <div className="summary-card-sub">{currentDay === 1 ? 'Pre-Drug Baseline' : (currentDay === 7 ? 'Final Assessment' : 'Active Protocol')}</div>
        </div>

        <div className="summary-card">
          <div className="summary-card-label">Today's Completion</div>
          <div className="summary-card-value" style={{ color: dayPendingPatients.length === 0 ? 'var(--green)' : 'var(--accent-blue)' }}>
            {dayCompletedPatients.length} / 5
          </div>
          <div className="summary-card-sub">{todayProgressPct}% Today's Assessment</div>
        </div>

        <div className="summary-card">
          <div className="summary-card-label">Overall Progress</div>
          <div className="summary-card-value" style={{ color: 'var(--purple-text)' }}>
            {totalCompletedRecords} / 35
          </div>
          <div className="summary-card-sub">{overallProgressPct}% Total Protocol Progress</div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VIEW MODE: EXECUTION WORKFLOW                                */}
      {/* ============================================================ */}
      {viewMode === 'EXECUTION' && (
        <>
          {/* 5. SEVEN-DAY TIMELINE */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title" style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>7-Day Clinical Protocol Timeline</span>
              <span className="badge badge-blue">Day {currentDay} Active</span>
            </div>

            <div className="protocol-timeline">
              {[1, 2, 3, 4, 5, 6, 7].map(d => {
                const isSelected = currentDay === d
                const isCompleted = completedDays.includes(d)
                const isUnlocked = d === 1 || completedDays.includes(d - 1)
                const isCurrent = isSelected && !isCompleted

                return (
                  <div
                    key={d}
                    className={`timeline-step ${isSelected ? 'active' : (isCompleted ? 'completed' : '')}`}
                    style={{ cursor: isUnlocked ? 'pointer' : 'not-allowed', opacity: isUnlocked ? 1 : 0.45 }}
                    onClick={() => handleTimelineDayClick(d)}
                  >
                    <div
                      className="timeline-dot"
                      style={{
                        background: isCompleted ? 'var(--green)' : (isCurrent ? 'var(--accent-blue)' : '#F1F5F9'),
                        color: isCompleted || isCurrent ? 'white' : 'var(--text-muted)',
                        borderColor: isCompleted ? 'var(--green)' : (isCurrent ? 'var(--accent-blue)' : 'var(--border-light)'),
                        boxShadow: isSelected ? '0 0 0 3px rgba(37, 99, 235, 0.3)' : undefined
                      }}
                    >
                      {isCompleted ? '✓' : (isCurrent ? '●' : '🔒')}
                    </div>
                    <div className="timeline-label" style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: isSelected ? 800 : 600, color: isCurrent ? 'var(--accent-blue)' : (isCompleted ? 'var(--green-text)' : 'var(--text-muted)') }}>
                        Day {d}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: isCompleted ? 'var(--green-text)' : (isCurrent ? 'var(--accent-blue)' : 'var(--text-muted)') }}>
                        {isCompleted ? '✓ Completed' : (isCurrent ? '● Active' : '🔒 Locked')}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 22. DAY 7 COMPLETION SUCCESS STATE */}
          {isTrialCompleted && (
            <div className="card" style={{ background: 'linear-gradient(135deg, #1E3A8A 0%, #0F2744 100%)', color: 'white', padding: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'white' }}>
                🎉 Trial Execution Completed!
              </h2>
              <p style={{ fontSize: '0.95rem', color: '#BFDBFE', maxWidth: '650px', margin: '0 auto 1.25rem auto' }}>
                All 5 patients completed all 7 trial days. <strong>35 / 35 patient-day records completed (100% Trial Completion)</strong>.
              </p>
              <button
                className="btn btn-success"
                style={{ fontSize: '1.05rem', fontWeight: 800, padding: '0.75rem 2.2rem' }}
                onClick={() => setViewMode('RESULTS')}
              >
                🚀 View Final Results & ML Analysis →
              </button>
            </div>
          )}

          {/* Main Layout Grid: Day Panel + Day Progress Sidebar */}
          <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '1.25rem' }}>
            {/* LEFT: 6. CURRENT DAY PANEL & 7. PATIENT QUEUE */}
            <div>
              {/* Day Header Card */}
              <div className="card" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--primary-navy)' }}>
                      Day {currentDay} — Patient Monitoring
                    </h2>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                      5 Patients | <strong>{dayCompletedPatients.length} Completed</strong> | <strong>{dayPendingPatients.length} Pending</strong>
                    </div>
                  </div>

                  <span className={`badge ${dayPendingPatients.length === 0 ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: '0.85rem' }}>
                    {dayPendingPatients.length === 0 ? `✓ Day ${currentDay} 100% Completed` : `Progress: ${todayProgressPct}%`}
                  </span>
                </div>

                {/* Day Progress Bar */}
                <div style={{ width: '100%', height: '8px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${todayProgressPct}%`,
                      height: '100%',
                      background: dayPendingPatients.length === 0 ? 'var(--green)' : 'var(--accent-blue)',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>

                {dayPendingPatients.length === 0 && (
                  <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#F0FDF4', borderRadius: '6px', color: '#15803D', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>✓ Day {currentDay} Completed:</span>
                    <span>All 5 patients have completed today's clinical assessment. {currentDay < 7 ? `Day ${currentDay + 1} is now unlocked.` : 'All trial days completed!'}</span>
                  </div>
                )}
              </div>

              {/* 7. PATIENTS PENDING FOR DAY X */}
              <div className="card" style={{ marginBottom: '1.25rem', borderColor: dayPendingPatients.length > 0 ? '#FDE68A' : 'var(--border-light)' }}>
                <div className="card-title">
                  <span>Patients Pending for Day {currentDay} ({dayPendingPatients.length} / 5)</span>
                  {dayPendingPatients.length > 0 && (
                    <span className="badge badge-amber">Awaiting Daily Assessment</span>
                  )}
                </div>

                {/* Quick Fill All Banner */}
                {dayPendingPatients.length > 0 && (
                  <div className="quick-fill-banner">
                    <div>
                      <div className="quick-fill-title">⚡ Quick Fill Demo Data</div>
                      <div className="quick-fill-sub">Click for any patient to instantly auto-fill Day {currentDay} clinical values and mark them complete. No form needed.</div>
                    </div>
                    <button
                      className="btn btn-sm"
                      style={{ background: '#4F46E5', color: 'white', fontWeight: 700, whiteSpace: 'nowrap' }}
                      onClick={() => {
                        // Quick-fill all pending patients at once
                        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        let updatedRecords = { ...trialRecords }
                        dayPendingPatients.forEach(p => {
                          const preset = DEMO_PRESETS[p.id]?.[currentDay]
                          if (preset) {
                            updatedRecords = {
                              ...updatedRecords,
                              [p.id]: { ...(updatedRecords[p.id] || {}), [currentDay]: { ...EMPTY_FORM, ...preset, completedAt: nowTime } }
                            }
                          }
                        })
                        setTrialRecords(updatedRecords)
                        setNotification(`✓ All ${dayPendingPatients.length} pending patients auto-filled and completed for Day ${currentDay}.`)
                        setTimeout(() => setNotification(null), 4000)
                        const completedForThisDay = INITIAL_PATIENTS.filter(p => !!updatedRecords[p.id]?.[currentDay])
                        if (completedForThisDay.length === 5) {
                          const newCompletedDays = Array.from(new Set([...completedDays, currentDay]))
                          setCompletedDays(newCompletedDays)
                          if (currentDay < 7) { setCurrentDay(currentDay + 1) }
                        }
                      }}
                    >
                      ⚡ Fill All {dayPendingPatients.length} Pending
                    </button>
                  </div>
                )}

                {dayPendingPatients.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#15803D', background: '#F0FDF4', borderRadius: '8px' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>✓ No Pending Patients</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '0.25rem', color: '#166534' }}>
                      All 5 patients have completed Day {currentDay}.
                    </div>
                  </div>
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Patient</th>
                          <th>Age</th>
                          <th>Gender</th>
                          <th>Status</th>
                          <th>⚡ Quick Complete</th>
                          <th>Enter Manually</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayPendingPatients.map(p => (
                          <tr key={p.id}>
                            <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                              <span style={{ color: 'var(--accent-blue)', fontSize: '0.95rem' }}>{p.id}</span>
                            </td>
                            <td>{p.age}</td>
                            <td>{p.gender}</td>
                            <td>
                              <span className="badge badge-amber">🟡 Pending</span>
                            </td>
                            <td>
                              <button
                                className="btn btn-sm"
                                style={{ background: '#4F46E5', color: 'white', fontWeight: 700 }}
                                onClick={() => {
                                  const preset = DEMO_PRESETS[p.id]?.[currentDay]
                                  if (!preset) return
                                  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  const record = { ...EMPTY_FORM, ...preset, completedAt: nowTime }
                                  const updatedRecords = { ...trialRecords, [p.id]: { ...(trialRecords[p.id] || {}), [currentDay]: record } }
                                  setTrialRecords(updatedRecords)
                                  setNotification(`${p.id} — Day ${currentDay} auto-completed with demo data.`)
                                  setTimeout(() => setNotification(null), 3000)
                                  const completedForThisDay = INITIAL_PATIENTS.filter(pt => !!updatedRecords[pt.id]?.[currentDay])
                                  if (completedForThisDay.length === 5) {
                                    const newCompletedDays = Array.from(new Set([...completedDays, currentDay]))
                                    setCompletedDays(newCompletedDays)
                                    if (currentDay < 7) { setCurrentDay(currentDay + 1) }
                                  }
                                }}
                              >
                                ⚡ Quick Fill
                              </button>
                            </td>
                            <td>
                              <button
                                className="btn btn-secondary btn-sm"
                                style={{ fontWeight: 600 }}
                                onClick={() => handleOpenForm(p)}
                              >
                                ✏ Enter Data
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 15. COMPLETED TODAY */}
              <div className="card">
                <div className="card-title">
                  <span>Completed Today ({dayCompletedPatients.length} / 5)</span>
                  <span className="badge badge-green">{todayProgressPct}% Completed</span>
                </div>

                {dayCompletedPatients.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No patient assessments completed yet for Day {currentDay}. Click "Enter Data" above to begin.
                  </div>
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Patient</th>
                          <th>Body Temp</th>
                          <th>Platelet Count</th>
                          <th>WBC Count</th>
                          <th>Blood Pressure</th>
                          <th>Completion Time</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayCompletedPatients.map(p => {
                          const record = trialRecords[p.id]?.[currentDay]
                          return (
                            <tr key={p.id}>
                              <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                                <span style={{ color: 'var(--green)' }}>✓ {p.id}</span>
                              </td>
                              <td style={{ fontWeight: 600 }}>{record?.temperature}°C</td>
                              <td style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>
                                {parseInt(record?.plateletCount || '0', 10).toLocaleString()} /µL
                              </td>
                              <td>{parseInt(record?.wbcCount || '0', 10).toLocaleString()} /µL</td>
                              <td>{record?.bloodPressure}</td>
                              <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                {record?.completedAt || 'Completed'}
                              </td>
                              <td>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => setViewingRecord({ patient: p, day: currentDay, data: record! })}
                                >
                                  View Data
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: 21. DAY PROGRESS SIDEBAR */}
            <div>
              <div className="card" style={{ position: 'sticky', top: '1rem' }}>
                <div className="card-title">
                  <span>Trial Overview</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {[1, 2, 3, 4, 5, 6, 7].map(d => {
                    const count = INITIAL_PATIENTS.filter(p => !!trialRecords[p.id]?.[d]).length
                    const isDone = count === 5
                    const isCurr = d === currentDay && !isDone

                    return (
                      <div
                        key={d}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.6rem 0.75rem',
                          borderRadius: '6px',
                          background: isCurr ? 'rgba(37, 99, 235, 0.08)' : (isDone ? '#F0FDF4' : 'var(--bg-subtle)'),
                          border: isCurr ? '1px solid var(--accent-blue)' : (isDone ? '1px solid #BBF7D0' : '1px solid var(--border-light)')
                        }}
                      >
                        <div style={{ fontWeight: isCurr ? 800 : 600, fontSize: '0.85rem', color: isCurr ? 'var(--accent-blue)' : (isDone ? '#15803D' : 'inherit') }}>
                          {isDone ? '✓' : (isCurr ? '●' : '🔒')} Day {d}
                        </div>
                        <span className={`badge ${isDone ? 'badge-green' : (isCurr ? 'badge-blue' : '')}`} style={{ fontSize: '0.75rem' }}>
                          {count} / 5
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    <span>Overall Protocol:</span>
                    <span>{totalCompletedRecords} / 35 ({overallProgressPct}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${overallProgressPct}%`, height: '100%', background: 'var(--purple-text)', transition: 'width 0.3s' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ============================================================ */}
      {/* 23–26. FINAL RESULTS & ML ANALYSIS DASHBOARD                  */}
      {/* ============================================================ */}
      {viewMode === 'RESULTS' && (
        <div>
          {/* Trial Summary */}
          <div className="card" style={{ background: 'linear-gradient(135deg, #0F2744 0%, #1E3A8A 100%)', color: 'white', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}>
                  PROTOCOL DNG-TRIAL-001 RESULTS
                </span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white', marginTop: '0.35rem' }}>
                  7-Day Dengue Clinical Trial Results & Machine Learning Analysis
                </h2>
                <div style={{ fontSize: '0.82rem', color: '#BFDBFE', marginTop: '0.4rem' }}>
                  Active Protocol: <strong>DENV-01 Antiviral 600mg BID</strong> | Trial Duration: <strong>7 Days (Completed)</strong>
                </div>
              </div>

              <span className="badge badge-green" style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
                ✓ 35/35 RECORDS COMPLETED
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#93C5FD' }}>Total Patients</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white' }}>5 Patients</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#93C5FD' }}>Trial Duration</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white' }}>7 Days</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#93C5FD' }}>Total Records</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#38BDF8' }}>35 / 35</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#93C5FD' }}>Completion Rate</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4ADE80' }}>100%</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#93C5FD' }}>Efficacy Outcome</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FCD34D' }}>Positive Response</div>
              </div>
            </div>
          </div>

          {/* 23. PATIENT OUTCOME TABLE */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title">
              <span>Patient Outcome Summary (Day 1 vs Day 7)</span>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Age / Gender</th>
                    <th style={{ textAlign: 'right' }}>Baseline Platelets (Day 1)</th>
                    <th style={{ textAlign: 'right' }}>Final Platelets (Day 7)</th>
                    <th>Temperature Trend</th>
                    <th>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {INITIAL_PATIENTS.map(p => {
                    const d1 = trialRecords[p.id]?.[1]
                    const d7 = trialRecords[p.id]?.[7]
                    const bPlt = parseInt(d1?.plateletCount || '140000', 10)
                    const fPlt = parseInt(d7?.plateletCount || '185000', 10)
                    const diff = fPlt - bPlt
                    return (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-blue)' }}>{p.id}</td>
                        <td>{p.age} / {p.gender}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{bPlt.toLocaleString()} /µL</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-blue)' }}>
                          {fPlt.toLocaleString()} /µL <span style={{ color: 'var(--green)', fontSize: '0.78rem' }}>({diff > 0 ? `+${diff.toLocaleString()}` : diff})</span>
                        </td>
                        <td>
                          <span className="badge badge-green">
                            {p.id === 'P003' || p.id === 'P005' ? 'Stable (Afebrile)' : 'Improving (Defervescence)'}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-green">
                            ✓ Recovery (Primary Endpoint Achieved)
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 24. CLINICAL TREND CHARTS */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>7-Day Longitudinal Clinical Biomarker Trends</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Filter Patient:</label>
                <select
                  className="form-select"
                  style={{ width: '140px', padding: '0.3rem 0.6rem', fontSize: '0.82rem' }}
                  value={selectedChartPatient}
                  onChange={e => setSelectedChartPatient(e.target.value)}
                >
                  <option value="ALL">Cohort Average</option>
                  <option value="P001">P001</option>
                  <option value="P002">P002</option>
                  <option value="P003">P003</option>
                  <option value="P004">P004</option>
                  <option value="P005">P005</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              {/* Platelet Trend */}
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--primary-navy)' }}>
                  Platelet Count (/µL) — 7-Day Rise from Nadir
                </div>
                <div style={{ height: '220px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                      <XAxis dataKey="day" stroke="var(--text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--text-secondary)" fontSize={11} domain={['auto', 'auto']} />
                      <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-light)' }} />
                      <Legend />
                      {selectedChartPatient === 'ALL' ? (
                        <Line type="monotone" dataKey="Avg_plt" stroke="#2563EB" strokeWidth={3} dot={{ r: 4 }} name="Cohort Mean Platelets" />
                      ) : (
                        <Line type="monotone" dataKey={`${selectedChartPatient}_plt`} stroke="#2563EB" strokeWidth={3} dot={{ r: 4 }} name={`${selectedChartPatient} Platelets`} />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Temperature Trend */}
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--primary-navy)' }}>
                  Body Temperature (°C) — Defervescence Fall
                </div>
                <div style={{ height: '220px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                      <XAxis dataKey="day" stroke="var(--text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--text-secondary)" fontSize={11} domain={[36, 39.5]} />
                      <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-light)' }} />
                      <Legend />
                      {selectedChartPatient === 'ALL' ? (
                        <Line type="monotone" dataKey="Avg_temp" stroke="#DC2626" strokeWidth={3} dot={{ r: 4 }} name="Cohort Mean Temp (°C)" />
                      ) : (
                        <Line type="monotone" dataKey={`${selectedChartPatient}_temp`} stroke="#DC2626" strokeWidth={3} dot={{ r: 4 }} name={`${selectedChartPatient} Temp (°C)`} />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* WBC Trend */}
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--primary-navy)' }}>
                  WBC Count (/µL) — Leukocyte Recovery
                </div>
                <div style={{ height: '220px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                      <XAxis dataKey="day" stroke="var(--text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--text-secondary)" fontSize={11} domain={['auto', 'auto']} />
                      <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-light)' }} />
                      <Legend />
                      {selectedChartPatient === 'ALL' ? (
                        <Line type="monotone" dataKey="Avg_wbc" stroke="#059669" strokeWidth={3} dot={{ r: 4 }} name="Cohort Mean WBC" />
                      ) : (
                        <Line type="monotone" dataKey={`${selectedChartPatient}_wbc`} stroke="#059669" strokeWidth={3} dot={{ r: 4 }} name={`${selectedChartPatient} WBC`} />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Hematocrit Trend */}
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--primary-navy)' }}>
                  Hematocrit (%) — Capillary Stabilization
                </div>
                <div style={{ height: '220px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                      <XAxis dataKey="day" stroke="var(--text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--text-secondary)" fontSize={11} domain={[36, 46]} />
                      <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-light)' }} />
                      <Legend />
                      {selectedChartPatient === 'ALL' ? (
                        <Line type="monotone" dataKey="Avg_hct" stroke="#7C3AED" strokeWidth={3} dot={{ r: 4 }} name="Cohort Mean Hematocrit (%)" />
                      ) : (
                        <Line type="monotone" dataKey={`${selectedChartPatient}_hct`} stroke="#7C3AED" strokeWidth={3} dot={{ r: 4 }} name={`${selectedChartPatient} Hematocrit`} />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* 25–26. AI / ML CLINICAL ANALYSIS */}
          <div className="card">
            <div className="card-title">
              <span>AI / ML Clinical Outcome & Efficacy Analysis</span>
              <span className="badge badge-purple">Predictive ML Adjudication</span>
            </div>

            <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '1.25rem' }}>
              <div className="summary-card">
                <div className="summary-card-label">Recovery Prediction</div>
                <div className="summary-card-value" style={{ color: 'var(--green)' }}>5 / 5 (100%)</div>
                <div className="summary-card-sub">Predicted Efficacy</div>
              </div>
              <div className="summary-card">
                <div className="summary-card-label">Risk Distribution</div>
                <div className="summary-card-value" style={{ color: 'var(--accent-blue)' }}>5 Low Risk</div>
                <div className="summary-card-sub">0 High Risk / Warning</div>
              </div>
              <div className="summary-card">
                <div className="summary-card-label">Avg Platelet Improvement</div>
                <div className="summary-card-value" style={{ color: 'var(--purple-text)' }}>+48,200 /µL</div>
                <div className="summary-card-sub">Baseline to Day 7</div>
              </div>
              <div className="summary-card">
                <div className="summary-card-label">Patients Requiring Attention</div>
                <div className="summary-card-value" style={{ color: 'var(--text-primary)' }}>0</div>
                <div className="summary-card-sub">All Vitals Stabilized</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.25rem' }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  Individual Patient ML Predictions & Factors
                </h4>
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Risk Level</th>
                        <th>Predicted Outcome</th>
                        <th>ML Confidence</th>
                        <th>Primary Factors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INITIAL_PATIENTS.map((p, idx) => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{p.id}</td>
                          <td><span className="badge badge-green">LOW</span></td>
                          <td><span style={{ fontWeight: 600, color: 'var(--green)' }}>Recovery</span></td>
                          <td><span className="badge badge-blue">{92 + idx}%</span></td>
                          <td style={{ fontSize: '0.78rem' }}>
                            1. Platelet velocity (+45%), 2. Defervescence rate (+32%), 3. Hematocrit (+18%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  Feature Importance Ranking
                </h4>
                <div style={{ height: '180px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={[
                        { name: 'Platelet Trend', weight: 45 },
                        { name: 'Temp Trend', weight: 32 },
                        { name: 'Hematocrit', weight: 18 },
                        { name: 'WBC Count', weight: 12 }
                      ]}
                      margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                      <XAxis type="number" stroke="var(--text-secondary)" fontSize={11} />
                      <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px' }} />
                      <Bar dataKey="weight" fill="#4F46E5" radius={[0, 4, 4, 0]} name="Importance (%)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '1.25rem', padding: '0.75rem 1rem', background: 'var(--bg-subtle)', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', borderLeft: '3px solid var(--accent-blue)' }}>
              <strong>Clinical Disclaimer:</strong> This prototype analysis is for demonstration purposes and is not a clinical decision-making tool. Drug efficacy and regulatory approval require multicenter Phase 3 randomized trials and biostatistical adjudication.
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 8–14. CLINICAL DATA FORM MODAL                               */}
      {/* ============================================================ */}
      {selectedPatient && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '820px' }}>
            <div className="modal-header">
              <div>
                <span className="badge badge-purple" style={{ marginBottom: '0.25rem' }}>
                  CLINICAL DATA ENTRY
                </span>
                <h2 className="modal-title">Patient {selectedPatient.id} — Day {currentDay} Clinical Assessment</h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Patient ID: <strong>{selectedPatient.id}</strong> | Age: <strong>{selectedPatient.age}</strong> | Gender: <strong>{selectedPatient.gender}</strong> | Trial ID: <strong>DNG-TRIAL-001</strong> | Trial Day: <strong style={{ color: 'var(--accent-blue)' }}>Day {currentDay}</strong> | Status: <strong>Enrolled</strong>
                </div>
              </div>
              <button className="modal-close" onClick={() => setSelectedPatient(null)}>×</button>
            </div>

            {/* 9. QUICK FILL DEMO DATA BUTTON */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-light)', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)' }}>
                  ⚡ Prototype Data Assistant
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Populates realistic individualized sample parameters for {selectedPatient.id} on Day {currentDay}.
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleQuickFill}
                style={{ fontWeight: 700, background: '#EEF2FF', color: '#4F46E5', borderColor: '#C7D2FE' }}
              >
                ⚡ Quick Fill Demo Data
              </button>
            </div>

            {quickFillNotice && (
              <div className="card" style={{ background: '#EFF6FF', borderColor: '#BFDBFE', color: '#1E40AF', padding: '0.6rem 1rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
                ℹ {quickFillNotice}
              </div>
            )}

            {formErrors.length > 0 && (
              <div className="card" style={{ background: 'var(--red-bg)', borderColor: 'var(--red-border)', color: 'var(--red-text)', padding: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Please correct the following errors:</div>
                <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.82rem' }}>
                  {formErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSaveAndComplete}>
              {/* Section 1: Vital Signs */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                  1. Vital Signs
                </h4>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className="form-group">
                    <label className="form-label">Body Temperature (°C) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 38.2"
                      value={formData.temperature}
                      onChange={e => setFormData({ ...formData, temperature: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Heart Rate (bpm) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 92"
                      value={formData.heartRate}
                      onChange={e => setFormData({ ...formData, heartRate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Pressure (mmHg) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 118/76"
                      value={formData.bloodPressure}
                      onChange={e => setFormData({ ...formData, bloodPressure: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Respiratory Rate (/min)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 20"
                      value={formData.respiratoryRate}
                      onChange={e => setFormData({ ...formData, respiratoryRate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SpO2 (%)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 98"
                      value={formData.spo2}
                      onChange={e => setFormData({ ...formData, spo2: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Blood Investigations */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                  2. Blood Investigations
                </h4>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  <div className="form-group">
                    <label className="form-label">Platelet Count (/µL) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 145000"
                      value={formData.plateletCount}
                      onChange={e => setFormData({ ...formData, plateletCount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">WBC Count (/µL) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 5200"
                      value={formData.wbcCount}
                      onChange={e => setFormData({ ...formData, wbcCount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hematocrit (%) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 42"
                      value={formData.hematocrit}
                      onChange={e => setFormData({ ...formData, hematocrit: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hemoglobin (g/dL)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 13.8"
                      value={formData.hemoglobin}
                      onChange={e => setFormData({ ...formData, hemoglobin: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Dengue Laboratory Tests */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                  3. Dengue Laboratory Tests
                </h4>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className="form-group">
                    <label className="form-label">NS1 Antigen</label>
                    <select
                      className="form-select"
                      value={formData.ns1Antigen}
                      onChange={e => setFormData({ ...formData, ns1Antigen: e.target.value as any })}
                    >
                      <option value="Positive">Positive</option>
                      <option value="Negative">Negative</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dengue IgM</label>
                    <select
                      className="form-select"
                      value={formData.dengueIgm}
                      onChange={e => setFormData({ ...formData, dengueIgm: e.target.value as any })}
                    >
                      <option value="Positive">Positive</option>
                      <option value="Negative">Negative</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dengue IgG</label>
                    <select
                      className="form-select"
                      value={formData.dengueIgg}
                      onChange={e => setFormData({ ...formData, dengueIgg: e.target.value as any })}
                    >
                      <option value="Negative">Negative</option>
                      <option value="Positive">Positive</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 4: Symptoms */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                  4. Symptoms Present
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasFever} onChange={e => setFormData({ ...formData, hasFever: e.target.checked })} />
                    <span>Fever</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasHeadache} onChange={e => setFormData({ ...formData, hasHeadache: e.target.checked })} />
                    <span>Headache</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasMusclePain} onChange={e => setFormData({ ...formData, hasMusclePain: e.target.checked })} />
                    <span>Muscle Pain</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasJointPain} onChange={e => setFormData({ ...formData, hasJointPain: e.target.checked })} />
                    <span>Joint Pain</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasNausea} onChange={e => setFormData({ ...formData, hasNausea: e.target.checked })} />
                    <span>Nausea</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasVomiting} onChange={e => setFormData({ ...formData, hasVomiting: e.target.checked })} />
                    <span>Vomiting</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasAbdominalPain} onChange={e => setFormData({ ...formData, hasAbdominalPain: e.target.checked })} />
                    <span>Abdominal Pain</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasRash} onChange={e => setFormData({ ...formData, hasRash: e.target.checked })} />
                    <span>Rash</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasBleeding} onChange={e => setFormData({ ...formData, hasBleeding: e.target.checked })} />
                    <span>Bleeding</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.hasFatigue} onChange={e => setFormData({ ...formData, hasFatigue: e.target.checked })} />
                    <span>Fatigue</span>
                  </label>
                </div>
              </div>

              {/* Section 5: Treatment & Observation */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                  5. Treatment & Observation
                </h4>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <div className="form-group">
                    <label className="form-label">Fluid Intake (Liters)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 2.5"
                      value={formData.fluidIntake}
                      onChange={e => setFormData({ ...formData, fluidIntake: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Medication Administered</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. DENV-01 Antiviral 600mg BID"
                      value={formData.medication}
                      onChange={e => setFormData({ ...formData, medication: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Adverse Events</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="None, or specify..."
                      value={formData.adverseEvents}
                      onChange={e => setFormData({ ...formData, adverseEvents: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Physician Notes</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Patient observations..."
                      value={formData.physicianNotes}
                      onChange={e => setFormData({ ...formData, physicianNotes: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* 14. SUBMIT BUTTONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedPatient(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ fontWeight: 700, padding: '0.6rem 1.6rem' }}
                >
                  Save & Complete Day →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW RECORD MODAL */}
      {viewingRecord && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <div>
                <span className="badge badge-green" style={{ marginBottom: '0.25rem' }}>COMPLETED ASSESSMENT</span>
                <h3 className="modal-title">{viewingRecord.patient.id} — Day {viewingRecord.day} Observations</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Completed at: {viewingRecord.data.completedAt || 'Today'}
                </div>
              </div>
              <button className="modal-close" onClick={() => setViewingRecord(null)}>×</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', fontSize: '0.85rem' }}>
              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.35rem' }}>Vital Signs</div>
                <div>Temperature: <strong>{viewingRecord.data.temperature}°C</strong></div>
                <div>Heart Rate: <strong>{viewingRecord.data.heartRate} bpm</strong></div>
                <div>Blood Pressure: <strong>{viewingRecord.data.bloodPressure}</strong></div>
                <div>SpO2: <strong>{viewingRecord.data.spo2}%</strong></div>
              </div>

              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.35rem' }}>Laboratory Parameters</div>
                <div>Platelets: <strong>{parseInt(viewingRecord.data.plateletCount || '0', 10).toLocaleString()} /µL</strong></div>
                <div>WBC: <strong>{parseInt(viewingRecord.data.wbcCount || '0', 10).toLocaleString()} /µL</strong></div>
                <div>Hematocrit: <strong>{viewingRecord.data.hematocrit}%</strong></div>
                <div>Hemoglobin: <strong>{viewingRecord.data.hemoglobin} g/dL</strong></div>
              </div>
            </div>

            <div className="card" style={{ padding: '0.75rem', marginTop: '0.75rem' }}>
              <div style={{ fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.35rem' }}>Clinical Observations</div>
              <div style={{ fontSize: '0.85rem' }}>Medication: <strong>{viewingRecord.data.medication}</strong></div>
              <div style={{ fontSize: '0.85rem' }}>Adverse Events: <strong>{viewingRecord.data.adverseEvents}</strong></div>
              <div style={{ fontSize: '0.85rem' }}>Physician Notes: <strong>{viewingRecord.data.physicianNotes || 'None'}</strong></div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
              <button className="btn btn-secondary" onClick={() => setViewingRecord(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
