"use client";
// Shared header for the Tasks section: big count, label, thin progress bar and action buttons.
export function Head({ done, total, label, empty, children }) {
  const p = total ? Math.round(done / total * 100) : 0;
  return (
    <div className="tk-head">
      <div className="tk-hl">
        {total > 0 ? <><span className="tk-big">{done}<em>/{total}</em></span><span className="tk-sub">{label}</span><div className="tk-bar"><i style={{ width: p + "%" }} /></div></> : <span className="tk-sub">{empty}</span>}
      </div>
      <div className="tk-acts">{children}</div>
    </div>
  );
}
