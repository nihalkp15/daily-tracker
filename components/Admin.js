"use client";
import { Card, Ic, I } from "./ui";
import SecurityCard from "./SecurityCard";

export default function Admin({ s, a, auth, pick }) {
  const mode = s.theme === "light" ? "light" : "dark";

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="g">
      <Card className="s6" i={0}>
        <h3>Appearance</h3>
        <p className="mu" style={{ margin: "4px 0 14px" }}>
          Monochrome glass interface with ambient aurora lighting.
        </p>
        <div className="seg-bin" role="group" aria-label="Theme mode">
          <button type="button" className={mode === "dark" ? "on" : ""} onClick={() => a.setTheme("dark")}>Dark</button>
          <button type="button" className={mode === "light" ? "on" : ""} onClick={() => a.setTheme("light")}>Light</button>
        </div>
      </Card>

      <Card className="s6" i={1}>
        <h3>Profile & Data</h3>
        <p className="mu" style={{ margin: "4px 0 14px" }}>
          Manage local snapshot backups, profile avatar, or reset sample data.
        </p>
        <div className="fa">
          <button type="button" className="ghost" onClick={pick}><Ic d={I.cam} s={15} /> Avatar</button>
          <button type="button" className="ghost" onClick={exportBackup}>Export JSON</button>
          {s.demo && (
            <button type="button" className="ghost" onClick={() => confirm("Remove demo data and start fresh?") && a.clearDemo()}>
              Clear demo data
            </button>
          )}
        </div>
      </Card>

      <SecurityCard s={s} a={a} auth={auth} cls="s12" i={2} />
    </div>
  );
}