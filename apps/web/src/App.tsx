import { useMemo, useState } from "react";
import {
  buildBaseCabinet,
  type BaseCabinetInput,
} from "@cabix/core";
import CadViewport from "./CadViewport";

const initialInput: BaseCabinetInput = {
  widthMm: 600,
  heightMm: 720,
  depthMm: 560,
  boardThicknessMm: 18,
  backThicknessMm: 3,
  shelfCount: 1,
};

type DimensionKey = "widthMm" | "heightMm" | "depthMm" | "boardThicknessMm" | "backThicknessMm";

function NumberField({
  label,
  value,
  min,
  max,
  suffix = "mm",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="number-input">
        <input
          type="number"
          min={min}
          max={max}
          step="1"
          value={value}
          onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        />
        <small>{suffix}</small>
      </div>
    </label>
  );
}

export default function App() {
  const [input, setInput] = useState<BaseCabinetInput>(initialInput);

  const result = useMemo(
    () => buildBaseCabinet(input),
    [
      input.widthMm,
      input.heightMm,
      input.depthMm,
      input.boardThicknessMm,
      input.backThicknessMm,
      input.shelfCount,
    ],
  );

  const updateDimension = (key: DimensionKey, value: number) => {
    setInput((current) => ({ ...current, [key]: value }));
  };

  const reset = () => setInput(initialInput);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">C</div>
          <div>
            <strong>CABIX</strong>
            <span>PARAMETRIC STUDIO</span>
          </div>
        </div>
        <div className="topbar-right">
          <span className="status-dot" />
          <span>LOCAL ENGINE</span>
          <span className="version-tag">CORE 0.1.0</span>
        </div>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">FURNITURE CAD / CAM</p>
          <h1>Parametric cabinet builder</h1>
          <p className="intro-copy">
            Change the cabinet dimensions. The carcass geometry and cut list recalculate instantly.
          </p>
        </div>
        <button className="reset-button" type="button" onClick={reset}>Reset parameters</button>
      </section>

      <section className="workspace">
        <aside className="panel controls-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">01 / PARAMETERS</p>
              <h2>Cabinet dimensions</h2>
            </div>
            <span className="edit-indicator">LIVE</span>
          </div>

          <div className="field-grid">
            <NumberField label="Width" value={input.widthMm} min={200} max={2400}
              onChange={(value) => updateDimension("widthMm", value)} />
            <NumberField label="Height" value={input.heightMm} min={200} max={2400}
              onChange={(value) => updateDimension("heightMm", value)} />
            <NumberField label="Depth" value={input.depthMm} min={200} max={1200}
              onChange={(value) => updateDimension("depthMm", value)} />
            <NumberField label="Board thickness" value={input.boardThicknessMm} min={12} max={30}
              onChange={(value) => updateDimension("boardThicknessMm", value)} />
            <NumberField label="Back thickness" value={input.backThicknessMm ?? 3} min={3} max={12}
              onChange={(value) => updateDimension("backThicknessMm", value)} />
            <label className="field">
              <span>Internal shelves</span>
              <div className="number-input">
                <input
                  type="number"
                  min={0}
                  max={12}
                  step="1"
                  value={input.shelfCount ?? 0}
                  onChange={(event) => setInput((current) => ({
                    ...current,
                    shelfCount: event.currentTarget.valueAsNumber,
                  }))}
                />
                <small>pcs</small>
              </div>
            </label>
          </div>

          <div className="rule-note">
            <span className="note-icon">i</span>
            <p>
              Rule set <strong>base-carcass-001</strong>. Side panels run full height;
              top and bottom fit between the sides. The rear panel fits inside the carcass.
            </p>
          </div>

          {result.ok ? (
            <div className="metrics">
              <div>
                <span>PARTS</span>
                <strong>{result.totals.partCount}</strong>
              </div>
              <div>
                <span>PANEL AREA</span>
                <strong>{result.totals.panelAreaM2.toFixed(3)} <small>m²</small></strong>
              </div>
              <div>
                <span>PANEL VOLUME</span>
                <strong>{result.totals.panelVolumeM3.toFixed(4)} <small>m³</small></strong>
              </div>
            </div>
          ) : (
            <div className="error-box">
              <strong>Cannot build this configuration</strong>
              {result.diagnostics.map((diagnostic, index) => (
                <p key={diagnostic.code + index}>
                  {diagnostic.code}: {diagnostic.message}
                </p>
              ))}
            </div>
          )}
        </aside>

        <section className="panel viewport-panel">
          <div className="panel-heading viewport-heading">
            <div>
              <p className="eyebrow">02 / 3D MODEL</p>
              <h2>Assembly preview</h2>
            </div>
            <span className="viewport-hint">DRAG TO ORBIT · SCROLL TO ZOOM</span>
          </div>
          {result.ok ? (
            <>
              <CadViewport parts={result.parts} cabinetSize={result.envelopeMm} />
              <div className="viewport-footer">
                <span><i className="legend-swatch carcass" /> CARCASS</span>
                <span><i className="legend-swatch back" /> BACK PANEL</span>
                <span className="dimension-readout">
                  {result.envelopeMm.width} × {result.envelopeMm.height} × {result.envelopeMm.depth} mm
                </span>
              </div>
            </>
          ) : (
            <div className="empty-viewport">
              <div className="empty-icon">!</div>
              <strong>3D model unavailable</strong>
              <span>Fix the dimension errors to regenerate the assembly.</span>
            </div>
          )}
        </section>
      </section>

      <section className="panel cutlist-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">03 / MANUFACTURING</p>
            <h2>Part schedule</h2>
          </div>
          <span className="schedule-count">{result.ok ? result.parts.length : 0} COMPONENTS</span>
        </div>

        {result.ok ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>PART ID</th>
                  <th>DESCRIPTION</th>
                  <th>CUT SIZE (W × H × T)</th>
                  <th>POSITION (X, Y, Z)</th>
                </tr>
              </thead>
              <tbody>
                {result.parts.map((part) => (
                  <tr key={part.id}>
                    <td className="part-id">{part.id}</td>
                    <td>{part.label}</td>
                    <td className="numeric">
                      {part.cutSizeMm.width} × {part.cutSizeMm.height} × {part.cutSizeMm.thickness}
                    </td>
                    <td className="numeric muted">
                      {part.positionMm.x}, {part.positionMm.y}, {part.positionMm.z}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-empty">A valid cabinet configuration is required to generate parts.</div>
        )}
      </section>

      <footer className="app-footer">
        <span>CABIX PARAMETRIC CAD</span>
        <span>ALL DIMENSIONS IN MILLIMETRES · RULE SET BASE-CARCASS-001</span>
      </footer>
    </main>
  );
}
