"use client";

import CapDemo from "@/components/CapDemo";
import Modal, { CloseButton } from "./Modal";

/** The capacitor solver, running in the page. */
export default function SolverModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="Try the capacitor solver" onClose={onClose} className="max-w-4xl">
      <div className="relative z-[1] p-5 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="m-0" style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--ink)" }}>
              Capacitor solver
            </h2>
            <p className="m-0 mt-2" style={{ fontSize: 16, lineHeight: 1.55, maxWidth: "62ch", color: "var(--body-ink)" }}>
              Four parts, A beside C and B beside D, in two pairs connected in series. Choose the parts that come closest to the target, with
              each pair as evenly matched as possible.
            </p>
          </div>
          <div className="shrink-0">
            <CloseButton onClick={onClose} />
          </div>
        </div>
        <CapDemo />
      </div>
    </Modal>
  );
}
