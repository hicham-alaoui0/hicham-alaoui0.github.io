import * as React from "react";
import { Dots, FaceText, Line, Solid } from "@/components/iso/react/draw";
import { BASE_ART, COIN_ORDER, COLUMN_ART, COUNTER_ART, PAN_ART, RACK_ART, SCALE_ART, STOP_ART, SWITCH_ART } from "./geometry";
import { BalanceLive } from "./live";

/** Static parts, built on the server and handed to the live component in painter's order. */

const BASE = (
  <g key="base">
    <path className="iso-halo" d={BASE_ART.halo} />
    {BASE_ART.feet.map((parts, i) => (
      <g key={i}>
        {parts.map((paths, part) => (
          <Solid key={part} paths={paths} tone={part ? "mid" : "lo"} crease="faint" />
        ))}
      </g>
    ))}
    <Line d={BASE_ART.footKnurls} tone="faint" />
    <Solid paths={BASE_ART.slab} tone="mid" crease="faint" />
    <Line d={BASE_ART.groove} tone="lo" />
    <Line d={BASE_ART.screwRings} tone="lo" />
    <Dots points={BASE_ART.screws} size={0.5} tone="mid" />
    <Solid paths={BASE_ART.label} tone="lo" crease="faint" />
    <Line d={BASE_ART.labelRule} tone="lo" free />
    <Dots points={BASE_ART.labelScrews} size={0.45} tone="mid" />
    <Solid paths={BASE_ART.vial} tone="mid" crease="faint" inner={<Line d={BASE_ART.vialBand} tone="faint" />} />
    <Line d={BASE_ART.vialGlass} tone="lo" />
    <Line d={BASE_ART.vialMark} tone="faint" />
    <Dots points={BASE_ART.bubble} size={0.9} tone="hi" />
  </g>
);

const STOPS = (
  <g key="stops">
    {STOP_ART.map((stop, i) => (
      <g key={i}>
        <Solid paths={stop.collar} tone="lo" crease="faint" />
        <Solid paths={stop.post} tone="mid" crease="none" inner={<Line d={stop.postSeam} tone="faint" />} />
        <Solid paths={stop.pad} tone="mid" crease="faint" />
        <Line d={stop.padRing} tone="faint" />
      </g>
    ))}
  </g>
);

const COLUMN = (
  <g key="column">
    <Solid paths={COLUMN_ART.collar} tone="mid" crease="faint" />
    <Dots points={COLUMN_ART.collarScrews} size={0.45} tone="mid" />
    <Solid paths={COLUMN_ART.post} tone="mid" crease="none" inner={<Line d={COLUMN_ART.seams} tone="faint" />} />
    <Solid paths={COLUMN_ART.bearing} tone="mid" crease="faint" inner={<Line d={COLUMN_ART.bearingSeam} tone="faint" />} />
    <Line d={COLUMN_ART.agate} tone="lo" />
    <Solid paths={COLUMN_ART.bracket} tone="mid" crease="faint" />
  </g>
);

const SCALE = (
  <g key="scale">
    <Solid paths={SCALE_ART.plate} tone="mid" crease="faint" />
    <path className="bal-zone" d={SCALE_ART.zoneFill} />
    <Line d={SCALE_ART.rule} tone="lo" />
    <Line d={SCALE_ART.minor} tone="lo" />
    <Line d={SCALE_ART.major} tone="hi" />
    <Line d={SCALE_ART.zone} tone="mid" />
    <Line d={SCALE_ART.zero} tone="hi" />
    <Dots points={SCALE_ART.screws} size={0.45} tone="mid" />
    <FaceText transform={SCALE_ART.luck} size={3.6} tone="mid" anchor="middle">
      COULD BE LUCK
    </FaceText>
    {SCALE_ART.real.map((transform, i) => (
      <FaceText key={i} transform={transform} size={4} tone="hi" anchor="middle">
        REAL
      </FaceText>
    ))}
  </g>
);

const panBack = (side: 0 | 1) => {
  const pan = PAN_ART[side]!;
  return (
    <g key={`pan-back-${side}`}>
      <Line d={pan.backChains} tone="mid" />
      {pan.lugsBack.map((paths, i) => (
        <Solid key={i} paths={paths} tone="mid" crease="none" />
      ))}
      <Solid paths={pan.pan} tone="mid" crease="faint" />
      <Line d={pan.panRing} tone="faint" />
      <text className={`iso-face-text bal-letter bal-${side ? "b" : "a"}`} transform={pan.letter} fontSize={8} textAnchor="middle">
        {side ? "B" : "A"}
      </text>
    </g>
  );
};

const panFront = (side: 0 | 1) => {
  const pan = PAN_ART[side]!;
  return (
    <g key={`pan-front-${side}`}>
      <Line d={pan.frontChains} tone="mid" />
      {pan.lugsFront.map((paths, i) => (
        <Solid key={i} paths={paths} tone="mid" crease="none" />
      ))}
      <Solid paths={pan.spreader} tone="mid" crease="faint" />
      <Solid paths={pan.rod} tone="mid" crease="none" />
      <Solid paths={pan.stirrup} tone="mid" crease="faint" />
      <Dots points={pan.stirrupScrews} size={0.4} tone="mid" />
    </g>
  );
};

// one element per coin slot, in painter's order on its pan
const coinsOf = (side: 0 | 1) =>
  COIN_ORDER.map((k) => {
    const coin = PAN_ART[side]!.coins[k]!;
    return (
      <g key={`coin-${side}-${k}`} className={`bal-coin bal-${side ? "b" : "a"}`}>
        <Solid paths={coin.body} tone="hi" crease="lo" inner={<Line d={coin.face} tone="lo" />} />
      </g>
    );
  });

const RACK = (
  <g key="rack">
    <Solid paths={RACK_ART.tray} tone="mid" crease="faint" />
    <Line d={RACK_ART.recess} tone="faint" />
    <Line d={RACK_ART.holes} tone="lo" />
  </g>
);

const COUNTER = (
  <g key="counter">
    <Solid paths={COUNTER_ART.box} tone="mid" crease="faint" inner={<Line d={COUNTER_ART.seam} tone="faint" />} />
    <Dots points={COUNTER_ART.screws} size={0.45} tone="mid" />
    <Line d={COUNTER_ART.buttonCollar} tone="lo" />
    <Solid paths={COUNTER_ART.button} tone="mid" crease="faint" />
    {COUNTER_ART.windows.map((w, i) => (
      <g key={i}>
        <path className="bal-window" d={w.floor} />
        <path className="bal-window-wall" d={w.wall} />
        <path className="iso-line" data-tone="lo" d={w.edge} />
      </g>
    ))}
    {COUNTER_ART.letters.map((transform, i) => (
      <text key={i} className={`iso-face-text bal-letter bal-${i ? "b" : "a"}`} transform={transform} fontSize={4.2} textAnchor="middle">
        {i ? "B" : "A"}
      </text>
    ))}
  </g>
);

const SWITCH = (
  <g key="switch">
    <Solid paths={SWITCH_ART.plate} tone="lo" crease="faint" />
    <Dots points={SWITCH_ART.detents} size={0.6} tone="mid" />
    <Line d={SWITCH_ART.home} tone="mid" />
    <Solid paths={SWITCH_ART.skirt} tone="mid" crease="faint" />
    <Solid paths={SWITCH_ART.knob} tone="mid" crease="faint" inner={<Line d={SWITCH_ART.knurl} tone="faint" />} />
    <Line d={SWITCH_ART.cap} tone="faint" />
  </g>
);

const LABEL =
  "An equal-arm balance that compares two versions of a RAG system on the same questions. A rack holds one token per question. " +
  "Questions both versions got right, or both got wrong, stay in the rack. Each question only one version got right becomes a coin on that version's pan: A on the left, B on the right. " +
  "The beam tips toward the heavier pan, and the needle reads the exact McNemar p-value on a scale whose long marks are p = 0.05. A counter shows the coins on each pan, and a switch on the base picks one of nine comparisons.";

export function BalanceArt() {
  return (
    <BalanceLive
      label={LABEL}
      base={BASE}
      stops={STOPS}
      column={COLUMN}
      scale={SCALE}
      panBack={[panBack(0), panBack(1)]}
      panFront={[panFront(0), panFront(1)]}
      coins={[coinsOf(0), coinsOf(1)]}
      order={COIN_ORDER}
      rack={RACK}
      counter={COUNTER}
      digits={COUNTER_ART.windows.map((w) => w.digits)}
      dial={SWITCH}
    />
  );
}
