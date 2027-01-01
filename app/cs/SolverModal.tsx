"use client";

import CapDemo from "@/components/CapDemo";
import Modal, { CloseButton } from "./Modal";

/** The capacitor solver, running in the page. */
export default function SolverModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      label="Try the capacitor solver"
      onClose={onClose}
      className="max-w-4xl"
      head={
        <div className="flex items-center justify-between gap-4 px-5 py-3 md:px-8">
          <h2 className="m-0" style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--ink)" }}>
            Capacitor solver
          </h2>
          <CloseButton onClick={onClose} />
        </div>
      }
    >
      <div className="p-5 pt-0 md:p-8 md:pt-0">
        <p className="m-0" style={{ fontSize: 16, lineHeight: 1.55, maxWidth: "62ch", color: "var(--body-ink)" }}>
          Four parts, A beside C and B beside D, in two pairs connected in series. Choose the parts that come closest to the target, with each
          pair as evenly matched as possible.
        </p>
        <CapDemo />
      </div>
    </Modal>
  );
}
