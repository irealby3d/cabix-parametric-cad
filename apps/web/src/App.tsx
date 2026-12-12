import { useCallback, useMemo, useState } from "react";
import { buildBaseCabinet, type BaseCabinetInput } from "@cabix/core";
import CadViewport from "./CadViewport";
import ExternalCadViewport from "./ExternalCadViewport";
import { loadExternalCadFile, panelKey, panelNumber, type ExternalCadDocument } from "./importers/externalCad";

const initial: BaseCabinetInput = { widthMm: 600, heightMm: 720, depthMm: 560, boardThicknessMm: 18, backThicknessMm: 3, shelfCount: 1 };
const STORE = "cabix.editor.project.v1";
type Key = "widthMm" | "heightMm" | "depthMm" | "boardThicknessMm" | "backThicknessMm";
type View = "iso" | "front" | "top";
const finishes = [
  { id: "oak", name: "Tabiiy eman", code: "N-01", color: "#c7a77f" },
  { id: "white", name: "Mat oq", code: "W-02", color: "#d7d9d6" },
  { id: "graphite", name: "Grafit", code: "G-03", color: "#59636d" },
  { id: "walnut", name: "Yong‘oq", code: "O-04", color: "#89664b" },
];

function Glyph({ children }: { children: string }) {
  return <span className="glyph" aria-hidden="true">{children}</span>;
}
function Field({ label, value, min, max, change }: { label: string; value: number; min: number; max: number; change: (n: number) => void }) {
  return <label className="field"><span>{label}</span><div className="field-input"><input type="number" min={min} max={max} value={value} onChange={e => { const n = e.currentTarget.valueAsNumber; if (Number.isFinite(n)) change(n); }} /><small>mm</small></div></label>;
}

export default function App() {
  const [input, setInput] = useState<BaseCabinetInput>(initial);
  const [finishId, setFinishId] = useState("oak");
  const [view, setView] = useState<View>("iso");
  const [leftTab, setLeftTab] = useState<"library" | "project">("library");
  const [bottomTab, setBottomTab] = useState<"parts" | "summary">("parts");
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [status, setStatus] = useState("O‘zgarishlar saqlanmagan");
  const [modules, setModules] = useState([{ id: "K01", name: "Korpus 01", x: 0, z: 0 }]);
  const [activeModuleId, setActiveModuleId] = useState("K01");
  const [importedDocument, setImportedDocument] = useState<ExternalCadDocument | null>(null);
  const [selectedImportedPanelId, setSelectedImportedPanelId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const activeModule = modules.find(module => module.id === activeModuleId) ?? modules[0];
  const selectedImportedPanel = importedDocument?.panels.find((panel, index) => panelKey(panel, index) === selectedImportedPanelId) ?? importedDocument?.panels[0] ?? null;
  const importFile = async (file?: File) => {
    if (!file) return;
    setImportError(null); setStatus("CAD fayl ochilmoqda…");
    try {
      const document = await loadExternalCadFile(file);
      setImportedDocument(document);
      setSelectedImportedPanelId(document.panels[0] ? panelKey(document.panels[0], 0) : null);
      setLeftTab("project"); setBottomTab("parts");
      setStatus(`Import: ${document.panels.length} detal, ${document.furn_meshes.length} 3D furnitura`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Noma’lum import xatosi";
      setImportError(message); setStatus("CAD import amalga oshmadi");
    }
  };
  const result = useMemo(() => buildBaseCabinet(input), [input.widthMm, input.heightMm, input.depthMm, input.boardThicknessMm, input.backThicknessMm, input.shelfCount]);
  const finish = finishes.find(f => f.id === finishId) ?? finishes[0];
  const change = (key: Key, value: number) => { setInput(v => ({ ...v, [key]: value })); setStatus("Saqlanmagan o‘zgarishlar"); };
  const setWidth = (width: number) => change("widthMm", width);
  const assemblyParts = result.ok ? modules.flatMap(module => result.parts.map(part => ({
    ...part, id: module.id + ":" + part.id, label: module.name + " · " + part.label,
    positionMm: { x: part.positionMm.x + module.x, y: part.positionMm.y, z: part.positionMm.z + module.z },
  }))) : [];
  const assemblyWidth = Math.max(input.widthMm, ...modules.map(module => module.x + input.widthMm));
  const assemblyDepth = Math.max(input.depthMm, ...modules.map(module => module.z + input.depthMm));
  const addModule = () => {
    if (modules.length >= 12) return;
    const number = Math.max(0, ...modules.map(module => Number(module.id.slice(1)) || 0)) + 1;
    const id = "K" + String(number).padStart(2, "0");
    const x = Math.max(0, ...modules.map(module => module.x + input.widthMm + 2));
    setModules(current => [...current, { id, name: "Korpus " + String(number).padStart(2, "0"), x, z: 0 }]);
    setActiveModuleId(id); setLeftTab("project"); setStatus("Saqlanmagan o‘zgarishlar");
  };
  const removeModule = (id: string) => {
    if (modules.length <= 1) return;
    const next = modules.filter(module => module.id !== id);
    setModules(next);
    if (activeModuleId === id) setActiveModuleId(next[0].id);
    setStatus("Saqlanmagan o‘zgarishlar");
  };
  const arrangeModules = () => {
    setModules(current => [...current].sort((a,b) => a.x-b.x).map((module,index) => ({ ...module, x:index*(input.widthMm+2), z:0 })));
    setStatus("Modullar tekis joylashtirildi");
  };
  const handleModuleMove = useCallback((id: string, x: number, z: number) => {
    setModules(current => {
      const others = current.filter(module => module.id !== id);
      let sx = Math.max(0,x), sz = Math.max(0,z), best = 70;
      for (const other of others) for (const candidate of [other.x+input.widthMm+2,Math.max(0,other.x-input.widthMm-2)]) {
        const distance = Math.hypot(candidate-sx,sz);
        if (distance < best) { best=distance; sx=candidate; sz=other.z; }
      }
      sx=Math.round(sx/10)*10; sz=Math.round(sz/10)*10;
      return current.map(module => module.id===id ? {...module,x:sx,z:sz} : module);
    });
    setStatus("Modul joylashuvi yangilandi");
  },[input.widthMm]);
  const save = () => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ format: "cabix-project", version: 1, name: "Oshxona loyihasi", updatedAt: new Date().toISOString(), module: "base-carcass-001", input, finishId, modules }));
      setStatus("Brauzerda saqlandi");
    } catch { setStatus("Saqlash imkonsiz — brauzer xotirasini tekshiring"); }
  };
  const exportJson = () => {
    const payload = { format: "cabix-project", version: 1, name: "Oshxona loyihasi", exportedAt: new Date().toISOString(), module: "base-carcass-001", input, finish, modules, parts: assemblyParts };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "cabix-oshxona-loyihasi.json"; a.click(); URL.revokeObjectURL(url);
  };
  const counts = result.ok ? result.parts.reduce<Record<string, number>>((acc, p) => { acc[p.kind] = (acc[p.kind] ?? 0) + 1; return acc; }, {}) : {};

  return <main className="cad-app">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">C</div><div><strong>CABIX</strong><small>FURNITURE WORKSPACE</small></div><i className="header-divider" /><div className="project"><small>LOYIHA</small><strong>Oshxona loyihasi <span>⌄</span></strong></div></div>
      <div className="top-status"><i /> {importedDocument ? "Tashqi CAD modeli" : "Parametrik dvigatel faol"} <b /> <span>{importError ?? status}</span></div>
      <div className="actions"><input id="cad-import-input" type="file" accept=".json,.gz,.json.gz,application/json,application/gzip" hidden onChange={event => { const file = event.currentTarget.files?.[0]; void importFile(file); event.currentTarget.value = ""; }} /><button className="btn ghost import-button" onClick={() => { if (importedDocument) { setImportedDocument(null); setSelectedImportedPanelId(null); setImportError(null); setStatus("Parametrik loyihaga qaytildi"); } else document.getElementById("cad-import-input")?.click(); }}>{importedDocument ? "Modelni yopish" : "＋ CAD import"}</button><button className="btn ghost" onClick={() => { setInput(initial); setFinishId("oak"); setModules([{ id: "K01", name: "Korpus 01", x: 0, z: 0 }]); setActiveModuleId("K01"); setSelectedPart(null); setStatus("Saqlanmagan o‘zgarishlar"); }}>Qayta tiklash</button><button className="btn ghost" onClick={exportJson}><Glyph>⇩</Glyph> JSON eksport</button><button className="btn primary" onClick={save}><Glyph>▣</Glyph> Saqlash</button></div>
    </header>

    <nav className="toolbar">
      <div className="tool-group"><button className="tool active"><Glyph>↖</Glyph> Tanlash</button><button className="tool"><Glyph>⌗</Glyph> O‘lchov</button><button className="tool"><Glyph>◉</Glyph> Ko‘rinish</button></div>
      <div className="toolbar-context"><small>FAOL MODUL</small><b>›</b><strong>{importedDocument ? String(importedDocument.info.article ?? importedDocument.info.order ?? "Import qilingan CAD model") : `Pastki shkaf · ${activeModule.name}`}</strong><span>{importedDocument ? `${importedDocument.panels.length} detal · ${importedDocument.furn_meshes.length} mesh` : `${input.widthMm} × ${input.heightMm} × ${input.depthMm} mm`}</span></div>
      <div className="toolbar-units"><small>BIRLIK</small><b>MM</b><i /> 100%</div>
    </nav>

    <section className="workspace">
      <aside className="left-panel">
        <div className="left-tabs"><button className={leftTab === "library" ? "active" : ""} onClick={() => setLeftTab("library")}><Glyph>▦</Glyph> Kutubxona</button><button className={leftTab === "project" ? "active" : ""} onClick={() => setLeftTab("project")}><Glyph>▱</Glyph> Loyiha</button></div>
        {leftTab === "library" ? <div className="left-content">
          <div className="panel-title"><div><small>MODULLAR</small><h2>Modul kutubxonasi</h2></div><em>01 / 04</em></div>
          <div className="search"><Glyph>⌕</Glyph><input placeholder="Modul qidirish..." /><kbd>⌘ K</kbd></div>
          <div className="subheading">KORPUS MODULLARI</div>
          <button className="module-card active" onClick={() => setWidth(600)}><div className="module-art"><i /><i /><b /></div><span><strong>Pastki shkaf</strong><small>Universal korpus · 720 mm</small><em>● Ishlatish mumkin</em></span><mark>✓</mark></button>
          <button className="module-card" onClick={() => setWidth(800)}><div className="module-art wide"><i /><i /><b /></div><span><strong>Keng modul</strong><small>800 mm kenglikdagi korpus</small><em>● Shu qoida asosida</em></span></button>
          <button className="add-module-card" onClick={addModule}>＋ Yana pastki shkaf qo‘shish</button>
          <div className="subheading later">KEYINGI MODULLAR</div>
          <div className="locked"><b>▦</b><span><strong>Yuqori shkaf</strong><small>Ishlab chiqilmoqda</small></span><em>SOON</em></div>
          <div className="locked"><b>⌑</b><span><strong>Burchak moduli</strong><small>Ishlab chiqilmoqda</small></span><em>SOON</em></div>
          <div className="locked"><b>▤</b><span><strong>Penal / Kolonna</strong><small>Ishlab chiqilmoqda</small></span><em>SOON</em></div>
          <div className="info-note"><b>i</b><span>Hozir universal korpus generatori faol. Boshqa modul turlari alohida konstruksiya qoidalari bilan qo‘shiladi.</span></div>
        </div> : <div className="left-content">
          <div className="panel-title"><div><small>STRUKTURA</small><h2>Loyiha daraxti</h2></div><em>01</em></div>
          <div className="tree-root">▰ <strong>Oshxona loyihasi</strong></div>
          <div className="module-tree-actions"><button onClick={addModule}>＋ Modul qo‘shish</button><button onClick={arrangeModules}>Snap / tekislash</button></div>
          {modules.map(module => <div key={module.id} className={activeModuleId===module.id ? "assembly-node active" : "assembly-node"}>
            <button className="assembly-select" onClick={() => setActiveModuleId(module.id)}>▣ <span><strong>{module.name}</strong><small>X: {module.x} · Z: {module.z} mm</small></span></button>
            <div className="assembly-controls"><button title="Chapga" onClick={() => handleModuleMove(module.id,module.x-input.widthMm-2,module.z)}>←</button><button title="O‘ngga" onClick={() => handleModuleMove(module.id,module.x+input.widthMm+2,module.z)}>→</button><button title="O‘chirish" disabled={modules.length<=1} onClick={() => removeModule(module.id)}>×</button></div>
          </div>)}
          {result.ok && result.parts.map(p => <button key={p.id} className={selectedPart===activeModuleId+":"+p.id ? "tree-part chosen" : "tree-part"} onClick={() => setSelectedPart(activeModuleId+":"+p.id)}>└ {p.label}</button>)}
          <div className="tree-total"><span>MODULLAR / DETALLAR</span><strong>{modules.length} / {assemblyParts.length}</strong></div>
        </div>}
      </aside>

      <section className="viewport-panel">
        <div className="viewport-head">
          <div className="view-heading"><i /><span><strong>3D ish maydoni</strong><small>Parametrik ko‘rinish</small></span></div>
          <div className="view-switch"><button className={view === "iso" ? "active" : ""} onClick={() => setView("iso")}>3D</button><button className={view === "front" ? "active" : ""} onClick={() => setView("front")}>Old</button><button className={view === "top" ? "active" : ""} onClick={() => setView("top")}>Tepa</button></div>
          <div className="view-hint">SUDRANG · AYLANDIRING · YAQINLASHTIRING</div>
        </div>
        <div className="canvas-wrap">
          {importedDocument ? <ExternalCadViewport document={importedDocument} selectedPanelId={selectedImportedPanelId} viewPreset={view} onSelect={setSelectedImportedPanelId} /> : result.ok ? <CadViewport parts={result.parts} modules={modules} cabinetSize={{ width: assemblyWidth, height: result.envelopeMm.height, depth: assemblyDepth }} viewPreset={view} finishColor={finish.color} selectedPartId={selectedPart} onModuleMove={handleModuleMove} /> : <div className="canvas-error"><strong>Modelni qurib bo‘lmadi</strong>{result.diagnostics.map((d, i) => <p key={d.code + i}>{d.message}</p>)}</div>}
          <div className="canvas-label"><b>{importedDocument ? "IMPORTED MODEL" : "MODEL 01"}</b><span>{importedDocument ? String(importedDocument.info.article ?? importedDocument.info.order ?? "EXTERNAL CAD") : "BASE CARCASS / 001"}</span></div>
          <div className="canvas-corner">WORLD SPACE · MM</div>
          <div className="canvas-live"><i /> REALTIME VIEWPORT</div>
        </div>
        <div className="viewport-foot"><div><span><i className="swatch board" /> Korpus plitasi</span><span><i className="swatch back" /> Orqa devor</span><span><i className="swatch selected" /> Tanlangan detal</span></div><strong>{importedDocument ? `${importedDocument.panels.length} detal · ${importedDocument.furn_meshes.length} furnitura mesh` : `${modules.length} modul · ${assemblyWidth} × ${input.heightMm} × ${assemblyDepth} mm`}</strong></div>
      </section>

      <aside className="right-panel">
        <div className="inspector-head"><div><small>INSPEKTOR</small><h2>Xususiyatlar</h2></div><span>⚙</span></div>
        <div className="inspector-scroll">{importedDocument ? <section className="inspector-section import-inspector">
            <div className="section-title"><b>◈</b><strong>Import qilingan model</strong><em>CAD</em></div>
            <div className="import-summary"><strong>{String(importedDocument.info.article ?? importedDocument.info.order ?? "CAD model")}</strong><small>{importedDocument.panels.length} ta panel · {importedDocument.furn_meshes.length} ta 3D mesh</small><small>{importedDocument.fittings.length} ta furnitura yozuvi · {importedDocument.specification.length} ta spetsifikatsiya · {importedDocument.dims.length} o‘lchov</small></div>
            <div className="import-panel-list"><small>PANELLAR</small>{importedDocument.panels.map((panel, index) => <button key={panelKey(panel, index)} className={selectedImportedPanelId === panelKey(panel, index) ? "active" : ""} onClick={() => setSelectedImportedPanelId(panelKey(panel, index))}><span><strong>{panel.des ?? panelKey(panel, index)}</strong><small>{panel.name ?? "Panel"} · {panel.mat ?? "Material yo‘q"}</small></span><em>{panelNumber(panel, "w")} × {panelNumber(panel, "h")} × {panelNumber(panel, "thick")}</em></button>)}</div>
            {selectedImportedPanel && <div className="import-panel-detail"><small>TANLANGAN DETAL</small><strong>{selectedImportedPanel.des ?? selectedImportedPanel.name ?? "Panel"}</strong><span>{selectedImportedPanel.mat ?? "Material ko‘rsatilmagan"}</span><span>O‘lcham: {panelNumber(selectedImportedPanel, "w")} × {panelNumber(selectedImportedPanel, "h")} × {panelNumber(selectedImportedPanel, "thick")} mm</span><span>3D pozitsiya: {selectedImportedPanel.pos?.map(value => Number(value).toFixed(2)).join(" / ") ?? "—"}</span><span>Quaternion: {selectedImportedPanel.quat?.map(value => Number(value).toFixed(5)).join(" / ") ?? "—"}</span><span>Kromka: {Array.isArray(selectedImportedPanel.butts) ? selectedImportedPanel.butts.length : 0} · Paz: {Array.isArray(selectedImportedPanel.pockets) ? selectedImportedPanel.pockets.length : 0} · Teshik: {Array.isArray(selectedImportedPanel.holes) ? selectedImportedPanel.holes.length : 0} · Faskalar: {Array.isArray(selectedImportedPanel.bevels) ? selectedImportedPanel.bevels.length : 0}</span><span>Kesimlar: {Array.isArray(selectedImportedPanel.cuts) ? selectedImportedPanel.cuts.length : 0} · Kontur nuqtalari: {Array.isArray(selectedImportedPanel.poly) ? selectedImportedPanel.poly.length : 0}</span></div>}
            <div className="import-summary"><small>Format: JSON / GZIP · Koordinatalar: mm</small><small>Import brauzer ichida amalga oshadi; serverga yuborilmaydi.</small></div>
          </section> : <>
          <section className="inspector-section">
            <div className="section-title"><b>◈</b><strong>Modul parametrlari</strong><em>01</em></div>
            <div className="object-row"><div className="object-art"><i /><i /><b /></div><span><strong>Pastki shkaf</strong><small>Parametrik korpus</small></span></div>
            <div className="field-grid">
              <Field label="Eni (W)" value={input.widthMm} min={200} max={2400} change={n => change("widthMm", n)} />
              <Field label="Balandligi (H)" value={input.heightMm} min={200} max={2400} change={n => change("heightMm", n)} />
              <Field label="Chuqurligi (D)" value={input.depthMm} min={200} max={1200} change={n => change("depthMm", n)} />
            </div>
            <div className="presets"><small>TEZKOR EN</small>{[450, 600, 800].map(w => <button className={input.widthMm === w ? "active" : ""} key={w} onClick={() => setWidth(w)}>{w}</button>)}</div>
          </section>
          <section className="inspector-section">
            <div className="section-title"><b>◫</b><strong>Material va qalinlik</strong><em>02</em></div>
            <label className="select-label">Korpus materiali<select value={finishId} onChange={e => { setFinishId(e.target.value); setStatus("Saqlanmagan o‘zgarishlar"); }}>{finishes.map(f => <option key={f.id} value={f.id}>{f.name} · {f.code}</option>)}</select></label>
            <div className="swatches">{finishes.map(f => <button key={f.id} title={f.name} aria-label={f.name} className={finishId === f.id ? "active" : ""} style={{ background: f.color }} onClick={() => { setFinishId(f.id); setStatus("Saqlanmagan o‘zgarishlar"); }} />)}<span>{finish.name}</span></div>
            <div className="field-grid">
              <Field label="Plita qalinligi" value={input.boardThicknessMm} min={12} max={30} change={n => change("boardThicknessMm", n)} />
              <Field label="Orqa devor" value={input.backThicknessMm ?? 3} min={3} max={12} change={n => change("backThicknessMm", n)} />
            </div>
          </section>
          <section className="inspector-section">
            <div className="section-title"><b>⌗</b><strong>Ichki tuzilma</strong><em>03</em></div>
            <div className="shelf-row"><span><strong>Tokchalar soni</strong><small>Ichki gorizontal detallar</small></span><div className="stepper"><button onClick={() => { setInput(v => ({ ...v, shelfCount: Math.max(0, (v.shelfCount ?? 0) - 1) })); setStatus("Saqlanmagan o‘zgarishlar"); }}>−</button><b>{input.shelfCount ?? 0}</b><button onClick={() => { setInput(v => ({ ...v, shelfCount: Math.min(12, (v.shelfCount ?? 0) + 1) })); setStatus("Saqlanmagan o‘zgarishlar"); }}>+</button></div></div>
            <div className="rule-note"><b>✓</b><span><strong>base-carcass-001</strong><small>Yon panellar to‘liq balandlikda. Yuqori va pastki panellar yonlar orasida joylashadi.</small></span></div>
          </section>
          {selectedPart && <div className="selected-detail"><small>TANLANGAN DETAL</small><strong>{selectedPart}</strong><button onClick={() => setSelectedPart(null)}>Tanlovni bekor qilish</button></div>}
        </>}</div>
        <div className="inspector-status"><span><i /> LIVE PARAMETRIC</span><b>MM</b></div>
      </aside>
    </section>

    <section className="bottom-panel">
      <div className="bottom-head"><div className="bottom-tabs"><button className={bottomTab === "parts" ? "active" : ""} onClick={() => setBottomTab("parts")}>▤ Detallar ro‘yxati <em>{importedDocument ? importedDocument.panels.length : result.ok ? result.parts.length : 0}</em></button><button className={bottomTab === "summary" ? "active" : ""} onClick={() => setBottomTab("summary")}>▦ Hisobot</button></div><small>{importedDocument ? "MANBA CAD FAYLDAN O‘QILDI · O‘LCHAMLAR MM DA" : `${modules.length} MODUL · AVTOMATIK HISOBLANGAN · KESISH O‘LCHAMLARI MM DA`}</small></div>
      {bottomTab === "parts" ? importedDocument ? <div className="parts-scroll"><table><thead><tr><th>№</th><th>DETAL ID</th><th>NOMI</th><th>MATERIAL</th><th>W</th><th>H</th><th>QALINLIK</th><th>KROMKA / PAZ / TESHIK</th></tr></thead><tbody>{importedDocument.panels.map((panel, index) => <tr key={panelKey(panel, index)} className={selectedImportedPanelId === panelKey(panel, index) ? "selected-row" : ""} onClick={() => setSelectedImportedPanelId(panelKey(panel, index))}><td>{String(index + 1).padStart(2, "0")}</td><td className="part-id">{panel.des ?? panelKey(panel, index)}</td><td>{panel.name ?? "Panel"}</td><td>{panel.mat ?? "—"}</td><td>{panelNumber(panel, "w")}</td><td>{panelNumber(panel, "h")}</td><td>{panelNumber(panel, "thick")}</td><td className="muted">{Array.isArray(panel.butts) ? panel.butts.length : 0} / {Array.isArray(panel.pockets) ? panel.pockets.length : 0} / {Array.isArray(panel.holes) ? panel.holes.length : 0}</td></tr>)}</tbody></table></div> : result.ok ? <div className="parts-scroll"><table><thead><tr><th>№</th><th>DETAL ID</th><th>NOMI</th><th>UZUNLIK</th><th>ENI</th><th>QALINLIK</th><th>X / Y / Z JOYLASHUVI</th></tr></thead><tbody>{assemblyParts.map((p, i) => <tr key={p.id} className={selectedPart === p.id ? "selected-row" : ""} onClick={() => setSelectedPart(p.id)}><td>{String(i + 1).padStart(2, "0")}</td><td className="part-id">{p.id}</td><td>{p.label}</td><td>{p.cutSizeMm.height}</td><td>{p.cutSizeMm.width}</td><td>{p.cutSizeMm.thickness}</td><td className="muted">{p.positionMm.x} / {p.positionMm.y} / {p.positionMm.z}</td></tr>)}</tbody></table></div> : <div className="empty-table">Detal ro‘yxati uchun avval o‘lchamlarni to‘g‘rilang.</div> : importedDocument ? <div className="summary-grid"><div><small>PANELLAR</small><strong>{importedDocument.panels.length}</strong></div><div><small>3D FURNITURA MESH</small><strong>{importedDocument.furn_meshes.length}</strong></div><div><small>FURNITURA YOZUVLARI</small><strong>{importedDocument.fittings.length}</strong></div><div><small>SPETSIFIKATSIYA</small><strong>{importedDocument.specification.length}</strong></div><div><small>O‘LCHOV CHIZIQLARI</small><strong>{importedDocument.dims.length}</strong></div><div><small>ANIMATSIYA</small><strong>{importedDocument.anims.length}</strong></div></div> :
        <div className="summary-grid"><div><small>DETALLAR SONI</small><strong>{result.ok ? result.totals.partCount * modules.length : "—"}</strong></div><div><small>PLITA YUZASI</small><strong>{result.ok ? (result.totals.panelAreaM2 * modules.length).toFixed(3) + " m²" : "—"}</strong></div><div><small>PLITA HAJMI</small><strong>{result.ok ? (result.totals.panelVolumeM3 * modules.length).toFixed(4) + " m³" : "—"}</strong></div><div><small>YON PANELLAR</small><strong>{counts.side ?? "—"}</strong></div><div><small>GORIZONTAL PANELLAR</small><strong>{counts.horizontal ?? "—"}</strong></div><div><small>TOKCHALAR</small><strong>{counts.shelf ?? "—"}</strong></div></div>}
    </section>

    <footer className="statusbar"><div><i /> CABIX ENGINE <b>0.1.0</b><span /> Konstruksiya qoidalari faol</div><div>WORLD · MM <span /> {assemblyParts.length} PARTS</div></footer>
  </main>;
}
