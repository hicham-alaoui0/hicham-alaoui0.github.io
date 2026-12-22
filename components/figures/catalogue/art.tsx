import * as React from "react";
import { Dots, FaceText, Line, Solid } from "@/components/iso/react/draw";
import { BASE_ART, PRINTER_ART, RACK_ART, STAND_ART, TRAY_ART } from "./geometry";
import { CatalogueLive } from "./live";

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
    <Solid paths={BASE_ART.slab} tone="mid" crease="faint" />
    <Line d={BASE_ART.groove} tone="lo" />
    <Line d={BASE_ART.screwRings} tone="lo" />
    <Dots points={BASE_ART.screws} size={0.5} tone="mid" />
    <Solid paths={BASE_ART.name} tone="lo" crease="faint" />
    <Line d={BASE_ART.nameRules} tone="lo" free />
    <Dots points={BASE_ART.nameScrews} size={0.45} tone="mid" />
  </g>
);

const STAND = (
  <g key="stand">
    <Solid paths={STAND_ART.block} tone="mid" crease="faint" inner={<Line d={STAND_ART.seam} tone="faint" />} />
    <Line d={STAND_ART.slots} tone="lo" />
    <Dots points={STAND_ART.screws} size={0.45} tone="mid" />
  </g>
);

const QUESTION = (
  <g key="question">
    <Solid paths={STAND_ART.question} tone="hi" crease="lo" />
    <Line d={STAND_ART.questionRules} tone="lo" free />
    <FaceText transform={STAND_ART.questionMark} size={5} tone="hi">
      ?
    </FaceText>
  </g>
);

const REWRITE = (
  <g key="rewrite">
    <Solid paths={STAND_ART.rewrite} tone="hi" crease="lo" />
    <Line d={STAND_ART.rewriteRules} tone="lo" free />
  </g>
);

const NAMES = ["KEYWORD", "MEANING"];

const trayBack = (t: 0 | 1) => {
  const tray = TRAY_ART[t]!;
  return (
    <g key={`tray-back-${t}`}>
      <Solid paths={tray.floor} tone="lo" crease="faint" />
      <Solid paths={tray.back} tone="mid" crease="faint" />
      <Solid paths={tray.left} tone="mid" crease="faint" />
      <Solid paths={tray.rod} tone="mid" crease="none" />
    </g>
  );
};

const trayFront = (t: 0 | 1) => {
  const tray = TRAY_ART[t]!;
  return (
    <g key={`tray-front-${t}`}>
      <Solid paths={tray.right} tone="mid" crease="faint" />
      <Solid paths={tray.front} tone="mid" crease="faint" />
      <Dots points={tray.screws} size={0.45} tone="mid" />
      <Solid paths={tray.holder} tone="lo" crease="faint" />
      <text className={`iso-face-text cat-name cat-${t ? "meaning" : "keyword"}`} transform={tray.labelAt} fontSize={3.6} textAnchor="middle">
        {NAMES[t]}
      </text>
      <Solid paths={tray.knob} tone="mid" crease="faint" />
    </g>
  );
};

const trayCards = (t: 0 | 1) =>
  TRAY_ART[t]!.cards.map((card, i) => (
    <g key={`tray-${t}-card-${i}`} className="cat-card">
      <Solid paths={card.body} tone="mid" crease="faint" inner={<Line d={card.hole} tone="faint" />} />
      <path className={`cat-stripe cat-${t ? "meaning" : "keyword"}`} d={card.stripe} />
    </g>
  ));

const RACK = (
  <g key="rack">
    {RACK_ART.steps.map((step) => (
      <Solid key={step.rank} paths={step.paths} tone="mid" crease="faint" />
    ))}
    <Line d={RACK_ART.grooves} tone="lo" />
    <FaceText transform={RACK_ART.labelAt} size={2.6} tone="hi" anchor="middle">
      TOP 6
    </FaceText>
  </g>
);

const rackCards = RACK_ART.cards.map((card) => (
  <g key={`rack-card-${card.rank}`} className="cat-card">
    <Solid paths={card.body} tone="hi" crease="lo" />
    <Line d={card.rules} tone="faint" free />
  </g>
));

const PRINTER = (
  <g key="printer">
    <Solid paths={PRINTER_ART.body} tone="mid" crease="faint" inner={<Line d={PRINTER_ART.seam} tone="faint" />} />
    <Line d={PRINTER_ART.lid} tone="faint" />
    <Line d={PRINTER_ART.vents} tone="lo" />
    <Solid paths={PRINTER_ART.panel} tone="lo" crease="faint" />
    <FaceText transform={PRINTER_ART.labelAt} size={3.6} tone="hi" anchor="middle">
      ANSWER
    </FaceText>
    <Line d={PRINTER_ART.ledRing} tone="lo" />
    <Dots points={PRINTER_ART.screws} size={0.45} tone="mid" />
    <Line d={PRINTER_ART.slot} tone="lo" />
    <Line d={PRINTER_ART.slotInner} tone="faint" />
    <Solid paths={PRINTER_ART.knob} tone="mid" crease="faint" inner={<Line d={PRINTER_ART.knobKnurl} tone="faint" />} />
  </g>
);

const LABEL =
  "A library card catalogue that answers a question about index rulebooks. A question card and its rewrite stand on the left. " +
  "Two card trays, KEYWORD and MEANING, lift the cards their search finds, best first. The six best cards move to a stepped TOP 6 rack, " +
  "an ANSWER printer prints the reply, and each cited card is tagged by a check. Four real held-out questions are replayed.";

export function CatalogueArt() {
  return (
    <CatalogueLive
      label={LABEL}
      base={BASE}
      stand={STAND}
      question={QUESTION}
      rewrite={REWRITE}
      trayBack={[trayBack(0), trayBack(1)]}
      trayCards={[trayCards(0), trayCards(1)]}
      trayFront={[trayFront(0), trayFront(1)]}
      trayText={TRAY_ART.map((tray) => tray.cards.map((card) => ({ label: card.label, star: card.star })))}
      rack={RACK}
      rackCards={rackCards}
      rackText={RACK_ART.cards.map((card) => ({ rank: card.rank, label: card.label, star: card.star, tag: card.tag, dots: card.dots }))}
      printer={PRINTER}
      led={PRINTER_ART.led[0]!}
    />
  );
}
