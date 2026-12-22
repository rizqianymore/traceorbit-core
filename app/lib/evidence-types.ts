export type EvidenceConfidenceLevel = "tinggi" | "sedang" | "rendah"

export type EvidenceConfidence = {
  level: EvidenceConfidenceLevel
  score: number
  label: string
  summary: string
}

export type EvidenceFact = {
  label: string
  value: string
  source: string
}

export type RupiahConsensus = {
  median: number
  min: number
  max: number
  mediaCount: number
  media: string[]
  itemCount: number
  latestAt: string | null
}

export type TopicCluster = {
  topic: string
  label: string
  mediaCount: number
  itemCount: number
  media: string[]
  headline: string
  latestAt: string | null
}

export type AgentEvidence = {
  confidence: EvidenceConfidence
  snapshotAt: string
  economyAt: string | null
  sources: {
    liveOnline: number
    liveTotal: number
    economyOnline: number
    economyTotal: number
    newsOnline: number
    newsTotal: number
  }
  facts: EvidenceFact[]
  rupiahConsensus: RupiahConsensus | null
  topicClusters: TopicCluster[]
  warnings: string[]
}
