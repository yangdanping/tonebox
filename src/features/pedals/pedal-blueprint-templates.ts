import type { WedgeBody } from "./pedal-blueprint-geometry"

export type BlueprintCalloutKind = "knob" | "structure"

export interface BlueprintControl {
  id: string
  label: string
  description: string
  kind: BlueprintCalloutKind
}

/**
 * Shared body proportions for a Boss-style compact pedal. Both templates reuse
 * the same wedge so the silhouette stays consistent; templates only vary the
 * printed copy and control labels.
 */
export interface CompactBody extends WedgeBody {
  /** how far the knob plate is raised above the body top */
  panelRaise: number
  /** how far the rubber treadle pad is raised above the ramp */
  padRaise: number
  /** plan-y bounds of the knob plate */
  panelBackY: number
  panelFrontY: number
  /** plan-y bounds of the rubber treadle pad */
  padBackY: number
  padFrontY: number
}

export const compactBody: CompactBody = {
  halfWidth: 36,
  halfLength: 64,
  corner: 8,
  backHeight: 34,
  toeHeight: 18,
  junctionY: -18,
  panelRaise: 3,
  padRaise: 2.4,
  panelBackY: -58,
  panelFrontY: -19,
  padBackY: 13,
  padFrontY: 58,
}

export interface BlueprintTemplate {
  id: "boss-rv-6" | "generic-compact"
  name: string
  /** large effect-name wordmark printed on the ramp (falls back to type name) */
  effectName: string
  /** model wordmark printed near the pad (falls back to the pedal model) */
  modelName: string
  /** whether to print the Boss-style I/O jack callouts on the ramp */
  showIoLabels: boolean
  body: CompactBody
  controls: BlueprintControl[]
  stableCallouts: BlueprintControl[]
  rotationOrder: string[]
}

export const bossRv6Template: BlueprintTemplate = {
  id: "boss-rv-6",
  name: "Boss RV-6 compact reverb",
  effectName: "Reverb",
  modelName: "RV-6",
  showIoLabels: true,
  body: compactBody,
  controls: [
    {
      id: "e-level",
      label: "E.LEVEL",
      description: "Balances the reverb effect level against the dry signal.",
      kind: "knob",
    },
    {
      id: "tone",
      label: "TONE",
      description: "Shapes how bright or dark the reverb tail feels.",
      kind: "knob",
    },
    {
      id: "time",
      label: "TIME",
      description: "Controls the length of the reverb decay.",
      kind: "knob",
    },
    {
      id: "mode",
      label: "MODE",
      description: "Selects the RV-6 reverb algorithm.",
      kind: "knob",
    },
  ],
  stableCallouts: [
    {
      id: "io-jacks",
      label: "Stereo I/O",
      description: "Dual input and output jacks support mono or stereo routing.",
      kind: "structure",
    },
    {
      id: "pedal-switch",
      label: "Pedal switch",
      description: "Large lower treadle area for stage-friendly bypass control.",
      kind: "structure",
    },
    {
      id: "exp-dc",
      label: "EXP / DC",
      description: "External control and 9V power live along the body edges.",
      kind: "structure",
    },
  ],
  rotationOrder: ["e-level", "tone", "time", "mode"],
}

export const genericCompactTemplate: BlueprintTemplate = {
  id: "generic-compact",
  name: "Generic compact pedal",
  effectName: "",
  modelName: "",
  showIoLabels: false,
  body: compactBody,
  controls: [
    {
      id: "knob-a",
      label: "LEVEL",
      description: "Sets the overall effect level.",
      kind: "knob",
    },
    {
      id: "knob-b",
      label: "TONE",
      description: "Shapes the brightness of the effect.",
      kind: "knob",
    },
    {
      id: "knob-c",
      label: "TIME",
      description: "Adjusts the effect time or depth.",
      kind: "knob",
    },
  ],
  stableCallouts: [
    {
      id: "io-jacks",
      label: "I/O jacks",
      description: "Input and output jacks sit along the body edges.",
      kind: "structure",
    },
    {
      id: "pedal-switch",
      label: "Footswitch",
      description: "Lower treadle area toggles the effect on stage.",
      kind: "structure",
    },
  ],
  rotationOrder: ["knob-a", "knob-b", "knob-c"],
}

export const blueprintTemplates = {
  "boss-rv-6": bossRv6Template,
  "generic-compact": genericCompactTemplate,
} satisfies Record<BlueprintTemplate["id"], BlueprintTemplate>
