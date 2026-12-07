import React from "react";
import { Series, getInputProps } from "remotion";
import { Gancho } from "./Gancho";
import { CadeiaFalhas } from "./CadeiaFalhas";
import { Cabine } from "./Cabine";
import { Grafico } from "./Grafico";
import { Encerramento } from "./Encerramento";

// Previa animada: as 5 cenas em sequencia, com os mesmos dados ilustrativos das previas estaticas.
export const Montagem: React.FC<{ cenas: Record<string, any> }> = ({ cenas }) => {
  const zonas = Boolean(getInputProps().zonas);
  return (
    <Series>
      <Series.Sequence durationInFrames={150}>
        <Gancho {...cenas.gancho} zonas={zonas} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={150}>
        <CadeiaFalhas {...cenas.cadeia} zonas={zonas} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={150}>
        <Cabine {...cenas.cabine} zonas={zonas} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={150}>
        <Grafico {...cenas.grafico} zonas={zonas} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={150}>
        <Encerramento {...cenas.encerramento} zonas={zonas} />
      </Series.Sequence>
    </Series>
  );
};
